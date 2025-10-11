'use client';

import { useTranslations } from 'next-intl';

export function Footer() {
  const t = useTranslations('landing.footer');
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center text-sm text-gray-600">
          {t('copyright', { year: currentYear })}
        </div>
      </div>
    </footer>
  );
}
