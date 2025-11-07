import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createReadStream, readFileSync } from 'fs';
import { join } from 'path';
import OpenAI from 'openai';
import { audioConfig } from '../../../config/audio.config';

export interface WhisperResponse {
  text: string;
  confidence?: number;
  duration?: number;
  language?: string;
}

@Injectable()
export class WhisperClient {
  private readonly logger = new Logger(WhisperClient.name);
  private readonly openai: OpenAI;

  constructor(private readonly configService: ConfigService) {
    const apiKey = audioConfig.WHISPER_API_KEY;
    if (!apiKey) {
      throw new Error('OpenAI API key is required for Whisper transcription');
    }

    this.openai = new OpenAI({
      apiKey,
    });
  }

  /**
   * Transcribe audio file using OpenAI's Whisper API
   */
  async transcribe(
    audioPath: string,
    language?: string,
  ): Promise<WhisperResponse> {
    const startTime = Date.now();

    try {
      this.logger.log(`Starting transcription for file: ${audioPath}`);

      // Validate file exists
      const fs = require('fs');
      if (!fs.existsSync(audioPath)) {
        throw new Error(`Audio file not found: ${audioPath}`);
      }

      // Prepare the transcription request
      const transcriptionRequest: any = {
        file: createReadStream(audioPath),
        model: audioConfig.WHISPER_MODEL,
        response_format: 'json',
        temperature: 0.2, // Lower temperature for more consistent transcription
      };

      // Add language if specified (not 'auto')
      if (language && language !== 'auto') {
        transcriptionRequest.language = language;
      }

      // Make the API call with timeout
      const transcription = await this.withTimeout(
        this.openai.audio.transcriptions.create(transcriptionRequest),
        audioConfig.WHISPER_TIMEOUT,
      );

      const processingTime = Date.now() - startTime;

      const transcriptionResult = transcription as any; // Type assertion for OpenAI response
      const result: WhisperResponse = {
        text: transcriptionResult.text,
        language: language || 'auto',
      };

      // Note: Whisper API doesn't directly provide confidence scores in all cases
      // We'll estimate confidence based on text quality and processing
      result.confidence = this.estimateConfidence(transcriptionResult.text);

      this.logger.log(
        `Transcription completed in ${processingTime}ms, confidence: ${result.confidence}`,
      );

      return result;
    } catch (error) {
      const processingTime = Date.now() - startTime;
      this.logger.error(
        `Transcription failed after ${processingTime}ms: ${error.message}`,
        error.stack,
      );

      // Handle specific error types
      if (error.name === 'AbortError') {
        throw new Error(`Transcription timeout after ${audioConfig.WHISPER_TIMEOUT}ms`);
      }

      if (error.status === 413) {
        throw new Error('Audio file too large for Whisper API');
      }

      if (error.status === 400) {
        throw new Error(`Invalid audio file format: ${error.message}`);
      }

      if (error.status === 429) {
        throw new Error('Whisper API rate limit exceeded. Please try again later.');
      }

      if (error.status >= 500) {
        throw new Error(`Whisper API server error: ${error.message}`);
      }

      throw error;
    }
  }

  /**
   * Transcribe with retry logic for transient failures
   */
  async transcribeWithRetry(
    audioPath: string,
    language?: string,
  ): Promise<WhisperResponse> {
    let lastError: Error = new Error('Unknown error');

    for (let attempt = 1; attempt <= audioConfig.WHISPER_RETRY_ATTEMPTS; attempt++) {
      try {
        return await this.transcribe(audioPath, language);
      } catch (error) {
        lastError = error;

        // Don't retry on certain errors
        if (this.isNonRetryableError(error)) {
          throw error;
        }

        if (attempt < audioConfig.WHISPER_RETRY_ATTEMPTS) {
          const delay = audioConfig.WHISPER_RETRY_DELAY * attempt; // Exponential backoff
          this.logger.warn(
            `Transcription attempt ${attempt} failed, retrying in ${delay}ms: ${error.message}`,
          );
          await this.sleep(delay);
        }
      }
    }

    this.logger.error(
      `Transcription failed after ${audioConfig.WHISPER_RETRY_ATTEMPTS} attempts`,
    );
    throw lastError;
  }

  /**
   * Wrap a promise with timeout
   */
  private async withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
  ): Promise<T> {
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Timeout')), timeoutMs);
    });

    return Promise.race([promise, timeoutPromise]);
  }

  /**
   * Estimate confidence score based on text characteristics
   * This is a heuristic since Whisper doesn't always provide confidence
   */
  private estimateConfidence(text: string): number {
    if (!text || text.trim().length === 0) {
      return 0;
    }

    // Basic confidence estimation based on text quality
    let confidence = 0.8; // Base confidence

    // Penalize very short transcriptions
    if (text.trim().length < 10) {
      confidence -= 0.2;
    }

    // Penalize transcriptions with many special characters or numbers
    const specialCharRatio = (text.match(/[^a-zA-Z\s]/g) || []).length / text.length;
    if (specialCharRatio > 0.3) {
      confidence -= 0.1;
    }

    // Boost confidence for properly formatted sentences
    if (text.match(/^[A-Z]/) && text.match(/[.!?]$/)) {
      confidence += 0.1;
    }

    // Ensure confidence is within valid range
    return Math.max(0, Math.min(1, confidence));
  }

  /**
   * Check if error is non-retryable
   */
  private isNonRetryableError(error: any): boolean {
    // Don't retry on client errors (4xx) except 429 (rate limit)
    if (error.status >= 400 && error.status < 500 && error.status !== 429) {
      return true;
    }

    // Don't retry on file not found or invalid format errors
    if (error.message.includes('not found') ||
        error.message.includes('Invalid audio file') ||
        error.message.includes('too large')) {
      return true;
    }

    // Don't retry on timeout errors (they're already handled by the timeout wrapper)
    if (error.message.includes('timeout')) {
      return true;
    }

    return false;
  }

  /**
   * Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Check if the API is available
   */
  async checkHealth(): Promise<boolean> {
    try {
      // Make a minimal API call to check connectivity
      const response = await this.openai.models.retrieve('whisper-1');
      return response.id === 'whisper-1';
    } catch (error) {
      this.logger.warn(`Whisper API health check failed: ${error.message}`);
      return false;
    }
  }
}