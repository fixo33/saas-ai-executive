export class UserResponseDto {
  id: string;
  tenantId: string;
  email: string;
  name: string;
  subscriptionStatus: string;
  subscriptionExpiresAt: Date | null;
  languagePreference: string;
  createdAt: Date;
  updatedAt: Date;
}

export class RegisterResponseDto {
  user: UserResponseDto;
  access_token: string;
}
