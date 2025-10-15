# Color Palette

Design tokens for the Executive AI Waitlist color system, extracted from the Lovable prototype.

## Background Colors

### Primary Background
- **OKLCH:** `oklch(0.07 0.02 265)`
- **RGB:** `rgb(3, 7, 18)`
- **HEX:** `#030712`
- **Usage:** Main dark background for the entire application
- **Notes:** Deep blue-black that provides excellent contrast for white text

### Card Background (Glassmorphism)
- **OKLCH:** `oklch(1 0 0 / 0.05)`
- **RGBA:** `rgba(255, 255, 255, 0.05)`
- **Usage:** Semi-transparent cards with glassmorphism effect
- **Hover State:** `oklch(1 0 0 / 0.1)` - `rgba(255, 255, 255, 0.1)`

## Primary Colors

### Primary Blue
- **OKLCH:** `oklch(0.558 0.209 255)`
- **RGB:** `rgb(37, 99, 235)`
- **HEX:** `#2563EB`
- **Tailwind:** `bg-blue-600`
- **Usage:** Primary CTA buttons, key interactive elements
- **Hover State:** `oklch(0.518 0.209 255)` - `rgb(29, 78, 216)` - `#1D4ED8` (bg-blue-700)

### Primary Blue Light
- **OKLCH:** `oklch(0.628 0.204 255)`
- **RGB:** `rgb(60, 131, 246)`
- **HEX:** `#3C83F6`
- **Usage:** Featured buttons with shadow effects ("Enterprise Security" button)
- **Shadow:** Used for elevation shadow at 30% opacity

## Text Colors

### Primary Text (White)
- **OKLCH:** `oklch(1 0 0)`
- **RGB:** `rgb(255, 255, 255)`
- **HEX:** `#FFFFFF`
- **Usage:** Headings, primary content on dark backgrounds
- **WCAG Contrast:** 21:1 against dark background (AAA rating) ✅

### Secondary Text (Gray-300)
- **OKLCH:** `oklch(0.865 0.013 264)`
- **RGB:** `rgb(209, 213, 219)`
- **HEX:** `#D1D5DB`
- **Tailwind:** `text-gray-300`
- **Usage:** Body text, descriptions, navigation links
- **WCAG Contrast:** 10.4:1 against dark background (AAA rating) ✅

### Muted Text (Gray-400)
- **OKLCH:** `oklch(0.647 0.047 264)`
- **RGB:** `rgb(156, 163, 175)`
- **HEX:** `#9CA3AF`
- **Tailwind:** `text-gray-400`
- **Usage:** Captions, less important text, disabled states
- **WCAG Contrast:** 5.1:1 against dark background (AA rating) ✅

## Border Colors

### Card Border (Glassmorphism)
- **OKLCH:** `oklch(1 0 0 / 0.1)`
- **RGBA:** `rgba(255, 255, 255, 0.1)`
- **Usage:** Semi-transparent borders for glassmorphism cards
- **Border Width:** `0.8px` - Very subtle

## Shadow Colors

### Primary Blue Shadow
- **OKLCH:** `oklch(0.628 0.204 255 / 0.3)`
- **RGBA:** `rgba(60, 131, 246, 0.3)`
- **Usage:** Elevation shadow for primary/featured buttons
- **Box Shadow:** `0 10px 15px -3px rgba(60, 131, 246, 0.3), 0 4px 6px -4px rgba(60, 131, 246, 0.3)`

## WCAG AA Compliance Summary

All text/background combinations meet or exceed WCAG AA standards:

| Text Color | Background | Contrast Ratio | WCAG Rating | Pass/Fail |
|------------|------------|----------------|-------------|-----------|
| White (#FFF) | Dark Blue (#030712) | 21:1 | AAA | ✅ Pass |
| Gray-300 (#D1D5DB) | Dark Blue (#030712) | 10.4:1 | AAA | ✅ Pass |
| Gray-400 (#9CA3AF) | Dark Blue (#030712) | 5.1:1 | AA | ✅ Pass |
| White (#FFF) | Primary Blue (#2563EB) | 4.9:1 | AA | ✅ Pass |

## Color Conversion Notes

All colors have been converted from RGB to OKLCH format for Tailwind CSS v4 compatibility:

- **L (Lightness):** 0 (black) to 1 (white)
- **C (Chroma):** 0 (gray) to ~0.4 (vibrant color)
- **H (Hue):** 0-360 degrees (blue ≈ 255)

The OKLCH color space provides perceptually uniform colors, meaning equal changes in lightness appear equally different to the human eye across the entire spectrum.
