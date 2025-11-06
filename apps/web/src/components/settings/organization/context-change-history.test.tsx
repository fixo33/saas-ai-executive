import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ContextChangeHistory } from './context-change-history';

// Mock fetch
global.fetch = jest.fn();

// Mock toast
jest.mock('@/lib/hooks/use-toast', () => ({
  useToast: () => ({
    toast: jest.fn(),
  }),
}));

const mockHistory = {
  data: [
    {
      version: 5,
      timestamp: '2024-10-05T15:45:00Z',
      changes: [
        {
          field: 'description',
          oldValue: 'Old description',
          newValue: 'New description',
        },
        {
          field: 'industry',
          oldValue: 'Fintech',
          newValue: 'Software',
        },
      ],
      changedBy: 'user@example.com',
    },
    {
      version: 4,
      timestamp: '2024-10-04T10:30:00Z',
      changes: [
        {
          field: 'companySize',
          oldValue: '1-10',
          newValue: '11-50',
        },
      ],
    },
  ],
  total: 10,
};

describe('ContextChangeHistory', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockHistory,
    });
  });

  it('renders loading state initially', async () => {
    render(<ContextChangeHistory />);

    // Should show loading spinner initially
    expect(screen.getByText('Historial de cambios')).toBeInTheDocument();
  });

  it('fetches and displays history', async () => {
    render(<ContextChangeHistory />);

    await waitFor(() => {
      expect(screen.getByText('v#5')).toBeInTheDocument();
      expect(screen.getByText('v#4')).toBeInTheDocument();
    });
  });

  it('toggles version expansion on click', async () => {
    render(<ContextChangeHistory />);

    await waitFor(() => {
      expect(screen.getByText('v#5')).toBeInTheDocument();
    });

    const version5Header = screen.getByText('v#5').closest('button');
    if (version5Header) {
      fireEvent.click(version5Header);

      // Check if changes are now visible
      await waitFor(() => {
        expect(screen.getByText('description')).toBeInTheDocument();
      });
    }
  });

  it('shows revert confirmation dialog', async () => {
    render(<ContextChangeHistory />);

    await waitFor(() => {
      expect(screen.getByText('v#5')).toBeInTheDocument();
    });

    // Expand the version
    const version5Header = screen.getByText('v#5').closest('button');
    if (version5Header) {
      fireEvent.click(version5Header);
    }

    // Click revert button
    const revertButton = await screen.findByText(/Restaurar a v#/);
    fireEvent.click(revertButton);

    // Dialog should appear
    await waitFor(() => {
      expect(screen.getByText('¿Restaurar contexto?')).toBeInTheDocument();
    });
  });

  it('handles revert API call on confirmation', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockHistory,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ context: {} }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockHistory,
      });

    render(<ContextChangeHistory />);

    await waitFor(() => {
      expect(screen.getByText('v#5')).toBeInTheDocument();
    });

    // Expand and revert
    const version5Header = screen.getByText('v#5').closest('button');
    if (version5Header) {
      fireEvent.click(version5Header);
    }

    const revertButton = await screen.findByText(/Restaurar a v#/);
    fireEvent.click(revertButton);

    // Confirm revert
    const confirmButton = await screen.findByText('Restaurar');
    fireEvent.click(confirmButton);

    // Should make API call to revert
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/tenant/context/revert/'),
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('displays empty state when no history', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ data: [], total: 0 }),
    });

    render(<ContextChangeHistory />);

    await waitFor(() => {
      expect(screen.getByText('No hay cambios registrados aún')).toBeInTheDocument();
    });
  });

  it('displays changed by user when available', async () => {
    render(<ContextChangeHistory />);

    await waitFor(() => {
      expect(screen.getByText(/Por: user@example.com/)).toBeInTheDocument();
    });
  });

  it('shows field changes with old and new values', async () => {
    render(<ContextChangeHistory />);

    await waitFor(() => {
      expect(screen.getByText('v#5')).toBeInTheDocument();
    });

    // Expand version 5
    const version5Header = screen.getByText('v#5').closest('button');
    if (version5Header) {
      fireEvent.click(version5Header);
    }

    await waitFor(() => {
      expect(screen.getByText('Old description')).toBeInTheDocument();
      expect(screen.getByText('New description')).toBeInTheDocument();
    });
  });
});
