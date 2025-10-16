import { render } from '@testing-library/react'
import { axe } from 'jest-axe'
import { Input } from '../input'

// Accessibility test for Input component
describe('Input Accessibility', () => {
  // Test basic input accessibility
  it('should have no accessibility violations', async () => {
    const { container } = render(<Input placeholder="Enter text" />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test input with label (properly associated)
  it('should have no violations with associated label', async () => {
    const { container } = render(
      <div>
        <label htmlFor="email-input">Email Address</label>
        <Input id="email-input" type="email" placeholder="Enter your email" />
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test different input types
  it('should have no violations with text input', async () => {
    const { container } = render(
      <div>
        <label htmlFor="text-input">Text Input</label>
        <Input id="text-input" type="text" />
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should have no violations with email input', async () => {
    const { container } = render(
      <div>
        <label htmlFor="email-input">Email Input</label>
        <Input id="email-input" type="email" />
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should have no violations with password input', async () => {
    const { container } = render(
      <div>
        <label htmlFor="password-input">Password Input</label>
        <Input id="password-input" type="password" />
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should have no violations with search input', async () => {
    const { container } = render(
      <div>
        <label htmlFor="search-input">Search Input</label>
        <Input id="search-input" type="search" />
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should have no violations with number input', async () => {
    const { container } = render(
      <div>
        <label htmlFor="number-input">Number Input</label>
        <Input id="number-input" type="number" />
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test input with accessibility attributes
  it('should have no violations with aria-label', async () => {
    const { container } = render(
      <Input aria-label="Search for documents" />
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should have no violations with aria-describedby', async () => {
    const { container } = render(
      <div>
        <label htmlFor="username">Username</label>
        <Input
          id="username"
          aria-describedby="username-help"
          placeholder="Enter username"
        />
        <div id="username-help">Username must be at least 3 characters long</div>
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should have no violations with aria-invalid', async () => {
    const { container } = render(
      <div>
        <label htmlFor="email">Email</label>
        <Input
          id="email"
          aria-invalid="true"
          aria-describedby="email-error"
          placeholder="Enter email"
        />
        <div id="email-error" role="alert">Please enter a valid email address</div>
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test required input
  it('should have no violations when required', async () => {
    const { container } = render(
      <div>
        <label htmlFor="required-input">Required Field</label>
        <Input id="required-input" required placeholder="This field is required" />
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test disabled input
  it('should have no violations when disabled', async () => {
    const { container } = render(<Input disabled placeholder="Disabled input" />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test input with autocomplete
  it('should have no violations with autocomplete', async () => {
    const { container } = render(
      <Input
        type="email"
        autoComplete="email"
        placeholder="Enter your email"
      />
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test input with maxlength
  it('should have no violations with maxlength', async () => {
    const { container } = render(
      <div>
        <label htmlFor="phone">Phone Number</label>
        <Input
          id="phone"
          type="tel"
          maxLength={10}
          placeholder="10-digit phone number"
        />
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test input with min and max (for number input)
  it('should have no violations with min and max attributes', async () => {
    const { container } = render(
      <div>
        <label htmlFor="quantity">Quantity</label>
        <Input
          id="quantity"
          type="number"
          min="1"
          max="100"
          placeholder="Enter quantity (1-100)"
        />
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test input with pattern
  it('should have no violations with pattern attribute', async () => {
    const { container } = render(
      <div>
        <label htmlFor="postal-code">Postal Code</label>
        <Input
          id="postal-code"
          pattern="[0-9]{5}"
          placeholder="5-digit postal code"
        />
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test input with readonly attribute
  it('should have no violations when readonly', async () => {
    const { container } = render(
      <div>
        <label htmlFor="readonly-input">Readonly Field</label>
        <Input
          id="readonly-input"
          readOnly
          value="This value cannot be changed"
        />
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test file input
  it('should have no violations with file input', async () => {
    const { container } = render(
      <div>
        <label htmlFor="file-upload">Upload Document</label>
        <Input id="file-upload" type="file" accept=".pdf,.doc,.docx" />
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  // Test date input
  it('should have no violations with date input', async () => {
    const { container } = render(
      <div>
        <label htmlFor="date-input">Date of Birth</label>
        <Input id="date-input" type="date" />
      </div>
    )
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})