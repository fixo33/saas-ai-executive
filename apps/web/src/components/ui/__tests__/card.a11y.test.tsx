import { render } from '@testing-library/react'
import Link from 'next/link'
import { axe } from 'jest-axe'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../card'

// Accessibility test for Card component
describe('Card Accessibility', () => {
  // Test basic card accessibility
  it('should have no accessibility violations', async () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Card Title</CardTitle>
          <CardDescription>Card description text</CardDescription>
        </CardHeader>
        <CardContent>
          <p>Card content goes here</p>
        </CardContent>
      </Card>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test card with all components
  it('should have no violations with complete card structure', async () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Complete Card Example</CardTitle>
          <CardDescription>This is a full card with all components</CardDescription>
        </CardHeader>
        <CardContent>
          <p>This is the main content of the card.</p>
          <p>It can contain multiple paragraphs and other elements.</p>
        </CardContent>
        <CardFooter>
          <p>Footer content</p>
        </CardFooter>
      </Card>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test card with different variants
  it('should have no violations with glass variant', async () => {
    const { container } = render(
      <Card variant="glass">
        <CardHeader>
          <CardTitle>Glass Card</CardTitle>
        </CardHeader>
        <CardContent>
          <p>This card uses the glass variant</p>
        </CardContent>
      </Card>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should have no violations with gradient-border variant', async () => {
    const { container } = render(
      <Card variant="gradient-border">
        <CardHeader>
          <CardTitle>Gradient Border Card</CardTitle>
        </CardHeader>
        <CardContent>
          <p>This card has a gradient border</p>
        </CardContent>
      </Card>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test card with interactive elements
  it('should have no violations with interactive elements', async () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Interactive Card</CardTitle>
        </CardHeader>
        <CardContent>
          <button>Click me</button>
          <input type="text" placeholder="Enter text" />
          <label>
            <input type="checkbox" />
            Accept terms
          </label>
        </CardContent>
        <CardFooter>
          <button>Save</button>
          <button>Cancel</button>
        </CardFooter>
      </Card>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test card with semantic HTML elements
  it('should have no violations with semantic HTML elements', async () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Article Card</CardTitle>
          <CardDescription>Published on October 16, 2025</CardDescription>
        </CardHeader>
        <CardContent>
          <section>
            <h3>Section Title</h3>
            <p>Section content with proper heading hierarchy</p>
          </section>
          <figure>
            <img src="placeholder.jpg" alt="Placeholder image" />
            <figcaption>This is a caption for the image</figcaption>
          </figure>
        </CardContent>
      </Card>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test card with ARIA attributes
  it('should have no violations with ARIA attributes', async () => {
    const { container } = render(
      <Card role="article" aria-labelledby="card-title">
        <CardHeader>
          <CardTitle id="card-title">Card with ARIA</CardTitle>
          <CardDescription>This card has ARIA attributes for better accessibility</CardDescription>
        </CardHeader>
        <CardContent>
          <p>Content with enhanced accessibility</p>
        </CardContent>
      </Card>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test card with list content
  it('should have no violations with list content', async () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Feature List</CardTitle>
        </CardHeader>
        <CardContent>
          <ul>
            <li>Feature 1</li>
            <li>Feature 2</li>
            <li>Feature 3</li>
          </ul>
          <ol>
            <li>Step 1</li>
            <li>Step 2</li>
            <li>Step 3</li>
          </ol>
        </CardContent>
      </Card>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test card with links
  it('should have no violations with links', async () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Links Card</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Here are some useful links:</p>
          <Link href="/about">About us</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/help" aria-describedby="help-desc">Get help</Link>
          <div id="help-desc">Find answers to common questions</div>
        </CardContent>
      </Card>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test card with form elements
  it('should have no violations with form elements', async () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Contact Form</CardTitle>
        </CardHeader>
        <CardContent>
          <form>
            <label htmlFor="name">Name:</label>
            <input id="name" type="text" required />

            <label htmlFor="email">Email:</label>
            <input id="email" type="email" required aria-describedby="email-help" />
            <div id="email-help">We'll never share your email</div>

            <label htmlFor="message">Message:</label>
            <textarea id="message" required></textarea>

            <button type="submit">Send Message</button>
          </form>
        </CardContent>
      </Card>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test card with custom className
  it('should have no violations with custom className', async () => {
    const { container } = render(
      <Card className="custom-card-class">
        <CardHeader className="custom-header">
          <CardTitle>Custom Styled Card</CardTitle>
        </CardHeader>
        <CardContent className="custom-content">
          <p>This card has custom CSS classes</p>
        </CardContent>
      </Card>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test card with nested components
  it('should have no violations with nested components', async () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Nested Components</CardTitle>
          <CardDescription>Card with complex nested structure</CardDescription>
        </CardHeader>
        <CardContent>
          <div>
            <h4>Sub-section</h4>
            <p>Some content in a sub-section</p>
            <div>
              <p>Deeply nested content</p>
              <span>Inline content</span>
            </div>
          </div>
        </CardContent>
      </Card>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})