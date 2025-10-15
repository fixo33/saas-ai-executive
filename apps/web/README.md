# Asistente Ejecutivo IA - Frontend

This is a [Next.js](https://nextjs.org) project with internationalization support for Spanish and English markets.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

**Important**: The application automatically redirects to `/es` (Spanish) as the default locale.

## Internationalization (i18n)

This application supports Spanish (es) and English (en) using next-intl.

### Supported Locales

- **Spanish (es)**: Default locale (primary market)
- **English (en)**: Secondary locale

### URL Structure

All routes are prefixed with locale:
- Spanish: `/es/dashboard`, `/es/chat`
- English: `/en/dashboard`, `/en/chat`

Default route `/` redirects to `/es`.

### Adding Translations

1. Add translation keys to both `messages/es.json` and `messages/en.json`
2. Use consistent naming: `namespace.section.key`
3. Import translations in components:

```typescript
import { useTranslations } from 'next-intl';

export function MyComponent() {
  const t = useTranslations('namespace');
  return <div>{t('section.key')}</div>;
}
```

### Adding New Locales

1. Update `src/i18n/config.ts` to add locale to `locales` array
2. Create new translation file: `messages/{locale}.json`
3. Update `localeNames` and `localeFlags` mappings
4. Test all pages with new locale

### File Structure

```
apps/web/
├── src/
│   ├── app/
│   │   ├── [locale]/          # Locale-based route segment
│   │   │   ├── (auth)/        # Auth pages (login, register)
│   │   │   ├── (dashboard)/   # Protected routes (documents, chat, settings)
│   │   │   ├── layout.tsx     # Locale-aware layout
│   │   │   └── page.tsx       # Landing page
│   │   └── layout.tsx         # Root layout (minimal)
│   ├── i18n/
│   │   ├── config.ts          # Locale configuration
│   │   └── request.ts         # Server-side locale resolution
│   └── middleware.ts          # Locale detection middleware
├── messages/                  # Translation files
│   ├── es.json                # Spanish translations
│   └── en.json                # English translations
└── next.config.ts             # Next.js configuration with i18n plugin
```

## Using Translations in Components

### Client Components

```typescript
'use client';

import { useTranslations } from 'next-intl';

export function LoginForm() {
  const t = useTranslations('auth.login');

  return (
    <form>
      <h1>{t('title')}</h1>
      <input placeholder={t('email')} />
      <input type="password" placeholder={t('password')} />
      <button>{t('submit')}</button>
    </form>
  );
}
```

### Server Components

```typescript
import { useTranslations } from 'next-intl';

export default function DashboardPage() {
  const t = useTranslations('nav');

  return (
    <nav>
      <a href="/dashboard">{t('dashboard')}</a>
      <a href="/documents">{t('documents')}</a>
      <a href="/chat">{t('chat')}</a>
    </nav>
  );
}
```

## Type Safety

The project includes TypeScript type definitions for translation keys in `src/types/next-intl.d.ts`. This provides:

- Autocomplete for translation keys
- Type checking to prevent typos
- Build-time validation of translation keys

## Testing i18n

Visit the test page to verify i18n functionality:
- Spanish: http://localhost:3000/es/test-i18n
- English: http://localhost:3000/en/test-i18n

This page displays all translation keys and provides locale switching functionality.

## Design System & Theme Usage

This project uses **Tailwind CSS v4** with a custom design system based on OKLCH color space and design tokens extracted from the Lovable prototype.

### Theme Structure

The theme is configured in `src/app/globals.css` using Tailwind CSS v4's `@theme inline` directive:

- **Dark theme**: Default theme with dark blue-black background and blue accent colors
- **Light theme**: Available as future implementation (currently neutral grays)
- **Design Tokens**: Defined in `docs/design-tokens.json` (v2.0)

### Available Color Utilities

#### Dark Theme Colors (`.dark` class)

```css
/* Background Colors */
--background: oklch(0.07 0.02 265);      /* Dark blue-black base background */
--card: oklch(1 0 0 / 0.05);             /* Semi-transparent white cards */
--popover: oklch(1 0 0 / 0.05);          /* Match card background */

/* Primary Brand Colors */
--primary: oklch(0.558 0.209 255);       /* Primary blue (#2563EB) */
--primary-hover: oklch(0.518 0.209 255); /* Hover state (#1D4ED8) */
--primary-light: oklch(0.628 0.204 255); /* Light variant (#3C83F6) */

/* Text Colors */
--foreground: oklch(1 0 0);              /* White text */
--muted-foreground: oklch(0.865 0.013 264); /* Gray-300 body text */
--text-muted: oklch(0.647 0.047 264);   /* Gray-400 muted text */
```

### Glassmorphism Effects

Custom properties for glassmorphism design:

```css
--card-glassmorphism: oklch(1 0 0 / 0.05);           /* Card background */
--card-glassmorphism-hover: oklch(1 0 0 / 0.1);      /* Hover state */
--border-glassmorphism: oklch(1 0 0 / 0.1);          /* Border color */
--blur-glassmorphism: 12px;                          /* Backdrop blur */
--shadow-primary: 0 10px 15px -3px rgba(60, 131, 246, 0.3); /* Blue shadow */
```

### Using the Theme in Components

#### Basic Color Classes

```jsx
// Background and text
<div className="bg-background text-foreground">
  <h1 className="text-foreground">White heading on dark background</h1>
  <p className="text-muted-foreground">Gray body text</p>
</div>

// Primary buttons
<button className="bg-primary text-primary-foreground hover:bg-primary-hover">
  Primary CTA Button
</button>

// Secondary buttons
<button className="bg-secondary text-secondary-foreground">
  Secondary Button
</button>
```

#### Glassmorphism Cards

```jsx
// Glassmorphism card with backdrop blur
<div className="bg-card-glassmorphism border border-border-glassmorphism backdrop-blur-[12px] rounded-lg p-6">
  <h2 className="text-card-foreground">Glassmorphism Card</h2>
  <p className="text-muted-foreground">Semi-transparent card with blur effect</p>
</div>

// Hover effect
<div className="bg-card-glassmorphism hover:bg-card-glassmorphism-hover transition-all duration-300">
  Interactive glassmorphism element
</div>
```

#### Border Radius

```jsx
// Available radius values (based on design tokens)
<div className="rounded-sm">6px radius</div>
<div className="rounded">8px radius (default)</div>
<div className="rounded-lg">8px radius</div>
<div className="rounded-xl">12px radius</div>
```

### Tailwind Utilities Mapping

All CSS custom properties are mapped to Tailwind utilities in the `@theme inline` block:

```css
/* Mappings in globals.css */
--color-primary: var(--primary);
--color-primary-hover: var(--primary-hover);
--color-primary-light: var(--primary-light);
--color-card-glassmorphism: var(--card-glassmorphism);
--color-border-glassmorphism: var(--border-glassmorphism);
--color-text-muted: var(--text-muted);
```

### Design Tokens Reference

For complete design specifications, refer to:
- **Design Tokens**: `docs/design-tokens.json` - Complete token definitions
- **Color System**: OKLCH color space for perceptual uniformity
- **Typography**: Inter font family with responsive scale
- **Spacing**: 4px grid system (0.5rem to 6rem)
- **Border Radius**: 6px, 8px, 12px scale

### Theme Best Practices

1. **Use semantic color names**: `bg-primary` instead of hardcoded colors
2. **Leverage glassmorphism**: Use `bg-card-glassmorphism` for card backgrounds
3. **Maintain contrast**: Ensure text meets WCAG AA standards (all combinations pass 4.5:1)
4. **Responsive design**: Use rem units for scalability
5. **Consistent spacing**: Follow the 4px grid system

### Browser Compatibility

- **OKLCH Support**: Chrome 111+, Firefox 113+, Safari 16.4+
- **Fallback**: Modern browsers with OKLCH support (target audience)
- **Performance**: Glassmorphism effects optimized for modern devices

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
