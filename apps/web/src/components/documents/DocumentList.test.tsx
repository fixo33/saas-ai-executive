import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DocumentList } from './DocumentList';
import { Document, ProcessingStatus } from '@saas-ai-executive/shared';

// Mock the API hook
jest.mock('@/lib/api/documents', () => ({
  useDocuments: jest.fn(),
  useDeleteDocument: jest.fn(() => ({
    mutate: jest.fn(),
    isPending: false,
    reset: jest.fn(),
  })),
}));

// Mock the ProcessingStatus component
jest.mock('./ProcessingStatus', () => ({
  ProcessingStatus: ({ status, errorMessage }: { status: ProcessingStatus; errorMessage?: string | null }) => (
    <div data-testid={`processing-status-${status}`} data-error-message={errorMessage || ''}>
      {status}
    </div>
  ),
}));

// Mock the UI components
jest.mock('@/components/ui/card', () => ({
  Card: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div data-testid="card" className={className}>
      {children}
    </div>
  ),
}));

jest.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, disabled, className, ...props }: any) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className={className}
      data-testid={props['data-testid'] || 'button'}
      {...props}
    >
      {children}
    </button>
  ),
}));

jest.mock('@/components/ui/alert-dialog', () => ({
  AlertDialog: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogTrigger: ({ children }: { children: React.ReactNode }) => children,
  AlertDialogContent: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="alert-dialog-content">{children}</div>
  ),
  AlertDialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: { children: React.ReactNode }) => <div data-testid="alert-dialog-title">{children}</div>,
  AlertDialogDescription: ({ children }: { children: React.ReactNode }) => <div data-testid="alert-dialog-description">{children}</div>,
  AlertDialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogAction: ({ children, onClick, disabled }: { children: React.ReactNode; onClick?: () => void; disabled?: boolean }) => (
    <button onClick={onClick} disabled={disabled} data-testid="alert-dialog-action">
      {children}
    </button>
  ),
  AlertDialogCancel: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => (
    <button onClick={onClick} data-testid="alert-dialog-cancel">
      {children}
    </button>
  ),
}));

// Mock the file helpers
jest.mock('@/lib/utils/file-helpers', () => ({
  formatFileSize: (bytes: number) => `${bytes} bytes`,
  getFileIcon: (fileType: string) => <div data-testid={`file-icon-${fileType}`} />,
}));

// Mock date-fns
jest.mock('date-fns', () => ({
  format: (date: Date, formatStr: string, options?: any) => 'January 10, 2025 at 10:00 AM',
}));

// Mock lucide-react icons
jest.mock('lucide-react', () => ({
  Trash2: ({ className }: { className?: string }) => (
    <div data-testid="trash-icon" className={className} />
  ),
}));

const mockUseDocuments = require('@/lib/api/documents').useDocuments;
const mockUseDeleteDocument = require('@/lib/api/documents').useDeleteDocument;

// Reset all mocks before each test
beforeEach(() => {
  jest.clearAllMocks();

  // Set up default mock for useDeleteDocument
  mockUseDeleteDocument.mockReturnValue({
    mutate: jest.fn(),
    isPending: false,
    reset: jest.fn(),
  });
});

const mockDocuments: Document[] = [
  {
    id: 'doc-1',
    filename: 'test-document.pdf',
    file_type: 'pdf',
    file_path: '/uploads/tenant-123/uuid1-test-document.pdf',
    file_size_bytes: 1024,
    processing_status: 'completed',
    error_message: null,
    upload_date: new Date('2025-01-10T10:00:00Z'),
    updated_at: new Date('2025-01-10T10:05:00Z'),
  },
  {
    id: 'doc-2',
    filename: 'report.docx',
    file_type: 'docx',
    file_path: '/uploads/tenant-123/uuid2-report.docx',
    file_size_bytes: 2048,
    processing_status: 'processing',
    error_message: null,
    upload_date: new Date('2025-01-10T09:00:00Z'),
    updated_at: new Date('2025-01-10T09:30:00Z'),
  },
  {
    id: 'doc-3',
    filename: 'data.xlsx',
    file_type: 'xlsx',
    file_path: '/uploads/tenant-123/uuid3-data.xlsx',
    file_size_bytes: 3072,
    processing_status: 'failed',
    error_message: 'AI processing failed',
    upload_date: new Date('2025-01-10T08:00:00Z'),
    updated_at: new Date('2025-01-10T08:15:00Z'),
  },
];

describe('DocumentList', () => {

  it('renders loading state', () => {
    mockUseDocuments.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
    });

    render(<DocumentList />);

    // Should render 3 loading skeletons
    expect(screen.getAllByTestId('card')).toHaveLength(3);
  });

  it('renders error state', () => {
    const errorMessage = 'Network error';
    mockUseDocuments.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error(errorMessage),
    });

    render(<DocumentList />);

    expect(screen.getByText(`Error loading documents: ${errorMessage}`)).toBeInTheDocument();
    expect(screen.getByTestId('card')).toBeInTheDocument();
  });

  it('renders empty state', () => {
    mockUseDocuments.mockReturnValue({
      data: { documents: [], pagination: { total: 0, limit: 50, offset: 0 } },
      isLoading: false,
      error: null,
    });

    render(<DocumentList />);

    expect(screen.getByText('No documents uploaded yet. Upload your first document to get started.')).toBeInTheDocument();
    expect(screen.getByTestId('card')).toBeInTheDocument();
  });

  it('renders document list correctly', () => {
    mockUseDocuments.mockReturnValue({
      data: { documents: mockDocuments, pagination: { total: 3, limit: 50, offset: 0 } },
      isLoading: false,
      error: null,
    });

    render(<DocumentList />);

    // Check that all documents are rendered
    expect(screen.getByText('test-document.pdf')).toBeInTheDocument();
    expect(screen.getByText('report.docx')).toBeInTheDocument();
    expect(screen.getByText('data.xlsx')).toBeInTheDocument();

    // Check file icons
    expect(screen.getByTestId('file-icon-pdf')).toBeInTheDocument();
    expect(screen.getByTestId('file-icon-docx')).toBeInTheDocument();
    expect(screen.getByTestId('file-icon-xlsx')).toBeInTheDocument();

    // Check file sizes
    expect(screen.getByText('1024 bytes')).toBeInTheDocument();
    expect(screen.getByText('2048 bytes')).toBeInTheDocument();
    expect(screen.getByText('3072 bytes')).toBeInTheDocument();

    // Check processing status
    expect(screen.getByTestId('processing-status-completed')).toBeInTheDocument();
    expect(screen.getByTestId('processing-status-processing')).toBeInTheDocument();
    expect(screen.getByTestId('processing-status-failed')).toBeInTheDocument();

    // Check error message on failed document
    const failedStatus = screen.getByTestId('processing-status-failed');
    expect(failedStatus).toHaveAttribute('data-error-message', 'AI processing failed');
  });

  it('displays formatted upload dates', () => {
    mockUseDocuments.mockReturnValue({
      data: { documents: mockDocuments, pagination: { total: 3, limit: 50, offset: 0 } },
      isLoading: false,
      error: null,
    });

    render(<DocumentList />);

    // Check that dates are formatted (mocked date-fns returns consistent format)
    const dateElements = screen.getAllByText('January 10, 2025 at 10:00 AM');
    expect(dateElements.length).toBeGreaterThan(0);
  });

  it('applies proper styling and layout', () => {
    mockUseDocuments.mockReturnValue({
      data: { documents: mockDocuments, pagination: { total: 3, limit: 50, offset: 0 } },
      isLoading: false,
      error: null,
    });

    render(<DocumentList />);

    // Check that documents are in cards
    const cards = screen.getAllByTestId('card');
    expect(cards.length).toBe(3);

    // Check that cards have proper styling
    cards.forEach(card => {
      expect(card).toHaveClass('p-4');
    });
  });

  describe('Delete Functionality', () => {
    const mockDeleteMutation = {
      mutate: jest.fn(),
      isPending: false,
      reset: jest.fn(),
    };

    beforeEach(() => {
      mockUseDeleteDocument.mockReturnValue(mockDeleteMutation);
    });

    it('renders delete button for each document', () => {
      mockUseDocuments.mockReturnValue({
        data: { documents: mockDocuments, pagination: { total: 3, limit: 50, offset: 0 } },
        isLoading: false,
        error: null,
      });

      render(<DocumentList />);

      // Check that delete buttons are rendered for each document
      const deleteButtons = screen.getAllByTestId('trash-icon');
      expect(deleteButtons).toHaveLength(3);
    });

    it('opens confirmation dialog when delete button is clicked', async () => {
      mockUseDocuments.mockReturnValue({
        data: { documents: [mockDocuments[0]], pagination: { total: 1, limit: 50, offset: 0 } },
        isLoading: false,
        error: null,
      });

      render(<DocumentList />);

      // Click delete button
      const deleteButton = screen.getByTestId('trash-icon');
      await userEvent.click(deleteButton);

      // Check that dialog content is rendered
      expect(screen.getByTestId('alert-dialog-content')).toBeInTheDocument();
      expect(screen.getByTestId('alert-dialog-title')).toHaveTextContent('Delete Document');
      expect(screen.getByTestId('alert-dialog-description')).toHaveTextContent(
        'Delete test-document.pdf? This cannot be undone. All associated data will be removed.'
      );
    });

    it('calls delete mutation when dialog action is confirmed', async () => {
      mockUseDocuments.mockReturnValue({
        data: { documents: [mockDocuments[0]], pagination: { total: 1, limit: 50, offset: 0 } },
        isLoading: false,
        error: null,
      });

      render(<DocumentList />);

      // Click delete button
      const deleteButton = screen.getByTestId('trash-icon');
      await userEvent.click(deleteButton);

      // Click confirm delete button
      const confirmButton = screen.getByTestId('alert-dialog-action');
      await userEvent.click(confirmButton);

      // Check that delete mutation was called with correct document ID
      expect(mockDeleteMutation.mutate).toHaveBeenCalledWith('doc-1');
    });

    it('shows loading state during deletion', async () => {
      mockDeleteMutation.isPending = true;
      mockUseDeleteDocument.mockReturnValue(mockDeleteMutation);

      mockUseDocuments.mockReturnValue({
        data: { documents: [mockDocuments[0]], pagination: { total: 1, limit: 50, offset: 0 } },
        isLoading: false,
        error: null,
      });

      render(<DocumentList />);

      // Click delete button
      const deleteButton = screen.getByTestId('trash-icon');
      await userEvent.click(deleteButton);

      // Check that confirm button shows loading state
      const confirmButton = screen.getByTestId('alert-dialog-action');
      expect(confirmButton).toHaveTextContent('Deleting...');
      expect(confirmButton).toBeDisabled();
    });

    it('disables delete button during deletion', async () => {
      mockDeleteMutation.isPending = true;
      mockUseDeleteDocument.mockReturnValue(mockDeleteMutation);

      mockUseDocuments.mockReturnValue({
        data: { documents: [mockDocuments[0]], pagination: { total: 1, limit: 50, offset: 0 } },
        isLoading: false,
        error: null,
      });

      render(<DocumentList />);

      // Check that delete button is disabled during loading
      const deleteButton = screen.getByTestId('trash-icon');
      expect(deleteButton.closest('button')).toBeDisabled();
    });

    it('closes dialog when cancel button is clicked', async () => {
      mockUseDocuments.mockReturnValue({
        data: { documents: [mockDocuments[0]], pagination: { total: 1, limit: 50, offset: 0 } },
        isLoading: false,
        error: null,
      });

      render(<DocumentList />);

      // Click delete button
      const deleteButton = screen.getByTestId('trash-icon');
      await userEvent.click(deleteButton);

      // Click cancel button
      const cancelButton = screen.getByTestId('alert-dialog-cancel');
      await userEvent.click(cancelButton);

      // Delete mutation should not have been called
      expect(mockDeleteMutation.mutate).not.toHaveBeenCalled();
    });

    it('displays correct filename in confirmation dialog', async () => {
      mockUseDocuments.mockReturnValue({
        data: { documents: [mockDocuments[1]], pagination: { total: 1, limit: 50, offset: 0 } },
        isLoading: false,
        error: null,
      });

      render(<DocumentList />);

      // Click delete button for the second document
      const deleteButtons = screen.getAllByTestId('trash-icon');
      await userEvent.click(deleteButtons[1]);

      // Check that the correct filename is displayed
      expect(screen.getByTestId('alert-dialog-description')).toHaveTextContent(
        'Delete report.docx? This cannot be undone. All associated data will be removed.'
      );
    });

    it('renders delete button with correct styling', () => {
      mockUseDocuments.mockReturnValue({
        data: { documents: [mockDocuments[0]], pagination: { total: 1, limit: 50, offset: 0 } },
        isLoading: false,
        error: null,
      });

      render(<DocumentList />);

      // Check delete button styling
      const deleteButton = screen.getByTestId('trash-icon');
      const buttonElement = deleteButton.closest('button');

      expect(buttonElement).toHaveClass('h-8', 'w-8', 'text-gray-500');
    });
  });
});