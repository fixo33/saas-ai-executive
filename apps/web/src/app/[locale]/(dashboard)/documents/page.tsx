'use client';

import { useTranslations } from 'next-intl';
import { DocumentUpload } from '@/components/documents/DocumentUpload';
import { DocumentList } from '@/components/documents/DocumentList';
import { LanguageSelector } from '@/components/layout/LanguageSelector';

export default function DocumentsPage() {
  const t = useTranslations('documents');

  return (
    <div className="container mx-auto px-4 py-8 bg-background">
      <div className="mb-6 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-foreground">{t('title')}</h1>
          <p className="mt-2 text-muted-foreground">
            {t('description')}
          </p>
        </div>
        <LanguageSelector />
      </div>

      <div className="space-y-8">
        <DocumentUpload />

        <div>
          <h2 className="text-2xl font-semibold text-foreground mb-4">
            {t('list.title')}
          </h2>
          <DocumentList />
        </div>
      </div>
    </div>
  );
}
