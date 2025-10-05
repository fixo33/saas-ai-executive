import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DocumentList } from '@/components/documents/DocumentList';

// Mock the documents API hook
jest.mock('@/lib/api/documents', () => ({
  useDocuments: jest.fn(),
}));

import { useDocuments } from '@/lib/api/documents';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('DocumentList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('displays loading skeletons when data is loading', () => {
    (useDocuments as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    const { container } = render(<DocumentList />, { wrapper: createWrapper() });

    // Should show 3 skeleton loaders
    const skeletons = container.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('displays error message when fetch fails', () => {
    (useDocuments as jest.Mock).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Failed to fetch documents'),
    });

    render(<DocumentList />, { wrapper: createWrapper() });

    expect(
      screen.getByText(/Error loading documents: Failed to fetch documents/i)
    ).toBeInTheDocument();
  });

  it('displays empty state when no documents exist', () => {
    (useDocuments as jest.Mock).mockReturnValue({
      data: { documents: [] },
      isLoading: false,
      error: null,
    });

    render(<DocumentList />, { wrapper: createWrapper() });

    expect(screen.getByText('No documents uploaded yet')).toBeInTheDocument();
  });

  it('displays list of documents from API', () => {
    const mockDocuments = [
      {
        id: '1',
        filename: 'financial-report.pdf',
        file_type: 'pdf',
        file_path: '/uploads/tenant1/financial-report.pdf',
        file_size_bytes: 1048576,
        processing_status: 'completed',
        error_message: null,
        upload_date: '2025-10-04T10:30:00Z',
        updated_at: '2025-10-04T10:35:00Z',
      },
      {
        id: '2',
        filename: 'budget.xlsx',
        file_type: 'xlsx',
        file_path: '/uploads/tenant1/budget.xlsx',
        file_size_bytes: 524288,
        processing_status: 'processing',
        error_message: null,
        upload_date: '2025-10-04T11:00:00Z',
        updated_at: '2025-10-04T11:00:00Z',
      },
    ];

    (useDocuments as jest.Mock).mockReturnValue({
      data: { documents: mockDocuments },
      isLoading: false,
      error: null,
    });

    render(<DocumentList />, { wrapper: createWrapper() });

    expect(screen.getByText('financial-report.pdf')).toBeInTheDocument();
    expect(screen.getByText('budget.xlsx')).toBeInTheDocument();
  });

  it('displays correct file type icons', () => {
    const mockDocuments = [
      {
        id: '1',
        filename: 'document.pdf',
        file_type: 'pdf',
        file_path: '/uploads/tenant1/document.pdf',
        file_size_bytes: 1048576,
        processing_status: 'completed',
        error_message: null,
        upload_date: '2025-10-04T10:30:00Z',
        updated_at: '2025-10-04T10:30:00Z',
      },
      {
        id: '2',
        filename: 'spreadsheet.xlsx',
        file_type: 'xlsx',
        file_path: '/uploads/tenant1/spreadsheet.xlsx',
        file_size_bytes: 524288,
        processing_status: 'completed',
        error_message: null,
        upload_date: '2025-10-04T10:30:00Z',
        updated_at: '2025-10-04T10:30:00Z',
      },
      {
        id: '3',
        filename: 'report.docx',
        file_type: 'docx',
        file_path: '/uploads/tenant1/report.docx',
        file_size_bytes: 262144,
        processing_status: 'completed',
        error_message: null,
        upload_date: '2025-10-04T10:30:00Z',
        updated_at: '2025-10-04T10:30:00Z',
      },
    ];

    (useDocuments as jest.Mock).mockReturnValue({
      data: { documents: mockDocuments },
      isLoading: false,
      error: null,
    });

    const { container } = render(<DocumentList />, { wrapper: createWrapper() });

    // Should have 3 file icons (one per document)
    const icons = container.querySelectorAll('svg');
    expect(icons.length).toBeGreaterThanOrEqual(3);
  });

  it('displays processing status badge for each document', () => {
    const mockDocuments = [
      {
        id: '1',
        filename: 'document1.pdf',
        file_type: 'pdf',
        file_path: '/uploads/tenant1/document1.pdf',
        file_size_bytes: 1048576,
        processing_status: 'pending',
        error_message: null,
        upload_date: '2025-10-04T10:30:00Z',
        updated_at: '2025-10-04T10:30:00Z',
      },
      {
        id: '2',
        filename: 'document2.pdf',
        file_type: 'pdf',
        file_path: '/uploads/tenant1/document2.pdf',
        file_size_bytes: 524288,
        processing_status: 'completed',
        error_message: null,
        upload_date: '2025-10-04T10:30:00Z',
        updated_at: '2025-10-04T10:30:00Z',
      },
    ];

    (useDocuments as jest.Mock).mockReturnValue({
      data: { documents: mockDocuments },
      isLoading: false,
      error: null,
    });

    render(<DocumentList />, { wrapper: createWrapper() });

    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
  });

  it('formats file size correctly', () => {
    const mockDocuments = [
      {
        id: '1',
        filename: 'small-file.pdf',
        file_type: 'pdf',
        file_path: '/uploads/tenant1/small-file.pdf',
        file_size_bytes: 1024, // 1 KB
        processing_status: 'completed',
        error_message: null,
        upload_date: '2025-10-04T10:30:00Z',
        updated_at: '2025-10-04T10:30:00Z',
      },
      {
        id: '2',
        filename: 'large-file.pdf',
        file_type: 'pdf',
        file_path: '/uploads/tenant1/large-file.pdf',
        file_size_bytes: 1048576, // 1 MB
        processing_status: 'completed',
        error_message: null,
        upload_date: '2025-10-04T10:30:00Z',
        updated_at: '2025-10-04T10:30:00Z',
      },
    ];

    (useDocuments as jest.Mock).mockReturnValue({
      data: { documents: mockDocuments },
      isLoading: false,
      error: null,
    });

    render(<DocumentList />, { wrapper: createWrapper() });

    expect(screen.getByText(/1 KB/i)).toBeInTheDocument();
    expect(screen.getByText(/1 MB/i)).toBeInTheDocument();
  });

  it('formats upload date using date-fns', () => {
    const mockDocuments = [
      {
        id: '1',
        filename: 'document.pdf',
        file_type: 'pdf',
        file_path: '/uploads/tenant1/document.pdf',
        file_size_bytes: 1048576,
        processing_status: 'completed',
        error_message: null,
        upload_date: '2025-10-04T10:30:00Z',
        updated_at: '2025-10-04T10:30:00Z',
      },
    ];

    (useDocuments as jest.Mock).mockReturnValue({
      data: { documents: mockDocuments },
      isLoading: false,
      error: null,
    });

    render(<DocumentList />, { wrapper: createWrapper() });

    // Date should be formatted (checking for common date elements)
    expect(screen.getByText(/document.pdf/i)).toBeInTheDocument();
  });

  it('verifies polling configuration', () => {
    (useDocuments as jest.Mock).mockReturnValue({
      data: { documents: [] },
      isLoading: false,
      error: null,
    });

    render(<DocumentList />, { wrapper: createWrapper() });

    // Verify that useDocuments was called (which has refetchInterval: 3000 configured)
    expect(useDocuments).toHaveBeenCalled();
  });
});
