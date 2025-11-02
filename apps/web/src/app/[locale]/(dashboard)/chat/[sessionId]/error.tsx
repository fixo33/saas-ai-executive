'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useLocale, useTranslations } from 'next-intl';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();
  const t = useTranslations('errors');

  useEffect(() => {
    console.error('Chat session error:', error);
  }, [error]);

  return (
    <div className="container mx-auto p-4">
      <Card className="max-w-md mx-auto p-6">
        <Alert variant="destructive">
          <AlertTitle>
            {t('loadingConversation')}
          </AlertTitle>
          <AlertDescription>
            {t('tryAgain')}
          </AlertDescription>
        </Alert>

        <div className="flex gap-2 mt-4">
          <Button onClick={reset} variant="outline">
            {t('tryAgain')}
          </Button>
          <Button onClick={() => router.push('/chat')}>
            {t('returnToChat')}
          </Button>
        </div>
      </Card>
    </div>
  );
}