import React from 'react';
import { render, screen } from '@testing-library/react';
import { DocumentList } from './DocumentList';
import { Document, ProcessingStatus } from '@saas-ai-executive/shared';

// Mock the API hook
jest.mock('@/lib/api/documents', () => ({
  useDocuments: jest.fn(),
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

// Mock the file helpers
jest.mock('@/lib/utils/file-helpers', () => ({
  formatFileSize: (bytes: number) => `${bytes} bytes`,
  getFileIcon: (fileType: string) => <div data-testid={`file-icon-${fileType}`} />,
}));

// Mock date-fns
jest.mock('date-fns', () => ({
  format: (date: Date, formatStr: string, options?: any) => 'January 10, 2025 at 10:00 AM',
}));

const mockUseDocuments = require('@/lib/api/documents').useDocuments;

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
  beforeEach(() => {
    jest.clearAllMocks();
  });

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
});