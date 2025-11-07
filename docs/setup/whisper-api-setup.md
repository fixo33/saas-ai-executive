# Whisper API Setup Guide

## Overview

This guide walks you through setting up OpenAI's Whisper API for audio transcription in your SaaS application. Whisper provides state-of-the-art speech recognition capabilities with support for multiple languages.

## Prerequisites

1. **OpenAI Account**: You need an active OpenAI account with API access
2. **API Key**: Valid OpenAI API key with access to the Whisper API
3. **Node.js**: Version 18+ for running the application
4. **PostgreSQL**: Database with pgvector extension installed
5. **Sufficient Quota**: Ensure your OpenAI account has sufficient API quota

## Step 1: Get OpenAI API Key

1. **Sign Up/Log In** to [OpenAI Platform](https://platform.openai.com/)
2. Navigate to **API Keys** section
3. Click **"Create new secret key"**
4. Give your key a descriptive name (e.g., "SaaS App Production")
5. Copy the generated key immediately (it won't be shown again)

### Security Note

- Never commit API keys to version control
- Use environment variables or secure key management
- Rotate keys regularly for security
- Monitor API usage for unusual activity

## Step 2: Configure Environment Variables

Add the following environment variables to your `.env` file:

```bash
# OpenAI API Configuration
OPENAI_API_KEY=sk-proj-your-openai-api-key-here
WHISPER_API_KEY=sk-proj-your-openai-api-key-here

# Whisper API Configuration
WHISPER_TIMEOUT=30000
WHISPER_LANGUAGE_DEFAULT=auto
WHISPER_RETRY_ATTEMPTS=3
WHISPER_RETRY_DELAY=5000

# Audio Processing Configuration
AUDIO_TEMP_DIR=./temp/audio
AUDIO_CLEANUP_HOURS=24

# Rate Limiting
AUDIO_RATE_LIMIT_REQUESTS=10
AUDIO_RATE_LIMIT_WINDOW=60000
```

### Environment Variable Details

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENAI_API_KEY` | Yes | - | Your OpenAI API key (used for embeddings) |
| `WHISPER_API_KEY` | Optional | `OPENAI_API_KEY` | Specific key for Whisper API |
| `WHISPER_TIMEOUT` | No | 30000 | Request timeout in milliseconds |
| `WHISPER_LANGUAGE_DEFAULT` | No | auto | Default language for transcription |
| `WHISPER_RETRY_ATTEMPTS` | No | 3 | Number of retry attempts for failed requests |
| `WHISPER_RETRY_DELAY` | No | 5000 | Delay between retries in milliseconds |

## Step 3: Install Dependencies

Ensure you have the required dependencies installed:

```bash
npm install openai
npm install @nestjs/throttler @nestjs/schedule
npm install multer
```

## Step 4: Database Setup

The audio feature requires database migrations to be applied:

```bash
# Apply database migrations
npx prisma migrate deploy

# Or generate and apply new migrations
npx prisma migrate dev --name add_audio_support
```

### Database Schema

The following tables are added/modified:

- **audio_files**: Stores audio file metadata and transcriptions
- **chat_messages**: Updated with audio support fields

## Step 5: Test the Configuration

### 1. Health Check

Test the Whisper API connectivity:

```bash
curl -X GET http://localhost:3001/api/health/whisper
```

Expected response:
```json
{
  "status": "healthy",
  "whisper_api_available": true
}
```

### 2. Simple Audio Upload Test

Create a test script to verify the setup:

```javascript
// test-whisper.js
const fs = require('fs');
const FormData = require('form-data');
const fetch = require('node-fetch');

async function testWhisperAPI() {
  try {
    // Create a simple test audio file (you should use a real audio file)
    const audioBuffer = fs.readFileSync('test-audio.wav');

    const form = new FormData();
    form.append('audio', audioBuffer, 'test-audio.wav');
    form.append('sessionId', 'test-session-id');
    form.append('language', 'en');

    const response = await fetch('http://localhost:3001/api/chat/upload-audio', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer YOUR_JWT_TOKEN',
        ...form.getHeaders(),
      },
      body: form,
    });

    const result = await response.json();
    console.log('Transcription result:', result);
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testWhisperAPI();
```

## Step 6: Production Configuration

### Security Considerations

1. **API Key Management**
   ```bash
   # Use a secure secrets management system
   # AWS Secrets Manager, Google Secret Manager, etc.
   ```

2. **Rate Limiting**
   ```bash
   # Configure appropriate rate limits
   AUDIO_RATE_LIMIT_REQUESTS=10
   AUDIO_RATE_LIMIT_WINDOW=60000
   ```

3. **File Storage**
   ```bash
   # Ensure secure temp directory
   AUDIO_TEMP_DIR=/var/tmp/app/audio
   # Set appropriate permissions
   chmod 700 /var/tmp/app/audio
   ```

### Performance Optimization

1. **Timeout Configuration**
   ```bash
   # Adjust based on your audio length requirements
   WHISPER_TIMEOUT=60000  # 60 seconds for longer audio
   ```

2. **Retry Strategy**
   ```bash
   # Configure retries for reliability
   WHISPER_RETRY_ATTEMPTS=3
   WHISPER_RETRY_DELAY=2000  # 2 seconds
   ```

3. **Cleanup Configuration**
   ```bash
   # Set appropriate cleanup interval
   AUDIO_CLEANUP_HOURS=12  # More frequent cleanup
   ```

## Step 7: Monitoring and Logging

### Enable Debug Logging

```bash
# Set log level for detailed troubleshooting
LOG_LEVEL=debug npm run start:prod
```

### Key Metrics to Monitor

1. **API Usage**: Track Whisper API calls and costs
2. **Error Rates**: Monitor transcription failures
3. **Response Times**: Track API response latency
4. **Storage Usage**: Monitor temporary file storage
5. **Rate Limiting**: Track throttled requests

### Log Analysis

Watch for these log patterns:

```bash
# Successful transcriptions
"Transcription completed: {fileId}, confidence: {confidence}"

# API errors
"Whisper API error: {error}, retry in 5s"

# File cleanup
"Audio file cleanup: deleted {count} files"
```

## Cost Estimation

### Whisper API Pricing (as of 2024)

- **Whisper API**: $0.006 / minute (rounded to the nearest second)
- **Example Costs**:
  - 1-minute audio: $0.006
  - 5-minute audio: $0.03
  - 1000 minutes/month: $6.00

### Budget Planning

1. **Estimate Usage**: Calculate expected minutes per user
2. **Set Alerts**: Configure OpenAI usage alerts
3. **Monitor Daily**: Track usage patterns
4. **Plan Scaling**: Budget for growth

### Cost Optimization

1. **Audio Compression**: Use efficient audio formats
2. **Length Limits**: Implement reasonable maximum durations
3. **Caching**: Cache transcriptions for duplicate audio
4. **User Limits**: Set per-user usage quotas

## Troubleshooting

### Common Issues

#### 1. API Key Issues

**Error**: `Invalid API key`

**Solution**:
- Verify API key is correct and active
- Check OpenAI account billing status
- Ensure key has Whisper API permissions

#### 2. Network Issues

**Error**: `ECONNREFUSED` or timeout errors

**Solution**:
- Check internet connectivity
- Verify firewall settings
- Test OpenAI API directly:
  ```bash
  curl -X POST https://api.openai.com/v1/audio/transcriptions \
    -H "Authorization: Bearer $OPENAI_API_KEY" \
    -H "Content-Type: multipart/form-data" \
    -F file="@test.wav" \
    -F model="whisper-1"
  ```

#### 3. File Format Issues

**Error**: `Unsupported file format`

**Solution**:
- Verify audio file format (MP3, WAV, OGG, WEBM)
- Check file integrity
- Ensure file is not corrupted

#### 4. Rate Limiting

**Error**: `Rate limit exceeded`

**Solution**:
- Check current rate limit settings
- Monitor usage patterns
- Consider upgrading to higher tier plan

#### 5. Database Issues

**Error**: `Database connection failed`

**Solution**:
- Verify database connection
- Check migration status
- Ensure database has sufficient storage

### Debug Commands

```bash
# Check API connectivity
curl -H "Authorization: Bearer $OPENAI_API_KEY" \
     https://api.openai.com/v1/models/whisper-1

# Test database connection
npx prisma db pull

# Check application logs
docker logs your-app-container

# Monitor file system usage
df -h
ls -la ./temp/audio
```

## Advanced Configuration

### Custom Language Support

Configure supported languages:

```typescript
// In audio.config.ts
export const SUPPORTED_LANGUAGES = [
  'auto', 'en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'ru', 'ja', 'zh', 'ko'
];
```

### Custom Prompts

While Whisper doesn't support custom prompts for basic transcription, you can enhance post-processing:

```typescript
// In whisper.client.ts
const enhanceTranscription = (text: string, context?: string) => {
  // Apply context-aware enhancements
  return enhancedText;
};
```

### Batch Processing

For high-volume scenarios, consider implementing batch processing:

```typescript
// Create a queue for processing multiple audio files
const audioQueue = new Queue('audio-transcription', {
  redis: { host: 'localhost', port: 6379 },
});
```

## Testing

### Unit Tests

Run comprehensive unit tests:

```bash
npm run test -- --testPathPattern=audio
```

### Integration Tests

Test end-to-end functionality:

```bash
npm run test:e2e -- --testPathPattern=audio
```

### Load Testing

Test performance under load:

```bash
# Use artillery or similar tool
artillery run load-test.yml
```

## Maintenance

### Regular Tasks

1. **Monitor Usage**: Check OpenAI dashboard regularly
2. **Rotate Keys**: Update API keys periodically
3. **Clean Storage**: Ensure temp directory cleanup works
4. **Update Dependencies**: Keep packages up to date
5. **Review Logs**: Check for unusual patterns

### Backup and Recovery

1. **Database Backups**: Regular database backups
2. **Configuration Backup**: Save environment configurations
3. **Disaster Recovery**: Plan for service outages

## Support Resources

- [OpenAI API Documentation](https://platform.openai.com/docs/api-reference/audio)
- [Whisper Model Card](https://github.com/openai/whisper)
- [NestJS Documentation](https://docs.nestjs.com/)
- [Community Forums](https://community.openai.com/)
- [Status Page](https://status.openai.com/)

## Changelog

### Version 1.0.0
- Initial Whisper API integration
- Support for MP3, WAV, OGG, WEBM formats
- Automatic language detection
- Multi-tenant support
- Rate limiting and security features

### Future Updates
- Streaming transcription support
- Custom vocabulary training
- Enhanced language support
- Performance optimizations