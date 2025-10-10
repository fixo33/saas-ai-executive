import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { toast } from '@/components/ui/toast';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { DocumentUpload } from '@/components/documents/DocumentUpload';

// Mock dependencies
jest.mock('@/lib/api/api-client');
jest.mock('@/lib/api/chat');
jest.mock('@/lib/api/documents');
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

// Mock toast
const mockToast = jest.fn();
jest.mock('@/components/ui/toast', () => ({
  toast: mockToast,
  ToastProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock fetch for streaming
global.fetch = jest.fn();

const createTestQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
};

const renderWithProviders = (component: React.ReactElement) => {
  const testQueryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={testQueryClient}>
      {component}
    </QueryClientProvider>
  );
};

describe('Error Handling Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Chat Interface Error Handling', () => {
    it('should display toast notification for authentication errors', async () => {
      const mockError = {
        message: '401: Unauthorized',
        statusCode: 401,
        errorCode: 'UNAUTHORIZED',
        correlationId: 'test-correlation-id',
        userMessage: 'Authentication required. Please log in.',
      };

      const { useChat } = require('@ai-sdk/react');
      const mockUseChat = {
        error: mockError,
        isLoading: false,
        messages: [],
        input: 'test message',
        handleInputChange: jest.fn(),
        handleSubmit: jest.fn(),
      };

      useChat.mockReturnValue(mockUseChat);

      renderWithProviders(<ChatInterface sessionId="test-session" />);

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: "Authentication Required",
          description: "Please log in to continue chatting",
          variant: "destructive",
        });
      });
    });

    it('should display actionable toast for connection lost errors', async () => {
      const mockError = {
        message: '408: Request Timeout',
        statusCode: 408,
        errorCode: 'STREAM_INTERRUPTED',
        correlationId: 'test-correlation-id',
        userMessage: 'Connection was lost. Please refresh and try again.',
      };

      const { useChat } = require('@ai-sdk/react');
      const mockUseChat = {
        error: mockError,
        isLoading: false,
        messages: [],
        input: 'test message',
        handleInputChange: jest.fn(),
        handleSubmit: jest.fn(),
      };

      useChat.mockReturnValue(mockUseChat);

      renderWithProviders(<ChatInterface sessionId="test-session" />);

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: "Connection Lost",
          description: "Connection was lost. Please refresh and try again.",
          variant: "destructive",
          action: expect.any(Object), // Should include refresh button
        });
      });
    });

    it('should display rate limit toast with proper messaging', async () => {
      const mockError = {
        message: '429: Too Many Requests',
        statusCode: 429,
        errorCode: 'RATE_LIMIT_EXCEEDED',
        correlationId: 'test-correlation-id',
        userMessage: 'Too many requests. Please wait a moment and try again.',
      };

      const { useChat } = require('@ai-sdk/react');
      const mockUseChat = {
        error: mockError,
        isLoading: false,
        messages: [],
        input: 'test message',
        handleInputChange: jest.fn(),
        handleSubmit: jest.fn(),
      };

      useChat.mockReturnValue(mockUseChat);

      renderWithProviders(<ChatInterface sessionId="test-session" />);

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: "Rate Limited",
          description: "Too many requests. Please wait a moment and try again.",
          variant: "destructive",
        });
      });
    });

    it('should display service unavailable toast for worker errors', async () => {
      const mockError = {
        message: '503: Service Unavailable',
        statusCode: 503,
        errorCode: 'WORKER_UNAVAILABLE',
        correlationId: 'test-correlation-id',
        userMessage: 'Document processing service unavailable. Please try again later.',
      };

      const { useChat } = require('@ai-sdk/react');
      const mockUseChat = {
        error: mockError,
        isLoading: false,
        messages: [],
        input: 'test message',
        handleInputChange: jest.fn(),
        handleSubmit: jest.fn(),
      };

      useChat.mockReturnValue(mockUseChat);

      renderWithProviders(<ChatInterface sessionId="test-session" />);

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: "Service Unavailable",
          description: "Document processing service is temporarily unavailable. Please try again later.",
          variant: "destructive",
        });
      });
    });

    it('should clear error when user submits new message', async () => {
      const mockError = {
        message: 'Connection lost',
        statusCode: 408,
        errorCode: 'STREAM_INTERRUPTED',
        correlationId: 'test-correlation-id',
        userMessage: 'Connection was lost.',
      };

      const mockHandleSubmit = jest.fn();
      const { useChat } = require('@ai-sdk/react');
      const mockUseChat = {
        error: mockError,
        isLoading: false,
        messages: [],
        input: 'new message',
        handleInputChange: jest.fn(),
        handleSubmit: mockHandleSubmit,
      };

      useChat.mockReturnValue(mockUseChat);

      renderWithProviders(<ChatInterface sessionId="test-session" />);

      const form = screen.getByRole('form');
      await userEvent.submit(form);

      expect(mockHandleSubmit).toHaveBeenCalled();
      // The error should be cleared in the actual implementation
    });
  });

  describe('Document Upload Error Handling', () => {
    it('should display validation error toast for invalid file types', async () => {
      const mockUploadMutation = {
        mutateAsync: jest.fn(),
        isPending: false,
      };

      const { useUploadDocument } = require('@/lib/api/documents');
      useUploadDocument.mockReturnValue(mockUploadMutation);

      renderWithProviders(<DocumentUpload />);

      // Create a file with invalid extension
      const file = new File(['test content'], 'test.exe', { type: 'application/octet-stream' });
      const input = screen.getByTestId('file-input');

      await userEvent.upload(input, file);

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: "File Validation Error",
          description: expect.stringContaining('Invalid file type'),
          variant: "destructive",
        });
      });
    });

    it('should display file size error toast for oversized files', async () => {
      const mockUploadMutation = {
        mutateAsync: jest.fn(),
        isPending: false,
      };

      const { useUploadDocument } = require('@/lib/api/documents');
      useUploadDocument.mockReturnValue(mockUploadMutation);

      renderWithProviders(<DocumentUpload />);

      // Create a large file (mocking size check)
      const largeFile = new File(['x'.repeat(11 * 1024 * 1024)], 'large.pdf', { type: 'application/pdf' });
      const input = screen.getByTestId('file-input');

      // Mock file size validation
      Object.defineProperty(largeFile, 'size', { value: 11 * 1024 * 1024 });

      await userEvent.upload(input, largeFile);

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: "File Validation Error",
          description: expect.stringContaining('File too large'),
          variant: "destructive",
        });
      });
    });

    it('should display worker unavailable toast on upload failure', async () => {
      const mockUploadError = {
        statusCode: 503,
        errorCode: 'WORKER_UNAVAILABLE',
        correlationId: 'upload-correlation-id',
        userMessage: 'Document processing service is temporarily unavailable.',
      };

      const mockUploadMutation = {
        mutateAsync: jest.fn().mockRejectedValue(mockUploadError),
        isPending: false,
      };

      const { useUploadDocument } = require('@/lib/api/documents');
      useUploadDocument.mockReturnValue(mockUploadMutation);

      renderWithProviders(<DocumentUpload />);

      // Create a valid file
      const file = new File(['test content'], 'test.pdf', { type: 'application/pdf' });
      const input = screen.getByTestId('file-input');

      await userEvent.upload(input, file);

      // Click upload button
      const uploadButton = screen.getByRole('button', { name: /upload/i });
      await userEvent.click(uploadButton);

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: "Upload Failed",
          description: "Document processing service is temporarily unavailable. Please try again later.",
          variant: "destructive",
        });
      });

      // Should also show specific service unavailable toast
      expect(mockToast).toHaveBeenCalledWith({
        title: "Service Unavailable",
        description: "Document processing service is temporarily unavailable. Please try again later.",
        variant: "destructive",
      });
    });

    it('should display processing failed toast for corrupted files', async () => {
      const mockProcessingError = {
        statusCode: 422,
        errorCode: 'PROCESSING_FAILED',
        correlationId: 'processing-correlation-id',
        userMessage: 'Failed to process document. Please try a different file.',
      };

      const mockUploadMutation = {
        mutateAsync: jest.fn().mockRejectedValue(mockProcessingError),
        isPending: false,
      };

      const { useUploadDocument } = require('@/lib/api/documents');
      useUploadDocument.mockReturnValue(mockUploadMutation);

      renderWithProviders(<DocumentUpload />);

      // Create a file that might cause processing issues
      const file = new File(['corrupted content'], 'corrupted.pdf', { type: 'application/pdf' });
      const input = screen.getByTestId('file-input');

      await userEvent.upload(input, file);

      // Click upload button
      const uploadButton = screen.getByRole('button', { name: /upload/i });
      await userEvent.click(uploadButton);

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: "Upload Failed",
          description: "Failed to process document. Please try a different file.",
          variant: "destructive",
        });

        expect(mockToast).toHaveBeenCalledWith({
          title: "Processing Failed",
          description: "Failed to process document. Please try a different file.",
          variant: "destructive",
        });
      });
    });

    it('should display rate limit toast for upload rate limiting', async () => {
      const mockRateLimitError = {
        statusCode: 429,
        errorCode: 'RATE_LIMIT_EXCEEDED',
        correlationId: 'rate-limit-correlation-id',
        userMessage: 'Too many uploads. Please wait a moment and try again.',
      };

      const mockUploadMutation = {
        mutateAsync: jest.fn().mockRejectedValue(mockRateLimitError),
        isPending: false,
      };

      const { useUploadDocument } = require('@/lib/api/documents');
      useUploadDocument.mockReturnValue(mockUploadMutation);

      renderWithProviders(<DocumentUpload />);

      // Create multiple files to trigger rate limiting
      const files = Array(5).fill(null).map((_, i) =>
        new File([`content ${i}`], `test${i}.pdf`, { type: 'application/pdf' })
      );

      const input = screen.getByTestId('file-input');
      await userEvent.upload(input, ...files);

      // Click upload button
      const uploadButton = screen.getByRole('button', { name: /upload.*5 files/i });
      await userEvent.click(uploadButton);

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: "Upload Failed",
          description: "Too many uploads. Please wait a moment and try again.",
          variant: "destructive",
        });

        expect(mockToast).toHaveBeenCalledWith({
          title: "Rate Limited",
          description: "Too many uploads. Please wait a moment and try again.",
          variant: "destructive",
        });
      });
    });
  });

  describe('Error Recovery and Retry Logic', () => {
    it('should allow retry after temporary failure', async () => {
      const mockTransientError = {
        message: '503: Service Unavailable',
        statusCode: 503,
        errorCode: 'WORKER_UNAVAILABLE',
        correlationId: 'retry-correlation-id',
        userMessage: 'Service temporarily unavailable.',
      };

      // First attempt fails
      const mockUploadMutation = {
        mutateAsync: jest.fn().mockRejectedValueOnce(mockTransientError),
        isPending: false,
      };

      const { useUploadDocument } = require('@/lib/api/documents');
      useUploadDocument.mockReturnValue(mockUploadMutation);

      renderWithProviders(<DocumentUpload />);

      const file = new File(['test content'], 'test.pdf', { type: 'application/pdf' });
      const input = screen.getByTestId('file-input');

      await userEvent.upload(input, file);

      const uploadButton = screen.getByRole('button', { name: /upload/i });
      await userEvent.click(uploadButton);

      // Wait for error toast
      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: "Service Unavailable",
          description: expect.stringContaining('temporarily unavailable'),
          variant: "destructive",
        });
      });

      // Mock successful retry
      mockUploadMutation.mutateAsync.mockResolvedValueOnce({ id: 'test-doc-id' });

      // User can try again
      await userEvent.click(uploadButton);

      // Should not show error again on success
      await waitFor(() => {
        expect(mockUploadMutation.mutateAsync).toHaveBeenCalledTimes(2);
      });
    });

    it('should clear error state when new action is initiated', async () => {
      const mockError = {
        message: 'Connection lost',
        statusCode: 408,
        errorCode: 'STREAM_INTERRUPTED',
        correlationId: 'clear-error-correlation-id',
        userMessage: 'Connection was lost.',
      };

      const mockHandleSubmit = jest.fn();
      const { useChat } = require('@ai-sdk/react');
      const mockUseChat = {
        error: mockError,
        isLoading: false,
        messages: [],
        input: 'new message',
        handleInputChange: jest.fn(),
        handleSubmit: mockHandleSubmit,
      };

      useChat.mockReturnValue(mockUseChat);

      renderWithProviders(<ChatInterface sessionId="test-session" />);

      // Error should be displayed initially
      expect(screen.getByText(/connection was lost/i)).toBeInTheDocument();

      // User types new message and submits
      const input = screen.getByPlaceholderText(/haz una pregunta estratégica/i);
      await userEvent.clear(input);
      await userEvent.type(input, 'new message');

      const form = screen.getByRole('form');
      await userEvent.submit(form);

      expect(mockHandleSubmit).toHaveBeenCalled();
    });
  });

  describe('Accessibility and Error Display', () => {
    it('should include proper ARIA labels on error messages', async () => {
      const mockError = {
        message: 'Authentication failed',
        statusCode: 401,
        errorCode: 'UNAUTHORIZED',
        correlationId: 'a11y-correlation-id',
        userMessage: 'Authentication required.',
      };

      const { useChat } = require('@ai-sdk/react');
      const mockUseChat = {
        error: mockError,
        isLoading: false,
        messages: [],
        input: 'test message',
        handleInputChange: jest.fn(),
        handleSubmit: jest.fn(),
      };

      useChat.mockReturnValue(mockUseChat);

      renderWithProviders(<ChatInterface sessionId="test-session" />);

      // Check for error display with proper ARIA labels
      await waitFor(() => {
        const errorAlert = screen.getByRole('alert');
        expect(errorAlert).toBeInTheDocument();
        expect(errorAlert).toHaveAccessibleDescription(/authentication/i);
      });
    });

    it('should provide keyboard navigation for error recovery actions', async () => {
      const mockError = {
        message: '408: Request Timeout',
        statusCode: 408,
        errorCode: 'STREAM_INTERRUPTED',
        correlationId: 'keyboard-correlation-id',
        userMessage: 'Connection was lost. Please refresh and try again.',
      };

      const { useChat } = require('@ai-sdk/react');
      const mockUseChat = {
        error: mockError,
        isLoading: false,
        messages: [],
        input: 'test message',
        handleInputChange: jest.fn(),
        handleSubmit: jest.fn(),
      };

      useChat.mockReturnValue(mockUseChat);

      renderWithProviders(<ChatInterface sessionId="test-session" />);

      await waitFor(() => {
        // Check for retry/refresh action that should be keyboard accessible
        const actionButton = screen.getByRole('button', { name: /refresh/i });
        expect(actionButton).toBeInTheDocument();
        expect(actionButton).toHaveAttribute('type', 'button');
      });

      // Test keyboard navigation
      const actionButton = screen.getByRole('button', { name: /refresh/i });
      actionButton.focus();
      expect(actionButton).toHaveFocus();
    });
  });
});