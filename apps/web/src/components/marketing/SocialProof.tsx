'use client';

import { useTranslations } from 'next-intl';
import { Quote } from 'lucide-react';

export function SocialProof() {
  const t = useTranslations('landing.socialProof');

  return (
    <section className="bg-gray-50 py-16">
      <div className="container mx-auto px-4">
        <div className="text-center">
          <div className="flex justify-center mb-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
              <Quote className="h-8 w-8 text-blue-600" />
            </div>
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl mb-4">
            {t('title')}
          </h2>

          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            {t('message')}
          </p>

          <div className="flex flex-wrap justify-center items-center gap-8 mt-12">
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600 mb-2">500+</div>
              <div className="text-gray-600">{t('stats.companies')}</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600 mb-2">10K+</div>
              <div className="text-gray-600">{t('stats.documents')}</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-600 mb-2">98%</div>
              <div className="text-gray-600">{t('stats.satisfaction')}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}