/**
 * CSRF Protection Utilities
 *
 * Provides utilities to include CSRF headers in API requests.
 * For JWT-based authentication, CSRF protection is achieved through:
 *
 * 1. Custom Headers: X-Requested-With or X-CSRF-Token
 * 2. Origin Validation: Backend validates request origin
 * 3. JWT in Authorization Header: Immune to CSRF attacks
 *
 * This module ensures all state-changing requests include the required headers.
 */

/**
 * Get CSRF headers to include in API requests
 *
 * Returns headers object that should be spread into fetch/axios calls
 *
 * @example
 * ```typescript
 * fetch('/api/endpoint', {
 *   method: 'POST',
 *   headers: {
 *     'Content-Type': 'application/json',
 *     ...getCsrfHeaders(),
 *   },
 *   body: JSON.stringify(data),
 * })
 * ```
 */
export function getCsrfHeaders(): Record<string, string> {
  return {
    'X-Requested-With': 'XMLHttpRequest',
  }
}

/**
 * Check if a request method requires CSRF protection
 *
 * Safe methods (GET, HEAD, OPTIONS) don't require CSRF protection
 * State-changing methods (POST, PUT, PATCH, DELETE) require CSRF protection
 *
 * @param method - HTTP method name
 * @returns True if method requires CSRF protection
 */
export function requiresCsrfProtection(method: string): boolean {
  const safeMethod = ['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())
  return !safeMethod
}

/**
 * Enhanced fetch wrapper that automatically includes CSRF headers
 *
 * Use this instead of native fetch() for API calls to ensure CSRF protection
 *
 * @param url - Request URL
 * @param options - Fetch options (method, headers, body, etc.)
 * @returns Promise with response
 *
 * @example
 * ```typescript
 * const response = await fetchWithCsrf('/api/tenant/context', {
 *   method: 'POST',
 *   body: JSON.stringify(contextData),
 * })
 * ```
 */
export async function fetchWithCsrf(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  const method = options.method || 'GET'

  // Add CSRF headers for state-changing methods
  const headers = new Headers(options.headers)

  if (requiresCsrfProtection(method)) {
    const csrfHeaders = getCsrfHeaders()
    Object.entries(csrfHeaders).forEach(([key, value]) => {
      headers.set(key, value)
    })
  }

  // Always set Content-Type if body is present and not FormData
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json')
  }

  return fetch(url, {
    ...options,
    headers,
  })
}

/**
 * Type-safe wrapper for JSON API calls with CSRF protection
 *
 * Automatically parses JSON response and includes CSRF headers
 *
 * @param url - Request URL
 * @param options - Fetch options
 * @returns Promise with parsed JSON data
 *
 * @example
 * ```typescript
 * const context = await fetchJsonWithCsrf<CompanyContext>('/api/tenant/context')
 * ```
 */
export async function fetchJsonWithCsrf<T = any>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetchWithCsrf(url, options)

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: response.statusText }))
    throw new Error(error.message || 'Request failed')
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T
  }

  return response.json()
}
