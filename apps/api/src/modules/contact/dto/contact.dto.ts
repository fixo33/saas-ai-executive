import {
  IsEmail,
  IsNotEmpty,
  IsString,
  IsIn,
  IsOptional,
  MinLength,
  MaxLength,
} from 'class-validator';

export class ContactDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2, { message: 'Name must be at least 2 characters' })
  @MaxLength(100, { message: 'Name must be less than 100 characters' })
  name: string;

  @IsEmail({}, { message: 'Invalid email address' })
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  @IsIn(
    [
      'Upgrade to Premium',
      'Technical Support',
      'General Inquiry',
      'Trial Extension Request',
    ],
    { message: 'Please select a valid subject' },
  )
  subject: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'Message must be at least 10 characters' })
  @MaxLength(2000, { message: 'Message must be less than 2000 characters' })
  message: string;

  @IsString()
  @IsOptional()
  tenant_id?: string;
}
