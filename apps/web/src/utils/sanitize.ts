/**
 * Frontend Input Sanitization Utilities
 *
 * Provides functions to sanitize user input before display.
 * NOTE: Sanitization is display-layer only. Original values are stored.
 * Backend validation remains the primary security layer.
 */

/**
 * Escape HTML entities to prevent XSS
 * Converts characters like <, >, &, ", ' to HTML entities
 */
export function sanitizeForDisplay(text: string): string {
  if (!text || typeof text !== 'string') {
    return text
  }

  const entityMap: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '/': '&#x2F;',
  }

  return text.replace(/[&<>"'\/]/g, (char) => entityMap[char] || char)
}

/**
 * Sanitize text for use in HTML attributes
 * More aggressive than display sanitization
 */
export function sanitizeForAttribute(text: string): string {
  if (!text || typeof text !== 'string') {
    return text
  }

  // Escape HTML entities
  let sanitized = sanitizeForDisplay(text)

  // Remove any remaining dangerous patterns
  sanitized = sanitized.replace(/javascript:/gi, '')
  sanitized = sanitized.replace(/on\w+=/gi, '')

  return sanitized
}

/**
 * Sanitize text for input fields
 * Removes control characters but preserves newlines and tabs
 */
export function sanitizeForInput(text: string): string {
  if (!text || typeof text !== 'string') {
    return text
  }

  // Remove control characters (except \n, \r, \t)
  // eslint-disable-next-line no-control-regex
  return text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
}

/**
 * Strip all HTML tags from text
 * Useful for plain text contexts
 */
export function stripHtmlTags(text: string): string {
  if (!text || typeof text !== 'string') {
    return text
  }

  return text.replace(/<[^>]*>/g, '')
}

/**
 * Sanitize text for URLs
 * Allows only safe URL characters
 */
export function sanitizeForUrl(text: string): string {
  if (!text || typeof text !== 'string') {
    return text
  }

  // Allow only alphanumeric, dash, underscore, and safe special chars
  return text.replace(/[^a-zA-Z0-9-_.~]/g, '')
}

/**
 * Validate and sanitize email addresses
 */
export function sanitizeEmail(email: string): string {
  if (!email || typeof email !== 'string') {
    return email
  }

  // Basic email sanitization (not full validation)
  return email.trim().toLowerCase()
}

/**
 * Sanitize entire context object for display
 * Returns a new object with sanitized values
 */
export interface CompanyContext {
  description?: string
  industry?: string
  companySize?: string
  mainProducts?: string[]
  targetCustomers?: string
  businessModel?: string
  strategicGoals?: string[]
  culturalValues?: string[]
  technicalConstraints?: string
  preferredTone?: string
  confidentialityLevel?: string
}

export function sanitizeContext(context: CompanyContext): CompanyContext {
  if (!context || typeof context !== 'object') {
    return context
  }

  const sanitized: CompanyContext = {}

  // Sanitize string fields
  if (context.description) {
    sanitized.description = sanitizeForDisplay(context.description)
  }

  if (context.industry) {
    sanitized.industry = sanitizeForDisplay(context.industry)
  }

  if (context.companySize) {
    sanitized.companySize = sanitizeForDisplay(context.companySize)
  }

  if (context.targetCustomers) {
    sanitized.targetCustomers = sanitizeForDisplay(context.targetCustomers)
  }

  if (context.businessModel) {
    sanitized.businessModel = sanitizeForDisplay(context.businessModel)
  }

  if (context.technicalConstraints) {
    sanitized.technicalConstraints = sanitizeForDisplay(
      context.technicalConstraints,
    )
  }

  if (context.preferredTone) {
    sanitized.preferredTone = sanitizeForDisplay(context.preferredTone)
  }

  if (context.confidentialityLevel) {
    sanitized.confidentialityLevel = sanitizeForDisplay(
      context.confidentialityLevel,
    )
  }

  // Sanitize array fields
  if (context.mainProducts) {
    sanitized.mainProducts = context.mainProducts.map(sanitizeForDisplay)
  }

  if (context.strategicGoals) {
    sanitized.strategicGoals = context.strategicGoals.map(sanitizeForDisplay)
  }

  if (context.culturalValues) {
    sanitized.culturalValues = context.culturalValues.map(sanitizeForDisplay)
  }

  return sanitized
}

/**
 * Check if text contains potentially dangerous patterns
 * Returns true if suspicious content is detected
 */
export function containsSuspiciousPatterns(text: string): boolean {
  if (!text || typeof text !== 'string') {
    return false
  }

  const suspiciousPatterns = [
    /<script/i,
    /javascript:/i,
    /onerror=/i,
    /onload=/i,
    /<iframe/i,
    /eval\(/i,
    /setTimeout\(/i,
    /setInterval\(/i,
  ]

  return suspiciousPatterns.some((pattern) => pattern.test(text))
}

/**
 * Truncate text to specified length with ellipsis
 * Useful for previews
 */
export function truncateText(text: string, maxLength: number): string {
  if (!text || typeof text !== 'string') {
    return text
  }

  if (text.length <= maxLength) {
    return text
  }

  return text.substring(0, maxLength - 3) + '...'
}

/**
 * Normalize whitespace in text
 * Collapses multiple spaces, tabs, and newlines
 */
export function normalizeWhitespace(text: string): string {
  if (!text || typeof text !== 'string') {
    return text
  }

  return text.replace(/\s+/g, ' ').trim()
}
