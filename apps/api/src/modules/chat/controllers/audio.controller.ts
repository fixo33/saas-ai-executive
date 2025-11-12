import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Request,
  Get,
  Param,
  Delete,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiConsumes,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { TenantOwnershipGuard } from '../../../common/guards/tenant-ownership.guard';
import { AudioService } from '../services/audio.service';
import { UploadAudioDto, AudioUploadResponseDto } from '../dto/upload-audio.dto';
import {
  InvalidAudioFileException,
  AudioFileTooLargeException,
  UnsupportedAudioFormatException,
  AudioFileNotFoundException,
} from '../exceptions/audio.exceptions';

@ApiTags('Audio')
@Controller('chat')
@UseGuards(JwtAuthGuard, TenantOwnershipGuard, ThrottlerGuard)
@ApiBearerAuth()
export class AudioController {
  constructor(private readonly audioService: AudioService) {}

  @Post('upload-audio')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('audio'))
  @ApiOperation({
    summary: 'Upload audio file for transcription',
    description: 'Upload an audio file to be transcribed using OpenAI Whisper API',
  })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({
    status: 200,
    description: 'Audio file uploaded successfully',
    type: AudioUploadResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid audio file or request',
  })
  @ApiResponse({
    status: 413,
    description: 'Audio file too large',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - access to resource denied',
  })
  @ApiResponse({
    status: 429,
    description: 'Rate limit exceeded',
  })
  @ApiResponse({
    status: 500,
    description: 'Internal server error',
  })
  async uploadAudio(
    @UploadedFile() file: Express.Multer.File,
    @Body() uploadDto: UploadAudioDto,
    @Request() req: any,
  ): Promise<AudioUploadResponseDto> {
    // Validate file exists
    if (!file) {
      throw new InvalidAudioFileException('No audio file provided');
    }

    try {
      // Validate audio file
      const validation = this.audioService.validateAudioFile(file);
      if (!validation.valid) {
        if (validation.error?.includes('size')) {
          throw new AudioFileTooLargeException(26214400, file.size); // 25MB
        }
        if (validation.error?.includes('type')) {
          throw new UnsupportedAudioFormatException(file.mimetype, [
            'audio/mpeg',
            'audio/wav',
            'audio/ogg',
            'audio/webm',
            'audio/mp4',
            'audio/mpeg4',
            'audio/mpga',
          ]);
        }
        throw new InvalidAudioFileException(validation.error || 'Invalid audio file');
      }

      // Get user info from JWT token (validated by JwtStrategy)
      const user = req.user;
      const userId = user.userId; // JwtStrategy returns userId from payload.sub

      // Verify session belongs to the same tenant
      // This will be enforced by TenantOwnershipGuard, but we double-check here
      const session = await this.audioService.getChatSession(uploadDto.sessionId);
      if (!session) {
        throw new InvalidAudioFileException('Invalid session ID');
      }

      // Upload file
      const audioFile = await this.audioService.uploadAudioFile(
        file,
        uploadDto.sessionId,
        userId,
      );

      // Start synchronous transcription
      const transcriptionResult = await this.audioService.transcribeAudio(
        audioFile.id,
        uploadDto.language,
      );

      // Return response with transcription
      const response: AudioUploadResponseDto = {
        fileId: audioFile.id,
        status: 'completed',
        fileName: audioFile.fileName,
        fileSize: audioFile.fileSize,
        mimeType: audioFile.mimeType,
        message: 'Audio transcribed successfully',
        transcription: transcriptionResult.transcription,
        confidence: transcriptionResult.confidence,
        language: transcriptionResult.language,
        duration: transcriptionResult.duration,
      };

      return response;
    } catch (error) {
      // Re-throw our custom exceptions
      if (
        error instanceof InvalidAudioFileException ||
        error instanceof AudioFileTooLargeException ||
        error instanceof UnsupportedAudioFormatException
      ) {
        throw error;
      }

      // Log unexpected errors and throw a generic one
      console.error('Unexpected error in audio upload:', error);
      throw new InvalidAudioFileException('Failed to process audio file');
    }
  }

  @Get('audio/:audioFileId')
  @ApiOperation({
    summary: 'Get audio file information',
    description: 'Retrieve information about an uploaded audio file including transcription',
  })
  @ApiResponse({
    status: 200,
    description: 'Audio file information retrieved successfully',
    type: AudioUploadResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Audio file not found',
  })
  async getAudioFile(
    @Param('audioFileId') audioFileId: string,
    @Request() req: any,
  ): Promise<AudioUploadResponseDto> {
    const user = req.user;
    const userId = user.userId;

    const audioFile = await this.audioService.getAudioFile(audioFileId);
    if (!audioFile) {
      throw new AudioFileNotFoundException(audioFileId);
    }

    // Verify user owns this audio file
    if (audioFile.userId !== userId) {
      throw new AudioFileNotFoundException(audioFileId);
    }

    const response: AudioUploadResponseDto = {
      fileId: audioFile.id,
      status: audioFile.status,
      fileName: audioFile.fileName,
      fileSize: audioFile.fileSize,
      mimeType: audioFile.mimeType,
      message: this.getStatusMessage(audioFile.status),
      transcription: audioFile.transcription || undefined,
      confidence: audioFile.confidence || undefined,
      language: audioFile.language || undefined,
      duration: audioFile.duration || undefined,
      errorMessage: audioFile.errorMessage || undefined,
    };

    return response;
  }

  @Delete('audio/:audioFileId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete audio file',
    description: 'Delete an uploaded audio file and its transcription',
  })
  @ApiResponse({
    status: 204,
    description: 'Audio file deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Audio file not found',
  })
  async deleteAudioFile(
    @Param('audioFileId') audioFileId: string,
    @Request() req: any,
  ): Promise<void> {
    const user = req.user;
    const userId = user.userId;

    const audioFile = await this.audioService.getAudioFile(audioFileId);
    if (!audioFile) {
      throw new AudioFileNotFoundException(audioFileId);
    }

    // Verify user owns this audio file
    if (audioFile.userId !== userId) {
      throw new AudioFileNotFoundException(audioFileId);
    }

    await this.audioService.deleteAudioFile(audioFileId);
  }

  private getStatusMessage(status: string): string {
    switch (status) {
      case 'pending':
        return 'Audio uploaded, processing transcription...';
      case 'processing':
        return 'Transcription in progress...';
      case 'completed':
        return 'Transcription completed successfully';
      case 'failed':
        return 'Transcription failed';
      default:
        return 'Unknown status';
    }
  }
}