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

// Mock the new API and store dependencies
jest.mock('@/lib/api/chat', () => ({
  useDeleteSession: () => ({
    mutateAsync: jest.fn().mockResolvedValue(undefined),
    isPending: false,
  }),
}));

jest.mock('@/lib/stores/chatStore', () => ({
  useChatStore: () => ({
    removeSession: jest.fn(),
  }),
}));

// Mock auth context
jest.mock('@/lib/contexts/auth-context', () => ({
  useAuth: () => ({
    user: {
      name: 'John Doe',
      subscription_status: 'trial',
    },
    logout: jest.fn(),
  }),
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

describe('DashboardSidebar - Delete Functionality', () => {
  let mockMutateAsync: jest.Mock;
  let mockRemoveSession: jest.Mock;

  beforeEach(() => {
    mockMutateAsync = jest.fn().mockResolvedValue(undefined);
    mockRemoveSession = jest.fn();

    // Mock window.location.href assignment
    delete (window as any).location;
    (window as any).location = { href: '' };

    jest.mocked(require('@/lib/api/chat').useDeleteSession).mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: false,
    });

    jest.mocked(require('@/lib/stores/chatStore').useChatStore).mockReturnValue({
      removeSession: mockRemoveSession,
    });
  });

  it('should show three-dots menu on hover of chat session', () => {
    render(<DashboardSidebar />);

    const sessionElement = screen.getByText('Marketing Campaign').closest('div[role="listitem"]');

    // Initially should not show the menu
    expect(screen.queryByLabelText('Session options')).not.toBeInTheDocument();

    // Hover to show menu
    fireEvent.mouseEnter(sessionElement!);

    // Should show the three-dots menu
    expect(screen.getByLabelText('Session options')).toBeInTheDocument();
  });

  it('should hide three-dots menu when hover ends', () => {
    render(<DashboardSidebar />);

    const sessionElement = screen.getByText('Marketing Campaign').closest('div[role="listitem"]');

    // Hover to show menu
    fireEvent.mouseEnter(sessionElement!);
    expect(screen.getByLabelText('Session options')).toBeInTheDocument();

    // Mouse leave should hide menu
    fireEvent.mouseLeave(sessionElement!);
    expect(screen.queryByLabelText('Session options')).not.toBeInTheDocument();
  });

  it('should not show three-dots menu when sidebar is collapsed', () => {
    jest.mocked(require('@/lib/hooks/useNavigation').useNavigation).mockReturnValue({
      isSidebarOpen: false,
      isCollapsed: true,
      closeSidebar: jest.fn(),
      openSidebar: jest.fn(),
      toggleSidebar: jest.fn(),
      toggleCollapse: jest.fn(),
    });

    render(<DashboardSidebar />);

    const sessionElement = screen.getByText('Marketing Campaign').closest('div[role="listitem"]');

    // Hover should not show menu when collapsed
    fireEvent.mouseEnter(sessionElement!);
    expect(screen.queryByLabelText('Session options')).not.toBeInTheDocument();
  });

  it('should open delete dialog when delete option is clicked', () => {
    render(<DashboardSidebar />);

    const sessionElement = screen.getByText('Marketing Campaign').closest('div[role="listitem"]');

    // Hover to show menu
    fireEvent.mouseEnter(sessionElement!);

    // Click the three-dots menu
    const menuButton = screen.getByLabelText('Session options');
    fireEvent.click(menuButton);

    // Should show delete option
    expect(screen.getByText('Delete')).toBeInTheDocument();

    // Click delete option
    const deleteOption = screen.getByText('Delete');
    fireEvent.click(deleteOption);

    // Should show delete confirmation dialog
    expect(screen.getByText('Delete Conversation')).toBeInTheDocument();
    expect(screen.getByText(/Are you sure you want to delete/)).toBeInTheDocument();
    expect(screen.getByText('Marketing Campaign')).toBeInTheDocument();
  });

  it('should show session title in delete dialog', () => {
    render(<DashboardSidebar />);

    const sessionElement = screen.getByText('Product Launch Ideas').closest('div[role="listitem"]');

    // Hover to show menu
    fireEvent.mouseEnter(sessionElement!);

    // Click the three-dots menu
    const menuButton = screen.getByLabelText('Session options');
    fireEvent.click(menuButton);

    // Click delete option
    const deleteOption = screen.getByText('Delete');
    fireEvent.click(deleteOption);

    // Should show correct session title in dialog
    expect(screen.getByText('Product Launch Ideas')).toBeInTheDocument();
  });

  it('should handle delete confirmation successfully', async () => {
    render(<DashboardSidebar />);

    const sessionElement = screen.getByText('Marketing Campaign').closest('div[role="listitem"]');

    // Hover to show menu
    fireEvent.mouseEnter(sessionElement!);

    // Click the three-dots menu
    const menuButton = screen.getByLabelText('Session options');
    fireEvent.click(menuButton);

    // Click delete option
    const deleteOption = screen.getByText('Delete');
    fireEvent.click(deleteOption);

    // Click delete confirmation button
    const deleteButton = screen.getByRole('button', { name: 'Delete' });
    fireEvent.click(deleteButton);

    await waitFor(() => {
      // Should call delete API
      expect(mockMutateAsync).toHaveBeenCalledWith('session-1');
      // Should remove from store
      expect(mockRemoveSession).toHaveBeenCalledWith('session-1');
      // Dialog should be closed
      expect(screen.queryByText('Delete Conversation')).not.toBeInTheDocument();
    });
  });

  it('should cancel delete when cancel button is clicked', () => {
    render(<DashboardSidebar />);

    const sessionElement = screen.getByText('Marketing Campaign').closest('div[role="listitem"]');

    // Hover to show menu
    fireEvent.mouseEnter(sessionElement!);

    // Click the three-dots menu
    const menuButton = screen.getByLabelText('Session options');
    fireEvent.click(menuButton);

    // Click delete option
    const deleteOption = screen.getByText('Delete');
    fireEvent.click(deleteOption);

    // Click cancel button
    const cancelButton = screen.getByRole('button', { name: 'Cancel' });
    fireEvent.click(cancelButton);

    // Should close dialog and not call delete
    expect(screen.queryByText('Delete Conversation')).not.toBeInTheDocument();
    expect(mockMutateAsync).not.toHaveBeenCalled();
    expect(mockRemoveSession).not.toHaveBeenCalled();
  });

  it('should show loading state during deletion', async () => {
    mockMutateAsync.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));

    jest.mocked(require('@/lib/api/chat').useDeleteSession).mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: true,
    });

    render(<DashboardSidebar />);

    const sessionElement = screen.getByText('Marketing Campaign').closest('div[role="listitem"]');

    // Hover to show menu
    fireEvent.mouseEnter(sessionElement!);

    // Click the three-dots menu
    const menuButton = screen.getByLabelText('Session options');
    fireEvent.click(menuButton);

    // Click delete option
    const deleteOption = screen.getByText('Delete');
    fireEvent.click(deleteOption);

    // Click delete confirmation button
    const deleteButton = screen.getByRole('button', { name: 'Delete' });
    fireEvent.click(deleteButton);

    // Should show loading state
    expect(screen.getByText('Deleting...')).toBeInTheDocument();
    expect(deleteButton).toBeDisabled();
  });

  it('should handle delete error gracefully', async () => {
    mockMutateAsync.mockRejectedValue(new Error('Delete failed'));

    // Mock console.error to avoid test output pollution
    jest.spyOn(console, 'error').mockImplementation(() => {});

    render(<DashboardSidebar />);

    const sessionElement = screen.getByText('Marketing Campaign').closest('div[role="listitem"]');

    // Hover to show menu
    fireEvent.mouseEnter(sessionElement!);

    // Click the three-dots menu
    const menuButton = screen.getByLabelText('Session options');
    fireEvent.click(menuButton);

    // Click delete option
    const deleteOption = screen.getByText('Delete');
    fireEvent.click(deleteOption);

    // Click delete confirmation button
    const deleteButton = screen.getByRole('button', { name: 'Delete' });
    fireEvent.click(deleteButton);

    await waitFor(() => {
      // Should have called delete API
      expect(mockMutateAsync).toHaveBeenCalledWith('session-1');
      // Should log error
      expect(console.error).toHaveBeenCalledWith('Failed to delete session:', expect.any(Error));
      // Dialog should be closed even on error
      expect(screen.queryByText('Delete Conversation')).not.toBeInTheDocument();
    });

    // Restore console.error
    (console.error as jest.Mock).mockRestore();
  });

  it('should redirect to chat if deleted session was current session', async () => {
    // Mock pathname to be the deleted session
    jest.mocked(require('next/navigation').usePathname).mockReturnValue('/chat/session-1');

    render(<DashboardSidebar />);

    const sessionElement = screen.getByText('Marketing Campaign').closest('div[role="listitem"]');

    // Hover to show menu
    fireEvent.mouseEnter(sessionElement!);

    // Click the three-dots menu
    const menuButton = screen.getByLabelText('Session options');
    fireEvent.click(menuButton);

    // Click delete option
    const deleteOption = screen.getByText('Delete');
    fireEvent.click(deleteOption);

    // Click delete confirmation button
    const deleteButton = screen.getByRole('button', { name: 'Delete' });
    fireEvent.click(deleteButton);

    await waitFor(() => {
      // Should redirect to chat
      expect(window.location.href).toBe('/chat');
    });
  });

  it('should prevent link navigation when clicking menu button', () => {
    const mockPush = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
    });

    render(<DashboardSidebar />);

    const sessionElement = screen.getByText('Marketing Campaign').closest('div[role="listitem"]');

    // Hover to show menu
    fireEvent.mouseEnter(sessionElement!);

    // Click the menu button (should prevent navigation)
    const menuButton = screen.getByLabelText('Session options');
    fireEvent.click(menuButton);

    // Should not have navigated
    expect(mockPush).not.toHaveBeenCalled();
  });
});