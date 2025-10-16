# Design System v2.0

The complete design system for Executive AI Advisor - a comprehensive guide to our design tokens, components, and usage patterns.

## Table of Contents

- [Version History](#version-history)
- [Color Palette](#color-palette)
- [Typography](#typography)
- [Spacing System](#spacing-system)
- [Components](#components)
- [Design Principles](#design-principles)
- [Do's and Don'ts](#dos-and-donts)
- [Accessibility](#accessibility)
- [Contributing](#contributing)

## Version History

### v2.0 - Epic 6 Design System Update (2025-10-16)
**Major redesign with blue/purple gradients and glassmorphism effects**

- **New Color System:** OKLCH-based color palette with improved contrast
- **Glassmorphism:** Semi-transparent cards with backdrop blur effects
- **Updated Components:** All shadcn/ui components updated with new variants
- **Typography Refined:** Improved font scale and hierarchy
- **Performance Optimized:** Bundle sizes within targets, Lighthouse ≥90
- **Accessibility:** WCAG 2.1 Level AA compliance validated

**Breaking Changes:** None - backward compatible with v1.0 component structure

### v1.0 - Initial Design System
- Simple gray/blue color scheme
- Basic shadcn/ui components
- Simple dark mode support

## Color Palette

Our color system is built on OKLCH for perceptually uniform colors and excellent contrast ratios.

### Background Colors

| Color | OKLCH | RGB | HEX | Usage |
|-------|-------|-----|-----|-------|
| **Primary Background** | `oklch(0.07 0.02 265)` | `rgb(3, 7, 18)` | `#030712` | Main dark background |
| **Card Background** | `oklch(1 0 0 / 0.05)` | `rgba(255, 255, 255, 0.05)` | - | Glassmorphism cards |
| **Card Hover** | `oklch(1 0 0 / 0.1)` | `rgba(255, 255, 255, 0.1)` | - | Card hover state |

### Primary Colors

| Color | OKLCH | RGB | HEX | Tailwind | Usage |
|-------|-------|-----|-----|----------|-------|
| **Primary** | `oklch(0.558 0.209 255)` | `rgb(37, 99, 235)` | `#2563EB` | `bg-blue-600` | Primary CTAs |
| **Primary Hover** | `oklch(0.518 0.209 255)` | `rgb(29, 78, 216)` | `#1D4ED8` | `bg-blue-700` | Button hover |
| **Primary Light** | `oklch(0.628 0.204 255)` | `rgb(60, 131, 246)` | `#3C83F6` | `bg-blue-500` | Featured elements |

### Text Colors

| Color | OKLCH | RGB | HEX | Tailwind | WCAG Contrast |
|-------|-------|-----|-----|----------|---------------|
| **Primary Text** | `oklch(1 0 0)` | `rgb(255, 255, 255)` | `#FFFFFF` | `text-white` | 21:1 (AAA) |
| **Secondary Text** | `oklch(0.865 0.013 264)` | `rgb(209, 213, 219)` | `#D1D5DB` | `text-gray-300` | 10.4:1 (AAA) |
| **Muted Text** | `oklch(0.647 0.047 264)` | `rgb(156, 163, 175)` | `#9CA3AF` | `text-gray-400` | 5.1:1 (AA) |

### Border & Shadow Colors

| Element | OKLCH | RGBA | Usage |
|---------|-------|------|-------|
| **Card Border** | `oklch(1 0 0 / 0.1)` | `rgba(255, 255, 255, 0.1)` | Glassmorphism borders |
| **Primary Shadow** | `oklch(0.628 0.204 255 / 0.3)` | `rgba(60, 131, 246, 0.3)` | Button elevation |

## Typography

### Font Family
**Primary:** Inter, sans-serif (currently using Geist Sans - similar aesthetic)

### Font Size Scale

| Element | Size | Line Height | Weight | Usage |
|---------|------|-------------|--------|-------|
| **H1** | `4.5rem` (72px) | `1` (72px) | `700` | Hero headings |
| **H2** | `3rem` (48px) | `1` (48px) | `700` | Section headings |
| **H3** | `1.25rem` (20px) | `1.4` (28px) | `600` | Card titles |
| **Body Large** | `1.5rem` (24px) | `1.333` (32px) | `400` | Hero descriptions |
| **Body** | `1rem` (16px) | `1.5` (24px) | `400` | Standard text |
| **Small** | `0.875rem` (14px) | `1.5` (21px) | `500` | Buttons, UI elements |

### Font Weight Scale
- **Regular (400):** Body text, descriptions
- **Medium (500):** Button text, navigation
- **Semibold (600):** H3 headings, card titles
- **Bold (700):** H1, H2 headings

## Spacing System

Built on a 4px base unit grid for consistent spacing throughout the application.

### Base Scale
**Base Unit:** `0.25rem` (4px)

### Spacing Scale

| Token | Value | Pixels | Usage |
|-------|-------|--------|-------|
| `2` | `0.5rem` | 8px | Small gaps |
| `3` | `0.75rem` | 12px | Card padding |
| `4` | `1rem` | 16px | Standard spacing |
| `6` | `1.5rem` | 24px | Section spacing |
| `8` | `2rem` | 32px | Large spacing |
| `12` | `3rem` | 48px | Hero spacing |
| `16` | `4rem` | 64px | Page sections |
| `20` | `5rem` | 80px | Extra large |
| `24` | `6rem` | 96px | Maximum spacing |

### Component Spacing
- **Button Padding:** `0.5rem 2rem` (8px 32px)
- **Small Button:** `0.5rem 1rem` (8px 16px)
- **Card Padding:** `0.75rem 1.5rem` (12px 24px)

## Components

### Button Variants

```typescript
import { Button } from "@/components/ui/button"

// Primary CTA
<Button className="bg-primary hover:bg-primaryHover text-white">
  Join Waitlist
</Button>

// Secondary
<Button variant="outline" className="border-input text-secondary">
  Learn More
</Button>

// Ghost
<Button variant="ghost" className="text-secondary hover:text-primary">
  Cancel
</Button>

// Destructive
<Button variant="destructive">
  Delete
</Button>
```

### Card Variants

```typescript
import { Card } from "@/components/ui/card"

// Glassmorphism Card (default)
<Card className="bg-card border border-card hover:bg-cardHover">
  <CardHeader>
    <CardTitle>Feature Title</CardTitle>
  </CardHeader>
  <CardContent>
    Content here
  </CardContent>
</Card>

// Default Card
<Card variant="default" className="bg-background border-border">
  Content
</Card>
```

### Badge Variants

```typescript
import { Badge } from "@/components/ui/badge"

<Badge>Default</Badge>
<Badge variant="success">Success</Badge>
<Badge variant="warning">Warning</Badge>
<Badge variant="destructive">Error</Badge>
<Badge variant="outline">Outline</Badge>
```

### Form Components

```typescript
import { Input, Textarea, Select } from "@/components/ui"

// Input
<Input
  placeholder="Enter email"
  className="bg-background border-border text-primary"
/>

// Textarea
<Textarea
  placeholder="Message"
  className="bg-background border-border text-primary"
/>

// Select
<Select>
  <SelectTrigger className="bg-background border-border">
    <SelectValue placeholder="Choose option" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="option1">Option 1</SelectItem>
  </SelectContent>
</Select>
```

## Design Principles

### 1. Glassmorphism Aesthetic
- Semi-transparent backgrounds with backdrop blur
- Subtle borders and shadows for depth
- Maintains readability while creating visual hierarchy

### 2. High Contrast Accessibility
- All text combinations meet WCAG AA standards (4.5:1 minimum)
- Primary text meets AAA standards (21:1)
- Clear visual hierarchy through contrast

### 3. Consistent Spacing
- 4px grid system for predictable layouts
- Consistent padding and margins across components
- Responsive scaling maintained across breakpoints

### 4. Expressive Color Palette
- Blue/purple gradient theme for modern appeal
- Purposeful use of color for CTAs and states
- Semantic color naming for maintainability

## Do's and Don'ts

### ✅ Do's

- **Use glassmorphism** for overlay cards and modals
- **Apply primary blue** for main CTAs and important actions
- **Maintain contrast ratios** of 4.5:1 or higher
- **Use semantic color classes** (`bg-primary`, `text-secondary`)
- **Respect reduced motion** preferences
- **Test keyboard navigation** on all interactive elements
- **Include alt text** for images and icons

### ❌ Don'ts

- **Overuse glassmorphism** on every element (performance impact)
- **Use primary blue** for every button (reduces emphasis)
- **Hardcode colors** in components (use Tailwind classes)
- **Create animations** longer than 500ms (feels sluggish)
- **Use gray text** on gray backgrounds (fails accessibility)
- **Skip focus states** on interactive elements
- **Ignore mobile responsiveness**

## Accessibility

### WCAG 2.1 Level AA Compliance

✅ **Color Contrast**
- Normal text: ≥4.5:1 contrast ratio
- Large text: ≥3:1 contrast ratio
- All combinations validated

✅ **Keyboard Navigation**
- Logical tab order maintained
- Visible focus indicators
- All functionality accessible via keyboard

✅ **Screen Reader Support**
- Semantic HTML elements used
- ARIA labels where needed
- Alt text for meaningful images

✅ **Motion Preferences**
- `prefers-reduced-motion` respected
- No essential content conveyed through animation alone

### Testing Checklist
- [ ] Automated axe testing (jest-axe)
- [ ] Manual keyboard navigation testing
- [ ] Screen reader testing (NVDA, VoiceOver)
- [ ] Color contrast validation
- [ ] Mobile accessibility testing

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for detailed guidelines on:

- Using the design system
- Creating new components
- Accessibility requirements
- Testing procedures
- Code review checklist

## Additional Resources

- [Design Tokens Reference](./design-system/tokens-reference.md) - Complete token definitions
- [Color Palette Details](./design-system/color-palette.md) - In-depth color analysis
- [Typography Guide](./design-system/typography.md) - Typography implementation details
- [Spacing System](./design-system/spacing.md) - Spacing scale reference
- [Visual Comparison](./design-system/visual-comparison.md) - Before/after comparison
- [WCAG Validation](./design-system/wcag-contrast-validation.md) - Accessibility compliance report

## Interactive Showcase

Visit `/design-system` to see all components in action with:
- Interactive examples
- Code snippets
- Copy-to-clipboard functionality
- Variant demonstrations
- Accessibility information