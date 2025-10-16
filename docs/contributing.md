# Contributing to Executive AI Advisor

Thank you for your interest in contributing to the Executive AI Advisor platform! This guide will help you get started.

## Table of Contents

- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Code Standards](#code-standards)
- [Accessibility Requirements](#accessibility-requirements)
- [Testing Requirements](#testing-requirements)
- [Pull Request Process](#pull-request-process)

## Getting Started

### Prerequisites

- Node.js 18+
- npm or pnpm
- Git
- A modern code editor (VS Code recommended)

### Setup

1. **Fork the repository**
   ```bash
   git clone https://github.com/your-username/saas-ai-executive.git
   cd saas-ai-executive
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

## Development Workflow

1. Create an issue or discuss in an existing issue
2. Create a branch from `main` with a descriptive name
3. Make your changes following our coding standards
4. Write tests for your changes
5. Ensure all tests pass
6. Submit a pull request

## Code Standards

### General Guidelines

- Follow the existing code style
- Use TypeScript for all new code
- Write clear, concise comments
- Keep functions small and focused
- Use meaningful variable and function names

### File Naming

- **Components**: PascalCase (e.g., `UserProfile.tsx`)
- **Utilities**: camelCase (e.g., `formatDate.ts`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `API_BASE_URL.ts`)
- **Tests**: `.test.ts` or `.spec.ts` suffix

### Import Order

1. React imports
2. Third-party libraries
3. Internal imports (from @/...)
4. Relative imports

Example:
```typescript
import React from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatDate } from '../utils/formatDate'
import './Component.css'
```

## Accessibility Requirements

Accessibility is a core requirement for all contributions. Follow our [Accessibility Standards](./accessibility-standards.md).

### Accessibility Checklist for New Components

#### Semantic HTML
- [ ] Use appropriate HTML5 semantic elements
- [ ] Maintain proper heading hierarchy
- [ ] Use lists for list content

#### ARIA Attributes
- [ ] Add `aria-label` to icon-only buttons
- [ ] Use `aria-describedby` for form errors
- [ ] Add `aria-expanded` for toggle states
- [ ] Use `aria-live` for dynamic content

#### Keyboard Navigation
- [ ] All interactive elements keyboard accessible
- [ ] Logical tab order
- [ ] Visible focus indicators
- [ ] No keyboard traps

#### Form Accessibility
- [ ] All inputs have associated labels
- [ ] Required fields marked appropriately
- [ ] Error messages linked to inputs
- [ ] Focus management on validation

#### Visual Design
- [ ] Color contrast ≥4.5:1 for normal text
- [ ] Color contrast ≥3:1 for large text
- [ ] Information not conveyed by color alone
- [ ] Motion respects prefers-reduced-motion

### Example Accessible Component

```tsx
// ✅ Good example
function SearchInput({ value, onChange, onSearch }) {
  return (
    <div className="search-container">
      <label htmlFor="search-input" className="sr-only">
        Search documents
      </label>
      <input
        id="search-input"
        type="search"
        value={value}
        onChange={onChange}
        placeholder="Search documents..."
        aria-describedby="search-help"
      />
      <div id="search-help" className="text-sm text-muted">
        Use keywords to find documents
      </div>
      <button
        type="button"
        onClick={onSearch}
        aria-label="Search"
      >
        <SearchIcon aria-hidden="true" />
      </button>
    </div>
  )
}
```

## Testing Requirements

### Unit Tests

All new components and utilities must have unit tests with ≥70% coverage.

```bash
npm test
```

### Accessibility Tests

Add jest-axe tests for all new components:

```typescript
import { render } from '@testing-library/react'
import { axe } from 'jest-axe'
import { YourComponent } from './YourComponent'

describe('YourComponent Accessibility', () => {
  it('should have no accessibility violations', async () => {
    const { container } = render(<YourComponent />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
})
```

### Manual Testing Checklist

Before submitting, verify:

- [ ] Component works with keyboard only
- [ ] Component works with screen reader
- [ ] Focus states are visible
- [ ] Color contrast is sufficient
- [ ] Motion respects prefers-reduced-motion

### How to Test Accessibility

#### Screen Reader Testing
1. Install NVDA (Windows) or use VoiceOver (macOS)
2. Navigate through your component
3. Verify all elements are announced correctly
4. Check that form errors are announced

#### Keyboard Testing
1. Unplug your mouse or use keyboard-only navigation
2. Tab through all interactive elements
3. Verify logical tab order
4. Test Enter/Space/Esc keys

#### Color Contrast Testing
1. Use Chrome DevTools Color Contrast extension
2. Use WebAIM Contrast Checker
3. Test with high contrast mode

## Pull Request Process

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests pass
- [ ] Manual testing completed
- [ ] Accessibility testing completed
- [ ] Cross-browser testing (Chrome, Firefox, Safari, Edge)

## Accessibility
- [ ] jest-axe tests added
- [ ] Keyboard navigation tested
- [ ] Screen reader tested
- [ ] Color contrast validated
- [ ] Motion respects preferences

## Screenshots
If applicable, add screenshots

## Additional Notes
Any additional context
```

### Review Process

1. Automated checks run (tests, linting, accessibility)
2. Code review by at least one team member
3. Accessibility review for UI changes
4. Approval and merge

## Getting Help

### Resources

- [Accessibility Standards](./accessibility-standards.md)
- [Testing Strategy](./architecture/testing-strategy.md)
- [Coding Standards](./architecture/coding-standards.md)
- [WCAG 2.1 Guidelines](https://www.w3.org/TR/WCAG21/)

### Contact

- Create an issue for questions
- Start a discussion in the repository
- Reach out to the maintainers

## Code of Conduct

Please be respectful and inclusive in all interactions. We're committed to providing a welcoming environment for everyone.

---

Thank you for contributing to making Executive AI Advisor accessible to everyone!