'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';

export function Footer() {
  const t = useTranslations('landing.footer');
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <div className="text-sm text-gray-600">
            {t('copyright', { year: currentYear })}
          </div>
          <nav className="flex space-x-6">
            <Link
              href="/contact"
              className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
            >
              Contact
            </Link>
            <a
              href={`mailto:support@asistente-ejecutivo.com`}
              className="text-sm text-gray-600 hover:text-gray-900 transition-colors"
            >
              Support
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
