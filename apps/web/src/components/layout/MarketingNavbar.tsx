'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { LanguageSelector } from './LanguageSelector';

export function MarketingNavbar() {
  const t = useTranslations('landing.navbar');

  return (
    <nav className="border-b bg-white">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="text-xl font-bold text-primary">
          {t('brand')}
        </Link>
        <div className="flex items-center gap-4">
          <LanguageSelector />
        </div>
      </div>
    </nav>
  );
}
