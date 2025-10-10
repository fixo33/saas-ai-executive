/**
 * Hook for JWT token management
 */

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  // Check localStorage first
  const token = localStorage.getItem('auth_token');
  if (token) {
    return token;
  }

  // Fallback to cookies
  const getCookie = (name: string): string | null => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) {
      return parts.pop()?.split(';').shift() || null;
    }
    return null;
  };

  return getCookie('auth_token');
}

export function useAuth() {
  const token = getAuthToken();

  return {
    token,
    isAuthenticated: !!token,
  };
}