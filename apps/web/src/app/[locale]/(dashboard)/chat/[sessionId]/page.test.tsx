import { render, screen } from '@testing-library/react';
import ChatPage from './page';

// Mock dependencies
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

jest.mock('@/hooks/useSubscription', () => ({
  useSubscription: () => ({
    isTrialSubscription: true,
    trialDaysRemaining: 7,
  }),
}));

jest.mock('@/components/chat/ChatInterface', () => ({
  ChatInterface: ({ sessionId }: { sessionId: string }) => (
    <div data-testid="chat-interface">
      Chat Interface for session: {sessionId}
    </div>
  ),
}));

jest.mock('@/components/error', () => ({
  SubscriptionErrorBoundary: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="subscription-error-boundary">{children}</div>
  ),
}));

describe('ChatPage', () => {
  const mockParams = Promise.resolve({ sessionId: 'test-session-123' });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render chat interface without SessionSidebar', async () => {
    render(<ChatPage params={mockParams} />);

    await screen.findByTestId('chat-interface');

    // Should render ChatInterface
    expect(screen.getByTestId('chat-interface')).toBeInTheDocument();
    expect(screen.getByText(/Chat Interface for session: test-session-123/)).toBeInTheDocument();

    // Should NOT render SessionSidebar component
    expect(screen.queryByTestId('session-sidebar')).not.toBeInTheDocument();

    // Should render trial banner for trial subscription
    expect(screen.getByText(/chat.trialBanner/)).toBeInTheDocument();
  });

  it('should show loading state initially', () => {
    render(<ChatPage params={Promise.resolve({ sessionId: 'test-session-456' })} />);

    // Should show loading spinner
    expect(screen.getByText('common.loading')).toBeInTheDocument();
    expect(document.querySelector('.animate-spin')).toBeInTheDocument();
  });

  it('should render subscription error boundary', async () => {
    render(<ChatPage params={mockParams} />);

    await screen.findByTestId('chat-interface');

    expect(screen.getByTestId('subscription-error-boundary')).toBeInTheDocument();
  });

  it('should render full-width layout without sidebar duplication', async () => {
    render(<ChatPage params={mockParams} />);

    await screen.findByTestId('chat-interface');

    // Main content container should exist
    const mainContent = document.querySelector('.flex-1');
    expect(mainContent).toBeInTheDocument();

    // Should not find any sidebar elements other than what's in the layout
    const sidebars = document.querySelectorAll('aside');
    expect(sidebars.length).toBe(0); // No aside elements in this component

    // Should only have one "New Chat" button (from the global dashboard sidebar)
    const newChatButtons = screen.getAllByText('New Chat');
    expect(newChatButtons.length).toBe(1);
  });

  it('should not have duplicate navigation elements', async () => {
    render(<ChatPage params={mockParams} />);

    await screen.findByTestId('chat-interface');

    // Should not duplicate these elements that would be in SessionSidebar
    expect(screen.queryByText('All Conversations')).not.toBeInTheDocument();
    expect(screen.queryByText('Search conversations...')).not.toBeInTheDocument();

    // Chat interface should be the main content
    const chatInterface = screen.getByTestId('chat-interface');
    expect(chatInterface).toBeInTheDocument();
  });

  it('should handle different session IDs', async () => {
    const differentSession = Promise.resolve({ sessionId: 'another-session-789' });

    render(<ChatPage params={differentSession} />);

    await screen.findByTestId('chat-interface');

    expect(screen.getByText(/Chat Interface for session: another-session-789/)).toBeInTheDocument();
  });
});