import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AllChatsSheet } from './AllChatsSheet';

// Mock dependencies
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
      {
        id: 'session-3',
        title: 'Website Redesign',
        updated_at: '2025-01-13T09:20:00Z',
      },
    ],
    isLoading: false,
    deleteSession: jest.fn(),
    renameSession: jest.fn(),
  }),
}));

describe('AllChatsSheet', () => {
  let mockDeleteSession: jest.Mock;
  let mockRenameSession: jest.Mock;
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    mockDeleteSession = jest.fn().mockResolvedValue(undefined);
    mockRenameSession = jest.fn().mockResolvedValue(undefined);

    jest.mocked(require('@/lib/hooks/useChatSessions').useChatSessions).mockReturnValue({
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
        {
          id: 'session-3',
          title: 'Website Redesign',
          updated_at: '2025-01-13T09:20:00Z',
        },
      ],
      isLoading: false,
      deleteSession: mockDeleteSession,
      renameSession: mockRenameSession,
    });

    user = userEvent.setup();
  });

  it('should render trigger button and open sheet on click', async () => {
    render(
      <AllChatsSheet>
        <button>See all</button>
      </AllChatsSheet>
    );

    // Trigger button should be visible
    expect(screen.getByText('See all')).toBeInTheDocument();

    // Click to open sheet
    await user.click(screen.getByText('See all'));

    // Sheet should be open
    await waitFor(() => {
      expect(screen.getByText('All Conversations')).toBeInTheDocument();
    });

    // Should show session count
    expect(screen.getByText('3 conversations')).toBeInTheDocument();
  });

  it('should display all chat sessions in the sheet', async () => {
    render(
      <AllChatsSheet>
        <button>See all</button>
      </AllChatsSheet>
    );

    await user.click(screen.getByText('See all'));

    await waitFor(() => {
      expect(screen.getByText('Marketing Campaign')).toBeInTheDocument();
      expect(screen.getByText('Product Launch Ideas')).toBeInTheDocument();
      expect(screen.getByText('Website Redesign')).toBeInTheDocument();
    });
  });

  it('should filter sessions by search query', async () => {
    render(
      <AllChatsSheet>
        <button>See all</button>
      </AllChatsSheet>
    );

    await user.click(screen.getByText('See all'));

    // Wait for sheet to open
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Search conversations...')).toBeInTheDocument();
    });

    // Type search query
    const searchInput = screen.getByPlaceholderText('Search conversations...');
    await user.type(searchInput, 'Marketing');

    // Should show only matching session
    await waitFor(() => {
      expect(screen.getByText('Marketing Campaign')).toBeInTheDocument();
      expect(screen.queryByText('Product Launch Ideas')).not.toBeInTheDocument();
      expect(screen.queryByText('Website Redesign')).not.toBeInTheDocument();
    });
  });

  it('should show empty state for no search results', async () => {
    render(
      <AllChatsSheet>
        <button>See all</button>
      </AllChatsSheet>
    );

    await user.click(screen.getByText('See all'));

    // Type non-matching search query
    const searchInput = screen.getByPlaceholderText('Search conversations...');
    await user.type(searchInput, 'Nonexistent');

    // Should show empty state
    await waitFor(() => {
      expect(screen.getByText('No conversations found')).toBeInTheDocument();
      expect(screen.getByText('Try a different search term')).toBeInTheDocument();
    });
  });

  it('should show rename controls when edit button clicked', async () => {
    render(
      <AllChatsSheet>
        <button>See all</button>
      </AllChatsSheet>
    );

    await user.click(screen.getByText('See all'));

    // Wait for sessions to load
    await waitFor(() => {
      expect(screen.getByText('Marketing Campaign')).toBeInTheDocument();
    });

    // Find and hover over first session to show action buttons
    const sessionElement = screen.getByText('Marketing Campaign').closest('[role="button"]');
    fireEvent.mouseEnter(sessionElement!);

    // Click edit button
    const editButton = screen.getByLabelText('Edit session'); // Assuming the edit button has this label
    await user.click(editButton);

    // Should show rename input
    await waitFor(() => {
      expect(screen.getByDisplayValue('Marketing Campaign')).toBeInTheDocument();
      expect(screen.getByText('Save')).toBeInTheDocument();
      expect(screen.getByText('Cancel')).toBeInTheDocument();
    });
  });

  it('should rename session when save is clicked', async () => {
    render(
      <AllChatsSheet>
        <button>See all</button>
      </AllChatsSheet>
    );

    await user.click(screen.getByText('See all'));

    // Start editing
    const sessionElement = screen.getByText('Marketing Campaign').closest('[role="button"]');
    fireEvent.mouseEnter(sessionElement!);

    const editButton = screen.getByLabelText('Edit session');
    await user.click(editButton);

    // Change title and save
    const renameInput = screen.getByDisplayValue('Marketing Campaign');
    await user.clear(renameInput);
    await user.type(renameInput, 'Updated Campaign Title');
    await user.click(screen.getByText('Save'));

    // Should call renameSession with new title
    expect(mockRenameSession).toHaveBeenCalledWith('session-1', 'Updated Campaign Title');
  });

  it('should cancel rename when cancel is clicked', async () => {
    render(
      <AllChatsSheet>
        <button>See all</button>
      </AllChatsSheet>
    );

    await user.click(screen.getByText('See all'));

    // Start editing
    const sessionElement = screen.getByText('Marketing Campaign').closest('[role="button"]');
    fireEvent.mouseEnter(sessionElement!);

    const editButton = screen.getByLabelText('Edit session');
    await user.click(editButton);

    // Change title but cancel
    const renameInput = screen.getByDisplayValue('Marketing Campaign');
    await user.clear(renameInput);
    await user.type(renameInput, 'Updated Campaign Title');
    await user.click(screen.getByText('Cancel'));

    // Should not call renameSession
    expect(mockRenameSession).not.toHaveBeenCalled();

    // Should show original title again
    await waitFor(() => {
      expect(screen.getByText('Marketing Campaign')).toBeInTheDocument();
    });
  });

  it('should show delete confirmation dialog', async () => {
    render(
      <AllChatsSheet>
        <button>See all</button>
      </AllChatsSheet>
    );

    await user.click(screen.getByText('See all'));

    // Hover over session and click delete button
    const sessionElement = screen.getByText('Marketing Campaign').closest('[role="button"]');
    fireEvent.mouseEnter(sessionElement!);

    const deleteButton = screen.getByLabelText('Delete session'); // Assuming the delete button has this label
    await user.click(deleteButton);

    // Should show confirmation dialog
    await waitFor(() => {
      expect(screen.getByText('Delete Conversation')).toBeInTheDocument();
      expect(screen.getByText(/Are you sure you want to delete "Marketing Campaign"/)).toBeInTheDocument();
      expect(screen.getByText('Cancel')).toBeInTheDocument();
      expect(screen.getByText('Delete')).toBeInTheDocument();
    });
  });

  it('should delete session when confirmed', async () => {
    render(
      <AllChatsSheet>
        <button>See all</button>
      </AllChatsSheet>
    );

    await user.click(screen.getByText('See all'));

    // Start delete process
    const sessionElement = screen.getByText('Marketing Campaign').closest('[role="button"]');
    fireEvent.mouseEnter(sessionElement!);

    const deleteButton = screen.getByLabelText('Delete session');
    await user.click(deleteButton);

    // Confirm deletion
    await waitFor(() => {
      expect(screen.getByText('Delete')).toBeInTheDocument();
    });
    await user.click(screen.getByText('Delete'));

    // Should call deleteSession
    expect(mockDeleteSession).toHaveBeenCalledWith('session-1');
  });

  it('should not delete session when cancelled', async () => {
    render(
      <AllChatsSheet>
        <button>See all</button>
      </AllChatsSheet>
    );

    await user.click(screen.getByText('See all'));

    // Start delete process
    const sessionElement = screen.getByText('Marketing Campaign').closest('[role="button"]');
    fireEvent.mouseEnter(sessionElement!);

    const deleteButton = screen.getByLabelText('Delete session');
    await user.click(deleteButton);

    // Cancel deletion
    await waitFor(() => {
      expect(screen.getByText('Cancel')).toBeInTheDocument();
    });
    await user.click(screen.getByText('Cancel'));

    // Should not call deleteSession
    expect(mockDeleteSession).not.toHaveBeenCalled();
  });

  it('should close sheet when navigating to a session', async () => {
    // Mock window location change
    const mockLocationAssign = jest.fn();
    Object.defineProperty(window, 'location', {
      value: { href: '' },
      writable: true,
    });

    render(
      <AllChatsSheet>
        <button>See all</button>
      </AllChatsSheet>
    );

    await user.click(screen.getByText('See all'));

    // Click on a session to navigate
    const sessionLink = screen.getByText('Marketing Campaign');
    await user.click(sessionLink);

    // Sheet should close (session link should no longer be visible)
    await waitFor(() => {
      expect(screen.queryByText('All Conversations')).not.toBeInTheDocument();
    });
  });

  it('should show loading state while loading sessions', async () => {
    jest.mocked(require('@/lib/hooks/useChatSessions').useChatSessions).mockReturnValue({
      sessions: [],
      isLoading: true,
      deleteSession: mockDeleteSession,
      renameSession: mockRenameSession,
    });

    render(
      <AllChatsSheet>
        <button>See all</button>
      </AllChatsSheet>
    );

    await user.click(screen.getByText('See all'));

    // Should show loading skeletons
    const skeletons = document.querySelectorAll('.animate-pulse');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('should show empty state when no sessions exist', async () => {
    jest.mocked(require('@/lib/hooks/useChatSessions').useChatSessions).mockReturnValue({
      sessions: [],
      isLoading: false,
      deleteSession: mockDeleteSession,
      renameSession: mockRenameSession,
    });

    render(
      <AllChatsSheet>
        <button>See all</button>
      </AllChatsSheet>
    );

    await user.click(screen.getByText('See all'));

    // Should show empty state
    await waitFor(() => {
      expect(screen.getByText('No conversations yet')).toBeInTheDocument();
      expect(screen.getByText('Start your first chat!')).toBeInTheDocument();
    });

    // Should show 0 conversations
    expect(screen.getByText('0 conversations')).toBeInTheDocument();
  });
});