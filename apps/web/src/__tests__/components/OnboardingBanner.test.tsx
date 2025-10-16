import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { OnboardingBanner } from '@/components/chat/OnboardingBanner';
import { useDocumentCount } from '@/lib/hooks/useDocumentCount';

// Mock the useDocumentCount hook
jest.mock('@/lib/hooks/useDocumentCount');
const mockUseDocumentCount = useDocumentCount as jest.MockedFunction<typeof useDocumentCount>;

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('OnboardingBanner', () => {
  beforeEach(() => {
    localStorageMock.getItem.mockClear();
    localStorageMock.setItem.mockClear();
    jest.clearAllMocks();
  });

  describe('Visibility Logic', () => {
    it('renders when documentCount is 0 and not dismissed', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      localStorageMock.getItem.mockReturnValue(null);

      render(<OnboardingBanner />);

      expect(screen.getByText(/get started/i)).toBeInTheDocument();
      expect(screen.getByText(/upload your company documents/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /upload documents/i })).toBeInTheDocument();
    });

    it('hides when documents exist', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 5,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      render(<OnboardingBanner />);

      expect(screen.queryByText(/get started/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/upload your company documents/i)).not.toBeInTheDocument();
    });

    it('hides when loading', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: true,
        error: null,
        refetch: jest.fn(),
      });

      render(<OnboardingBanner />);

      expect(screen.queryByText(/get started/i)).not.toBeInTheDocument();
    });

    it('hides when dismissed within last 24 hours', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      // Dismissed 1 hour ago
      const oneHourAgo = Date.now() - 60 * 60 * 1000;
      localStorageMock.getItem.mockReturnValue(JSON.stringify(oneHourAgo));

      render(<OnboardingBanner />);

      expect(screen.queryByText(/get started/i)).not.toBeInTheDocument();
    });

    it('shows when dismissed more than 24 hours ago', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      // Dismissed 25 hours ago
      const twentyFiveHoursAgo = Date.now() - 25 * 60 * 60 * 1000;
      localStorageMock.getItem.mockReturnValue(JSON.stringify(twentyFiveHoursAgo));

      render(<OnboardingBanner />);

      expect(screen.getByText(/get started/i)).toBeInTheDocument();
      expect(screen.getByText(/upload your company documents/i)).toBeInTheDocument();
    });

    it('shows when never dismissed', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      localStorageMock.getItem.mockReturnValue(null);

      render(<OnboardingBanner />);

      expect(screen.getByText(/get started/i)).toBeInTheDocument();
    });
  });

  describe('Dismiss Functionality', () => {
    it('saves dismiss timestamp on X click', async () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      localStorageMock.getItem.mockReturnValue(null);

      render(<OnboardingBanner />);

      const dismissButton = screen.getByLabelText(/dismiss suggestion/i);
      fireEvent.click(dismissButton);

      await waitFor(() => {
        expect(localStorageMock.setItem).toHaveBeenCalledWith(
          'documentSuggestionDismissed',
          expect.any(String)
        );
      });

      // Verify the saved timestamp is recent (within 1 second)
      const savedTimestamp = JSON.parse(localStorageMock.setItem.mock.calls[0][1]);
      expect(savedTimestamp).toBeGreaterThan(Date.now() - 1000);
      expect(savedTimestamp).toBeLessThanOrEqual(Date.now());
    });

    it('hides banner after dismiss', async () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      localStorageMock.getItem.mockReturnValue(null);

      render(<OnboardingBanner />);

      // Initially visible
      expect(screen.getByText(/get started/i)).toBeInTheDocument();

      const dismissButton = screen.getByLabelText(/dismiss suggestion/i);
      fireEvent.click(dismissButton);

      await waitFor(() => {
        expect(screen.queryByText(/get started/i)).not.toBeInTheDocument();
      });
    });

    it('has correct accessibility attributes on dismiss button', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      localStorageMock.getItem.mockReturnValue(null);

      render(<OnboardingBanner />);

      const dismissButton = screen.getByLabelText(/dismiss suggestion/i);
      expect(dismissButton).toHaveAttribute('aria-label', 'Dismiss suggestion');
      expect(dismissButton).toHaveAttribute('title', 'Don\'t show this for 24 hours');
    });
  });

  describe('Upload Button', () => {
    it('navigates to upload page on CTA click', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      localStorageMock.getItem.mockReturnValue(null);

      render(<OnboardingBanner />);

      const uploadButton = screen.getByText(/upload documents/i);
      expect(uploadButton.closest('a')).toHaveAttribute('href', '/documents/upload');
    });

    it('has correct accessibility attributes', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      localStorageMock.getItem.mockReturnValue(null);

      render(<OnboardingBanner />);

      const uploadButton = screen.getByRole('button', { name: /upload documents/i });
      expect(uploadButton).toHaveAttribute('aria-label', 'Upload documents to get started');
    });
  });

  describe('Error Handling', () => {
    it('handles localStorage getItem errors gracefully', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      localStorageMock.getItem.mockImplementation(() => {
        throw new Error('localStorage access denied');
      });

      // Should not throw error and should show banner
      expect(() => render(<OnboardingBanner />)).not.toThrow();
      expect(screen.getByText(/get started/i)).toBeInTheDocument();
    });

    it('handles localStorage setItem errors gracefully', async () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      localStorageMock.getItem.mockReturnValue(null);
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('localStorage quota exceeded');
      });

      render(<OnboardingBanner />);

      const dismissButton = screen.getByLabelText(/dismiss suggestion/i);

      // Should not throw error when trying to dismiss
      expect(() => fireEvent.click(dismissButton)).not.toThrow();
    });
  });

  describe('Component Structure', () => {
    it('renders with correct semantic structure', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      localStorageMock.getItem.mockReturnValue(null);

      render(<OnboardingBanner />);

      // Check for proper alert role
      const banner = screen.getByRole('alert');
      expect(banner).toHaveAttribute('aria-live', 'polite');

      // Check for proper heading structure
      const heading = screen.getByRole('heading', { name: /get started/i });
      expect(heading).toBeInTheDocument();

      // Check for emoji accessibility
      const emoji = screen.getByRole('img', { name: /light bulb idea/i });
      expect(emoji).toBeInTheDocument();
    });

    it('has correct styling classes', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      localStorageMock.getItem.mockReturnValue(null);

      render(<OnboardingBanner />);

      const banner = screen.getByRole('alert');
      expect(banner).toHaveClass('border-primary/20', 'bg-primary/5');
    });
  });

  describe('Edge Cases', () => {
    it('handles malformed localStorage data', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      localStorageMock.getItem.mockReturnValue('invalid-json');

      render(<OnboardingBanner />);

      // Should show banner when localStorage data is invalid
      expect(screen.getByText(/get started/i)).toBeInTheDocument();
    });

    it('handles future timestamps in localStorage', () => {
      mockUseDocumentCount.mockReturnValue({
        documentCount: 0,
        isLoading: false,
        error: null,
        refetch: jest.fn(),
      });

      // Future timestamp (should not happen in real usage)
      const futureTimestamp = Date.now() + 24 * 60 * 60 * 1000;
      localStorageMock.getItem.mockReturnValue(JSON.stringify(futureTimestamp));

      render(<OnboardingBanner />);

      // Should hide banner if timestamp is in the future
      expect(screen.queryByText(/get started/i)).not.toBeInTheDocument();
    });
  });
});