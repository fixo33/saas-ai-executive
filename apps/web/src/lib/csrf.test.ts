import {
  getCsrfHeaders,
  requiresCsrfProtection,
  fetchWithCsrf,
  fetchJsonWithCsrf,
} from './csrf'

describe('CSRF Utilities', () => {
  describe('getCsrfHeaders', () => {
    it('should return X-Requested-With header', () => {
      const headers = getCsrfHeaders()
      expect(headers).toEqual({
        'X-Requested-With': 'XMLHttpRequest',
      })
    })

    it('should return an object with string keys and values', () => {
      const headers = getCsrfHeaders()
      expect(typeof headers).toBe('object')
      Object.entries(headers).forEach(([key, value]) => {
        expect(typeof key).toBe('string')
        expect(typeof value).toBe('string')
      })
    })
  })

  describe('requiresCsrfProtection', () => {
    it('should return false for GET method', () => {
      expect(requiresCsrfProtection('GET')).toBe(false)
      expect(requiresCsrfProtection('get')).toBe(false)
    })

    it('should return false for HEAD method', () => {
      expect(requiresCsrfProtection('HEAD')).toBe(false)
      expect(requiresCsrfProtection('head')).toBe(false)
    })

    it('should return false for OPTIONS method', () => {
      expect(requiresCsrfProtection('OPTIONS')).toBe(false)
      expect(requiresCsrfProtection('options')).toBe(false)
    })

    it('should return true for POST method', () => {
      expect(requiresCsrfProtection('POST')).toBe(true)
      expect(requiresCsrfProtection('post')).toBe(true)
    })

    it('should return true for PUT method', () => {
      expect(requiresCsrfProtection('PUT')).toBe(true)
      expect(requiresCsrfProtection('put')).toBe(true)
    })

    it('should return true for PATCH method', () => {
      expect(requiresCsrfProtection('PATCH')).toBe(true)
      expect(requiresCsrfProtection('patch')).toBe(true)
    })

    it('should return true for DELETE method', () => {
      expect(requiresCsrfProtection('DELETE')).toBe(true)
      expect(requiresCsrfProtection('delete')).toBe(true)
    })

    it('should be case-insensitive', () => {
      expect(requiresCsrfProtection('GeT')).toBe(false)
      expect(requiresCsrfProtection('PoSt')).toBe(true)
    })
  })

  describe('fetchWithCsrf', () => {
    beforeEach(() => {
      global.fetch = jest.fn()
    })

    afterEach(() => {
      jest.restoreAllMocks()
    })

    it('should include CSRF headers for POST requests', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      })

      await fetchWithCsrf('/api/test', {
        method: 'POST',
        body: JSON.stringify({ data: 'test' }),
      })

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          method: 'POST',
          headers: expect.any(Headers),
        }),
      )

      const callArgs = (global.fetch as jest.Mock).mock.calls[0][1]
      const headers = callArgs.headers as Headers
      expect(headers.get('X-Requested-With')).toBe('XMLHttpRequest')
      expect(headers.get('Content-Type')).toBe('application/json')
    })

    it('should include CSRF headers for PATCH requests', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      })

      await fetchWithCsrf('/api/test', {
        method: 'PATCH',
        body: JSON.stringify({ data: 'test' }),
      })

      const callArgs = (global.fetch as jest.Mock).mock.calls[0][1]
      const headers = callArgs.headers as Headers
      expect(headers.get('X-Requested-With')).toBe('XMLHttpRequest')
    })

    it('should include CSRF headers for DELETE requests', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 204,
      })

      await fetchWithCsrf('/api/test', {
        method: 'DELETE',
      })

      const callArgs = (global.fetch as jest.Mock).mock.calls[0][1]
      const headers = callArgs.headers as Headers
      expect(headers.get('X-Requested-With')).toBe('XMLHttpRequest')
    })

    it('should NOT include CSRF headers for GET requests', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ data: 'test' }),
      })

      await fetchWithCsrf('/api/test', {
        method: 'GET',
      })

      const callArgs = (global.fetch as jest.Mock).mock.calls[0][1]
      const headers = callArgs.headers as Headers
      expect(headers.get('X-Requested-With')).toBeNull()
    })

    it('should NOT include CSRF headers for HEAD requests', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        headers: new Headers(),
      })

      await fetchWithCsrf('/api/test', {
        method: 'HEAD',
      })

      const callArgs = (global.fetch as jest.Mock).mock.calls[0][1]
      const headers = callArgs.headers as Headers
      expect(headers.get('X-Requested-With')).toBeNull()
    })

    it('should preserve existing headers', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      })

      await fetchWithCsrf('/api/test', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer token123',
          'Custom-Header': 'CustomValue',
        },
        body: JSON.stringify({ data: 'test' }),
      })

      const callArgs = (global.fetch as jest.Mock).mock.calls[0][1]
      const headers = callArgs.headers as Headers
      expect(headers.get('Authorization')).toBe('Bearer token123')
      expect(headers.get('Custom-Header')).toBe('CustomValue')
      expect(headers.get('X-Requested-With')).toBe('XMLHttpRequest')
    })

    it('should not override Content-Type if already set', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      })

      await fetchWithCsrf('/api/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'key=value',
      })

      const callArgs = (global.fetch as jest.Mock).mock.calls[0][1]
      const headers = callArgs.headers as Headers
      expect(headers.get('Content-Type')).toBe(
        'application/x-www-form-urlencoded',
      )
    })

    it('should not set Content-Type for FormData', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      })

      const formData = new FormData()
      formData.append('file', 'test')

      await fetchWithCsrf('/api/test', {
        method: 'POST',
        body: formData,
      })

      const callArgs = (global.fetch as jest.Mock).mock.calls[0][1]
      const headers = callArgs.headers as Headers
      // Content-Type should not be set for FormData (browser sets it with boundary)
      expect(headers.get('Content-Type')).toBeNull()
    })

    it('should default to GET if method not specified', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => ({ data: 'test' }),
      })

      await fetchWithCsrf('/api/test')

      const callArgs = (global.fetch as jest.Mock).mock.calls[0][1]
      const headers = callArgs.headers as Headers
      // No CSRF header for GET
      expect(headers.get('X-Requested-With')).toBeNull()
    })
  })

  describe('fetchJsonWithCsrf', () => {
    beforeEach(() => {
      global.fetch = jest.fn()
    })

    afterEach(() => {
      jest.restoreAllMocks()
    })

    it('should parse JSON response for successful request', async () => {
      const mockData = { id: 1, name: 'Test' }
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockData,
      })

      const result = await fetchJsonWithCsrf('/api/test')
      expect(result).toEqual(mockData)
    })

    it('should include CSRF headers for POST requests', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true }),
      })

      await fetchJsonWithCsrf('/api/test', {
        method: 'POST',
        body: JSON.stringify({ data: 'test' }),
      })

      const callArgs = (global.fetch as jest.Mock).mock.calls[0][1]
      const headers = callArgs.headers as Headers
      expect(headers.get('X-Requested-With')).toBe('XMLHttpRequest')
    })

    it('should throw error for failed request', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        json: async () => ({ message: 'Validation failed' }),
      })

      await expect(fetchJsonWithCsrf('/api/test')).rejects.toThrow(
        'Validation failed',
      )
    })

    it('should throw error with statusText if JSON parsing fails', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: async () => {
          throw new Error('Invalid JSON')
        },
      })

      await expect(fetchJsonWithCsrf('/api/test')).rejects.toThrow(
        'Internal Server Error',
      )
    })

    it('should return undefined for 204 No Content', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 204,
      })

      const result = await fetchJsonWithCsrf('/api/test', {
        method: 'DELETE',
      })
      expect(result).toBeUndefined()
    })

    it('should support TypeScript generics', async () => {
      interface TestData {
        id: number
        name: string
      }

      const mockData: TestData = { id: 1, name: 'Test' }
      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockData,
      })

      const result = await fetchJsonWithCsrf<TestData>('/api/test')
      expect(result.id).toBe(1)
      expect(result.name).toBe('Test')
    })
  })

  describe('Integration', () => {
    beforeEach(() => {
      global.fetch = jest.fn()
    })

    afterEach(() => {
      jest.restoreAllMocks()
    })

    it('should work end-to-end for creating company context', async () => {
      const mockContext = {
        description: 'Test Company',
        industry: 'Technology',
      }

      ;(global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockContext,
      })

      const result = await fetchJsonWithCsrf('/api/tenant/context', {
        method: 'POST',
        body: JSON.stringify(mockContext),
      })

      expect(result).toEqual(mockContext)

      const callArgs = (global.fetch as jest.Mock).mock.calls[0][1]
      const headers = callArgs.headers as Headers
      expect(headers.get('X-Requested-With')).toBe('XMLHttpRequest')
      expect(headers.get('Content-Type')).toBe('application/json')
    })
  })
})
