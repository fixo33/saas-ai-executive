/**
 * Session Expiration Handler
 *
 * Handles cleanup and event dispatch when a user's authentication session expires.
 * This module coordinates localStorage/cookie cleanup with context-level logout.
 */

/**
 * Clears all authentication data and dispatches events for session expiration
 * Called when API returns 401 Unauthorized response
 */
export function handleSessionExpired(): void {
  if (typeof window === 'undefined') return;

  // Step 1: Clear localStorage auth data
  localStorage.removeItem('auth_token');
  localStorage.removeItem('user');

  // Step 2: Clear auth cookie
  document.cookie = 'auth_token=; path=/; max-age=0';

  // Step 3: Dispatch custom event for context listeners
  const logoutEvent = new CustomEvent('logout');
  window.dispatchEvent(logoutEvent);

  // Step 4: Dispatch custom event for UI notification (toast)
  const sessionExpiredEvent = new CustomEvent('sessionExpired');
  window.dispatchEvent(sessionExpiredEvent);

  console.warn('[SessionHandler] Session expired - auth data cleared and events dispatched');
}

/**
 * Check if a given status code represents an expired session
 */
export function isSessionExpired(statusCode: number): boolean {
  return statusCode === 401;
}
