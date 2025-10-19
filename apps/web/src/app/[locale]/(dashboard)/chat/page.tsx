'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { MessageCircle, Plus } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { OnboardingBanner } from '@/components/chat/OnboardingBanner';
import { SubscriptionErrorBoundary } from '@/components/error';
import { useSubscription } from '@/hooks/useSubscription';
import { useCreateSession } from '@/lib/api/chat';
import { GroupSelector } from '@/components/chat/GroupSelector';

/**
 * Chat Landing Page - Main chat interface with onboarding banner
 *
 * Features:
 * - Shows onboarding banner when user has no documents
 * - Displays empty state for new users
 * - Creates new chat sessions
 * - Shows trial banner for trial users
 * - Responsive design integrated with dashboard layout
 */
export default function ChatLandingPage() {
  const t = useTranslations('chat');
  const router = useRouter();
  const createSessionMutation = useCreateSession();

  // Prevent SSR issues with subscription hook
  const [mounted, setMounted] = useState(false);
  const { profile, isTrialSubscription, trialDaysRemaining } = useSubscription();
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  const handleCreateSession = async () => {
    try {
      const result = await createSessionMutation.mutateAsync({});
      setCurrentSessionId(result.id);
      router.push(`/chat/${result.id}`);
    } catch (error) {
      console.error('Failed to create session:', error);
    }
  };

  const handleSessionSelect = (sessionId: string) => {
    setCurrentSessionId(sessionId);
  };

  return (
    <SubscriptionErrorBoundary>
      <div className="flex h-full flex-col p-4">
        {/* Smart onboarding banner (Story 7.3) */}
        <OnboardingBanner />

        {/* Trial Banner - using optimized subscription hook */}
        {isTrialSubscription && trialDaysRemaining !== null && (
          <Alert className="mb-4">
            <AlertDescription>
              {t('trialBanner', { days: trialDaysRemaining })}
            </AlertDescription>
          </Alert>
        )}

        {currentSessionId ? (
          <div className="flex-1">
            <ChatInterface sessionId={currentSessionId} />
          </div>
        ) : (
          <div className="flex-1 container mx-auto">
            <div className="max-w-4xl mx-auto py-8">
              {/* Header */}
              <div className="mb-8">
                <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
                  <MessageCircle className="w-8 h-8" />
                  {t('title')}
                </h1>
                <p className="text-muted-foreground">
                  {t('subtitle')}
                </p>
              </div>

              {/* Empty State */}
              <Card className="p-12 text-center">
                <div className="max-w-md mx-auto space-y-4">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                    <MessageCircle className="w-8 h-8 text-muted-foreground" />
                  </div>

                  <div>
                    <h2 className="text-xl font-semibold mb-2">
                      {t('emptyState.title')}
                    </h2>
                    <p className="text-muted-foreground mb-6">
                      {t('emptyState.description')}
                    </p>
                  </div>

                  <Button
                    onClick={handleCreateSession}
                    className="w-full sm:w-auto"
                    disabled={createSessionMutation.isPending}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    {createSessionMutation.isPending ? t('emptyState.creating') : t('newSession')}
                  </Button>
                </div>
              </Card>

              {/* Features Preview */}
              <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="p-6 text-center">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <MessageCircle className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">{t('features.natural.title')}</h3>
                  <p className="text-sm text-muted-foreground">
                    {t('features.natural.description')}
                  </p>
                </Card>

                <Card className="p-6 text-center">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Plus className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">{t('features.sessions.title')}</h3>
                  <p className="text-sm text-muted-foreground">
                    {t('features.sessions.description')}
                  </p>
                </Card>

                <Card className="p-6 text-center">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <MessageCircle className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">{t('features.documents.title')}</h3>
                  <p className="text-sm text-muted-foreground">
                    {t('features.documents.description')}
                  </p>
                </Card>
              </div>
            </div>
          </div>
        )}
      </div>
    </SubscriptionErrorBoundary>
  );
}