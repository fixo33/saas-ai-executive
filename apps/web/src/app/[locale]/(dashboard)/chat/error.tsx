'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useLocale } from 'next-intl';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();
  const locale = useLocale();

  useEffect(() => {
    console.error('Chat page error:', error);
  }, [error]);

  return (
    <div className="container mx-auto p-4">
      <Card className="max-w-md mx-auto p-6">
        <Alert variant="destructive">
          <AlertTitle>
            {locale === 'es' ? 'Error en el Chat' : 'Chat Error'}
          </AlertTitle>
          <AlertDescription>
            {locale === 'es'
              ? 'No se pudo cargar la página de chat. Por favor, intenta de nuevo.'
              : 'Could not load the chat page. Please try again.'
            }
          </AlertDescription>
        </Alert>

        <div className="flex gap-2 mt-4">
          <Button onClick={reset} variant="outline">
            {locale === 'es' ? 'Intentar de Nuevo' : 'Try Again'}
          </Button>
          <Button onClick={() => router.push('/')}>
            {locale === 'es' ? 'Inicio' : 'Home'}
          </Button>
        </div>
      </Card>
    </div>
  );
}