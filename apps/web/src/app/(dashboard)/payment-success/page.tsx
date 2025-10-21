'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiClient } from '@/lib/api/api-client';
import { PaymentSuccessConfirmation } from '@/components/payment/PaymentSuccessConfirmation';

function PaymentSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    if (!sessionId) {
      router.push('/profile');
      return;
    }

    // Poll for subscription activation
    const checkActivation = async () => {
      try {
        const user = await apiClient('/users/me') as { subscription_status: string };
        if (user.subscription_status === 'active') {
          setStatus('success');
          setTimeout(() => router.push('/chat'), 3000);
        } else {
          // Poll every 2 seconds
          setTimeout(checkActivation, 2000);
        }
      } catch (error) {
        setStatus('error');
      }
    };

    checkActivation();
  }, [sessionId, router]);

  return <PaymentSuccessConfirmation status={status} />;
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <PaymentSuccessContent />
    </Suspense>
  );
}