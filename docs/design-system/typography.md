# Typography System

Typography scale extracted from the Lovable prototype for the Executive AI Waitlist project.

## Font Family

**Primary Font:** Inter, sans-serif

- **Source:** Google Fonts or system fallback
- **Usage:** Used for all text elements throughout the application
- **Characteristics:** Modern, clean, highly readable sans-serif optimized for screens
- **Currently Used:** The project already uses Geist Sans, which is similar in aesthetic to Inter

## Font Size Scale

### H1 - Hero Heading
- **Size:** `4.5rem` (72px)
- **Line Height:** `1` (72px)
- **Weight:** `700` (Bold)
- **Letter Spacing:** normal
- **Usage:** Main page title, hero section
- **Example:** "Executive AI Advisor: Your Strategic Partner"

### H2 - Section Headings
- **Size:** `3rem` (48px)
- **Line Height:** `1` (48px)
- **Weight:** `700` (Bold)
- **Letter Spacing:** normal
- **Color:** White (`#FFFFFF`)
- **Usage:** Major section headings
- **Example:** "Work Smarter with Your Company's Complete Context"

### H3 - Subsection Headings
- **Size:** `1.25rem` (20px)
- **Line Height:** `1.4` (28px)
- **Weight:** `600` (Semibold)
- **Color:** White (`#FFFFFF`)
- **Usage:** Card titles, feature headings
- **Example:** "End-to-End Encryption"

### Body Large - Hero Description
- **Size:** `1.5rem` (24px)
- **Line Height:** `1.333` (32px)
- **Weight:** `400` (Regular)
- **Color:** Gray-300 (`#D1D5DB`)
- **Usage:** Hero section description, large paragraphs
- **Example:** Hero tagline text

### Body - Default Text
- **Size:** `1rem` (16px)
- **Line Height:** `1.5` (24px)
- **Weight:** `400` (Regular)
- **Color:** Gray-300 (`#D1D5DB`)
- **Usage:** Standard body text, descriptions
- **Example:** Paragraph text throughout the page

### Small - UI Elements
- **Size:** `0.875rem` (14px)
- **Line Height:** `1.5` (21px)
- **Weight:** `500` (Medium) for buttons, `400` (Regular) for captions
- **Usage:** Button text, small UI elements, form labels
- **Example:** "Join the Waitlist" button text

## Font Weight Scale

| Weight | Value | Usage |
|--------|-------|-------|
| **Regular** | 400 | Body text, descriptions, paragraphs |
| **Medium** | 500 | Button text, navigation links, emphasized text |
| **Semibold** | 600 | H3 headings, card titles, medium emphasis |
| **Bold** | 700 | H1 and H2 headings, strong emphasis |

## Line Height Guidelines

- **Headings (H1, H2):** `1` - Tight line height for maximum impact
- **H3:** `1.4` - Comfortable spacing for readability
- **Body:** `1.5` - Standard relaxed line height for optimal reading
- **Body Large:** `1.333` - Slightly tighter for visual balance with larger text

## Letter Spacing

- **All Text:** `normal` - Default letter spacing
- **No custom tracking** applied in the Lovable prototype

## Typography Hierarchy Examples

```
H1 (72px/700) - "Executive AI Advisor: Your Strategic Partner"
  ↓
H2 (48px/700) - "Work Smarter with Your Company's Complete Context"
  ↓
Body Large (24px/400) - Hero description paragraph
  ↓
H3 (20px/600) - "End-to-End Encryption"
  ↓
Body (16px/400) - Standard paragraph text
  ↓
Small (14px/500) - Button labels and UI text
```

## Responsive Typography Notes

The extracted sizes are for desktop viewport. For mobile responsiveness:

- **H1:** Consider scaling down to `3rem` (48px) on mobile
- **H2:** Scale to `2rem` (32px) on mobile
- **Body Large:** Scale to `1.125rem` (18px) on mobile
- **Maintain weight and line-height ratios** across all breakpoints

## Implementation Notes for Tailwind CSS v4

```css
/* Example Tailwind classes based on extracted tokens */
.text-hero {
  font-size: 4.5rem;
  line-height: 1;
  font-weight: 700;
}

.text-section {
  font-size: 3rem;
  line-height: 1;
  font-weight: 700;
}

.text-subsection {
  font-size: 1.25rem;
  line-height: 1.4;
  font-weight: 600;
}

.text-body-lg {
  font-size: 1.5rem;
  line-height: 1.333;
}

.text-body {
  font-size: 1rem;
  line-height: 1.5;
}
```

## Accessibility Considerations

- All text sizes meet minimum WCAG requirements
- Line height provides comfortable reading spacing (≥1.5 for body text)
- Font weights provide clear visual hierarchy
- High contrast ratios ensure readability on dark backgrounds
