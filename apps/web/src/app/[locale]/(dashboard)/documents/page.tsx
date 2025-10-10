'use client';

import { useTranslations } from 'next-intl';
import { DocumentUpload } from '@/components/documents/DocumentUpload';
import { DocumentList } from '@/components/documents/DocumentList';

export default function DocumentsPage() {
  const t = useTranslations('documents');

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">{t('title')}</h1>
        <p className="mt-2 text-gray-600">
          {t('description')}
        </p>
      </div>

      <div className="space-y-8">
        <DocumentUpload />

        <div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            {t('list.title')}
          </h2>
          <DocumentList />
        </div>
      </div>
    </div>
  );
}
