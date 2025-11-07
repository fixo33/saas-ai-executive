import {
  IsArray,
  IsUUID,
  IsString,
  IsNotEmpty,
  IsOptional,
  IsIn,
  MinLength,
  MaxLength,
  IsEnum,
  IsNumber,
} from 'class-validator';

export class StreamChatDto {
  @IsUUID()
  @IsNotEmpty()
  session_id: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(2000)
  content: string;

  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  group_ids?: string[]; // 🆕 Epic 7: Selected document groups for RAG

  @IsString()
  @IsOptional()
  @IsIn(['es', 'en'])
  language?: 'es' | 'en'; // User's preferred language for AI responses (defaults to 'es')

  @IsOptional()
  @IsEnum(['text', 'audio'])
  input_type?: 'text' | 'audio' = 'text'; // Input type for this message

  @IsOptional()
  @IsUUID()
  audio_file_id?: string; // Reference to audio file if input_type is 'audio'

  @IsOptional()
  @IsNumber()
  confidence?: number; // Transcription confidence score (0-1)
}
