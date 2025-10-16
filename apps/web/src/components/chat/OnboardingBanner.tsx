'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { X, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useDocumentCount } from '@/lib/hooks/useDocumentCount';
import { getLocalStorageItem, setLocalStorageItem } from '@/lib/utils/localStorage';

// Constants for localStorage and timing
const DISMISS_KEY = 'documentSuggestionDismissed';
const DISMISS_DURATION_MS = 24 * 60 * 60 * 1000; // 1 day in milliseconds

/**
 * OnboardingBanner - Smart document upload suggestion banner
 *
 * Features:
 * - Shows only when tenant has 0 documents
 * - Dismissible with X button (saves timestamp to localStorage)
 * - Reappears after 1 day if still no documents
 * - Responsive design with glassmorphism styling
 * - Accessible with proper ARIA labels
 * - Smooth animations and transitions
 *
 * @returns JSX element or null if banner should not show
 *
 * @example
 * // In chat page
 * <div className="flex h-full flex-col p-4">
 *   <OnboardingBanner />
 *   <ChatInterface />
 * </div>
 */
export function OnboardingBanner() {
  const { documentCount, isLoading } = useDocumentCount();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Don't show if still loading or if tenant has documents
    if (isLoading || documentCount > 0) {
      setIsVisible(false);
      return;
    }

    // Check if banner was dismissed recently
    const dismissedAt = getLocalStorageItem<number>(DISMISS_KEY);
    if (dismissedAt) {
      const now = Date.now();
      const timeSinceDismiss = now - dismissedAt;

      // Show again if more than 1 day has passed
      if (timeSinceDismiss < DISMISS_DURATION_MS) {
        setIsVisible(false);
        return;
      }
    }

    // Show banner
    setIsVisible(true);
  }, [documentCount, isLoading]);

  /**
   * Handle banner dismissal
   * Saves current timestamp to localStorage and hides banner
   */
  function handleDismiss() {
    setLocalStorageItem(DISMISS_KEY, Date.now());
    setIsVisible(false);
  }

  // Don't render if banner should not be visible
  if (!isVisible) return null;

  return (
    <Card
      className="mb-4 border-primary/20 bg-primary/5 p-4 shadow-sm animate-in slide-in-from-top-2 duration-300"
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-4">
        {/* Content Section */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl" role="img" aria-label="Light bulb idea">
              💡
            </span>
            <h3 className="font-semibold text-primary text-base">
              Get started
            </h3>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed mb-3">
            Upload your company documents to get AI-powered strategic recommendations
          </p>

          <Button
            asChild
            size="sm"
            className="shadow-sm hover:shadow-md transition-shadow duration-200"
            aria-label="Upload documents to get started"
          >
            <Link
              href="/documents/upload"
              className="inline-flex items-center gap-2"
            >
              <Upload className="h-4 w-4" />
              Upload Documents
            </Link>
          </Button>
        </div>

        {/* Dismiss Button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={handleDismiss}
          aria-label="Dismiss suggestion"
          className="h-6 w-6 flex-shrink-0 hover:bg-muted/50 transition-colors duration-200"
          title="Don't show this for 24 hours"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  );
}