import { Test, TestingModule } from '@nestjs/testing';
import { WhisperClient } from './whisper.client';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { readFileSync, createReadStream } from 'fs';
import { join } from 'path';
import { audioConfig } from '../../../config/audio.config';

jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    audio: {
      transcriptions: {
        create: jest.fn(),
      },
    },
    models: {
      retrieve: jest.fn(),
    },
  }));
});

jest.mock('fs', () => ({
  existsSync: jest.fn(),
  createReadStream: jest.fn(),
  readFileSync: jest.fn(),
}));

jest.mock('../../../config/audio.config', () => ({
  audioConfig: {
    WHISPER_API_KEY: 'test-api-key',
    WHISPER_MODEL: 'whisper-1',
    WHISPER_TIMEOUT: 30000,
    WHISPER_RETRY_ATTEMPTS: 3,
    WHISPER_RETRY_DELAY: 5000,
    WHISPER_LANGUAGE_DEFAULT: 'auto',
  },
}));

describe('WhisperClient', () => {
  let service: WhisperClient;
  let configService: ConfigService;
  let mockOpenAI: jest.Mocked<OpenAI>;

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WhisperClient,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<WhisperClient>(WhisperClient);
    configService = module.get<ConfigService>(ConfigService);

    // Get the mocked OpenAI instance
    mockOpenAI = (OpenAI as jest.Mock).mock.results[0].value;

    // Clear all mocks
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw error if API key is not configured', () => {
    jest.doMock('../../../config/audio.config', () => ({
      audioConfig: {
        WHISPER_API_KEY: undefined,
      },
    }));

    expect(() => new WhisperClient(configService)).toThrow(
      'OpenAI API key is required for Whisper transcription',
    );
  });

  describe('transcribe', () => {
    const mockAudioPath = '/path/to/audio.wav';
    const mockLanguage = 'es';

    const mockTranscriptionResult = {
      text: 'Hola, esto es una prueba',
      language: 'es',
    };

    beforeEach(() => {
      const fs = require('fs');
      fs.existsSync.mockReturnValue(true);
      fs.createReadStream.mockReturnValue({ file: 'mock-stream' });
    });

    it('should transcribe audio successfully', async () => {
      mockOpenAI.audio.transcriptions.create.mockResolvedValue(mockTranscriptionResult);

      const result = await service.transcribe(mockAudioPath, mockLanguage);

      expect(mockOpenAI.audio.transcriptions.create).toHaveBeenCalledWith({
        file: expect.any(Object), // createReadStream result
        model: 'whisper-1',
        response_format: 'json',
        temperature: 0.2,
        language: mockLanguage,
      });

      expect(result).toEqual({
        text: mockTranscriptionResult.text,
        confidence: expect.any(Number), // Estimated confidence
        language: mockLanguage,
      });
    });

    it('should transcribe audio with auto language detection', async () => {
      mockOpenAI.audio.transcriptions.create.mockResolvedValue(mockTranscriptionResult);

      const result = await service.transcribe(mockAudioPath);

      expect(mockOpenAI.audio.transcriptions.create).toHaveBeenCalledWith({
        file: expect.any(Object),
        model: 'whisper-1',
        response_format: 'json',
        temperature: 0.2,
        language: undefined, // No language specified for auto-detection
      });

      expect(result.language).toBe('auto');
    });

    it('should throw error if audio file does not exist', async () => {
      const fs = require('fs');
      fs.existsSync.mockReturnValue(false);

      await expect(service.transcribe('/non/existent/file.wav')).rejects.toThrow(
        'Audio file not found: /non/existent/file.wav',
      );

      expect(mockOpenAI.audio.transcriptions.create).not.toHaveBeenCalled();
    });

    it('should handle timeout errors', async () => {
      mockOpenAI.audio.transcriptions.create.mockImplementation(
        () => new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Timeout')), 100);
        }),
      );

      // Mock a timeout by modifying the config temporarily
      jest.useFakeTimers();
      const transcribePromise = service.transcribe(mockAudioPath);

      // Fast forward time to trigger timeout
      jest.advanceTimersByTime(30000);

      await expect(transcribePromise).rejects.toThrow(
        'Transcription timeout after 30000ms',
      );

      jest.useRealTimers();
    });

    it('should handle API rate limit errors', async () => {
      const rateLimitError = {
        status: 429,
        message: 'Rate limit exceeded',
      };
      mockOpenAI.audio.transcriptions.create.mockRejectedValue(rateLimitError);

      await expect(service.transcribe(mockAudioPath)).rejects.toThrow(
        'Whisper API rate limit exceeded. Please try again later.',
      );
    });

    it('should handle file too large errors', async () => {
      const tooLargeError = {
        status: 413,
        message: 'File too large',
      };
      mockOpenAI.audio.transcriptions.create.mockRejectedValue(tooLargeError);

      await expect(service.transcribe(mockAudioPath)).rejects.toThrow(
        'Audio file too large for Whisper API',
      );
    });

    it('should handle invalid file format errors', async () => {
      const invalidFormatError = {
        status: 400,
        message: 'Invalid file format',
      };
      mockOpenAI.audio.transcriptions.create.mockRejectedValue(invalidFormatError);

      await expect(service.transcribe(mockAudioPath)).rejects.toThrow(
        'Invalid audio file format: Invalid file format',
      );
    });

    it('should handle server errors', async () => {
      const serverError = {
        status: 500,
        message: 'Internal server error',
      };
      mockOpenAI.audio.transcriptions.create.mockRejectedValue(serverError);

      await expect(service.transcribe(mockAudioPath)).rejects.toThrow(
        'Whisper API server error: Internal server error',
      );
    });

    it('should handle service unavailable errors', async () => {
      const serviceUnavailableError = {
        status: 503,
        message: 'Service unavailable',
      };
      mockOpenAI.audio.transcriptions.create.mockRejectedValue(serviceUnavailableError);

      await expect(service.transcribe(mockAudioPath)).rejects.toThrow(
        'Whisper API server error: Service unavailable',
      );
    });

    it('should estimate confidence based on text quality', async () => {
      mockOpenAI.audio.transcriptions.create.mockResolvedValue({
        text: 'Hello, world.',
      });

      const result = await service.transcribe(mockAudioPath);

      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should give higher confidence to properly formatted sentences', async () => {
      mockOpenAI.audio.transcriptions.create.mockResolvedValue({
        text: 'Hello, world.',
      });

      const result = await service.transcribe(mockAudioPath);

      expect(result.confidence).toBeGreaterThan(0.8); // Should get bonus for proper formatting
    });

    it('should give lower confidence to very short transcriptions', async () => {
      mockOpenAI.audio.transcriptions.create.mockResolvedValue({
        text: 'Hi',
      });

      const result = await service.transcribe(mockAudioPath);

      expect(result.confidence).toBeLessThan(0.8); // Should get penalty for short text
    });
  });

  describe('transcribeWithRetry', () => {
    const mockAudioPath = '/path/to/audio.wav';
    const mockLanguage = 'es';

    const mockTranscriptionResult = {
      text: 'Hola, esto es una prueba',
      language: 'es',
    };

    beforeEach(() => {
      const fs = require('fs');
      fs.existsSync.mockReturnValue(true);
      fs.createReadStream.mockReturnValue({ file: 'mock-stream' });
    });

    it('should succeed on first attempt', async () => {
      mockOpenAI.audio.transcriptions.create.mockResolvedValue(mockTranscriptionResult);

      const result = await service.transcribeWithRetry(mockAudioPath, mockLanguage);

      expect(mockOpenAI.audio.transcriptions.create).toHaveBeenCalledTimes(1);
      expect(result.text).toBe(mockTranscriptionResult.text);
    });

    it('should retry on transient failures', async () => {
      // Fail first two attempts, succeed on third
      mockOpenAI.audio.transcriptions.create
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce(mockTranscriptionResult);

      const result = await service.transcribeWithRetry(mockAudioPath, mockLanguage);

      expect(mockOpenAI.audio.transcriptions.create).toHaveBeenCalledTimes(3);
      expect(result.text).toBe(mockTranscriptionResult.text);
    });

    it('should not retry on non-retryable errors', async () => {
      const invalidFormatError = {
        status: 400,
        message: 'Invalid file format',
      };
      mockOpenAI.audio.transcriptions.create.mockRejectedValue(invalidFormatError);

      await expect(
        service.transcribeWithRetry(mockAudioPath, mockLanguage),
      ).rejects.toThrow('Invalid audio file format: Invalid file format');

      expect(mockOpenAI.audio.transcriptions.create).toHaveBeenCalledTimes(1);
    });

    it('should not retry on file not found errors', async () => {
      const fs = require('fs');
      fs.existsSync.mockReturnValue(false);

      await expect(
        service.transcribeWithRetry(mockAudioPath, mockLanguage),
      ).rejects.toThrow('Audio file not found');

      expect(mockOpenAI.audio.transcriptions.create).not.toHaveBeenCalled();
    });

    it('should fail after max retry attempts', async () => {
      const persistentError = new Error('Persistent network error');
      mockOpenAI.audio.transcriptions.create.mockRejectedValue(persistentError);

      await expect(
        service.transcribeWithRetry(mockAudioPath, mockLanguage),
      ).rejects.toThrow('Persistent network error');

      expect(mockOpenAI.audio.transcriptions.create).toHaveBeenCalledTimes(3);
    });

    it('should use exponential backoff between retries', async () => {
      jest.useFakeTimers();

      let attemptCount = 0;
      mockOpenAI.audio.transcriptions.create.mockImplementation(() => {
        attemptCount++;
        if (attemptCount < 3) {
          return Promise.reject(new Error('Network error'));
        }
        return Promise.resolve(mockTranscriptionResult);
      });

      const transcribePromise = service.transcribeWithRetry(mockAudioPath, mockLanguage);

      // First attempt
      await Promise.resolve();
      expect(mockOpenAI.audio.transcriptions.create).toHaveBeenCalledTimes(1);

      // First retry after 5000ms
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
      expect(mockOpenAI.audio.transcriptions.create).toHaveBeenCalledTimes(2);

      // Second retry after 10000ms (2 * 5000)
      jest.advanceTimersByTime(10000);
      await Promise.resolve();
      expect(mockOpenAI.audio.transcriptions.create).toHaveBeenCalledTimes(3);

      const result = await transcribePromise;
      expect(result.text).toBe(mockTranscriptionResult.text);

      jest.useRealTimers();
    });
  });

  describe('checkHealth', () => {
    it('should return true when Whisper API is available', async () => {
      mockOpenAI.models.retrieve.mockResolvedValue({ id: 'whisper-1' });

      const result = await service.checkHealth();

      expect(mockOpenAI.models.retrieve).toHaveBeenCalledWith('whisper-1');
      expect(result).toBe(true);
    });

    it('should return false when Whisper API is unavailable', async () => {
      mockOpenAI.models.retrieve.mockRejectedValue(new Error('API unavailable'));

      const result = await service.checkHealth();

      expect(result).toBe(false);
    });
  });
});