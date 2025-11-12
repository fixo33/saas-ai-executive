import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { promises as fs } from 'fs';
import { join } from 'path';
import { audioConfig } from '../../../config/audio.config';
import { WhisperClient } from './whisper.client';
import { AudioCacheService } from './audio-cache.service';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface TranscriptionResult {
  transcription: string;
  confidence: number;
  duration: number;
  language?: string;
}

@Injectable()
export class AudioService {
  private readonly logger = new Logger(AudioService.name);
  private readonly tempDir: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly whisperClient: WhisperClient,
    private readonly audioCacheService: AudioCacheService,
  ) {
    this.tempDir = audioConfig.AUDIO_TEMP_DIR;
    this.ensureTempDirectory();
  }

  private async ensureTempDirectory(): Promise<void> {
    try {
      await fs.access(this.tempDir);
    } catch (error) {
      await fs.mkdir(this.tempDir, { recursive: true });
      this.logger.log(`Created temporary directory: ${this.tempDir}`);
    }
  }

  /**
   * Validate audio file format and size
   */
  validateAudioFile(file: Express.Multer.File): ValidationResult {
    // Check file size
    if (file.size > audioConfig.AUDIO_MAX_FILE_SIZE) {
      return {
        valid: false,
        error: `File size ${file.size} bytes exceeds maximum allowed size of ${audioConfig.AUDIO_MAX_FILE_SIZE} bytes`,
      };
    }

    // Check MIME type
    if (!audioConfig.AUDIO_SUPPORTED_MIME_TYPES.includes(file.mimetype)) {
      return {
        valid: false,
        error: `Unsupported file type: ${file.mimetype}. Supported types: ${audioConfig.AUDIO_SUPPORTED_MIME_TYPES.join(', ')}`,
      };
    }

    return { valid: true };
  }

  /**
   * Upload audio file to temporary storage and create database record
   */
  async uploadAudioFile(
    file: Express.Multer.File,
    sessionId: string,
    userId: string,
  ): Promise<any> {
    try {
      // Generate unique filename
      const fileExtension = file.originalname.split('.').pop() || 'wav';
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`;
      const filePath = join(this.tempDir, fileName);

      // Save file to disk
      await fs.writeFile(filePath, file.buffer);

      // Calculate expiration time
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + audioConfig.AUDIO_CLEANUP_HOURS);

      // Create database record with proper Prisma relations
      const audioFile = await this.prisma.audioFile.create({
        data: {
          fileName: file.originalname,
          mimeType: file.mimetype,
          fileSize: file.size,
          filePath,
          status: 'pending',
          expiresAt,
          session: {
            connect: { id: sessionId },
          },
          user: {
            connect: { id: userId },
          },
        },
      });

      this.logger.log(
        `Audio file uploaded: ${audioFile.id}, size: ${file.size}B, session: ${sessionId}`,
      );

      return audioFile;
    } catch (error) {
      this.logger.error(`Failed to upload audio file: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Transcribe audio file using Whisper API (will be implemented with WhisperClient)
   */
  async transcribeAudio(
    audioFileId: string,
    language?: string,
  ): Promise<TranscriptionResult> {
    try {
      const audioFile = await this.prisma.audioFile.findUnique({
        where: { id: audioFileId },
      });

      if (!audioFile) {
        throw new Error(`Audio file not found: ${audioFileId}`);
      }

      // Update status to processing
      await this.prisma.audioFile.update({
        where: { id: audioFileId },
        data: { status: 'processing' },
      });

      this.logger.log(`Starting transcription for audio file: ${audioFileId}`);

      // Generate file hash for caching
      const fileHash = await this.audioCacheService.generateFileHash(audioFile.filePath);

      // Check cache first
      const cachedResult = await this.audioCacheService.getFromCache(fileHash);
      if (cachedResult) {
        this.logger.log(`Cache hit for audio file: ${audioFileId}, confidence: ${cachedResult.confidence}`);

        const result: TranscriptionResult = {
          transcription: cachedResult.transcription,
          confidence: cachedResult.confidence,
          duration: 0, // Not stored in cache
          language: cachedResult.language,
        };

        // Update database with cached result
        await this.prisma.audioFile.update({
          where: { id: audioFileId },
          data: {
            transcription: result.transcription,
            confidence: result.confidence,
            duration: result.duration,
            language: result.language,
            status: 'completed',
          },
        });

        return result;
      }

      this.logger.log(`Cache miss for audio file: ${audioFileId}, calling Whisper API`);

      // Call Whisper API with retry logic
      const whisperResult = await this.whisperClient.transcribeWithRetry(
        audioFile.filePath,
        language || audioConfig.WHISPER_LANGUAGE_DEFAULT,
      );

      const result: TranscriptionResult = {
        transcription: whisperResult.text,
        confidence: whisperResult.confidence || 0.8,
        duration: 0, // Whisper doesn't provide duration in basic API
        language: whisperResult.language,
      };

      // Save to cache for future use
      await this.audioCacheService.saveToCache(
        fileHash,
        result.transcription,
        result.confidence,
        result.language,
      );

      this.logger.log(
        `Transcription completed and cached for audio file: ${audioFileId}, confidence: ${result.confidence}`,
      );

      // Update database with transcription result
      await this.prisma.audioFile.update({
        where: { id: audioFileId },
        data: {
          transcription: result.transcription,
          confidence: result.confidence,
          duration: result.duration,
          language: result.language,
          status: 'completed',
        },
      });

      return result;
    } catch (error) {
      // Update status to failed
      await this.prisma.audioFile.update({
        where: { id: audioFileId },
        data: {
          status: 'failed',
          errorMessage: error.message,
        },
      });

      this.logger.error(
        `Transcription failed for audio file: ${audioFileId}, error: ${error.message}`,
        error.stack,
      );

      throw error;
    }
  }

  /**
   * Delete audio file from disk and database
   */
  async deleteAudioFile(audioFileId: string): Promise<void> {
    try {
      const audioFile = await this.prisma.audioFile.findUnique({
        where: { id: audioFileId },
      });

      if (!audioFile) {
        this.logger.warn(`Audio file not found for deletion: ${audioFileId}`);
        return;
      }

      // Delete file from disk
      try {
        await fs.unlink(audioFile.filePath);
      } catch (error) {
        this.logger.warn(
          `Failed to delete audio file from disk: ${audioFile.filePath}, error: ${error.message}`,
        );
      }

      // Delete database record
      await this.prisma.audioFile.delete({
        where: { id: audioFileId },
      });

      this.logger.log(`Audio file deleted: ${audioFileId}`);
    } catch (error) {
      this.logger.error(
        `Failed to delete audio file: ${audioFileId}, error: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Clean up expired audio files (scheduled job)
   */
  async cleanupExpiredFiles(): Promise<void> {
    try {
      const now = new Date();

      // Find expired files
      const expiredFiles = await this.prisma.audioFile.findMany({
        where: {
          expiresAt: {
            lt: now,
          },
        },
      });

      if (expiredFiles.length === 0) {
        return;
      }

      let deletedCount = 0;
      let totalBytesFreed = 0;

      for (const file of expiredFiles) {
        try {
          // Delete file from disk
          await fs.unlink(file.filePath);
          totalBytesFreed += file.fileSize;
        } catch (error) {
          this.logger.warn(
            `Failed to delete expired audio file from disk: ${file.filePath}, error: ${error.message}`,
          );
        }

        // Delete database record
        await this.prisma.audioFile.delete({
          where: { id: file.id },
        });

        deletedCount++;
      }

      this.logger.log(
        `Audio file cleanup completed: deleted ${deletedCount} files, freed ${totalBytesFreed} bytes`,
      );
    } catch (error) {
      this.logger.error(
        `Audio file cleanup failed: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Get audio file by ID
   */
  async getAudioFile(audioFileId: string): Promise<any> {
    return this.prisma.audioFile.findUnique({
      where: { id: audioFileId },
    });
  }

  /**
   * Get audio files for a session
   */
  async getAudioFilesBySession(sessionId: string): Promise<any[]> {
    return this.prisma.audioFile.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get chat session information
   */
  async getChatSession(sessionId: string): Promise<any> {
    return this.prisma.chatSession.findUnique({
      where: { id: sessionId },
    });
  }
}