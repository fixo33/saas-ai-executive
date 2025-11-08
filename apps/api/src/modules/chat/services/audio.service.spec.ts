import { Test, TestingModule } from '@nestjs/testing';
import { AudioService } from './audio.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { WhisperClient } from './whisper.client';
import { AudioCacheService } from './audio-cache.service';
import { promises as fs } from 'fs';
import { join } from 'path';
import { audioConfig } from '../../../config/audio.config';

jest.mock('fs', () => ({
  promises: {
    access: jest.fn(),
    mkdir: jest.fn(),
    writeFile: jest.fn(),
    unlink: jest.fn(),
  },
}));

jest.mock('../../../config/audio.config', () => ({
  audioConfig: {
    AUDIO_MAX_FILE_SIZE: 26214400,
    AUDIO_SUPPORTED_MIME_TYPES: ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm'],
    AUDIO_TEMP_DIR: './temp/audio-test',
    AUDIO_CLEANUP_HOURS: 24,
    WHISPER_TIMEOUT: 30000,
    WHISPER_LANGUAGE_DEFAULT: 'auto',
  },
}));

describe('AudioService', () => {
  let service: AudioService;
  let prismaService: PrismaService;
  let whisperClient: WhisperClient;
  let configService: ConfigService;

  const mockPrismaService = {
    audioFile: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findMany: jest.fn(),
    },
    chatSession: {
      findUnique: jest.fn(),
    },
  };

  const mockWhisperClient = {
    transcribeWithRetry: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  const mockAudioCacheService = {
    generateFileHash: jest.fn(),
    getFromCache: jest.fn(),
    saveToCache: jest.fn(),
    invalidateCache: jest.fn(),
    getCacheStats: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AudioService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: WhisperClient,
          useValue: mockWhisperClient,
        },
        {
          provide: AudioCacheService,
          useValue: mockAudioCacheService,
        },
      ],
    }).compile();

    service = module.get<AudioService>(AudioService);
    prismaService = module.get<PrismaService>(PrismaService);
    whisperClient = module.get<WhisperClient>(WhisperClient);
    configService = module.get<ConfigService>(ConfigService);

    // Clear all mocks
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateAudioFile', () => {
    it('should validate a valid audio file', () => {
      const validFile = {
        originalname: 'test.mp3',
        mimetype: 'audio/mpeg',
        size: 1024000, // 1MB
        buffer: Buffer.from('test'),
      };

      const result = service.validateAudioFile(validFile);

      expect(result.valid).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should reject file that is too large', () => {
      const largeFile = {
        originalname: 'large.mp3',
        mimetype: 'audio/mpeg',
        size: 26214401, // 25MB + 1 byte
        buffer: Buffer.from('test'),
      };

      const result = service.validateAudioFile(largeFile);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('exceeds maximum allowed size');
    });

    it('should reject unsupported MIME type', () => {
      const invalidFile = {
        originalname: 'test.txt',
        mimetype: 'text/plain',
        size: 1024,
        buffer: Buffer.from('test'),
      };

      const result = service.validateAudioFile(invalidFile);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('Unsupported file type');
    });

    it('should reject unsupported audio format', () => {
      const unsupportedAudioFile = {
        originalname: 'test.flac',
        mimetype: 'audio/flac',
        size: 1024000,
        buffer: Buffer.from('test'),
      };

      const result = service.validateAudioFile(unsupportedAudioFile);

      expect(result.valid).toBe(false);
      expect(result.error).toContain('Unsupported file type');
    });
  });

  describe('uploadAudioFile', () => {
    const mockFile = {
      originalname: 'test.wav',
      mimetype: 'audio/wav',
      size: 1024000,
      buffer: Buffer.from('test audio data'),
    };

    const mockSessionId = 'session-123';
    const mockUserId = 'user-123';

    beforeEach(() => {
      (fs.mkdir as jest.Mock).mockResolvedValue(undefined);
      (fs.writeFile as jest.Mock).mockResolvedValue(undefined);
    });

    it('should upload audio file successfully', async () => {
      const expectedAudioFile = {
        id: 'audio-file-123',
        sessionId: mockSessionId,
        userId: mockUserId,
        fileName: mockFile.originalname,
        mimeType: mockFile.mimetype,
        fileSize: mockFile.size,
        filePath: expect.any(String),
        status: 'pending',
        expiresAt: expect.any(Date),
      };

      mockPrismaService.audioFile.create.mockResolvedValue(expectedAudioFile);

      const result = await service.uploadAudioFile(mockFile, mockSessionId, mockUserId);

      expect(fs.mkdir).toHaveBeenCalled();
      expect(fs.writeFile).toHaveBeenCalledWith(
        expect.stringContaining(mockFile.originalname),
        mockFile.buffer,
      );
      expect(mockPrismaService.audioFile.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          sessionId: mockSessionId,
          userId: mockUserId,
          fileName: mockFile.originalname,
          mimeType: mockFile.mimetype,
          fileSize: mockFile.size,
          filePath: expect.any(String),
          status: 'pending',
          expiresAt: expect.any(Date),
        }),
      });
      expect(result).toEqual(expectedAudioFile);
    });

    it('should handle database errors during upload', async () => {
      mockPrismaService.audioFile.create.mockRejectedValue(new Error('Database error'));

      await expect(
        service.uploadAudioFile(mockFile, mockSessionId, mockUserId),
      ).rejects.toThrow('Database error');

      expect(fs.writeFile).toHaveBeenCalled();
    });
  });

  describe('transcribeAudio', () => {
    const mockAudioFileId = 'audio-file-123';
    const mockLanguage = 'es';

    const mockAudioFile = {
      id: mockAudioFileId,
      filePath: '/path/to/audio.wav',
      status: 'pending',
    };

    const mockTranscriptionResult = {
      text: 'Hola, esto es una prueba',
      confidence: 0.95,
      duration: 2.5,
      language: 'es',
    };

    beforeEach(() => {
      mockPrismaService.audioFile.findUnique.mockResolvedValue(mockAudioFile);
      mockPrismaService.audioFile.update.mockResolvedValue({});
      mockWhisperClient.transcribeWithRetry.mockResolvedValue(mockTranscriptionResult);
    });

    it('should transcribe audio successfully', async () => {
      const result = await service.transcribeAudio(mockAudioFileId, mockLanguage);

      expect(mockPrismaService.audioFile.findUnique).toHaveBeenCalledWith({
        where: { id: mockAudioFileId },
      });

      expect(mockPrismaService.audioFile.update).toHaveBeenCalledWith({
        where: { id: mockAudioFileId },
        data: { status: 'processing' },
      });

      expect(mockWhisperClient.transcribeWithRetry).toHaveBeenCalledWith(
        mockAudioFile.filePath,
        mockLanguage,
      );

      expect(mockPrismaService.audioFile.update).toHaveBeenCalledWith({
        where: { id: mockAudioFileId },
        data: {
          transcription: mockTranscriptionResult.text,
          confidence: mockTranscriptionResult.confidence,
          duration: mockTranscriptionResult.duration,
          language: mockTranscriptionResult.language,
          status: 'completed',
        },
      });

      expect(result).toEqual({
        transcription: mockTranscriptionResult.text,
        confidence: mockTranscriptionResult.confidence,
        duration: mockTranscriptionResult.duration,
        language: mockTranscriptionResult.language,
      });
    });

    it('should throw error if audio file not found', async () => {
      mockPrismaService.audioFile.findUnique.mockResolvedValue(null);

      await expect(service.transcribeAudio('non-existent-id')).rejects.toThrow(
        'Audio file not found: non-existent-id',
      );
    });

    it('should handle transcription errors', async () => {
      const transcriptionError = new Error('Whisper API error');
      mockWhisperClient.transcribeWithRetry.mockRejectedValue(transcriptionError);

      await expect(service.transcribeAudio(mockAudioFileId)).rejects.toThrow(
        'Whisper API error',
      );

      expect(mockPrismaService.audioFile.update).toHaveBeenCalledWith({
        where: { id: mockAudioFileId },
        data: {
          status: 'failed',
          errorMessage: 'Whisper API error',
        },
      });
    });
  });

  describe('deleteAudioFile', () => {
    const mockAudioFileId = 'audio-file-123';
    const mockAudioFile = {
      id: mockAudioFileId,
      filePath: '/path/to/audio.wav',
    };

    beforeEach(() => {
      (fs.unlink as jest.Mock).mockResolvedValue(undefined);
    });

    it('should delete audio file successfully', async () => {
      mockPrismaService.audioFile.findUnique.mockResolvedValue(mockAudioFile);
      mockPrismaService.audioFile.delete.mockResolvedValue({});

      await service.deleteAudioFile(mockAudioFileId);

      expect(fs.unlink).toHaveBeenCalledWith(mockAudioFile.filePath);
      expect(mockPrismaService.audioFile.delete).toHaveBeenCalledWith({
        where: { id: mockAudioFileId },
      });
    });

    it('should handle non-existent audio file gracefully', async () => {
      mockPrismaService.audioFile.findUnique.mockResolvedValue(null);

      await service.deleteAudioFile('non-existent-id');

      expect(fs.unlink).not.toHaveBeenCalled();
      expect(mockPrismaService.audioFile.delete).not.toHaveBeenCalled();
    });

    it('should handle file system errors during deletion', async () => {
      mockPrismaService.audioFile.findUnique.mockResolvedValue(mockAudioFile);
      (fs.unlink as jest.Mock).mockRejectedValue(new Error('File system error'));
      mockPrismaService.audioFile.delete.mockResolvedValue({});

      await service.deleteAudioFile(mockAudioFileId);

      expect(mockPrismaService.audioFile.delete).toHaveBeenCalled();
    });
  });

  describe('cleanupExpiredFiles', () => {
    const mockExpiredFiles = [
      {
        id: 'audio-1',
        filePath: '/path/to/audio1.wav',
        fileSize: 1024000,
      },
      {
        id: 'audio-2',
        filePath: '/path/to/audio2.wav',
        fileSize: 2048000,
      },
    ];

    beforeEach(() => {
      (fs.unlink as jest.Mock).mockResolvedValue(undefined);
    });

    it('should clean up expired files successfully', async () => {
      mockPrismaService.audioFile.findMany.mockResolvedValue(mockExpiredFiles);
      mockPrismaService.audioFile.delete.mockResolvedValue({});

      await service.cleanupExpiredFiles();

      expect(mockPrismaService.audioFile.findMany).toHaveBeenCalledWith({
        where: {
          expiresAt: {
            lt: expect.any(Date),
          },
        },
      });

      expect(fs.unlink).toHaveBeenCalledTimes(2);
      expect(fs.unlink).toHaveBeenCalledWith('/path/to/audio1.wav');
      expect(fs.unlink).toHaveBeenCalledWith('/path/to/audio2.wav');

      expect(mockPrismaService.audioFile.delete).toHaveBeenCalledTimes(2);
      expect(mockPrismaService.audioFile.delete).toHaveBeenCalledWith({
        where: { id: 'audio-1' },
      });
      expect(mockPrismaService.audioFile.delete).toHaveBeenCalledWith({
        where: { id: 'audio-2' },
      });
    });

    it('should handle empty expired files list', async () => {
      mockPrismaService.audioFile.findMany.mockResolvedValue([]);

      await service.cleanupExpiredFiles();

      expect(fs.unlink).not.toHaveBeenCalled();
      expect(mockPrismaService.audioFile.delete).not.toHaveBeenCalled();
    });

    it('should continue cleanup even if some file deletions fail', async () => {
      mockPrismaService.audioFile.findMany.mockResolvedValue(mockExpiredFiles);
      (fs.unlink as jest.Mock)
        .mockRejectedValueOnce(new Error('File deletion failed'))
        .mockResolvedValueOnce(undefined);
      mockPrismaService.audioFile.delete.mockResolvedValue({});

      await service.cleanupExpiredFiles();

      expect(mockPrismaService.audioFile.delete).toHaveBeenCalledTimes(2);
    });
  });

  describe('getAudioFile', () => {
    it('should get audio file by ID', async () => {
      const mockAudioFile = { id: 'audio-123', fileName: 'test.wav' };
      mockPrismaService.audioFile.findUnique.mockResolvedValue(mockAudioFile);

      const result = await service.getAudioFile('audio-123');

      expect(mockPrismaService.audioFile.findUnique).toHaveBeenCalledWith({
        where: { id: 'audio-123' },
      });
      expect(result).toEqual(mockAudioFile);
    });
  });

  describe('getAudioFilesBySession', () => {
    it('should get audio files for a session', async () => {
      const mockAudioFiles = [
        { id: 'audio-1', sessionId: 'session-123' },
        { id: 'audio-2', sessionId: 'session-123' },
      ];
      mockPrismaService.audioFile.findMany.mockResolvedValue(mockAudioFiles);

      const result = await service.getAudioFilesBySession('session-123');

      expect(mockPrismaService.audioFile.findMany).toHaveBeenCalledWith({
        where: { sessionId: 'session-123' },
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toEqual(mockAudioFiles);
    });
  });

  describe('getChatSession', () => {
    it('should get chat session by ID', async () => {
      const mockSession = { id: 'session-123', title: 'Test Session' };
      mockPrismaService.chatSession.findUnique.mockResolvedValue(mockSession);

      const result = await service.getChatSession('session-123');

      expect(mockPrismaService.chatSession.findUnique).toHaveBeenCalledWith({
        where: { id: 'session-123' },
      });
      expect(result).toEqual(mockSession);
    });
  });

  describe('Audio Caching Integration', () => {
    const mockFileHash = 'file-hash-123';
    const mockTranscription = 'Cached transcription text';
    const mockConfidence = 0.95;

    it('should use cached transcription when available', async () => {
      const mockAudioFile = {
        id: 'audio-file-123',
        filePath: '/path/to/audio.wav',
        status: 'pending',
      };

      mockPrismaService.audioFile.findUnique.mockResolvedValue(mockAudioFile);
      mockAudioCacheService.generateFileHash.mockResolvedValue(mockFileHash);
      mockAudioCacheService.getFromCache.mockResolvedValue({
        transcription: mockTranscription,
        confidence: mockConfidence,
        timestamp: new Date(),
        fileHash: mockFileHash,
      });

      const result = await service.transcribeAudio('audio-file-123');

      expect(mockAudioCacheService.generateFileHash).toHaveBeenCalledWith(mockAudioFile.filePath);
      expect(mockAudioCacheService.getFromCache).toHaveBeenCalledWith(mockFileHash);
      expect(mockAudioCacheService.saveToCache).not.toHaveBeenCalled();
      expect(mockWhisperClient.transcribeWithRetry).not.toHaveBeenCalled();

      expect(result).toEqual({
        transcription: mockTranscription,
        confidence: mockConfidence,
        duration: 0,
        language: undefined,
      });
    });

    it('should save transcription to cache when not cached', async () => {
      const mockAudioFile = {
        id: 'audio-file-456',
        filePath: '/path/to/audio.wav',
        status: 'pending',
      };

      const mockTranscriptionResult = {
        text: 'New transcription',
        confidence: 0.88,
        duration: 3.2,
        language: 'en',
      };

      mockPrismaService.audioFile.findUnique.mockResolvedValue(mockAudioFile);
      mockAudioCacheService.generateFileHash.mockResolvedValue('different-hash');
      mockAudioCacheService.getFromCache.mockResolvedValue(null);
      mockWhisperClient.transcribeWithRetry.mockResolvedValue(mockTranscriptionResult);
      mockAudioCacheService.saveToCache.mockResolvedValue(undefined);

      const result = await service.transcribeAudio('audio-file-456');

      expect(mockAudioCacheService.generateFileHash).toHaveBeenCalledWith(mockAudioFile.filePath);
      expect(mockAudioCacheService.getFromCache).toHaveBeenCalledWith('different-hash');
      expect(mockWhisperClient.transcribeWithRetry).toHaveBeenCalled();
      expect(mockAudioCacheService.saveToCache).toHaveBeenCalledWith(
        'different-hash',
        mockTranscriptionResult.text,
        mockTranscriptionResult.confidence,
        mockTranscriptionResult.language,
      );

      expect(result).toEqual({
        transcription: mockTranscriptionResult.text,
        confidence: mockTranscriptionResult.confidence,
        duration: mockTranscriptionResult.duration,
        language: mockTranscriptionResult.language,
      });
    });

    it('should handle cache service errors gracefully', async () => {
      const mockAudioFile = {
        id: 'audio-file-789',
        filePath: '/path/to/audio.wav',
        status: 'pending',
      };

      mockPrismaService.audioFile.findUnique.mockResolvedValue(mockAudioFile);
      mockAudioCacheService.generateFileHash.mockRejectedValue(new Error('Cache service error'));
      mockWhisperClient.transcribeWithRetry.mockResolvedValue({
        text: 'Transcription despite cache error',
        confidence: 0.9,
        duration: 2.1,
        language: 'en',
      });

      const result = await service.transcribeAudio('audio-file-789');

      expect(mockAudioCacheService.generateFileHash).toHaveBeenCalled();
      expect(mockAudioCacheService.getFromCache).toHaveBeenCalled();
      expect(mockWhisperClient.transcribeWithRetry).toHaveBeenCalled();
      expect(result).toEqual({
        transcription: 'Transcription despite cache error',
        confidence: 0.9,
        duration: 2.1,
        language: 'en',
      });
    });
  });
});