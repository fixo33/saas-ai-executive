import { IsEmail, IsUUID, IsOptional } from 'class-validator';

export class CreateCheckoutDto {
  @IsEmail()
  @IsOptional()
  email?: string;

  @IsUUID()
  @IsOptional()
  userId?: string;

  @IsUUID()
  @IsOptional()
  tenantId?: string;
}
