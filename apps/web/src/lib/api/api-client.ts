import { env } from '../env';

const API_BASE_URL = env.apiUrl;

export async function apiClient<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  let token = null;

  if (typeof window !== 'undefined') {
    // Check localStorage first
    token = localStorage.getItem('auth_token');

    // Fallback to cookies if localStorage is empty
    if (!token) {
      const getCookie = (name: string): string | null => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) {
          return parts.pop()?.split(';').shift() || null;
        }
        return null;
      };
      token = getCookie('auth_token');
    }
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: { message: 'API request failed' } }));
    const errorMessage = error.error?.message || error.message || 'API request failed';

    // Include status code in error message for better handling
    throw new Error(`${response.status}: ${errorMessage}`);
  }

  return response.json();
}
