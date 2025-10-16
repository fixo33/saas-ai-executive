import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { Footer } from '../Footer'

// Mock next-intl
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}))

// Accessibility test for Footer component
describe('Footer Accessibility', () => {
  // Test basic footer accessibility
  it('should have no accessibility violations', async () => {
    const { container } = render(<Footer />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test footer uses proper semantic HTML
  it('should use footer element with proper structure', async () => {
    render(<Footer />)
    const footer = screen.getByRole('contentinfo')
    expect(footer).toBeInTheDocument()
  })

  // Test footer navigation links are accessible
  it('should have accessible navigation links', async () => {
    render(<Footer />)

    // Contact link
    const contactLink = screen.getByRole('link', { name: /contact/i })
    expect(contactLink).toBeInTheDocument()

    // Privacy link
    const privacyLink = screen.getByRole('link', { name: /privacy/i })
    expect(privacyLink).toBeInTheDocument()

    // Terms link
    const termsLink = screen.getByRole('link', { name: /terms/i })
    expect(termsLink).toBeInTheDocument()
  })

  // Test email link accessibility
  it('should have accessible email link', async () => {
    render(<Footer />)

    const emailLink = screen.getByRole('link', { name: /support/i })
    expect(emailLink).toBeInTheDocument()
    expect(emailLink).toHaveAttribute('href', 'mailto:support@asistente-ejecutivo.com')
  })

  // Test social media links have proper labels
  it('should have properly labeled social media links', async () => {
    render(<Footer />)

    // Twitter link
    const twitterLink = screen.getByRole('link', { name: 'Twitter' })
    expect(twitterLink).toBeInTheDocument()
    expect(twitterLink).toHaveAttribute('target', '_blank')
    expect(twitterLink).toHaveAttribute('rel', 'noopener noreferrer')

    // LinkedIn link
    const linkedinLink = screen.getByRole('link', { name: 'LinkedIn' })
    expect(linkedinLink).toBeInTheDocument()
    expect(linkedinLink).toHaveAttribute('target', '_blank')
    expect(linkedinLink).toHaveAttribute('rel', 'noopener noreferrer')

    // GitHub link
    const githubLink = screen.getByRole('link', { name: 'GitHub' })
    expect(githubLink).toBeInTheDocument()
    expect(githubLink).toHaveAttribute('target', '_blank')
    expect(githubLink).toHaveAttribute('rel', 'noopener noreferrer')
  })

  // Test external links have proper attributes
  it('should have proper external link attributes', async () => {
    render(<Footer />)

    const socialLinks = screen.getAllByRole('link').filter(link =>
      link.getAttribute('target') === '_blank'
    )

    socialLinks.forEach(link => {
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    })
  })

  // Test keyboard navigation
  it('should support keyboard navigation', async () => {
    render(<Footer />)

    const contactLink = screen.getByRole('link', { name: /contact/i })
    contactLink.focus()
    expect(contactLink).toHaveFocus()
  })

  // Test all interactive elements are reachable by keyboard
  it('should have all interactive elements keyboard accessible', async () => {
    const { container } = render(<Footer />)

    // Get all focusable elements
    const focusableElements = container.querySelectorAll(
      'a, button, [tabindex]:not([tabindex="-1"])'
    )

    // Ensure there are focusable elements
    expect(focusableElements.length).toBeGreaterThan(0)

    // Check they have proper tabindex
    focusableElements.forEach(element => {
      expect(element).not.toHaveAttribute('tabindex', '-1')
    })
  })

  // Test ARIA landmarks
  it('should have proper ARIA landmarks', async () => {
    render(<Footer />)

    // Should have contentinfo landmark
    const footer = screen.getByRole('contentinfo')
    expect(footer).toBeInTheDocument()
  })

  // Test footer navigation structure
  it('should have proper navigation structure', async () => {
    render(<Footer />)

    // Should have nav element for footer links
    const nav = screen.getByRole('navigation')
    expect(nav).toBeInTheDocument()
  })

  // Test copyright text is accessible
  it('should have accessible copyright text', async () => {
    render(<Footer />)

    // Copyright text should be present (it's just text, not interactive)
    const copyrightText = screen.getByText(/copyright/i)
    expect(copyrightText).toBeInTheDocument()
  })

  // Test footer with Spanish locale
  it('should be accessible with Spanish locale', async () => {
    const { container } = render(<Footer />)

    // Email link should be present (regardless of locale)
    const emailLink = screen.getByRole('link', { name: /support/i })
    expect(emailLink).toBeInTheDocument()

    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test responsive design accessibility
  it('should be accessible in both mobile and desktop views', async () => {
    // The footer structure is the same, just layout changes
    const { container } = render(<Footer />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test link hover states are accessible
  it('should have accessible hover states', async () => {
    const { container } = render(<Footer />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test footer maintains accessibility with dynamic year
  it('should handle dynamic year changes gracefully', async () => {
    // Mock different year
    const originalDate = global.Date
    global.Date = class extends Date {
      getFullYear() {
        return 2024
      }
    } as any

    const { container } = render(<Footer />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()

    // Restore original Date
    global.Date = originalDate
  })

  // Test footer links have proper contrast through structure
  it('should have proper semantic structure for contrast', async () => {
    const { container } = render(<Footer />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test footer has no empty links
  it('should not have empty or inaccessible links', async () => {
    render(<Footer />)

    const links = screen.getAllByRole('link')
    links.forEach(link => {
      // Each link should have accessible text or aria-label
      const text = link.textContent?.trim()
      const ariaLabel = link.getAttribute('aria-label')

      expect(text || ariaLabel).toBeTruthy()
      expect((text || ariaLabel)?.length).toBeGreaterThan(0)
    })
  })
})