import { IsString, IsOptional, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';

export type SubscriptionStatus = 'trial' | 'active' | 'inactive';

export class UserResponseDto {
  @IsUUID()
  id: string;

  @IsString()
  email: string;

  @IsString()
  name: string;

  @IsUUID()
  tenant_id: string;

  @IsString()
  subscription_status: SubscriptionStatus;

  @IsOptional()
  subscription_expires_at: Date | null;

  @IsString()
  language_preference: 'es' | 'en';

  @Type(() => Date)
  created_at: Date;

  @Type(() => Date)
  updated_at: Date;
}

export class AdminActionResponseDto {
  user: UserResponseDto;

  @IsString()
  message: string;
}
