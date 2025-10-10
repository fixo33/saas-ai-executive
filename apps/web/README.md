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

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
