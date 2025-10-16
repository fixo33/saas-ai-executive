import {
  IsUUID,
  IsString,
  IsNotEmpty,
  IsOptional,
  IsIn,
  MinLength,
  MaxLength,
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

  @IsString()
  @IsOptional()
  @IsIn(['es', 'en'])
  language?: 'es' | 'en'; // User's preferred language for AI responses (defaults to 'es')
}
