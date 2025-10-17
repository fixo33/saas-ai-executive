'use client';

import { Suspense } from 'react';
import { useTranslations } from 'next-intl';
import { DocumentsPageClient } from './DocumentsPageClient';
import { Skeleton } from '@/components/ui/skeleton';

function DocumentsPageContent() {
  const t = useTranslations('documents');

  return <DocumentsPageClient t={t} />;
}

function DocumentsPageSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      <div className="hidden md:flex">
        <div className="w-64 border-r bg-muted/20">
          <div className="p-4">
            <Skeleton className="h-8 w-32 mb-4" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        </div>
        <div className="flex-1">
          <div className="container mx-auto px-4 py-8">
            <div className="mb-6">
              <Skeleton className="h-10 w-48 mb-2" />
              <Skeleton className="h-5 w-96" />
            </div>
            <Skeleton className="h-32 w-full mb-6" />
            <div className="space-y-4">
              <Skeleton className="h-6 w-24" />
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="md:hidden">
        <div className="container mx-auto px-4 py-6">
          <Skeleton className="h-8 w-32 mb-4" />
          <Skeleton className="h-24 w-full mb-6" />
          <div className="space-y-4">
            <Skeleton className="h-6 w-24" />
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DocumentsPage() {
  return (
    <Suspense fallback={<DocumentsPageSkeleton />}>
      <DocumentsPageContent />
    </Suspense>
  );
}
