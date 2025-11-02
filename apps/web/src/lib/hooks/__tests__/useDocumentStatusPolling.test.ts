import { renderHook, act } from '@testing-library/react';
import { useDocumentStatusPolling } from '../useDocumentStatusPolling';
import { Document } from '@saas-ai-executive/shared';

// Mock console.debug for development mode tests
const mockConsoleDebug = jest.spyOn(console, 'debug').mockImplementation();

describe('useDocumentStatusPolling', () => {
  beforeEach(() => {
    mockConsoleDebug.mockClear();
    // Mock development environment
    Object.defineProperty(window, 'process', {
      value: { env: { NODE_ENV: 'development' } },
      writable: true,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should return shouldPoll = false for empty document list', () => {
    const { result } = renderHook(() => useDocumentStatusPolling([]));

    expect(result.current).toEqual({
      shouldPoll: false,
      hasProcessingDocs: false,
      processingCount: 0,
    });
  });

  it('should return shouldPoll = false for undefined documents', () => {
    const { result } = renderHook(() => useDocumentStatusPolling(undefined));

    expect(result.current).toEqual({
      shouldPoll: false,
      hasProcessingDocs: false,
      processingCount: 0,
    });
  });

  it('should return shouldPoll = false when all documents are completed', () => {
    const documents: Document[] = [
      { id: '1', processingStatus: 'completed' } as Document,
      { id: '2', processingStatus: 'completed' } as Document,
      { id: '3', processingStatus: 'completed' } as Document,
    ];

    const { result } = renderHook(() => useDocumentStatusPolling(documents));

    expect(result.current).toEqual({
      shouldPoll: false,
      hasProcessingDocs: false,
      processingCount: 0,
    });
  });

  it('should return shouldPoll = false when all documents are failed', () => {
    const documents: Document[] = [
      { id: '1', processingStatus: 'failed' } as Document,
      { id: '2', processingStatus: 'failed' } as Document,
    ];

    const { result } = renderHook(() => useDocumentStatusPolling(documents));

    expect(result.current).toEqual({
      shouldPoll: false,
      hasProcessingDocs: false,
      processingCount: 0,
    });
  });

  it('should return shouldPoll = true when any document is processing', () => {
    const documents: Document[] = [
      { id: '1', processingStatus: 'completed' } as Document,
      { id: '2', processingStatus: 'processing' } as Document,
      { id: '3', processingStatus: 'completed' } as Document,
    ];

    const { result } = renderHook(() => useDocumentStatusPolling(documents));

    expect(result.current).toEqual({
      shouldPoll: true,
      hasProcessingDocs: true,
      processingCount: 1,
    });
  });

  it('should return shouldPoll = true when multiple documents are processing', () => {
    const documents: Document[] = [
      { id: '1', processingStatus: 'processing' } as Document,
      { id: '2', processingStatus: 'processing' } as Document,
      { id: '3', processingStatus: 'completed' } as Document,
    ];

    const { result } = renderHook(() => useDocumentStatusPolling(documents));

    expect(result.current).toEqual({
      shouldPoll: true,
      hasProcessingDocs: true,
      processingCount: 2,
    });
  });

  it('should return shouldPoll = true for mixed status documents including processing', () => {
    const documents: Document[] = [
      { id: '1', processingStatus: 'pending' } as Document,
      { id: '2', processingStatus: 'processing' } as Document,
      { id: '3', processingStatus: 'failed' } as Document,
      { id: '4', processingStatus: 'completed' } as Document,
    ];

    const { result } = renderHook(() => useDocumentStatusPolling(documents));

    expect(result.current).toEqual({
      shouldPoll: true,
      hasProcessingDocs: true,
      processingCount: 1,
    });
  });

  it('should update polling state when document list changes', () => {
    const { result, rerender } = renderHook(
      ({ documents }) => useDocumentStatusPolling(documents),
      {
        initialProps: {
          documents: [{ id: '1', processingStatus: 'completed' } as Document],
        },
      },
    );

    // Initial state - no processing
    expect(result.current).toEqual({
      shouldPoll: false,
      hasProcessingDocs: false,
      processingCount: 0,
    });

    // Add a processing document
    const documentsWithProcessing = [
      { id: '1', processingStatus: 'completed' } as Document,
      { id: '2', processingStatus: 'processing' } as Document,
    ];

    rerender({ documents: documentsWithProcessing });

    expect(result.current).toEqual({
      shouldPoll: true,
      hasProcessingDocs: true,
      processingCount: 1,
    });

    // Mark processing document as completed
    const documentsCompleted = [
      { id: '1', processingStatus: 'completed' } as Document,
      { id: '2', processingStatus: 'completed' } as Document,
    ];

    rerender({ documents: documentsCompleted });

    expect(result.current).toEqual({
      shouldPoll: false,
      hasProcessingDocs: false,
      processingCount: 0,
    });
  });

  it('should log debug information in development mode', () => {
    const documents: Document[] = [
      { id: '1', processingStatus: 'processing' } as Document,
      { id: '2', processingStatus: 'completed' } as Document,
    ];

    renderHook(() => useDocumentStatusPolling(documents));

    expect(mockConsoleDebug).toHaveBeenCalledWith(
      '[useDocumentStatusPolling] Polling ACTIVE - Processing documents: 1'
    );
  });

  it('should log debug information when polling is inactive', () => {
    const documents: Document[] = [
      { id: '1', processingStatus: 'completed' } as Document,
      { id: '2', processingStatus: 'failed' } as Document,
    ];

    renderHook(() => useDocumentStatusPolling(documents));

    expect(mockConsoleDebug).toHaveBeenCalledWith(
      '[useDocumentStatusPolling] Polling INACTIVE - Processing documents: 0'
    );
  });

  it('should handle large document lists efficiently', () => {
    // Create a large array with mixed statuses
    const documents: Document[] = Array.from({ length: 1000 }, (_, i) => ({
      id: i.toString(),
      processingStatus: i % 100 === 0 ? 'processing' : 'completed', // Every 100th document is processing
    })) as Document[];

    const { result } = renderHook(() => useDocumentStatusPolling(documents));

    expect(result.current).toEqual({
      shouldPoll: true,
      hasProcessingDocs: true,
      processingCount: 10, // 1000 documents, every 100th is processing = 10 processing docs
    });
  });
});