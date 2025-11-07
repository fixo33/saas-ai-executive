# Audio Recording & Transcription Feature

## Overview

The audio recording feature allows users to record and upload audio messages which are automatically transcribed using OpenAI's Whisper API. This enables voice-based interactions in the chat interface, making the application more accessible and user-friendly.

## Architecture

```
Frontend (Browser) → Backend API → OpenAI Whisper API → Transcription Response → Database Storage
```

### Components

1. **Frontend Audio Capture**: Web Audio API captures user voice, compresses to MP3/WAV, and uploads
2. **Backend API**: Receives audio files, validates, processes, and manages storage
3. **Whisper Integration**: Sends audio to OpenAI Whisper API for transcription
4. **Database Storage**: Stores audio metadata and transcriptions with automatic cleanup

## API Endpoints

### Upload Audio for Transcription

**Endpoint**: `POST /chat/upload-audio`

**Description**: Upload an audio file to be transcribed using OpenAI Whisper API.

**Authentication**: Required (JWT Bearer Token)

**Request**: `multipart/form-data`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| audio | File | Yes | Audio file (MP3, WAV, OGG, WEBM) up to 25MB |
| sessionId | string | Yes | Chat session ID (UUID) |
| language | string | No | Language code ('auto', 'es', 'en', etc.) - defaults to 'auto' |

**Response**:

```json
{
  "fileId": "uuid",
  "status": "completed",
  "fileName": "recording.wav",
  "fileSize": 1024000,
  "mimeType": "audio/wav",
  "message": "Audio transcribed successfully",
  "transcription": "Hello, this is the transcribed text",
  "confidence": 0.95,
  "language": "en",
  "duration": 5.3
}
```

### Get Audio File Information

**Endpoint**: `GET /chat/audio/:audioFileId`

**Description**: Retrieve information about an uploaded audio file including transcription.

**Authentication**: Required (JWT Bearer Token)

**Response**:

```json
{
  "fileId": "uuid",
  "status": "completed",
  "fileName": "recording.wav",
  "fileSize": 1024000,
  "mimeType": "audio/wav",
  "message": "Transcription completed successfully",
  "transcription": "Hello, this is the transcribed text",
  "confidence": 0.95,
  "language": "en",
  "duration": 5.3
}
```

### Delete Audio File

**Endpoint**: `DELETE /chat/audio/:audioFileId`

**Description**: Delete an uploaded audio file and its transcription.

**Authentication**: Required (JWT Bearer Token)

**Response**: `204 No Content`

## Supported Audio Formats

| Format | MIME Type | Max Size | Description |
|--------|-----------|----------|-------------|
| MP3 | audio/mpeg | 25MB | Compressed audio format |
| WAV | audio/wav | 25MB | Uncompressed audio format |
| OGG | audio/ogg | 25MB | Open source audio format |
| WEBM | audio/webm | 25MB | WebM audio format |
| M4A | audio/mp4 | 25MB | Apple audio format |

## Error Codes

| HTTP Status | Code | Description |
|-------------|------|-------------|
| 400 | AUDIO_INVALID_FILE | Invalid audio file or request |
| 400 | UNSUPPORTED_AUDIO_FORMAT | Audio format not supported |
| 401 | UNAUTHORIZED | Authentication required |
| 403 | FORBIDDEN | Access to resource denied |
| 404 | AUDIO_FILE_NOT_FOUND | Audio file not found |
| 413 | AUDIO_FILE_TOO_LARGE | Audio file exceeds 25MB limit |
| 429 | AUDIO_RATE_LIMIT_EXCEEDED | Rate limit exceeded (10 uploads/minute) |
| 500 | AUDIO_PROCESSING_ERROR | Internal server error during processing |
| 503 | WHISPER_API_ERROR | Whisper API service unavailable |

## Configuration

### Environment Variables

```bash
# Whisper API Configuration
WHISPER_API_KEY=sk-proj-your-openai-api-key-here
WHISPER_TIMEOUT=30000
WHISPER_LANGUAGE_DEFAULT=auto

# Audio Processing Configuration
AUDIO_TEMP_DIR=./temp/audio
AUDIO_CLEANUP_HOURS=24

# Rate Limiting
AUDIO_RATE_LIMIT_REQUESTS=10
AUDIO_RATE_LIMIT_WINDOW=60000

# Retry Configuration
WHISPER_RETRY_ATTEMPTS=3
WHISPER_RETRY_DELAY=5000
```

## Rate Limiting

- **Limit**: 10 audio uploads per minute per user
- **Window**: 60 seconds
- **Response**: HTTP 429 with `Retry-After` header

## Data Retention

- **Audio Files**: Automatically deleted after 24 hours
- **Database Records**: Transcriptions are stored permanently
- **Cleanup**: Scheduled job runs every hour to remove expired files

## Security Features

### Multi-tenant Isolation

- Audio files are only accessible to users within the same tenant
- Session validation ensures users can only upload to their own sessions
- Database queries are filtered by tenant ID

### File Validation

- MIME type verification against whitelist
- File size enforcement (25MB maximum)
- Path traversal prevention

### Access Control

- JWT authentication required for all endpoints
- User ownership verification for file access
- Tenant ownership guards enforced

## Performance Considerations

### File Storage

- Temporary storage only (deleted after 24 hours)
- No long-term audio persistence for privacy
- Efficient file system operations

### API Performance

- Synchronous transcription (response includes transcription)
- Timeout protection (30 seconds)
- Retry logic for transient failures
- Graceful degradation if Whisper API unavailable

### Database Optimization

- Indexes on session, user, and expiration fields
- Efficient cleanup queries
- Transaction-based operations

## Integration Examples

### JavaScript/Fetch Example

```javascript
const uploadAudio = async (audioFile, sessionId, language = 'auto') => {
  const formData = new FormData();
  formData.append('audio', audioFile);
  formData.append('sessionId', sessionId);
  formData.append('language', language);

  const response = await fetch('/api/chat/upload-audio', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${jwtToken}`,
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.statusText}`);
  }

  return response.json();
};

// Usage
const audioFile = fileInput.files[0];
const result = await uploadAudio(audioFile, 'session-uuid', 'en');
console.log('Transcription:', result.transcription);
```

### cURL Example

```bash
curl -X POST \
  http://localhost:3001/api/chat/upload-audio \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN' \
  -H 'Content-Type: multipart/form-data' \
  -F 'audio=@recording.wav' \
  -F 'sessionId=your-session-uuid' \
  -F 'language=auto'
```

## Testing

### Unit Tests

- AudioService validation and processing logic
- WhisperClient API integration and error handling
- Configuration loading and validation

### Integration Tests

- End-to-end audio upload workflow
- Authentication and authorization
- Rate limiting enforcement
- File cleanup processes

### Manual Testing

1. **Upload Valid Audio**: Test with supported formats
2. **Upload Invalid Files**: Test file validation
3. **Rate Limiting**: Test with multiple rapid requests
4. **Cross-tenant Access**: Test security isolation
5. **Large Files**: Test size limits
6. **Timeout Handling**: Test API timeout scenarios

## Troubleshooting

### Common Issues

1. **File Upload Fails**
   - Check file format and size
   - Verify authentication token
   - Ensure session ID is valid

2. **Transcription Errors**
   - Check OpenAI API key configuration
   - Verify internet connectivity
   - Check API rate limits

3. **Permission Errors**
   - Verify user owns the session
   - Check tenant isolation
   - Ensure valid JWT token

4. **Cleanup Issues**
   - Check temp directory permissions
   - Verify scheduled jobs are running
   - Monitor disk space

### Debug Logging

Enable debug logging by setting log level:

```bash
LOG_LEVEL=debug npm run start:dev
```

Key log messages to monitor:
- `Audio file uploaded: {fileId}, {fileSize}B`
- `Transcription started: {fileId}`
- `Transcription completed: {fileId}, confidence: {confidence}`
- `Audio file cleanup: deleted {count} files`

## Future Enhancements

### Potential Improvements

1. **Streaming Transcription**: Real-time transcription as audio is being recorded
2. **Voice Commands**: Support for voice-based commands and actions
3. **Audio Enhancement**: Noise reduction and audio quality improvements
4. **Multi-language Detection**: Enhanced language detection capabilities
5. **Custom Vocabulary**: Support for domain-specific terminology
6. **Audio Analytics**: Usage metrics and insights
7. **Batch Processing**: Process multiple audio files simultaneously
8. **Alternative Providers**: Support for other transcription services

### Scalability Considerations

1. **File Storage**: Move to cloud storage (S3, Google Cloud Storage)
2. **Queue System**: Asynchronous processing with job queues
3. **Caching**: Cache transcriptions for duplicate audio
4. **Load Balancing**: Distribute transcription load across multiple instances
5. **Monitoring**: Enhanced metrics and alerting

## Dependencies

- **@nestjs/common**: Core NestJS framework
- **@nestjs/platform-express**: File upload handling
- **@nestjs/throttler**: Rate limiting
- **@nestjs/schedule**: Scheduled jobs for cleanup
- **openai**: OpenAI API client
- **multer**: File upload middleware
- **@prisma/client**: Database ORM

## Related Documentation

- [OpenAI Whisper API Documentation](https://platform.openai.com/docs/guides/speech-to-text)
- [NestJS File Upload Guide](https://docs.nestjs.com/techniques/file-upload)
- [Prisma Schema Reference](https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference)
- [JWT Authentication Guide](https://jwt.io/introduction/)
- [Rate Limiting Best Practices](https://docs.nestjs.com/security/rate-limiting)