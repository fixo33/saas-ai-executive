# Spacing System

Spacing scale and layout tokens extracted from the Lovable prototype.

## Base Unit

**Base:** `0.25rem` (4px)

The spacing system follows a **4px grid** for consistent alignment and rhythm throughout the UI.

## Spacing Scale

| Token | Value (rem) | Value (px) | Usage |
|-------|-------------|------------|-------|
| `2` | 0.5rem | 8px | Tight spacing, icon gaps |
| `3` | 0.75rem | 12px | Component internal spacing |
| `4` | 1rem | 16px | Default element spacing |
| `6` | 1.5rem | 24px | Medium spacing between elements |
| `8` | 2rem | 32px | Large spacing, section padding |
| `12` | 3rem | 48px | Extra large spacing between sections |
| `16` | 4rem | 64px | Major section spacing |
| `20` | 5rem | 80px | Very large spacing |
| `24` | 6rem | 96px | Maximum spacing for hero sections |

## Component-Specific Spacing

### Buttons

**Standard Button Padding:**
- **Value:** `0.5rem 2rem` (8px 32px)
- **Usage:** Primary CTA buttons like "Join the Waitlist"
- **Height:** `h-14` (3.5rem / 56px)

**Small Button Padding:**
- **Value:** `0.5rem 1rem` (8px 16px)
- **Usage:** Compact buttons, navigation items
- **Height:** `h-10` (2.5rem / 40px)

**Button Gap (Icon + Text):**
- **Value:** `0.5rem` (8px)
- **Usage:** Space between icon and button text

### Cards

**Card Padding:**
- **Value:** `0.75rem 1.5rem` (12px 24px)
- **Usage:** Internal padding for feature cards and glassmorphism containers

**Card Gap (Between Cards):**
- **Value:** `1.5rem - 2rem` (24px - 32px)
- **Usage:** Spacing between feature cards in grid layouts

### Sections

**Section Padding (Vertical):**
- **Value:** `3rem - 6rem` (48px - 96px)
- **Usage:** Top and bottom padding for major page sections

**Section Content Gap:**
- **Value:** `2rem - 3rem` (32px - 48px)
- **Usage:** Spacing between section heading and content

## Layout Spacing

### Container Padding

**Desktop:**
- **Horizontal:** `2rem - 4rem` (32px - 64px)
- **Usage:** Left and right padding for main content container

**Mobile:**
- **Horizontal:** `1rem - 1.5rem` (16px - 24px)
- **Usage:** Tighter padding on smaller screens

### Typography Spacing

**Heading → Body Gap:**
- **Value:** `1rem - 1.5rem` (16px - 24px)
- **Usage:** Space between heading and following paragraph

**Paragraph Gap:**
- **Value:** `1rem` (16px)
- **Usage:** Space between consecutive paragraphs

**List Item Gap:**
- **Value:** `0.5rem` (8px)
- **Usage:** Space between list items

## Grid and Flex Gaps

### Feature Grid
- **Column Gap:** `1.5rem - 2rem` (24px - 32px)
- **Row Gap:** `2rem - 3rem` (32px - 48px)
- **Usage:** Spacing in feature card grids

### Icon + Text Pairs
- **Gap:** `0.5rem` (8px)
- **Usage:** Space between icons and adjacent text (e.g., checkmarks with benefits)

## Responsive Spacing

The spacing values scale down on mobile viewports:

| Desktop | Tablet | Mobile |
|---------|--------|--------|
| `6rem` (96px) | `4rem` (64px) | `3rem` (48px) |
| `4rem` (64px) | `3rem` (48px) | `2rem` (32px) |
| `3rem` (48px) | `2rem` (32px) | `1.5rem` (24px) |
| `2rem` (32px) | `1.5rem` (24px) | `1rem` (16px) |

## Tailwind CSS Implementation

```css
/* Example Tailwind classes for spacing tokens */

/* Padding */
.p-2    /* 0.5rem / 8px */
.p-4    /* 1rem / 16px */
.p-6    /* 1.5rem / 24px */
.p-8    /* 2rem / 32px */

/* Margin */
.m-4    /* 1rem / 16px */
.m-6    /* 1.5rem / 24px */
.m-12   /* 3rem / 48px */

/* Gap (Flexbox/Grid) */
.gap-2  /* 0.5rem / 8px */
.gap-4  /* 1rem / 16px */
.gap-6  /* 1.5rem / 24px */
.gap-8  /* 2rem / 32px */

/* Component Padding */
.px-4 py-2   /* Button small: 16px horizontal, 8px vertical */
.px-8 py-2   /* Button large: 32px horizontal, 8px vertical */
.px-6 py-3   /* Card button: 24px horizontal, 12px vertical */
```

## Spacing Principles

1. **Consistency:** Always use spacing scale values, never arbitrary values
2. **Rhythm:** Maintain vertical rhythm by using consistent spacing multiples
3. **Breathing Room:** Provide adequate whitespace around interactive elements (minimum 16px)
4. **Visual Hierarchy:** Use larger spacing to separate major sections
5. **Responsive:** Scale spacing proportionally on smaller viewports

## Accessibility Notes

- **Touch Targets:** Minimum 44px × 44px for buttons (button height meets this with padding)
- **Text Spacing:** Line height of 1.5 for body text provides comfortable reading
- **Focus Indicators:** Ensure 2px minimum spacing around focus rings
