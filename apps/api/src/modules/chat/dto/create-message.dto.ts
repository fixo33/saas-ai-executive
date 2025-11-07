import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
  IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CitationDto {
  @IsString()
  @IsNotEmpty()
  document_id: string;

  @IsString()
  @IsNotEmpty()
  document_name: string;

  @IsString()
  @IsNotEmpty()
  chunk_content: string;

  @IsNotEmpty()
  @Type(() => Number)
  relevance_score: number;
}

export class CreateMessageDto {
  @IsString()
  @IsNotEmpty()
  session_id: string;

  @IsEnum(['user', 'assistant', 'system'])
  role: 'user' | 'assistant' | 'system';

  @IsString()
  @IsNotEmpty()
  content: string;

  @IsOptional()
  @IsEnum(['text', 'audio'])
  input_type?: 'text' | 'audio' = 'text';

  @IsOptional()
  @IsUUID()
  audio_file_id?: string;

  @IsOptional()
  @IsNumber()
  confidence?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CitationDto)
  citations?: CitationDto[];
}
