export const audioConfig = {
  // File size and format limits
  AUDIO_MAX_FILE_SIZE: 26214400, // 25MB in bytes
  AUDIO_SUPPORTED_MIME_TYPES: [
    'audio/mpeg',     // MP3
    'audio/wav',      // WAV
    'audio/ogg',      // OGG
    'audio/webm',     // WEBM
    'audio/mp4',      // M4A/MP4
    'audio/mpeg4',    // MPEG4
    'audio/mpga',     // MPGA
  ],

  // Storage configuration
  AUDIO_TEMP_DIR: process.env.AUDIO_TEMP_DIR || './temp/audio',
  AUDIO_CLEANUP_HOURS: parseInt(process.env.AUDIO_CLEANUP_HOURS || '24'),

  // Whisper API configuration
  WHISPER_API_KEY: process.env.WHISPER_API_KEY || process.env.OPENAI_API_KEY,
  WHISPER_TIMEOUT: parseInt(process.env.WHISPER_TIMEOUT || '30000'), // 30 seconds in milliseconds
  WHISPER_LANGUAGE_DEFAULT: process.env.WHISPER_LANGUAGE_DEFAULT || 'auto',
  WHISPER_MODEL: 'whisper-1',

  // Rate limiting
  AUDIO_RATE_LIMIT_REQUESTS: parseInt(process.env.AUDIO_RATE_LIMIT_REQUESTS || '10'),
  AUDIO_RATE_LIMIT_WINDOW: parseInt(process.env.AUDIO_RATE_LIMIT_WINDOW || '60000'), // 1 minute in milliseconds

  // Processing configuration
  WHISPER_RETRY_ATTEMPTS: parseInt(process.env.WHISPER_RETRY_ATTEMPTS || '3'),
  WHISPER_RETRY_DELAY: parseInt(process.env.WHISPER_RETRY_DELAY || '5000'), // 5 seconds in milliseconds
};