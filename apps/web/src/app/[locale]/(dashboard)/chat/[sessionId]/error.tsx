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
  const locale = useLocale();
  const t = useTranslations('error');

  useEffect(() => {
    console.error('Chat session error:', error);
  }, [error]);

  return (
    <div className="container mx-auto p-4">
      <Card className="max-w-md mx-auto p-6">
        <Alert variant="destructive">
          <AlertTitle>
            {locale === 'es' ? 'Error en la Sesión de Chat' : 'Chat Session Error'}
          </AlertTitle>
          <AlertDescription>
            {locale === 'es'
              ? 'No se pudo cargar esta sesión de chat. Por favor, intenta de nuevo.'
              : 'Could not load this chat session. Please try again.'
            }
          </AlertDescription>
        </Alert>

        <div className="flex gap-2 mt-4">
          <Button onClick={reset} variant="outline">
            {locale === 'es' ? 'Intentar de Nuevo' : 'Try Again'}
          </Button>
          <Button onClick={() => router.push('/chat')}>
            {locale === 'es' ? 'Volver al Chat' : 'Back to Chat'}
          </Button>
        </div>
      </Card>
    </div>
  );
}