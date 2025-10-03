import { apiClient } from './api-client';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  company_name: string;
}

export interface UserResponse {
  id: string;
  email: string;
  name: string;
  tenant_id: string;
  subscription_status: 'trial' | 'active' | 'inactive';
  subscription_expires_at: Date | null;
  language_preference: 'es' | 'en';
  created_at: Date;
}

export interface AuthResponse {
  user: UserResponse;
  access_token: string;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  return apiClient<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function register(data: RegisterRequest): Promise<AuthResponse> {
  return apiClient<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
