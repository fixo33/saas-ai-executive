import { apiClient } from './api-client';

export interface ProfileResponse {
  id: string;
  email: string;
  name: string;
  tenant_id: string;
  company_name: string;
  subscription_status: 'trial' | 'active' | 'inactive';
  subscription_expires_at: Date | null;
  stripe_customer_id: string | null;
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
  // Add CSRF token if available
  const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');

  const response = await apiClient<ProfileResponse>('/user/profile', {
    method: 'PUT',
    body: JSON.stringify({ name }),
    headers: csrfToken ? {
      'X-CSRF-Token': csrfToken,
    } : undefined,
  });

  // Validate that the returned profile belongs to the authenticated user
  // This is a client-side validation - server should enforce this too
  const storedUserId = localStorage.getItem('user_id');
  if (storedUserId && response.id !== storedUserId) {
    console.error('Profile validation failed: User ID mismatch', {
      expected: storedUserId,
      received: response.id,
      timestamp: new Date().toISOString()
    });
    throw new Error('Profile validation failed. Please log out and log back in.');
  }

  return response;
}
