# Contributing to Executive AI Advisor

Thank you for your interest in contributing to the Executive AI Advisor platform! This guide will help you get started with our development practices, design system usage, and contribution workflow.

## Table of Contents

- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Using the Design System](#using-the-design-system)
- [Creating New Components](#creating-new-components)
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

## Using the Design System

Our design system v2.0 provides comprehensive guidelines for consistent UI development. All components must use design tokens from `docs/design-tokens.json`.

### Design Tokens

All styling decisions should be based on our design tokens:

```typescript
// ✅ GOOD - Use semantic color classes
<div className="bg-background text-primary">
  <h1 className="text-primary">Heading</h1>
  <p className="text-secondary">Body text</p>
  <button className="bg-primary hover:bg-primaryHover text-white">
    Primary Action
  </button>
</div>

// ❌ BAD - Hardcoded colors
<div style={{ backgroundColor: '#030712', color: '#FFFFFF' }}>
  <h1 style={{ color: '#FFFFFF' }}>Heading</h1>
</div>
```

### Color Usage

- **Background Colors**: `bg-background`, `bg-card`, `bg-cardHover`
- **Text Colors**: `text-primary` (white), `text-secondary` (gray-300), `text-muted` (gray-400)
- **Interactive Colors**: `bg-primary`, `bg-primaryHover`, `bg-primaryLight`
- **Border Colors**: `border-border`, `border-card`

### Typography

```typescript
// ✅ GOOD - Use semantic typography
<h1 className="text-4xl md:text-6xl font-bold">Hero Title</h1>
<h2 className="text-3xl md:text-5xl font-bold">Section Title</h2>
<h3 className="text-xl font-semibold">Card Title</h3>
<p className="text-base">Body text</p>
<p className="text-sm">Small text</p>

// ❌ BAD - Arbitrary font sizes
<h1 style={{ fontSize: '72px' }}>Title</h1>
```

### Spacing System

Built on a 4px grid system:

```typescript
// ✅ GOOD - Use 4px grid system
<div className="p-4 mb-6 gap-3">
  <div className="p-6">Content</div>
</div>

// ❌ BAD - Arbitrary spacing
<div style={{ padding: '13px', marginBottom: '27px' }}>
  <div style={{ padding: '19px' }}>Content</div>
</div>
```

### Component Examples

```typescript
// Button with correct variants
import { Button } from '@/components/ui/button'

<Button variant="default">Primary Action</Button>
<Button variant="glass">Secondary Action</Button>
<Button variant="outline">Tertiary Action</Button>

// Card with glassmorphism
import { Card } from '@/components/ui/card'

<Card variant="glass">
  <CardHeader>
    <CardTitle>Feature Title</CardTitle>
    <CardDescription>Feature description</CardDescription>
  </CardHeader>
  <CardContent>Content here</CardContent>
</Card>

// Form elements
import { Input, Textarea, Select } from '@/components/ui'

<Input placeholder="Enter email..." />
<Textarea placeholder="Message" rows={4} />
<Select>
  <SelectTrigger>
    <SelectValue placeholder="Choose option" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="option1">Option 1</SelectItem>
  </SelectContent>
</Select>
```

## Creating New Components

### 1. Add shadcn/ui Component

Use the shadcn/ui CLI to add new base components:

```bash
npx shadcn@latest add [component-name]
```

Example:
```bash
npx shadcn@latest add tabs
npx shadcn@latest add popover
```

### 2. Component Development Checklist

**Before Starting Development:**
- [ ] Design review approved in design system
- [ ] Required design tokens exist in `design-tokens.json`
- [ ] Accessibility requirements defined
- [ ] All use cases identified

**During Development:**
- [ ] Use design tokens via Tailwind classes
- [ ] Semantic HTML for accessibility
- [ ] Keyboard navigation support
- [ ] Focus management and indicators
- [ ] ARIA attributes where needed
- [ ] Responsive design (mobile, tablet, desktop)
- [ ] Dark theme compatibility
- [ ] Smooth animations respecting `prefers-reduced-motion`

**Before Submitting PR:**
- [ ] Clean, readable code with TypeScript types
- [ ] JSDoc comments for complex logic
- [ ] Unit tests and accessibility tests
- [ ] Component showcased in design system page
- [ ] No console errors
- [ ] TypeScript compilation passes
- [ ] Linting rules pass

### 3. Component Structure

```typescript
// src/components/custom/MyComponent.tsx
'use client'

import * as React from 'react'
import { cn } from '@/lib/utils' // Utility for className merging

interface MyComponentProps {
  children: React.ReactNode
  className?: string
  variant?: 'default' | 'highlighted'
}

export function MyComponent({
  children,
  className,
  variant = 'default'
}: MyComponentProps) {
  return (
    <div
      className={cn(
        // Base styles
        'p-4 rounded-lg border transition-all duration-300',
        // Variant styles
        variant === 'default' && 'bg-card border-border hover:bg-cardHover',
        variant === 'highlighted' && 'bg-primary/10 border-primary/20 hover:bg-primary/20',
        // Custom classes
        className
      )}
    >
      {children}
    </div>
  )
}
```

### 4. Naming Conventions

- **Files:** PascalCase (`MyComponent.tsx`)
- **Components:** PascalCase (`MyComponent`)
- **Props:** camelCase (`isLoading`, `onSubmit`)
- **CSS Classes:** kebab-case (`my-component`)

### 5. TypeScript Best Practices

```typescript
// Always define proper types
interface ButtonProps {
  children: React.ReactNode
  onClick?: () => void
  disabled?: boolean
  variant?: 'primary' | 'secondary'
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

// Export types for reuse
export type { ButtonProps }
```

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

## Design System Resources

### Documentation

- **[Design System Overview](./design-system.md)** - Complete design system guide
- **[Design Tokens](./design-tokens.json)** - Machine-readable token definitions
- **[Component Showcase](/design-system)** - Interactive component examples
- **[Color Reference](./design-system/color-palette.md)** - Detailed color information
- **[Typography Guide](./design-system/typography.md)** - Typography implementation
- **[Spacing System](./design-system/spacing.md)** - Spacing scale reference

### Tools and Resources

- **Figma**: Design files (if available, planned for Phase 2)
- **Color Contrast Checker**: [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- **Accessibility Testing**: [axe DevTools](https://www.deque.com/axe/devtools/)
- **Screen Readers**: Test with NVDA (Windows), VoiceOver (Mac)

### Component Review Process

When creating new components:

1. **Design Review**: Ensure component follows design system principles
2. **Accessibility Review**: Verify WCAG 2.1 AA compliance
3. **Code Review**: Check TypeScript, testing, and best practices
4. **Integration Test**: Verify component works in actual application context
5. **Documentation**: Add component to design system showcase

## Code of Conduct

Please be respectful and inclusive in all interactions. We're committed to providing a welcoming environment for everyone.

---

Thank you for contributing to making Executive AI Advisor accessible to everyone!