import { IsUUID, IsString, IsNotEmpty, IsIn, MinLength, MaxLength } from 'class-validator';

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
  @IsIn(['es', 'en'])
  language: 'es' | 'en';
}