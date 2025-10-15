'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useLocale } from 'next-intl';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  const router = useRouter();
  const locale = useLocale();

  useEffect(() => {
    console.error('Component error:', error);
  }, [error]);

  return (
    <Card className="p-6">
      <Alert variant="destructive">
        <AlertTitle>
          {locale === 'es' ? 'Error' : 'Error'}
        </AlertTitle>
        <AlertDescription>
          {locale === 'es'
            ? 'Ocurrió un error inesperado. Por favor, intenta de nuevo.'
            : 'An unexpected error occurred. Please try again.'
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
  );
}

export function SubscriptionErrorBoundary({ children, error, reset }: {
  children: React.ReactNode;
  error?: Error & { digest?: string };
  reset?: () => void;
}) {
  const router = useRouter();
  const locale = useLocale();

  useEffect(() => {
    if (error) {
      console.error('Subscription error:', error);
    }
  }, [error]);

  if (error) {
    return (
      <Card className="p-6">
        <Alert variant="destructive">
          <AlertTitle>
            {locale === 'es' ? 'Error de Suscripción' : 'Subscription Error'}
          </AlertTitle>
          <AlertDescription>
            {locale === 'es'
              ? 'Hay un problema con tu suscripción. Por favor, verifica tu estado de suscripción.'
              : 'There is an issue with your subscription. Please check your subscription status.'
            }
          </AlertDescription>
        </Alert>

        <div className="flex gap-2 mt-4">
          {reset && (
            <Button onClick={reset} variant="outline">
              {locale === 'es' ? 'Intentar de Nuevo' : 'Try Again'}
            </Button>
          )}
          <Button onClick={() => router.push('/profile')}>
            {locale === 'es' ? 'Perfil' : 'Profile'}
          </Button>
        </div>
      </Card>
    );
  }

  return <>{children}</>;
}