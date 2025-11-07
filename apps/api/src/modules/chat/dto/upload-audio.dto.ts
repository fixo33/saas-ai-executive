import { IsString, IsUUID, IsOptional, IsIn } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UploadAudioDto {
  @ApiProperty({
    description: 'Chat session ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  @IsUUID()
  sessionId: string;

  @ApiPropertyOptional({
    description: 'Language for transcription (auto-detect if not specified)',
    example: 'es',
    enum: ['auto', 'es', 'en', 'fr', 'de', 'it', 'pt', 'nl', 'ru', 'ja', 'zh', 'ko'],
  })
  @IsOptional()
  @IsString()
  @IsIn(['auto', 'es', 'en', 'fr', 'de', 'it', 'pt', 'nl', 'ru', 'ja', 'zh', 'ko'])
  language?: string = 'auto';
}

export class AudioUploadResponseDto {
  @ApiProperty({
    description: 'Audio file ID',
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  fileId: string;

  @ApiProperty({
    description: 'Upload status',
    example: 'pending',
    enum: ['pending', 'processing', 'completed', 'failed'],
  })
  status: string;

  @ApiProperty({
    description: 'Original filename',
    example: 'recording.wav',
  })
  fileName: string;

  @ApiProperty({
    description: 'File size in bytes',
    example: 1024000,
  })
  fileSize: number;

  @ApiProperty({
    description: 'MIME type',
    example: 'audio/wav',
  })
  mimeType: string;

  @ApiProperty({
    description: 'Status message',
    example: 'Audio uploaded, processing transcription...',
  })
  message: string;

  @ApiPropertyOptional({
    description: 'Transcription text (available when status is completed)',
    example: 'Hello, this is a test transcription.',
  })
  transcription?: string;

  @ApiPropertyOptional({
    description: 'Transcription confidence score (0-1)',
    example: 0.95,
  })
  confidence?: number;

  @ApiPropertyOptional({
    description: 'Detected or specified language',
    example: 'es',
  })
  language?: string;

  @ApiPropertyOptional({
    description: 'Audio duration in seconds',
    example: 5.3,
  })
  duration?: number;

  @ApiPropertyOptional({
    description: 'Error message (available when status is failed)',
    example: 'Audio file is corrupted',
  })
  errorMessage?: string;
}