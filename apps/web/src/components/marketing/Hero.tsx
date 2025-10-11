'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

export function Hero() {
  const t = useTranslations('landing.hero');

  return (
    <section className="container mx-auto px-4 py-16 md:py-24 lg:py-32">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Text Content */}
        <div className="flex flex-col justify-center space-y-6">
          <div className="space-y-4">
            <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
              {t('headline')}
            </h1>
            <p className="text-xl text-gray-600 sm:text-2xl">
              {t('subheadline')}
            </p>
          </div>

          <p className="text-lg text-gray-500">
            {t('description')}
          </p>

          {/* CTA Button */}
          <div className="flex flex-col gap-4 sm:flex-row">
            <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700">
              <Link href="/register">
                {t('cta')}
              </Link>
            </Button>
          </div>
        </div>

        {/* Visual Element Placeholder */}
        <div className="flex items-center justify-center">
          <div className="w-full max-w-lg rounded-lg bg-gradient-to-br from-blue-100 to-blue-50 p-8 shadow-lg">
            <div className="aspect-video rounded-md bg-white/50 backdrop-blur-sm flex items-center justify-center border-2 border-blue-200">
              <div className="text-center space-y-2">
                <div className="text-6xl">🤖</div>
                <p className="text-sm text-gray-600 font-medium">{t('visualPlaceholder')}</p>
                <p className="text-xs text-gray-500">{t('visualSubtext')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
