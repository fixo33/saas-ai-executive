import { apiClient } from './api-client';

export interface ProfileResponse {
  id: string;
  email: string;
  name: string;
  tenant_id: string;
  company_name: string;
  subscription_status: 'trial' | 'active' | 'inactive';
  subscription_expires_at: Date | null;
  language_preference: 'es' | 'en';
  created_at: Date;
}

export interface UpdateProfileRequest {
  name: string;
}

export async function getProfile(): Promise<ProfileResponse> {
  return apiClient<ProfileResponse>('/user/profile', {
    method: 'GET',
  });
}

export async function updateProfile(name: string): Promise<ProfileResponse> {
  return apiClient<ProfileResponse>('/user/profile', {
    method: 'PUT',
    body: JSON.stringify({ name }),
  });
}
