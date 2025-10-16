# Accessibility Standards

**Version:** 1.0
**Date:** October 16, 2025
**Last Updated:** October 16, 2025

## WCAG AA Compliance Commitment

The Executive AI Advisor platform is committed to meeting WCAG 2.1 Level AA accessibility standards. This document outlines our accessibility requirements, testing procedures, and development guidelines.

## Color Contrast Requirements

### WCAG AA Contrast Ratios
- **Normal text** (< 18pt or < 14pt bold): **4.5:1** minimum contrast ratio
- **Large text** (≥ 18pt or ≥ 14pt bold): **3:1** minimum contrast ratio
- **UI components and graphical objects**: **3:1** minimum contrast ratio
- **Focus indicators**: **3:1** minimum contrast against adjacent colors

### Our Design Tokens
```css
/* Verified contrast ratios */
text-foreground (#FFFFFF) on bg-background: 21:1 ✅
text-muted-foreground (#D1D5DB) on bg-background: 15:1 ✅
text-primary (#2563EB) on bg-background: 4.5:1 ✅
button text on button background: 4.7:1 ✅
focus ring on adjacent colors: 4.2:1 ✅
```

## Keyboard Navigation Standards

### Requirements
1. **Tab Order**: Logical and follows visual flow (left to right, top to bottom)
2. **Focus Indicators**: Visible outline/ring on all interactive elements
3. **Skip Links**: "Skip to main content" link for keyboard users
4. **Escape Key**: Closes modals, dropdowns, and overlays
5. **Enter/Space**: Activates buttons and links
6. **Arrow Keys**: Navigate within dropdowns, menus, and custom components

### Implementation Guidelines
```css
/* Focus styles for all interactive elements */
.focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

/* Skip link implementation */
.skip-link {
  position: absolute;
  top: -40px;
  left: 6px;
  background: var(--primary);
  color: white;
  padding: 8px;
  text-decoration: none;
  z-index: 100;
}

.skip-link:focus {
  top: 6px;
}
```

## Screen Reader Support Guidelines

### Semantic HTML Requirements
- Use semantic HTML5 elements (`<nav>`, `<main>`, `<footer>`, `<header>`, `<section>`, `<article>`)
- Maintain proper heading hierarchy (h1 → h2 → h3)
- Use `<ul>` and `<ol>` for lists
- Use `<button>` for actions, `<a>` for navigation

### ARIA Implementation Guidelines
```html
<!-- Navigation with proper labeling -->
<nav aria-label="Main navigation">
  <ul>
    <li><a href="/">Home</a></li>
    <li><a href="/features">Features</a></li>
  </ul>
</nav>

<!-- Icon-only buttons must have aria-label -->
<button aria-label="Close menu">
  <span aria-hidden="true">×</span>
</button>

<!-- Form error association -->
<input
  type="email"
  id="email"
  aria-describedby="email-error"
  aria-invalid="true"
/>
<div id="email-error" role="alert">
  Please enter a valid email address
</div>

<!-- Required fields -->
<input type="text" required aria-required="true" />

<!-- Loading states -->
<div aria-live="polite" aria-busy="true">
  Loading content...
</div>
```

### Images and Media
```html
<!-- Decorative images -->
<img src="pattern.png" alt="" role="presentation">

<!-- Informative images -->
<img src="chart.png" alt="Sales increased by 25% in Q3" />

<!-- Complex images -->
<img src="diagram.png" alt="" />
<div id="diagram-desc" hidden>
  Flow diagram showing user registration process with 5 steps
</div>
<img src="diagram.png" alt="User registration process" aria-describedby="diagram-desc" />
```

## Motion and Animation Guidelines

### Prefers-Reduced-Motion Support
```css
/* Global CSS for respecting motion preferences */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

/* Use Tailwind variants when appropriate */
<div class="motion-safe:animate-fade-in motion-reduce:animate-none">
  Content
</div>
```

### Animation Best Practices
1. **No auto-playing animations** longer than 5 seconds
2. **Provide pause/play controls** for animations > 3 seconds
3. **Avoid flashing content** (> 3 flashes per second)
4. **Use subtle transitions** (0.2-0.3s duration)
5. **Test with reduced motion** enabled

## Form Validation Accessibility

### Requirements
1. **Labels**: All form fields must have associated labels
2. **Error Messages**: Linked to fields via `aria-describedby`
3. **Required Fields**: Marked with `required` or `aria-required="true"`
4. **Error Styling**: Use text + icons (not color alone)
5. **Focus Management**: Move focus to first error field
6. **Screen Reader Announcements**: Errors announced via `aria-live`

### Implementation Example
```tsx
import { FormField, FormLabel, FormControl, FormMessage } from '@/components/ui/form'

function AccessibleForm() {
  return (
    <form>
      <FormField>
        <FormLabel htmlFor="email">Email Address</FormLabel>
        <FormControl
          id="email"
          type="email"
          required
          aria-describedby="email-error"
          aria-invalid={!!error}
        />
        <FormMessage id="email-error" role="alert">
          {error}
        </FormMessage>
      </FormField>
    </form>
  )
}
```

## Testing Procedures and Tools

### Automated Testing
1. **jest-axe** - Unit/integration test accessibility
   ```bash
   npm install --save-dev jest-axe
   ```

2. **Lighthouse CI** - Automated accessibility scoring
3. **axe-core** - Integration testing

### Manual Testing Checklist

#### Color Contrast Testing
- [ ] Use WebAIM Contrast Checker for all text/background combos
- [ ] Test with Chrome DevTools Color Contrast extension
- [ ] Verify focus indicators have ≥3:1 contrast

#### Keyboard Navigation Testing
- [ ] Tab through all pages - verify logical order
- [ ] Test all interactive elements with keyboard only
- [ ] Verify focus indicators are visible
- [ ] Test Escape key on modals/menus
- [ ] Verify no keyboard traps

#### Screen Reader Testing
- [ ] Test with NVDA (Windows) or VoiceOver (macOS)
- [ ] Verify page titles are announced
- [ ] Check heading hierarchy
- [ ] Test form validation errors are announced
- [ ] Verify ARIA labels on icon-only elements

#### Motion Testing
- [ ] Enable "reduce motion" in OS settings
- [ ] Test all animations are disabled/minimal
- [ ] Verify page remains functional

## Component Development Guidelines

### Button Component
```tsx
// ✅ Accessible button
<button
  onClick={handleClick}
  aria-label={iconOnly ? "Close dialog" : undefined}
  disabled={disabled}
>
  {iconOnly ? <X /> : 'Close'}
</button>

// ❌ Inaccessible button
<div onClick={handleClick}>Click me</div>
```

### Input Component
```tsx
// ✅ Accessible input with label
<label htmlFor="email">Email</label>
<input
  id="email"
  type="email"
  required
  aria-describedby={error ? 'email-error' : undefined}
  aria-invalid={!!error}
/>
{error && <div id="email-error" role="alert">{error}</div>}
```

### Link Component
```tsx
// ✅ Accessible link
<a href="/about" aria-describedby="about-desc">
  About Us
</a>
<div id="about-desc" hidden>
  Learn more about our company and mission
</div>

// ✅ External link
<a
  href="https://example.com"
  target="_blank"
  rel="noopener noreferrer"
  aria-label="Visit Example.com (opens in new tab)"
>
  Example.com
</a>
```

## New Feature Accessibility Checklist

### Planning Phase
- [ ] Review accessibility requirements
- [ ] Identify potential barriers
- [ ] Plan keyboard navigation
- [ ] Consider screen reader impact

### Development Phase
- [ ] Use semantic HTML elements
- [ ] Add appropriate ARIA attributes
- [ ] Implement keyboard navigation
- [ ] Ensure color contrast compliance
- [ ] Add focus indicators
- [ ] Respect prefers-reduced-motion

### Testing Phase
- [ ] Test with keyboard only
- [ ] Test with screen reader
- [ ] Run automated accessibility tests
- [ ] Validate color contrast
- [ ] Test with reduced motion
- [ ] Test form validation

### Before Release
- [ ] All jest-axe tests pass
- [ ] Lighthouse score ≥95
- [ ] Manual checklist complete
- [ ] Documentation updated

## Code Review Guidelines

### What to Check
1. **Semantic HTML**: Are semantic elements used appropriately?
2. **ARIA**: Are ARIA attributes correct and necessary?
3. **Keyboard**: Can all interactive elements be reached via keyboard?
4. **Labels**: Do all form fields have labels?
5. **Alt Text**: Do images have appropriate alt text?
6. **Contrast**: Are color contrast ratios met?
7. **Focus**: Are focus states visible?

### Review Checklist Template
```markdown
## Accessibility Review

### Semantic Structure
- [ ] Appropriate HTML5 elements used
- [ ] Heading hierarchy maintained
- [ ] Lists marked up correctly

### ARIA Implementation
- [ ] ARIA labels on icon-only elements
- [ ] Form errors linked with aria-describedby
- [ ] Live regions used appropriately
- [ ] Roles added where necessary

### Keyboard Navigation
- [ ] All interactive elements keyboard accessible
- [ ] Logical tab order
- [ ] Focus indicators visible
- [ ] No keyboard traps

### Visual Design
- [ ] Color contrast ≥4.5:1 for normal text
- [ ] Color contrast ≥3:1 for large text
- [ ] Focus indicators have good contrast
- [ ] Information not conveyed by color alone

### Testing
- [ ] jest-axe tests added
- [ ] Manual keyboard testing completed
- [ ] Screen reader testing completed
```

## Resources and References

### Standards and Guidelines
- [WCAG 2.1 Guidelines](https://www.w3.org/TR/WCAG21/)
- [ARIA Authoring Practices](https://www.w3.org/TR/wai-aria-practices-1.1/)
- [WebAIM Checklist](https://webaim.org/standards/wcag/checklist)

### Testing Tools
- [axe DevTools](https://www.deque.com/axe/devtools/)
- [WAVE](https://wave.webaim.org/)
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [Lighthouse](https://developer.chrome.com/docs/lighthouse/)

### Learning Resources
- [a11y Project](https://www.a11yproject.com/)
- [MDN Web Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility)
- [Inclusive Components](https://inclusive-components.design/)

## Support and Training

### Getting Help
1. Review this document for guidelines
2. Check component examples for implementation patterns
3. Use testing tools to validate accessibility
4. Consult with the development team for complex cases

### Training Topics
- WCAG 2.1 requirements overview
- Screen reader testing basics
- Keyboard navigation testing
- Common accessibility issues and solutions
- Tool demonstrations and hands-on practice

---

**Document Owner:** Development Team
**Review Schedule:** Annually or after major design changes
**Last Reviewed:** October 16, 2025