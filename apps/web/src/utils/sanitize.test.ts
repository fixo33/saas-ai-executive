import {
  sanitizeForDisplay,
  sanitizeForAttribute,
  sanitizeForInput,
  stripHtmlTags,
  sanitizeForUrl,
  sanitizeEmail,
  sanitizeContext,
  containsSuspiciousPatterns,
  truncateText,
  normalizeWhitespace,
} from './sanitize'

describe('Sanitization Utilities', () => {
  describe('sanitizeForDisplay', () => {
    it('should escape HTML entities', () => {
      const input = '<script>alert("xss")</script>'
      const output = sanitizeForDisplay(input)
      expect(output).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;&#x2F;script&gt;')
    })

    it('should escape ampersands', () => {
      expect(sanitizeForDisplay('Tom & Jerry')).toBe('Tom &amp; Jerry')
    })

    it('should escape quotes', () => {
      expect(sanitizeForDisplay('He said "hello"')).toBe('He said &quot;hello&quot;')
      expect(sanitizeForDisplay("It's working")).toBe('It&#39;s working')
    })

    it('should handle empty strings', () => {
      expect(sanitizeForDisplay('')).toBe('')
    })

    it('should handle null/undefined', () => {
      expect(sanitizeForDisplay(null as any)).toBe(null)
      expect(sanitizeForDisplay(undefined as any)).toBe(undefined)
    })

    it('should preserve safe text', () => {
      const safe = 'This is safe text with numbers 123'
      expect(sanitizeForDisplay(safe)).toBe(safe)
    })
  })

  describe('sanitizeForAttribute', () => {
    it('should escape HTML and remove javascript:', () => {
      const input = 'javascript:alert("xss")'
      const output = sanitizeForAttribute(input)
      expect(output).not.toContain('javascript:')
    })

    it('should remove event handlers', () => {
      const input = 'onclick=alert(1)'
      const output = sanitizeForAttribute(input)
      expect(output).not.toContain('onclick=')
    })

    it('should escape HTML entities', () => {
      const input = '<img src=x>'
      const output = sanitizeForAttribute(input)
      expect(output).toContain('&lt;')
      expect(output).toContain('&gt;')
    })
  })

  describe('sanitizeForInput', () => {
    it('should remove control characters', () => {
      const input = 'Test\x00\x01\x02text'
      const output = sanitizeForInput(input)
      expect(output).toBe('Testtext')
    })

    it('should preserve newlines and tabs', () => {
      const input = 'Line1\nLine2\tTabbed'
      const output = sanitizeForInput(input)
      expect(output).toBe('Line1\nLine2\tTabbed')
    })

    it('should handle empty string', () => {
      expect(sanitizeForInput('')).toBe('')
    })
  })

  describe('stripHtmlTags', () => {
    it('should remove all HTML tags', () => {
      const input = '<p>Hello <strong>world</strong></p>'
      const output = stripHtmlTags(input)
      expect(output).toBe('Hello world')
    })

    it('should remove self-closing tags', () => {
      const input = 'Text <br/> more text'
      const output = stripHtmlTags(input)
      expect(output).toBe('Text  more text')
    })

    it('should handle malformed tags', () => {
      const input = '<div>Text <span>complete</span>'
      const output = stripHtmlTags(input)
      expect(output).toBe('Text complete')
    })
  })

  describe('sanitizeForUrl', () => {
    it('should allow only safe URL characters', () => {
      const input = 'hello world & special!@#'
      const output = sanitizeForUrl(input)
      expect(output).toBe('helloworldspecial')
    })

    it('should preserve alphanumeric and safe chars', () => {
      const input = 'test-file_name.txt~'
      const output = sanitizeForUrl(input)
      expect(output).toBe('test-file_name.txt~')
    })
  })

  describe('sanitizeEmail', () => {
    it('should lowercase and trim email', () => {
      const input = '  USER@EXAMPLE.COM  '
      const output = sanitizeEmail(input)
      expect(output).toBe('user@example.com')
    })

    it('should handle already clean email', () => {
      const input = 'user@example.com'
      expect(sanitizeEmail(input)).toBe(input)
    })
  })

  describe('sanitizeContext', () => {
    it('should sanitize all string fields', () => {
      const input = {
        description: '<script>alert("xss")</script>',
        industry: 'Tech & Software',
        companySize: 'Medium',
        targetCustomers: 'Enterprise <clients>',
        businessModel: 'B2B "SaaS"',
      }

      const output = sanitizeContext(input)

      expect(output.description).not.toContain('<script>')
      expect(output.description).toContain('&lt;script&gt;')
      expect(output.industry).toContain('&amp;')
      expect(output.targetCustomers).toContain('&lt;')
      expect(output.businessModel).toContain('&quot;')
    })

    it('should sanitize array fields', () => {
      const input = {
        mainProducts: ['<Product1>', 'Product2'],
        strategicGoals: ['Goal "one"', 'Goal two'],
        culturalValues: ['Value & culture'],
      }

      const output = sanitizeContext(input)

      expect(output.mainProducts?.[0]).toContain('&lt;')
      expect(output.strategicGoals?.[0]).toContain('&quot;')
      expect(output.culturalValues?.[0]).toContain('&amp;')
    })

    it('should handle partial context', () => {
      const input = {
        description: 'Test <company>',
      }

      const output = sanitizeContext(input)

      expect(output.description).toContain('&lt;')
      expect(output.industry).toBeUndefined()
    })

    it('should handle empty context', () => {
      const output = sanitizeContext({})
      expect(output).toEqual({})
    })

    it('should handle null/undefined', () => {
      expect(sanitizeContext(null as any)).toBe(null)
      expect(sanitizeContext(undefined as any)).toBe(undefined)
    })
  })

  describe('containsSuspiciousPatterns', () => {
    it('should detect <script> tags', () => {
      expect(containsSuspiciousPatterns('<script>alert(1)</script>')).toBe(true)
      expect(containsSuspiciousPatterns('<SCRIPT>alert(1)</SCRIPT>')).toBe(true)
    })

    it('should detect javascript: protocol', () => {
      expect(containsSuspiciousPatterns('javascript:alert(1)')).toBe(true)
    })

    it('should detect event handlers', () => {
      expect(containsSuspiciousPatterns('onerror=alert(1)')).toBe(true)
      expect(containsSuspiciousPatterns('onload=malicious()')).toBe(true)
    })

    it('should detect eval and setTimeout', () => {
      expect(containsSuspiciousPatterns('eval(userInput)')).toBe(true)
      expect(containsSuspiciousPatterns('setTimeout(code)')).toBe(true)
    })

    it('should not flag safe content', () => {
      expect(containsSuspiciousPatterns('This is safe text')).toBe(false)
      expect(containsSuspiciousPatterns('Email: user@example.com')).toBe(false)
    })

    it('should handle empty string', () => {
      expect(containsSuspiciousPatterns('')).toBe(false)
    })
  })

  describe('truncateText', () => {
    it('should truncate long text with ellipsis', () => {
      const input = 'This is a very long text that should be truncated'
      const output = truncateText(input, 20)
      expect(output).toBe('This is a very lo...')
      expect(output.length).toBe(20)
    })

    it('should not truncate short text', () => {
      const input = 'Short text'
      const output = truncateText(input, 20)
      expect(output).toBe(input)
    })

    it('should handle exact length', () => {
      const input = 'Exactly twenty chars'
      const output = truncateText(input, 20)
      expect(output).toBe(input)
    })

    it('should handle empty string', () => {
      expect(truncateText('', 10)).toBe('')
    })
  })

  describe('normalizeWhitespace', () => {
    it('should collapse multiple spaces', () => {
      const input = 'Text    with     spaces'
      const output = normalizeWhitespace(input)
      expect(output).toBe('Text with spaces')
    })

    it('should collapse newlines and tabs', () => {
      const input = 'Line1\n\n\nLine2\t\t\tTabbed'
      const output = normalizeWhitespace(input)
      expect(output).toBe('Line1 Line2 Tabbed')
    })

    it('should trim leading/trailing whitespace', () => {
      const input = '  Text with spaces  '
      const output = normalizeWhitespace(input)
      expect(output).toBe('Text with spaces')
    })

    it('should handle already normalized text', () => {
      const input = 'Normal text'
      expect(normalizeWhitespace(input)).toBe(input)
    })
  })

  describe('Integration Tests', () => {
    it('should handle complex real-world context', () => {
      const input = {
        description:
          'We are a <strong>technology</strong> company & we use "AI"',
        mainProducts: [
          'Product 1 <script>',
          'Product 2 & Services',
          'Product 3 "Enterprise"',
        ],
        targetCustomers: 'Enterprise clients\x00with null bytes',
      }

      const sanitized = sanitizeContext(input)

      // Description should have HTML escaped
      expect(sanitized.description).not.toContain('<strong>')
      expect(sanitized.description).toContain('&lt;strong&gt;')
      expect(sanitized.description).toContain('&amp;')
      expect(sanitized.description).toContain('&quot;')

      // Products should be sanitized
      expect(sanitized.mainProducts?.[0]).toContain('&lt;script&gt;')
      expect(sanitized.mainProducts?.[1]).toContain('&amp;')
      expect(sanitized.mainProducts?.[2]).toContain('&quot;')

      // Note: Control character removal happens at input level, not display
    })

    it('should be safe for use in React components', () => {
      const malicious = {
        description: '<img src=x onerror=alert(1)>',
        industry: 'javascript:alert(1)',
      }

      const safe = sanitizeContext(malicious)

      // Should not contain executable code (it's escaped, not removed)
      // The onerror is still there but escaped and safe
      expect(safe.description).toContain('&lt;')
      expect(safe.description).toContain('&gt;')

      // Should be safe to insert in DOM
      const div = document.createElement('div')
      div.textContent = safe.description || ''
      expect(div.innerHTML).not.toContain('<img')
    })
  })
})
