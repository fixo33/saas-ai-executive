import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class UpdateSessionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;
}
