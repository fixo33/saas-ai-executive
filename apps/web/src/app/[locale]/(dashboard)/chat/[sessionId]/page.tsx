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
      <div className="flex h-screen bg-gradient-to-br from-background via-background to-muted/10">
        {/* Sidebar */}
        <SessionSidebar
          currentSessionId={sessionId}
          onSessionSelect={() => {}} // Already on the correct session
          className="hidden md:block border-r border-border-glassmorphism bg-card-glassmorphism/30 backdrop-blur-sm"
        />

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Compact Trial Banner with glassmorphism */}
          {isTrialSubscription && trialDaysRemaining !== null && (
            <div className="px-4 py-2 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent backdrop-blur-sm border-b border-border-glassmorphism">
              <div className="max-w-3xl mx-auto">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 backdrop-blur-sm rounded-lg border border-primary/20">
                  <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                  <p className="text-xs font-medium text-primary/80">
                    {tChat('trialBanner', { days: trialDaysRemaining })}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Chat interface with optimized spacing */}
          <div className="flex-1 p-3 overflow-hidden">
            <ChatInterface sessionId={sessionId} />
          </div>
        </div>
      </div>
    </SubscriptionErrorBoundary>
  );
}