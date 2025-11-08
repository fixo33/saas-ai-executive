import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Exception thrown when an invalid audio file is provided
 */
export class InvalidAudioFileException extends HttpException {
  constructor(message: string, userMessage?: string) {
    super(
      {
        error: 'InvalidAudioFile',
        message,
        userMessage: userMessage || 'Unable to upload audio. Please try again.',
        code: 'AUDIO_INVALID_FILE',
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/**
 * Exception thrown when an audio file is too large
 */
export class AudioFileTooLargeException extends HttpException {
  constructor(maxSize: number, actualSize: number) {
    super(
      {
        error: 'AudioFileTooLarge',
        message: `Audio file size ${actualSize} bytes exceeds maximum allowed size of ${maxSize} bytes`,
        userMessage: 'This audio file is too large (max 25MB). Please record a shorter message.',
        code: 'AUDIO_FILE_TOO_LARGE',
        maxSize,
        actualSize,
      },
      HttpStatus.PAYLOAD_TOO_LARGE,
    );
  }
}

/**
 * Exception thrown when audio processing fails
 */
export class AudioProcessingException extends HttpException {
  constructor(message: string, details?: any) {
    super(
      {
        error: 'AudioProcessingError',
        message,
        userMessage: 'Transcription failed. Please try again.',
        code: 'AUDIO_PROCESSING_ERROR',
        details,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

/**
 * Exception thrown when Whisper API is unavailable or fails
 */
export class WhisperApiException extends HttpException {
  constructor(message: string, apiStatus?: number) {
    const isServiceUnavailable = apiStatus === 503 || apiStatus === 429;
    super(
      {
        error: 'WhisperApiError',
        message,
        userMessage: isServiceUnavailable
          ? 'Server is busy. Try again in a moment.'
          : 'Network error. Check connection and retry.',
        code: 'WHISPER_API_ERROR',
        apiStatus,
      },
      isServiceUnavailable ? HttpStatus.SERVICE_UNAVAILABLE : HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

/**
 * Exception thrown when audio transcription times out
 */
export class AudioTranscriptionTimeoutException extends HttpException {
  constructor(timeoutMs: number) {
    super(
      {
        error: 'AudioTranscriptionTimeout',
        message: `Audio transcription timed out after ${timeoutMs}ms`,
        code: 'AUDIO_TRANSCRIPTION_TIMEOUT',
        timeoutMs,
      },
      HttpStatus.REQUEST_TIMEOUT,
    );
  }
}

/**
 * Exception thrown when audio file is not found
 */
export class AudioFileNotFoundException extends HttpException {
  constructor(audioFileId: string) {
    super(
      {
        error: 'AudioFileNotFound',
        message: `Audio file not found: ${audioFileId}`,
        code: 'AUDIO_FILE_NOT_FOUND',
        audioFileId,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

/**
 * Exception thrown when audio file format is not supported
 */
export class UnsupportedAudioFormatException extends HttpException {
  constructor(mimeType: string, supportedTypes: string[]) {
    super(
      {
        error: 'UnsupportedAudioFormat',
        message: `Unsupported audio format: ${mimeType}. Supported formats: ${supportedTypes.join(', ')}`,
        userMessage: 'Audio format not supported. Try MP3 or WAV.',
        code: 'UNSUPPORTED_AUDIO_FORMAT',
        mimeType,
        supportedTypes,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/**
 * Exception thrown when audio file is corrupted or invalid
 */
export class CorruptedAudioFileException extends HttpException {
  constructor(message: string = 'Audio file appears to be corrupted or invalid') {
    super(
      {
        error: 'CorruptedAudioFile',
        message,
        code: 'CORRUPTED_AUDIO_FILE',
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/**
 * Exception thrown when rate limit for audio uploads is exceeded
 */
export class AudioRateLimitExceededException extends HttpException {
  constructor(limit: number, windowMs: number) {
    super(
      {
        error: 'AudioRateLimitExceeded',
        message: `Audio upload rate limit exceeded. Maximum ${limit} uploads per ${windowMs / 1000} seconds`,
        userMessage: 'Too many audio uploads. Please wait a moment before trying again.',
        code: 'AUDIO_RATE_LIMIT_EXCEEDED',
        limit,
        windowMs,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

/**
 * Exception thrown when audio file cleanup fails
 */
export class AudioCleanupException extends HttpException {
  constructor(message: string, details?: any) {
    super(
      {
        error: 'AudioCleanupError',
        message: `Audio file cleanup failed: ${message}`,
        code: 'AUDIO_CLEANUP_ERROR',
        details,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}