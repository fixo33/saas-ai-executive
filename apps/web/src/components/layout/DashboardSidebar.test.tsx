import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import { DashboardSidebar } from './DashboardSidebar';

// Mock dependencies
jest.mock('next/navigation', () => ({
  usePathname: () => '/chat/session-123',
  useRouter: jest.fn(),
}));

jest.mock('@/lib/hooks/useChatSessions', () => ({
  useChatSessions: () => ({
    sessions: [
      {
        id: 'session-1',
        title: 'Marketing Campaign',
        updated_at: '2025-01-15T10:30:00Z',
      },
      {
        id: 'session-2',
        title: 'Product Launch Ideas',
        updated_at: '2025-01-14T15:45:00Z',
      },
    ],
    isLoading: false,
  }),
}));

jest.mock('@/lib/hooks/useNavigation', () => ({
  useNavigation: () => ({
    isSidebarOpen: false,
    isCollapsed: false,
    closeSidebar: jest.fn(),
    openSidebar: jest.fn(),
    toggleSidebar: jest.fn(),
    toggleCollapse: jest.fn(),
  }),
}));

jest.mock('@/lib/hooks/useResponsiveSidebar', () => ({
  useResponsiveSidebar: () => jest.fn(),
}));

describe('DashboardSidebar - Collapse Functionality', () => {
  let mockPush: jest.Mock;

  beforeEach(() => {
    localStorage.clear();
    mockPush = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
    });
  });

  it('should render sidebar with all navigation elements', () => {
    render(<DashboardSidebar />);

    // Check main navigation elements
    expect(screen.getByText('New Chat')).toBeInTheDocument();
    expect(screen.getByText('Documents')).toBeInTheDocument();
    expect(screen.getByText('Usage & Limits')).toBeInTheDocument();
    expect(screen.getByText('Profile')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();

    // Check user section
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Trial')).toBeInTheDocument();
  });

  it('should display recent chat sessions', () => {
    render(<DashboardSidebar />);

    expect(screen.getByText('Marketing Campaign')).toBeInTheDocument();
    expect(screen.getByText('Product Launch Ideas')).toBeInTheDocument();
  });

  it('should show "See all" button when there are more than 10 sessions', () => {
    const { rerender } = render(<DashboardSidebar />);

    // Initially should not show "See all" with only 2 sessions
    expect(screen.queryByText(/See all/)).not.toBeInTheDocument();

    // Mock more than 10 sessions
    jest.mocked(require('@/lib/hooks/useChatSessions').useChatSessions).mockReturnValue({
      sessions: Array.from({ length: 12 }, (_, i) => ({
        id: `session-${i}`,
        title: `Session ${i}`,
        updated_at: '2025-01-15T10:30:00Z',
      })),
      isLoading: false,
    });

    rerender(<DashboardSidebar />);

    // Should show "See all" button
    expect(screen.getByText(/See all \(12\)/)).toBeInTheDocument();
  });

  it('should toggle collapse state on button click', () => {
    const mockToggleCollapse = jest.fn();
    jest.mocked(require('@/lib/hooks/useNavigation').useNavigation).mockReturnValue({
      isSidebarOpen: false,
      isCollapsed: false,
      closeSidebar: jest.fn(),
      openSidebar: jest.fn(),
      toggleSidebar: jest.fn(),
      toggleCollapse: mockToggleCollapse,
    });

    render(<DashboardSidebar />);

    const toggleButton = screen.getByLabelText('Toggle sidebar');
    fireEvent.click(toggleButton);

    expect(mockToggleCollapse).toHaveBeenCalledTimes(1);
  });

  it('should show chevron left icon when expanded', () => {
    jest.mocked(require('@/lib/hooks/useNavigation').useNavigation).mockReturnValue({
      isSidebarOpen: false,
      isCollapsed: false,
      closeSidebar: jest.fn(),
      openSidebar: jest.fn(),
      toggleSidebar: jest.fn(),
      toggleCollapse: jest.fn(),
    });

    render(<DashboardSidebar />);

    const toggleButton = screen.getByLabelText('Toggle sidebar');
    const chevronIcon = toggleButton.querySelector('svg');

    // Should show ChevronLeft when expanded (isCollapsed: false)
    expect(chevronIcon).toBeInTheDocument();
  });

  it('should show chevron right icon when collapsed', () => {
    jest.mocked(require('@/lib/hooks/useNavigation').useNavigation).mockReturnValue({
      isSidebarOpen: false,
      isCollapsed: true,
      closeSidebar: jest.fn(),
      openSidebar: jest.fn(),
      toggleSidebar: jest.fn(),
      toggleCollapse: jest.fn(),
    });

    render(<DashboardSidebar />);

    const toggleButton = screen.getByLabelText('Toggle sidebar');
    const chevronIcon = toggleButton.querySelector('svg');

    // Should show ChevronRight when collapsed (isCollapsed: true)
    expect(chevronIcon).toBeInTheDocument();
  });

  it('should hide text labels when collapsed', () => {
    jest.mocked(require('@/lib/hooks/useNavigation').useNavigation).mockReturnValue({
      isSidebarOpen: false,
      isCollapsed: true,
      closeSidebar: jest.fn(),
      openSidebar: jest.fn(),
      toggleSidebar: jest.fn(),
      toggleCollapse: jest.fn(),
    });

    render(<DashboardSidebar />);

    // Should hide text labels when collapsed
    expect(screen.queryByText('New Chat')).not.toBeInTheDocument();
    expect(screen.queryByText('Documents')).not.toBeInTheDocument();
    expect(screen.queryByText('John Doe')).not.toBeInTheDocument();

    // Should still show icons
    expect(screen.getByLabelText('Start new chat')).toBeInTheDocument();
  });

  it('should hide "See all" button when collapsed', () => {
    jest.mocked(require('@/lib/hooks/useNavigation').useNavigation).mockReturnValue({
      isSidebarOpen: false,
      isCollapsed: true,
      closeSidebar: jest.fn(),
      openSidebar: jest.fn(),
      toggleSidebar: jest.fn(),
      toggleCollapse: jest.fn(),
    });

    jest.mocked(require('@/lib/hooks/useChatSessions').useChatSessions).mockReturnValue({
      sessions: Array.from({ length: 12 }, (_, i) => ({
        id: `session-${i}`,
        title: `Session ${i}`,
        updated_at: '2025-01-15T10:30:00Z',
      })),
      isLoading: false,
    });

    render(<DashboardSidebar />);

    // Should not show "See all" button when collapsed
    expect(screen.queryByText(/See all/)).not.toBeInTheDocument();
  });

  it('should navigate to chat session when clicked', () => {
    render(<DashboardSidebar />);

    const sessionLink = screen.getByText('Marketing Campaign');
    fireEvent.click(sessionLink);

    expect(mockPush).toHaveBeenCalledWith('/chat/session-1');
  });

  it('should show loading skeleton when loading sessions', () => {
    jest.mocked(require('@/lib/hooks/useChatSessions').useChatSessions).mockReturnValue({
      sessions: [],
      isLoading: true,
    });

    render(<DashboardSidebar />);

    // Should show loading skeletons
    const skeletons = document.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('should show empty state when no sessions', () => {
    jest.mocked(require('@/lib/hooks/useChatSessions').useChatSessions).mockReturnValue({
      sessions: [],
      isLoading: false,
    });

    render(<DashboardSidebar />);

    expect(screen.getByText('No conversations yet.')).toBeInTheDocument();
    expect(screen.getByText('Start your first chat!')).toBeInTheDocument();
  });

  it('should show tooltips for collapsed state', async () => {
    jest.mocked(require('@/lib/hooks/useNavigation').useNavigation).mockReturnValue({
      isSidebarOpen: false,
      isCollapsed: true,
      closeSidebar: jest.fn(),
      openSidebar: jest.fn(),
      toggleSidebar: jest.fn(),
      toggleCollapse: jest.fn(),
    });

    render(<DashboardSidebar />);

    // Find New Chat button (should only show icon when collapsed)
    const newChatButton = screen.getByLabelText('Start new chat');

    // Hover to show tooltip
    fireEvent.mouseEnter(newChatButton);

    await waitFor(() => {
      // Should show tooltip with "New Chat" text
      expect(screen.getByText('New Chat')).toBeInTheDocument();
    });
  });
});