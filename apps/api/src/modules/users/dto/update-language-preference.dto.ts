import { IsNotEmpty, IsString, IsIn } from 'class-validator';

export class UpdateLanguagePreferenceDto {
  @IsString()
  @IsNotEmpty({ message: 'Language is required' })
  @IsIn(['es', 'en'], { message: 'Language must be either "es" or "en"' })
  language: 'es' | 'en';
}
