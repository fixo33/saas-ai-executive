'use client';

import { useLocale } from 'next-intl';
import { useRouter, usePathname } from 'next/navigation';
import { locales, localeFlags, type Locale } from '@/i18n/config';
import { Button } from '@/components/ui/button';
import { Globe } from 'lucide-react';

/**
 * Compact language selector for navbar
 * Toggles between ES and EN with single click
 */
export function LanguageSelectorCompact() {
  const currentLocale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();

  const toggleLocale = () => {
    // Toggle between 'en' and 'es'
    const newLocale = currentLocale === 'en' ? 'es' : 'en';

    // Replace current locale in pathname
    const newPath = pathname.replace(`/${currentLocale}`, `/${newLocale}`);
    router.push(newPath);
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggleLocale}
      className="gap-2 h-9 px-3"
      aria-label="Change language"
      title={`Switch to ${currentLocale === 'en' ? 'Spanish' : 'English'}`}
    >
      <Globe className="h-4 w-4" />
      <span className="text-sm font-medium">
        {localeFlags[currentLocale]} {currentLocale.toUpperCase()}
      </span>
    </Button>
  );
}