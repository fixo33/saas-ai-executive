'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { SessionSidebar } from '@/components/chat/SessionSidebar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { SubscriptionErrorBoundary } from '@/components/error';
import { useSubscription } from '@/hooks/useSubscription';

interface ChatPageProps {
  params: Promise<{
    sessionId: string;
  }>;
}

export default function ChatPage({ params }: ChatPageProps) {
  const t = useTranslations('common');
  const tChat = useTranslations('chat');
  const { isTrialSubscription, trialDaysRemaining } = useSubscription();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const getParams = async () => {
      try {
        const resolvedParams = await params;
        setSessionId(resolvedParams.sessionId);
      } catch (error) {
        console.error('Failed to resolve params:', error);
      } finally {
        setIsLoading(false);
      }
    };
    getParams();
  }, [params]);

  if (isLoading || !sessionId) {
    return (
      <div className="flex h-screen">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-muted-foreground">{t('loading')}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SubscriptionErrorBoundary>
      <div className="flex h-screen">
        {/* Sidebar */}
        <SessionSidebar
          currentSessionId={sessionId}
          onSessionSelect={() => {}} // Already on the correct session
          className="hidden md:block"
        />

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Trial Banner - using optimized subscription hook */}
          {isTrialSubscription && trialDaysRemaining !== null && (
            <div className="p-4 pb-0">
              <Alert>
                <AlertDescription>
                  {tChat('trialBanner', { days: trialDaysRemaining })}
                </AlertDescription>
              </Alert>
            </div>
          )}

          <div className="flex-1 p-4">
            <ChatInterface sessionId={sessionId} />
          </div>
        </div>
      </div>
    </SubscriptionErrorBoundary>
  );
}