# Design Tokens Reference Guide

**Version:** 2.0  
**Source:** Lovable Prototype (https://executiveaiwaitlist.lovable.app/)  
**Last Updated:** 2025-01-13  
**Status:** Ready for Story 6.2 Implementation

This document serves as the master reference for all design tokens extracted from the Lovable prototype. Use this guide to understand the complete design system before implementing in Story 6.2.

---

## Table of Contents

1. [Quick Reference](#quick-reference)
2. [Color Palette](#color-palette)
3. [Typography System](#typography-system)
4. [Spacing Scale](#spacing-scale)
5. [Border & Shape System](#border--shape-system)
6. [Shadow & Blur Effects](#shadow--blur-effects)
7. [Animation & Transitions](#animation--transitions)
8. [Implementation Guidelines](#implementation-guidelines)
9. [Related Documentation](#related-documentation)

---

## Quick Reference

### Token File Location
```
docs/design-tokens.json
```

### Documentation Files
- **Color Palette:** `color-palette.md`
- **Typography:** `typography.md`
- **Spacing:** `spacing.md`
- **Visual Comparison:** `visual-comparison.md`
- **WCAG Validation:** `wcag-contrast-validation.md`

### Key Design Principles
1. **Dark Premium Aesthetic:** Deep blue-black background (#030712)
2. **High Contrast:** WCAG AAA compliant (21:1 white on dark)
3. **Glassmorphism:** Semi-transparent cards with frosted borders
4. **Bold Typography:** Large heading scale (72px H1)
5. **Generous Spacing:** 48-96px section padding

---

## Color Palette

### Primary Colors

| Token | OKLCH | RGB | Hex | WCAG Contrast | Usage |
|-------|-------|-----|-----|---------------|-------|
| `background-primary` | `oklch(0.07 0.02 265)` | `rgb(3, 7, 18)` | `#030712` | - | Main background |
| `primary` | `oklch(0.558 0.209 255)` | `rgb(37, 99, 235)` | `#2563EB` | 4.9:1 (AA) | CTA buttons |
| `primary-light` | `oklch(0.635 0.195 255)` | `rgb(60, 131, 246)` | `#3C83F6` | - | Featured elements |
| `text-primary` | `oklch(1 0 0)` | `rgb(255, 255, 255)` | `#FFFFFF` | 21:1 (AAA) | Primary text |
| `text-secondary` | `oklch(0.855 0.01 250)` | `rgb(209, 213, 219)` | `#D1D5DB` | 10.4:1 (AAA) | Secondary text |
| `text-muted` | `oklch(0.673 0.015 250)` | `rgb(156, 163, 175)` | `#9CA3AF` | 5.1:1 (AA) | Muted text |

### Glassmorphism Colors

| Token | Value | Usage |
|-------|-------|-------|
| `glass-background` | `rgba(255, 255, 255, 0.05)` | Card backgrounds |
| `glass-border` | `rgba(255, 255, 255, 0.1)` | Card borders |
| `glass-background-hover` | `rgba(255, 255, 255, 0.1)` | Hover state |

**Full Documentation:** [color-palette.md](./color-palette.md)

---

## Typography System

### Font Families

| Token | Value |
|-------|-------|
| `sans` | `'Inter', -apple-system, sans-serif` |
| `mono` | `'JetBrains Mono', Consolas, monospace` |

### Type Scale

| Element | Size | Weight | Line Height | Letter Spacing |
|---------|------|--------|-------------|----------------|
| H1 | 72px (4.5rem) | 700 | 1 | -0.02em |
| H2 | 48px (3rem) | 700 | 1 | -0.01em |
| H3 | 20px (1.25rem) | 600 | 1.4 | 0 |
| Body Large | 24px (1.5rem) | 400 | 1.33 | 0 |
| Body | 16px (1rem) | 400 | 1.5 | 0 |
| Small | 14px (0.875rem) | 400 | 1.43 | 0 |

**Full Documentation:** [typography.md](./typography.md)

---

## Spacing Scale

### Base: 4px Grid

| Token | rem | px | Usage |
|-------|-----|-----|-------|
| `spacing-2` | 0.5rem | 8px | Tight spacing |
| `spacing-4` | 1rem | 16px | Default spacing |
| `spacing-6` | 1.5rem | 24px | Component padding |
| `spacing-8` | 2rem | 32px | Component margins |
| `spacing-12` | 3rem | 48px | Section padding (mobile) |
| `spacing-16` | 4rem | 64px | Section padding (tablet) |
| `spacing-24` | 6rem | 96px | Section padding (desktop) |

### Component Padding

- **Buttons (Large):** 8px × 32px
- **Buttons (Small):** 8px × 16px
- **Cards (Standard):** 12px × 24px
- **Cards (Featured):** 24px × 32px

**Full Documentation:** [spacing.md](./spacing.md)

---

## Border & Shape System

### Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| `radius-sm` | 6px | Inputs, small buttons |
| `radius-md` | 8px | Buttons, cards |
| `radius-lg` | 12px | Large cards, modals |

---

## Shadow & Blur Effects

### Shadows

**Primary Blue Shadow:**
```css
box-shadow: 0 10px 15px -3px rgba(60, 131, 246, 0.3), 
            0 4px 6px -4px rgba(60, 131, 246, 0.3);
```

### Blur

| Token | Value | Usage |
|-------|-------|-------|
| `backdrop-blur-glass` | 12px | Glassmorphism cards |

---

## Animation & Transitions

### Duration

| Token | Value | Usage |
|-------|-------|-------|
| `duration-fast` | 150ms | Color changes |
| `duration-normal` | 300ms | Movements |

### Easing

```
cubic-bezier(0.4, 0, 0.2, 1)
```

**Standard Pattern:**
```css
transition: all 300ms cubic-bezier(0.4, 0, 0.2, 1);
```

---

## Implementation Guidelines

### Story 6.2 Checklist

**Phase 1: Tailwind Configuration**
- [ ] Update `globals.css` with `@theme` directive
- [ ] Import OKLCH color values
- [ ] Configure spacing scale
- [ ] Define typography scale

**Phase 2: Component Updates**
- [ ] Button components
- [ ] Glassmorphism cards
- [ ] Typography hierarchy
- [ ] Layout spacing

**Phase 3: Validation**
- [ ] Visual comparison with Lovable
- [ ] WCAG contrast verification
- [ ] Cross-browser testing
- [ ] Responsive breakpoint testing

### Token Usage Example

**Primary Button:**
```html
<button class="bg-primary text-primary px-8 py-2 rounded-md 
               font-semibold text-sm hover:bg-primary-dark 
               transition-colors duration-fast">
  Get Started
</button>
```

**Glassmorphism Card:**
```html
<div class="bg-glass-background border border-glass-border 
            rounded-lg p-6 backdrop-blur-glass 
            hover:bg-glass-background-hover 
            transition-all duration-normal">
  <!-- Content -->
</div>
```

---

## Related Documentation

### Design System Files
1. **design-tokens.json** - Machine-readable tokens
2. **color-palette.md** - Color documentation
3. **typography.md** - Font system
4. **spacing.md** - Spacing system
5. **visual-comparison.md** - Before/after comparison
6. **wcag-contrast-validation.md** - Accessibility report

### Story Files
- **6.1.story.md** - This story (token extraction)
- **6.2.*.md** - Next story (Tailwind implementation)

---

**Document Status:** ✅ Complete and ready for Story 6.2 implementation
