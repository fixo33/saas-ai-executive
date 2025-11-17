import { useMemo } from 'react';
import { Document } from '@saas-ai-executive/shared';

/**
 * Custom hook to control document status polling behavior and provide UI feedback
 *
 * PURPOSE:
 * This hook is the brain behind the smart polling system. It analyzes the document
 * list to determine when polling should be active and provides data for UI indicators.
 *
 * POLLING CONTROL LOGIC:
 * - Monitors document array for any documents with 'processing' status
 * - Returns boolean flags to control React Query polling behavior
 * - Provides count of processing documents for UI feedback
 * - Automatically handles edge cases (empty arrays, undefined data)
 *
 * USAGE IN COMPONENTS:
 * - DocumentList.tsx: Shows/hides polling indicator based on shouldPoll
 * - DocumentsPageClient.tsx: Could also use for page-level polling status
 * - Any component needing to know if documents are currently processing
 *
 * PERFORMANCE:
 * - Uses useMemo to avoid unnecessary recalculations
 * - O(n) complexity where n = number of documents (very efficient)
 * - Only recalculates when documents array reference changes
 *
 * @param documents - Array of documents to monitor for processing status
 * @returns Object containing polling control flags and metadata
 */
export function useDocumentStatusPolling(documents?: Document[]) {
  // Use useMemo to prevent unnecessary recalculations on every render
  // Only recalculates when the documents array reference changes
  const pollingState = useMemo(() => {
    // Safely check if any document is currently processing
    // Handles undefined, null, or empty arrays gracefully
    const hasProcessingDocs = documents?.some(d => d.processing_status === 'processing') || false;

    // Count processing documents for UI feedback (e.g., "Checking 2 documents...")
    const processingCount = documents?.filter(d => d.processing_status === 'processing').length || 0;

    return {
      shouldPoll: hasProcessingDocs,        // Main flag for controlling polling
      hasProcessingDocs,                   // Alias for clarity in some contexts
      processingCount,                     // Number of documents currently processing
    };
  }, [documents]); // Dependency array ensures recalculation only when documents change

  // DEVELOPMENT DEBUGGING: Log polling state changes for easier debugging
  // Only runs in development mode to avoid spamming production console
  if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    console.debug(
      `[useDocumentStatusPolling] Polling ${pollingState.shouldPoll ? 'ACTIVE' : 'INACTIVE'} - Processing documents: ${pollingState.processingCount}`,
      {
        documentsCount: documents?.length || 0,
        processingDocuments: documents?.filter(d => d.processing_status === 'processing').map(d => ({ id: d.id, filename: d.filename })) || [],
      }
    );
  }

  return pollingState;
}