import { handleSessionExpired, isSessionExpired } from './session-handler';

describe('session-handler', () => {
  beforeEach(() => {
    // Clear localStorage and cookies before each test
    localStorage.clear();
    document.cookie.split(';').forEach((c) => {
      const eqPos = c.indexOf('=');
      const name = eqPos > -1 ? c.substring(0, eqPos).trim() : c.trim();
      if (name) {
        document.cookie = `${name}=; path=/; max-age=0`;
      }
    });

    // Clear event listeners
    jest.clearAllMocks();
  });

  describe('isSessionExpired', () => {
    it('should return true for 401 status code', () => {
      expect(isSessionExpired(401)).toBe(true);
    });

    it('should return false for other status codes', () => {
      expect(isSessionExpired(200)).toBe(false);
      expect(isSessionExpired(400)).toBe(false);
      expect(isSessionExpired(403)).toBe(false);
      expect(isSessionExpired(500)).toBe(false);
    });
  });

  describe('handleSessionExpired', () => {
    beforeEach(() => {
      // Set up initial state
      localStorage.setItem('auth_token', 'test_token_123');
      localStorage.setItem('user', JSON.stringify({ id: 1, email: 'test@example.com' }));
      document.cookie = 'auth_token=test_token_123; path=/';
    });

    it('should clear localStorage auth data', () => {
      handleSessionExpired();

      expect(localStorage.getItem('auth_token')).toBeNull();
      expect(localStorage.getItem('user')).toBeNull();
    });

    it('should clear auth cookie', () => {
      handleSessionExpired();

      const cookies = document.cookie.split(';');
      const authCookie = cookies.find((c) => c.includes('auth_token'));

      // Cookie should be cleared (set to empty with max-age=0)
      expect(authCookie).toBeUndefined();
    });

    it('should dispatch logout event', () => {
      const logoutSpy = jest.fn();
      window.addEventListener('logout', logoutSpy);

      handleSessionExpired();

      expect(logoutSpy).toHaveBeenCalledTimes(1);

      window.removeEventListener('logout', logoutSpy);
    });

    it('should dispatch sessionExpired event', () => {
      const sessionExpiredSpy = jest.fn();
      window.addEventListener('sessionExpired', sessionExpiredSpy);

      handleSessionExpired();

      expect(sessionExpiredSpy).toHaveBeenCalledTimes(1);

      window.removeEventListener('sessionExpired', sessionExpiredSpy);
    });

    it('should dispatch both events in correct order', () => {
      const callOrder: string[] = [];

      window.addEventListener('logout', () => callOrder.push('logout'));
      window.addEventListener('sessionExpired', () => callOrder.push('sessionExpired'));

      handleSessionExpired();

      expect(callOrder).toEqual(['logout', 'sessionExpired']);

      window.removeEventListener('logout', () => {});
      window.removeEventListener('sessionExpired', () => {});
    });

    it('should handle case when window is undefined (SSR)', () => {
      const originalWindow = global.window;
      // @ts-ignore
      delete global.window;

      // Should not throw
      expect(() => handleSessionExpired()).not.toThrow();

      global.window = originalWindow;
    });
  });
});
