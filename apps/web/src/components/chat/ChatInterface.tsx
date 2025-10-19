'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useChat } from '@ai-sdk/react';
import { useLocale, useTranslations } from 'next-intl';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { GroupSelector } from './GroupSelector';
import { useChatHistory, useRenameSession } from '@/lib/api/chat';
import { useAuth } from '@/lib/hooks/useAuth';
import { useUsageRefresh } from '@/lib/hooks/useUsageRefresh';
import { useChatStore } from '@/lib/stores/chatStore';
import { cn } from '@/lib/utils';
import { toast } from '@/lib/hooks/use-toast';
import { EnhancedApiError } from '@/lib/api/api-client';

interface ChatInterfaceProps {
  sessionId: string;
  className?: string;
}

export function ChatInterface({ sessionId, className }: ChatInterfaceProps) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('chat');
  const [hasRenamedSession, setHasRenamedSession] = useState(false);
  const [streamingError, setStreamingError] = useState<string | null>(null);
  const [subscriptionErrorModal, setSubscriptionErrorModal] = useState<{
    open: boolean;
    message: string;
  }>({ open: false, message: '' });
  const [input, setInput] = useState('');

  const { token } = useAuth();
  const { refreshUsage } = useUsageRefresh();
  const { selectedGroupIds } = useChatStore();
  const { data: historyData, isLoading: historyLoading, error: historyError } = useChatHistory(sessionId);
  const renameSessionMutation = useRenameSession();

  // Transform chat history to AI SDK Message format
  const initialMessages = historyData?.messages.map(msg => ({
    id: msg.id,
    role: msg.role as 'user' | 'assistant' | 'system',
    parts: [{ type: 'text', text: msg.content }],
    createdAt: new Date(msg.created_at),
    ...(msg.citations && { metadata: { citations: msg.citations } })
  })) || [];

  // TODO: Update to new AI SDK v2 API - temporarily using minimal implementation for baseline
  const chat = useChat({
    messages: [],
    // TODO: Implement group_ids in new AI SDK API
    // body: {
    //   group_ids: selectedGroupIds,
    // },
  });

  const { messages, setMessages, sendMessage, status, error } = chat;

  // Handle errors from the chat
  useEffect(() => {
    if (error) {
      console.error('Chat error:', error);

      // Enhanced error handling with toast notifications
      const enhancedError = error as EnhancedApiError;

      // Handle specific error types with appropriate toast notifications
      if (error.message.includes('401') || error.message.includes('Unauthorized')) {
        // TODO: Fix toast API for new version
        // toast({
        //   title: "Authentication Required",
        //   description: "Please log in to continue chatting",
        //   variant: "destructive",
        // });

        // Clear token and redirect to login
        localStorage.removeItem('auth_token');
        document.cookie = 'auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        router.push('/login');

      } else if (error.message.includes('403') || error.message.includes('Forbidden')) {
        // Enhanced subscription error validation for security
        let isSubscriptionError = false;
        let safeErrorMessage = "Access denied. Please check your subscription status.";

        try {
          // Try to parse error as JSON for structured error handling
          const errorData = typeof error.message === 'string' && error.message.includes('{')
            ? JSON.parse(error.message.substring(error.message.indexOf('{')))
            : null;

          // Check for subscription-related error codes in structured error
          if (errorData?.error?.code === 'SUBSCRIPTION_REQUIRED' ||
              errorData?.error?.code === 'SUBSCRIPTION_EXPIRED' ||
              errorData?.error?.code === 'TRIAL_EXPIRED') {
            isSubscriptionError = true;
            // Use user-friendly message from server if available, otherwise generic
            safeErrorMessage = errorData?.error?.message || enhancedError.userMessage || safeErrorMessage;
          }
        } catch {
          // Fallback to string-based detection for non-JSON errors
          isSubscriptionError = error.message.includes('SUBSCRIPTION_REQUIRED') ||
                               error.message.includes('subscription') ||
                               error.message.includes('expired') ||
                               error.message.includes('trial');
        }

        // Log security event for monitoring
        if (isSubscriptionError) {
          console.warn('Subscription access denied:', {
            error: error.message,
            timestamp: new Date().toISOString(),
            sessionId: sessionId.substring(0, 8) + '...' // Log partial session ID for privacy
          });
        }

        if (isSubscriptionError) {
          // Show subscription error modal with safe messaging
          setSubscriptionErrorModal({
            open: true,
            message: safeErrorMessage
          });
        } else {
          // Regular 403 error
          // TODO: Fix toast API for new version
          // toast({
          //   title: "Access Denied",
          //   description: "You don't have permission to access this conversation.",
          //   variant: "destructive",
          // });

          setTimeout(() => router.push('/chat'), 3000);
        }

      } else if (error.message.includes('503') || error.message.includes('Service Unavailable') || enhancedError.errorCode === 'WORKER_UNAVAILABLE') {
        // TODO: Fix toast API for new version
        // toast({
        //   title: "Service Unavailable",
        //   description: "Document processing service is temporarily unavailable. Please try again later.",
        //   variant: "destructive",
        // });

      } else if (error.message.includes('429') || enhancedError.errorCode === 'RATE_LIMIT_EXCEEDED') {
        // TODO: Fix toast API for new version
        // toast({
        //   title: "Rate Limited",
        //   description: "Too many requests. Please wait a moment and try again.",
        //   variant: "destructive",
        // });

      } else if (error.message.includes('408') || enhancedError.errorCode === 'STREAM_INTERRUPTED') {
        // TODO: Fix toast API for new version
        // toast({
        //   title: "Connection Lost",
        //   description: "Connection was lost. Please refresh and try again.",
        //   variant: "destructive",
        // });

      } else if (error.message.includes('500') || enhancedError.errorCode === 'INTERNAL_SERVER_ERROR') {
        // TODO: Fix toast API for new version
        // toast({
        //   title: "Server Error",
        //   description: "An unexpected error occurred. Please try again.",
        //   variant: "destructive",
        // });

      } else {
        // Generic error handling
        const userMessage = enhancedError.userMessage || "Failed to send message. Please try again.";

        // TODO: Fix toast API for new version
        // toast({
        //   title: "Error",
        //   description: userMessage,
        //   variant: "destructive",
        // });
      }

      // Set streaming error state for UI updates
      setStreamingError(enhancedError.userMessage || error.message);
    }
  }, [error, router, sessionId]);

  // TODO: Handle completion of messages with new AI SDK status values
  // useEffect(() => {
  //   if (status === 'idle' && streamingError) {
  //     setStreamingError(null); // Clear any previous errors
  //     refreshUsage();
  //   }
  // }, [status, messages, streamingError, refreshUsage]);

  // Using new AI SDK status values: "error" | "submitted" | "ready"
  const isLoading = status === 'submitted';

  // Track messages from database to detect first user message
  const dbMessages = historyData?.messages || [];
  const userMessageCount = dbMessages.filter(msg => msg.role === 'user').length;

  useEffect(() => {
    // Only auto-rename if this is the first user message and we haven't renamed yet
    if (
      userMessageCount === 1 &&
      !hasRenamedSession &&
      dbMessages.length > 0 &&
      renameSessionMutation.isPending === false
    ) {
      const firstUserMessage = dbMessages.find(msg => msg.role === 'user');

      if (firstUserMessage && firstUserMessage.content) {
        const newTitle = firstUserMessage.content
          .substring(0, 50) // Truncate to 50 characters
          .trim();

        if (newTitle) {
          handleAutoRenameSession(newTitle);
        }
      }
    }
  }, [userMessageCount, dbMessages, hasRenamedSession, renameSessionMutation.isPending]);

  // Clear streaming error when user submits new message
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    setStreamingError(null);
    // TODO: Fix sendMessage API for new AI SDK version
    // sendMessage(input);
    setInput('');
  };

  const handleInputChange = (value: string) => {
    setInput(value);
  };

  const handleAutoRenameSession = async (title: string) => {
    try {
      await renameSessionMutation.mutateAsync({
        sessionId,
        title,
      });
      setHasRenamedSession(true);
    } catch (error) {
      console.error('Failed to auto-rename session:', error);
      // Don't set hasRenamedSession to true on error, so we can retry
    }
  };

  // Loading state while fetching chat history
  if (historyLoading) {
    return (
      <Card className={cn("h-full flex flex-col items-center justify-center p-4", className)}>
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-2/3" />
          <div className="pt-4">
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </Card>
    );
  }

  // Error state for history loading
  if (historyError) {
    return (
      <Card className={cn("h-full flex flex-col items-center justify-center p-4", className)}>
        <Alert variant="destructive" className="max-w-md">
          <AlertTitle>Error Loading Chat History</AlertTitle>
          <AlertDescription>
            {historyError.message || "Failed to load conversation history. Please refresh the page and try again."}
          </AlertDescription>
        </Alert>
      </Card>
    );
  }

  return (
    <div className={cn("h-full flex flex-col bg-gradient-to-br from-background via-background to-muted/20", className)}>
      {/* Compact header with glassmorphism */}
      <div className="bg-card-glassmorphism backdrop-blur-glassmorphism border-b border-border-glassmorphism px-4 py-3 shadow-sm">
        <GroupSelector />
      </div>

      {/* Error displays with glassmorphism */}
      {historyError && (
        <div className="mx-4 mt-3">
          <div className="bg-destructive/10 backdrop-blur-sm border border-destructive/20 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-destructive/20 rounded-full flex items-center justify-center">
                <div className="w-2 h-2 bg-destructive rounded-full"></div>
              </div>
              <div>
                <h4 className="text-sm font-medium text-destructive">Error</h4>
                <p className="text-xs text-destructive/80 mt-0.5">
                  Failed to load chat history. Some messages may be missing.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {streamingError && (
        <div className="mx-4 mt-3">
          <div className="bg-destructive/10 backdrop-blur-sm border border-destructive/20 rounded-lg p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-destructive/20 rounded-full flex items-center justify-center">
                  <div className="w-2 h-2 bg-destructive rounded-full"></div>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-destructive">Connection Error</h4>
                  <p className="text-xs text-destructive/80 mt-0.5">{streamingError}</p>
                </div>
              </div>
              {streamingError.includes('temporarily') && (
                <button
                  onClick={() => {
                    setStreamingError(null);
                    // Retry last message if possible
                  }}
                  className="px-3 py-1 bg-destructive/10 text-destructive border border-destructive/20 rounded text-xs hover:bg-destructive/20 transition-colors"
                >
                  Retry
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {error && !streamingError && (
        <div className="mx-4 mt-3">
          <div className="bg-destructive/10 backdrop-blur-sm border border-destructive/20 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-destructive/20 rounded-full flex items-center justify-center">
                <div className="w-2 h-2 bg-destructive rounded-full"></div>
              </div>
              <div>
                <h4 className="text-sm font-medium text-destructive">Error</h4>
                <p className="text-xs text-destructive/80 mt-0.5">
                  No se pudo conectar con el servidor. Por favor, intenta de nuevo.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Message list with optimized spacing */}
      <div className="flex-1 overflow-hidden">
        <MessageList
          messages={messages}
          isLoading={isLoading}
          className="h-full"
        />
      </div>

      {/* Message input with glassmorphism */}
      <div className="bg-card-glassmorphism backdrop-blur-glassmorphism border-t border-border-glassmorphism shadow-lg">
        <MessageInput
          value={input}
          onChange={handleInputChange}
          onSubmit={handleFormSubmit}
          disabled={isLoading}
          placeholder={
            locale === 'es'
              ? "Haz una pregunta estratégica sobre tu negocio..."
              : "Ask a strategic question about your business..."
          }
        />
      </div>

      {/* Subscription Error Modal */}
      <Dialog open={subscriptionErrorModal.open} onOpenChange={(open) => {
        if (!open) {
          setSubscriptionErrorModal({ open: false, message: '' });
          router.push('/profile');
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Subscription Required</DialogTitle>
            <DialogDescription>
              {subscriptionErrorModal.message}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => router.push('/contact')}
            >
              Contact Support
            </Button>
            <Button
              onClick={() => router.push('/profile')}
            >
              Go to Profile
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}