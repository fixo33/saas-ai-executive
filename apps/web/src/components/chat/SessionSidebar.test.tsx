import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionSidebar } from './SessionSidebar';
import { ChatSessionWithStats } from '@saas-ai-executive/shared';
import { useRouter } from 'next/navigation';

// Mock the modules
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

jest.mock('@/lib/api/chat', () => ({
  useChatSessions: jest.fn(),
  useCreateSession: jest.fn(),
  useDeleteSession: jest.fn(),
  useRenameSession: jest.fn(),
}));

// Mock lucide-react icons
jest.mock('lucide-react', () => ({
  MessageSquare: () => <div data-testid="message-square-icon" />,
  Plus: () => <div data-testid="plus-icon" />,
  Trash2: () => <div data-testid="trash-icon" />,
  Edit3: () => <div data-testid="edit-icon" />,
}));

const mockPush = jest.fn();
const mockUseRouter = useRouter as jest.MockedFunction<typeof useRouter>;
const mockUseChatSessions = require('@/lib/api/chat').useChatSessions;
const mockUseCreateSession = require('@/lib/api/chat').useCreateSession;
const mockUseDeleteSession = require('@/lib/api/chat').useDeleteSession;
const mockUseRenameSession = require('@/lib/api/chat').useRenameSession;

// Test data
const mockSessions: ChatSessionWithStats[] = [
  {
    id: 'session-1',
    title: 'Financial Analysis Q3',
    message_count: 5,
    last_message_preview: 'What are our Q3 financial results?',
    created_at: new Date('2023-10-01'),
    updated_at: new Date('2023-10-09'),
  },
  {
    id: 'session-2',
    title: 'Marketing Strategy',
    message_count: 3,
    last_message_preview: 'How should we approach marketing?',
    created_at: new Date('2023-10-02'),
    updated_at: new Date('2023-10-08'),
  },
];

// Helper function to render component with providers
const renderWithProviders = (component: React.ReactElement) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      {component}
    </QueryClientProvider>
  );
};

describe('SessionSidebar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseRouter.mockReturnValue({
      push: mockPush,
    });
  });

  describe('when sessions are loading', () => {
    it('shows loading skeleton', () => {
      mockUseChatSessions.mockReturnValue({
        data: undefined,
        isLoading: true,
        error: null,
      });

      renderWithProviders(
        <SessionSidebar
          currentSessionId={null}
          onSessionSelect={jest.fn()}
        />
      );

      // Should show skeleton loading states
      const skeletons = screen.getAllByRole('generic');
      expect(skeletons.length).toBeGreaterThan(0);
    });
  });

  describe('when there are no sessions', () => {
    it('displays empty state', () => {
      mockUseChatSessions.mockReturnValue({
        data: { sessions: [] },
        isLoading: false,
        error: null,
      });

      renderWithProviders(
        <SessionSidebar
          currentSessionId={null}
          onSessionSelect={jest.fn()}
        />
      );

      expect(screen.getByText('Start a new conversation')).toBeInTheDocument();
      expect(screen.getByTestId('message-square-icon')).toBeInTheDocument();
      expect(screen.getByText('New Chat')).toBeInTheDocument();
    });
  });

  describe('when there are sessions', () => {
    it('displays list of sessions', () => {
      mockUseChatSessions.mockReturnValue({
        data: { sessions: mockSessions },
        isLoading: false,
        error: null,
      });

      const onSessionSelect = jest.fn();

      renderWithProviders(
        <SessionSidebar
          currentSessionId="session-1"
          onSessionSelect={onSessionSelect}
        />
      );

      // Should display both sessions
      expect(screen.getByText('Financial Analysis Q3')).toBeInTheDocument();
      expect(screen.getByText('Marketing Strategy')).toBeInTheDocument();
      expect(screen.getByText('5 messages')).toBeInTheDocument();
      expect(screen.getByText('3 messages')).toBeInTheDocument();
      expect(screen.getByText('What are our Q3 financial results?')).toBeInTheDocument();
      expect(screen.getByText('How should we approach marketing?')).toBeInTheDocument();
    });

    it('highlights active session', () => {
      mockUseChatSessions.mockReturnValue({
        data: { sessions: mockSessions },
        isLoading: false,
        error: null,
      });

      const onSessionSelect = jest.fn();

      renderWithProviders(
        <SessionSidebar
          currentSessionId="session-1"
          onSessionSelect={onSessionSelect}
        />
      );

      // The active session should have different styling
      const activeSession = screen.getByText('Financial Analysis Q3');
      expect(activeSession.closest('.bg-blue-50')).toBeInTheDocument();
    });

    it('handles session selection', async () => {
      mockUseChatSessions.mockReturnValue({
        data: { sessions: mockSessions },
        isLoading: false,
        error: null,
      });

      const onSessionSelect = jest.fn();

      renderWithProviders(
        <SessionSidebar
          currentSessionId={null}
          onSessionSelect={onSessionSelect}
        />
      );

      // Click on a session
      const session = screen.getByText('Financial Analysis Q3');
      fireEvent.click(session);

      expect(onSessionSelect).toHaveBeenCalledWith('session-1');
      expect(mockPush).toHaveBeenCalledWith('/chat/session-1');
    });

    it('shows New Chat button', () => {
      mockUseChatSessions.mockReturnValue({
        data: { sessions: mockSessions },
        isLoading: false,
        error: null,
      });

      renderWithProviders(
        <SessionSidebar
          currentSessionId={null}
          onSessionSelect={jest.fn()}
        />
      );

      expect(screen.getByText('New Chat')).toBeInTheDocument();
      expect(screen.getByTestId('plus-icon')).toBeInTheDocument();
    });
  });

  describe('when there is an error', () => {
    it('displays error message', () => {
      mockUseChatSessions.mockReturnValue({
        data: undefined,
        isLoading: false,
        error: new Error('Failed to load sessions'),
      });

      renderWithProviders(
        <SessionSidebar
          currentSessionId={null}
          onSessionSelect={jest.fn()}
        />
      );

      expect(screen.getByText('Error loading sessions')).toBeInTheDocument();
    });
  });

  describe('create session functionality', () => {
    it('creates new session when New Chat is clicked', async () => {
      const mockMutateAsync = jest.fn().mockResolvedValue({
        id: 'new-session-id',
        title: 'New Conversation',
        created_at: new Date(),
        updated_at: new Date(),
      });

      mockUseCreateSession.mockReturnValue({
        mutateAsync: mockMutateAsync,
        isPending: false,
      });

      mockUseChatSessions.mockReturnValue({
        data: { sessions: mockSessions },
        isLoading: false,
        error: null,
      });

      const onSessionSelect = jest.fn();

      renderWithProviders(
        <SessionSidebar
          currentSessionId={null}
          onSessionSelect={onSessionSelect}
        />
      );

      // Click New Chat button
      const newChatButton = screen.getByText('New Chat');
      fireEvent.click(newChatButton);

      await waitFor(() => {
        expect(mockMutateAsync).toHaveBeenCalledWith({});
        expect(onSessionSelect).toHaveBeenCalledWith('new-session-id');
        expect(mockPush).toHaveBeenCalledWith('/chat/new-session-id');
      });
    });

    it('shows loading state while creating session', () => {
      mockUseCreateSession.mockReturnValue({
        mutateAsync: jest.fn(),
        isPending: true,
      });

      mockUseChatSessions.mockReturnValue({
        data: { sessions: mockSessions },
        isLoading: false,
        error: null,
      });

      renderWithProviders(
        <SessionSidebar
          currentSessionId={null}
          onSessionSelect={jest.fn()}
        />
      );

      const newChatButton = screen.getByText('New Chat');
      expect(newChatButton).toBeDisabled();
    });
  });
});