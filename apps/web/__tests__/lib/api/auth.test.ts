import { login, register } from '@/lib/api/auth';
import type { AuthResponse } from '@/lib/api/auth';

// Mock fetch globally
global.fetch = jest.fn();

describe('Auth API', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should return AuthResponse on success', async () => {
      const mockResponse: AuthResponse = {
        user: {
          id: '123',
          email: 'test@example.com',
          name: 'Test User',
          tenant_id: 'tenant-123',
          subscription_status: 'trial',
          subscription_expires_at: null,
          language_preference: 'es',
          created_at: new Date('2025-01-01'),
        },
        access_token: 'token123',
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await login('test@example.com', 'password123');

      expect(result.access_token).toBe('token123');
      expect(result.user.email).toBe('test@example.com');
      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:3001/v1/auth/login',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
          body: JSON.stringify({ email: 'test@example.com', password: 'password123' }),
        })
      );
    });

    it('should throw error on 401 Unauthorized', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: { message: 'Invalid credentials' } }),
      });

      await expect(login('test@example.com', 'wrongpassword')).rejects.toThrow('Invalid credentials');
    });

    it('should throw error on 400 Bad Request', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: { message: 'Email is required' } }),
      });

      await expect(login('', 'password123')).rejects.toThrow('Email is required');
    });

    it('should handle network errors gracefully', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => {
          throw new Error('Network error');
        },
      });

      await expect(login('test@example.com', 'password123')).rejects.toThrow('API request failed');
    });
  });

  describe('register', () => {
    it('should return AuthResponse on success', async () => {
      const mockResponse: AuthResponse = {
        user: {
          id: '456',
          email: 'newuser@example.com',
          name: 'New User',
          tenant_id: 'tenant-456',
          subscription_status: 'trial',
          subscription_expires_at: null,
          language_preference: 'es',
          created_at: new Date('2025-01-02'),
        },
        access_token: 'token456',
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await register({
        email: 'newuser@example.com',
        password: 'password123',
        name: 'New User',
        company_name: 'Test Company',
      });

      expect(result.access_token).toBe('token456');
      expect(result.user.email).toBe('newuser@example.com');
      expect(fetch).toHaveBeenCalledWith(
        'http://localhost:3001/v1/auth/register',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
          }),
          body: expect.stringContaining('newuser@example.com'),
        })
      );
    });

    it('should throw error on 400 Bad Request with validation errors', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: { message: 'Password must be at least 8 characters' },
        }),
      });

      await expect(
        register({
          email: 'test@example.com',
          password: 'short',
          name: 'Test User',
          company_name: 'Test Company',
        })
      ).rejects.toThrow('Password must be at least 8 characters');
    });

    it('should throw error for duplicate email', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: { message: 'Email already exists' },
        }),
      });

      await expect(
        register({
          email: 'existing@example.com',
          password: 'password123',
          name: 'Test User',
          company_name: 'Test Company',
        })
      ).rejects.toThrow('Email already exists');
    });
  });
});
