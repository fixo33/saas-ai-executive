'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { GroupSelector } from './GroupSelector';
import { useChatHistory, useRenameSession, uploadAudio } from '@/lib/api/chat';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/hooks/useAuth';
import { useAuth as useAuthContext } from '@/lib/contexts/auth-context';
import { useUsageRefresh } from '@/lib/hooks/useUsageRefresh';
import { useChatStore } from '@/lib/stores/chatStore';
import { cn } from '@/lib/utils';
import { toast } from '@/lib/hooks/use-toast';
import { EnhancedApiError } from '@/lib/api/api-client';
import * as tenantContextService from '@/services/api/tenant-context.service';

interface ChatInterfaceProps {
  sessionId: string;
  className?: string;
}

export function ChatInterface({ sessionId, className }: ChatInterfaceProps) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('chat');
  const { user } = useAuthContext();
  const language = user?.language_preference || locale;
  const [hasRenamedSession, setHasRenamedSession] = useState(false);
  const [streamingError, setStreamingError] = useState<string | null>(null);
  const [subscriptionErrorModal, setSubscriptionErrorModal] = useState<{
    open: boolean;
    message: string;
  }>({ open: false, message: '' });
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  const { token } = useAuth();
  const { refreshUsage } = useUsageRefresh();
  const { selectedGroupIds } = useChatStore();
  const { data: historyData, isLoading: historyLoading, error: historyError } = useChatHistory(sessionId);
  const renameSessionMutation = useRenameSession();
  const queryClient = useQueryClient();

  // Fetch company context for showing indicator
  const { data: companyContext } = useQuery({
    queryKey: ['tenant', 'context'],
    queryFn: () => tenantContextService.getContext(),
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Transform chat history to AI SDK Message format and update messages
  useEffect(() => {
    if (historyData?.messages) {
      const transformedDbMessages = historyData.messages.map(msg => ({
        id: msg.id,
        role: msg.role as 'user' | 'assistant' | 'system',
        parts: [{ type: 'text', text: msg.content }],
        createdAt: new Date(msg.created_at),
        metadata: {
          ...(msg.citations && { citations: msg.citations }),
          ...(msg.response_type && { response_type: msg.response_type }),
          ...(msg.fallback_reason && { fallback_reason: msg.fallback_reason }),
          ...(msg.similarity_scores && { similarity_scores: msg.similarity_scores }),
          ...(msg.threshold_used && { threshold_used: msg.threshold_used }),
        }
      }));

      // Merge with existing optimistic messages to prevent flickering
      setMessages(prev => {
        const mergedMessages = [...transformedDbMessages];

        // Keep any optimistic user messages that aren't in the DB yet
        const optimisticUserMessages = prev.filter(msg =>
          msg._optimistic &&
          msg.role === 'user' &&
          !transformedDbMessages.some(dbMsg => dbMsg.role === 'user' && dbMsg.parts[0].text === msg.parts[0].text)
        );

        // Add optimistic messages at the end if they don't exist in DB
        optimisticUserMessages.forEach(optimisticMsg => {
          if (!mergedMessages.some(dbMsg =>
            dbMsg.role === optimisticMsg.role &&
            dbMsg.parts[0].text === optimisticMsg.parts[0].text
          )) {
            mergedMessages.push(optimisticMsg);
          }
        });

        return mergedMessages;
      });
    }
  }, [historyData]);

  // Custom chat object for compatibility
  const chat: {
    messages: any[];
    setMessages: React.Dispatch<React.SetStateAction<any[]>>;
    status: 'idle' | 'loading' | 'error';
    error: string | null;
  } = {
    messages,
    setMessages,
    status: isStreaming ? 'loading' : 'idle',
    error: null,
  };

  // Custom function to send messages with our specific format
  const handleSendMessage = async (messageContent: string) => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify({
          session_id: sessionId,
          content: messageContent,
          group_ids: selectedGroupIds.length > 0 ? selectedGroupIds : undefined,
          language: language,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Handle Server-Sent Events
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        let assistantMessage = '';
        const assistantMessageId = `assistant-${Date.now()}`;
        let metadata: any = {};

        setIsStreaming(true);

        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            // Stream ended - ensure we mark as not streaming
            setIsStreaming(false);
            break;
          }

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') {
                // Stream finished
                setIsStreaming(false);
                refreshUsage();

                // Wait a moment for backend to save, then refresh
                setTimeout(() => {
                  queryClient.invalidateQueries({ queryKey: ['chat', 'messages', sessionId] });
                }, 500);

                return;
              }

              try {
                const parsed = JSON.parse(data);

                // Handle error events
                if (parsed.type === 'error') {
                  setStreamingError(parsed.message || 'Streaming error occurred');
                  setIsStreaming(false);
                  console.error('Streaming error from server:', parsed);
                  return;
                }

                // Handle connection events
                if (parsed.type === 'connection') {
                  console.log('Stream connection established:', parsed.correlationId);
                }

                // Handle completion event
                if (parsed.type === 'done') {
                  setIsStreaming(false);
                  refreshUsage();

                  // Wait a moment for backend to save, then refresh
                  setTimeout(() => {
                    queryClient.invalidateQueries({ queryKey: ['chat', 'messages', sessionId] });
                  }, 500);
                  return;
                }

                if (parsed.type === 'content' && parsed.delta) {
                  assistantMessage += parsed.delta;
                  // Update the assistant message with streaming content
                  setMessages(prev => {
                    const newMessages = [...prev];
                    const lastMessage = newMessages[newMessages.length - 1];
                    if (lastMessage && lastMessage.role === 'assistant') {
                      lastMessage.parts = [{ type: 'text', text: assistantMessage }];
                      // Update metadata if available
                      if (Object.keys(metadata).length > 0) {
                        lastMessage.metadata = { ...lastMessage.metadata, ...metadata };
                      }
                    } else {
                      newMessages.push({
                        id: assistantMessageId,
                        role: 'assistant',
                        parts: [{ type: 'text', text: assistantMessage }],
                        createdAt: new Date(),
                        metadata: Object.keys(metadata).length > 0 ? { ...metadata } : undefined,
                        _optimistic: true, // Mark as optimistic until synced
                      });
                    }
                    return newMessages;
                  });
                } else if (parsed.type === 'metadata') {
                  // Handle metadata events including response_type
                  metadata = {
                    response_type: parsed.response_type,
                    fallback_reason: parsed.fallback_reason,
                    similarity_scores: parsed.similarity_scores,
                    threshold_used: parsed.threshold_used,
                    citations: parsed.citations
                  };

                  // Update existing message with metadata
                  setMessages(prev => {
                    const newMessages = [...prev];
                    const lastMessage = newMessages[newMessages.length - 1];
                    if (lastMessage && lastMessage.role === 'assistant') {
                      lastMessage.metadata = { ...lastMessage.metadata, ...metadata };
                    }
                    return newMessages;
                  });
                } else if (parsed.type === 'citation') {
                  // Handle individual citation events with proper data structure
                  const citationData = {
                    document_id: parsed.document_id,
                    document_name: parsed.document_name,
                    chunk_content: parsed.chunk_content,
                    relevance_score: parsed.relevance_score,
                    group_id: parsed.group_id,
                    group_name: parsed.group_name,
                    group_color: parsed.group_color,
                  };

                  if (!metadata.citations) {
                    metadata.citations = [];
                  }
                  metadata.citations.push(citationData);

                  // Update message with new citation
                  setMessages(prev => {
                    const newMessages = [...prev];
                    const lastMessage = newMessages[newMessages.length - 1];
                    if (lastMessage && lastMessage.role === 'assistant') {
                      lastMessage.metadata = {
                        ...lastMessage.metadata,
                        citations: [...(lastMessage.metadata?.citations || []), citationData]
                      };
                    }
                    return newMessages;
                  });
                }
              } catch (e) {
                // Log parse errors but don't break streaming
                console.warn('Failed to parse SSE event:', data, e);
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Streaming error:', error);
      const streamingErrorMessage = typeof error === 'object' && error !== null && 'message' in error
        ? (error as { message: string }).message
        : String(error);
      setStreamingError(streamingErrorMessage);
      setIsStreaming(false);
    }
  };

  const { status, error } = chat;

  // Handle errors from the chat
  useEffect(() => {
    if (error) {
      console.error('Chat error:', error);

      // Type guard for error with message property
      const errorMessage = error && typeof error === 'object' && error !== null && 'message' in error
        ? (error as { message: string }).message
        : String(error || 'Unknown error');

      // Enhanced error handling with toast notifications
      const enhancedError = error as unknown as EnhancedApiError;

      // Handle specific error types with appropriate toast notifications
      if (errorMessage.includes('401') || errorMessage.includes('Unauthorized')) {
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

      } else if (errorMessage.includes('403') || errorMessage.includes('Forbidden')) {
        // Enhanced subscription error validation for security
        let isSubscriptionError = false;
        let safeErrorMessage = "Access denied. Please check your subscription status.";

        try {
          // Try to parse error as JSON for structured error handling
          const errorData = typeof errorMessage === 'string' && errorMessage.includes('{')
            ? JSON.parse(errorMessage.substring(errorMessage.indexOf('{')))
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
          isSubscriptionError = errorMessage.includes('SUBSCRIPTION_REQUIRED') ||
                               errorMessage.includes('subscription') ||
                               errorMessage.includes('expired') ||
                               errorMessage.includes('trial');
        }

        // Log security event for monitoring
        if (isSubscriptionError) {
          console.warn('Subscription access denied:', {
            error: errorMessage,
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

      } else if (errorMessage.includes('503') || errorMessage.includes('Service Unavailable') || enhancedError.errorCode === 'WORKER_UNAVAILABLE') {
        // TODO: Fix toast API for new version
        // toast({
        //   title: "Service Unavailable",
        //   description: "Document processing service is temporarily unavailable. Please try again later.",
        //   variant: "destructive",
        // });

      } else if (errorMessage.includes('429') || enhancedError.errorCode === 'RATE_LIMIT_EXCEEDED') {
        // TODO: Fix toast API for new version
        // toast({
        //   title: "Rate Limited",
        //   description: "Too many requests. Please wait a moment and try again.",
        //   variant: "destructive",
        // });

      } else if (errorMessage.includes('408') || enhancedError.errorCode === 'STREAM_INTERRUPTED') {
        // TODO: Fix toast API for new version
        // toast({
        //   title: "Connection Lost",
        //   description: "Connection was lost. Please refresh and try again.",
        //   variant: "destructive",
        // });

      } else if (errorMessage.includes('500') || enhancedError.errorCode === 'INTERNAL_SERVER_ERROR') {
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
      setStreamingError(enhancedError.userMessage || errorMessage);
    }
  }, [error, router, sessionId]);

  // Handle completion of messages and refresh usage
  useEffect(() => {
    if (!isStreaming && messages.length > 0 && !streamingError) {
      // Chat completed successfully, refresh usage metrics
      refreshUsage();
    }
  }, [isStreaming, messages, streamingError, refreshUsage]);

  // Use our custom streaming state for loading indicator
  const isLoading = isStreaming;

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

  // Handle form submission to send messages
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;

    setStreamingError(null);
    setIsStreaming(true);

    // Add user message immediately for better UX (optimistic UI)
    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user' as const,
      parts: [{ type: 'text' as const, text: input }],
      createdAt: new Date(),
      _optimistic: true, // Mark as optimistic message
    };

    setMessages(prev => [...prev, userMessage]);

    // Send message using our custom streaming function
    await handleSendMessage(input);

    setIsStreaming(false);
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

  /**
   * Handle audio message submission
   */
  const handleAudioMessage = async (audioBlob: Blob) => {
    if (!sessionId) {
      console.error('No session ID available for audio upload');
      setStreamingError('Session not initialized. Please refresh the page.');
      return;
    }

    try {
      setIsStreaming(true);
      setStreamingError(null);

      // Upload audio and get transcription from Whisper
      const result = await uploadAudio({
        sessionId,
        file: audioBlob,
      });

      // Set input with transcription
      const messageContent = result.transcription;
      setInput(messageContent);

      // Send transcribed message to chat
      await handleSendMessage(messageContent);

    } catch (error) {
      console.error('Audio processing failed:', error);
      setStreamingError(
        error instanceof Error
          ? `Failed to transcribe audio: ${error.message}`
          : 'Failed to transcribe audio. Please try again.'
      );
    } finally {
      setIsStreaming(false);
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
      {/* Removed GroupSelector header - now integrated in MessageInput */}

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
          language={language as 'en' | 'es'}
          companyContext={companyContext}
        />
      </div>

      {/* Group selector for filtering documents */}
      <div className="px-4 py-2 border-t border-border-glassmorphism/20">
        <GroupSelector />
      </div>

      {/* Message input with glassmorphism */}
      <div className="shadow-lg">
        <MessageInput
          value={input}
          onChange={handleInputChange}
          onSubmit={handleFormSubmit}
          disabled={isLoading}
          placeholder={
            language === 'es'
              ? "Haz una pregunta estratégica sobre tu negocio..."
              : "Ask a strategic question about your business..."
          }
          onAudioMessage={handleAudioMessage}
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