import { render, screen } from '@testing-library/react'
import { axe, toHaveNoViolations } from 'jest-axe'
import { Button } from '../button'

// Accessibility test for Button component
describe('Button Accessibility', () => {
  // Test basic button accessibility
  it('should have no accessibility violations', async () => {
    const { container } = render(<Button>Click me</Button>)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test button with different variants
  it('should have no violations with destructive variant', async () => {
    const { container } = render(<Button variant="destructive">Delete</Button>)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should have no violations with outline variant', async () => {
    const { container } = render(<Button variant="outline">Cancel</Button>)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should have no violations with glass variant', async () => {
    const { container } = render(<Button variant="glass">Glass Button</Button>)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should have no violations with link variant', async () => {
    const { container } = render(<Button variant="link">Learn More</Button>)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test button with different sizes
  it('should have no violations with small size', async () => {
    const { container } = render(<Button size="sm">Small</Button>)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should have no violations with large size', async () => {
    const { container } = render(<Button size="lg">Large Button</Button>)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should have no violations with icon size', async () => {
    const { container } = render(<Button size="icon">🔍</Button>)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test button with accessibility attributes
  it('should have no violations with aria-label', async () => {
    const { container } = render(
      <Button aria-label="Close dialog">×</Button>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should have no violations with aria-describedby', async () => {
    const { container } = render(
      <div>
        <Button aria-describedby="help-text">Submit</Button>
        <div id="help-text">Submitting will save your changes</div>
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test disabled button
  it('should have no violations when disabled', async () => {
    const { container } = render(<Button disabled>Disabled</Button>)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test button as child (when asChild is true)
  it('should have no violations when rendered as link', async () => {
    const { container } = render(
      <Button asChild>
        <a href="/home">Home</a>
      </Button>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test button with icon
  it('should have no violations with icon and text', async () => {
    const { container } = render(
      <Button>
        <span aria-hidden="true">📧</span>
        Email
      </Button>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test button with loading state (simulated)
  it('should have no violations with loading state', async () => {
    const { container } = render(
      <Button disabled aria-label="Loading, please wait">
        <span aria-hidden="true">⏳</span>
        Loading...
      </Button>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})