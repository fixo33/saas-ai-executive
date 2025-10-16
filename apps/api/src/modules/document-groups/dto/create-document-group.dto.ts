import {
  IsNotEmpty,
  IsOptional,
  IsHexColor,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateDocumentGroupDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre del grupo es requerido' })
  @MaxLength(100, { message: 'El nombre no puede exceder 100 caracteres' })
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsOptional()
  @IsHexColor({
    message: 'El color debe estar en formato hexadecimal (ej: #3B82F6)',
  })
  color?: string;

  @IsString()
  @IsOptional()
  @MaxLength(50, { message: 'El icono no puede exceder 50 caracteres' })
  icon?: string;
}
