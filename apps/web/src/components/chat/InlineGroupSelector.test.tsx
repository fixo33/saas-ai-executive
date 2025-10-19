import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InlineGroupSelector } from './InlineGroupSelector';

// Mock dependencies
jest.mock('@/lib/api/document-groups', () => ({
  useDocumentGroups: () => ({
    data: {
      groups: [
        {
          id: 'group-1',
          name: 'Marketing',
          icon: '📁',
          color: '#3B82F6',
          document_count: 12
        },
        {
          id: 'group-2',
          name: 'Analytics',
          icon: '📊',
          color: '#10B981',
          document_count: 8
        },
        {
          id: 'group-3',
          name: 'Design',
          icon: '🎨',
          color: '#F59E0B',
          document_count: 15
        }
      ]
    },
    isLoading: false
  })
}));

jest.mock('@/lib/stores/chatStore', () => ({
  useChatStore: () => ({
    selectedGroupIds: [],
    setSelectedGroupIds: jest.fn()
  })
}));

describe('InlineGroupSelector', () => {
  let mockOnChange: jest.Mock;
  let mockOnKeyDown: jest.Mock;
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    mockOnChange = jest.fn();
    mockOnKeyDown = jest.fn();
    user = userEvent.setup();
  });

  it('should render input field with search icon', () => {
    render(
      <InlineGroupSelector
        value=""
        onChange={mockOnChange}
        onKeyDown={mockOnKeyDown}
        placeholder="Type your message..."
      />
    );

    expect(screen.getByPlaceholderText('Type your message...')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('should show search scope indicator', () => {
    render(
      <InlineGroupSelector
        value=""
        onChange={mockOnChange}
        onKeyDown={mockOnKeyDown}
      />
    );

    expect(screen.getByText('All documents')).toBeInTheDocument();
  });

  it('should show helper text when no @ is typed', () => {
    render(
      <InlineGroupSelector
        value=""
        onChange={mockOnChange}
        onKeyDown={mockOnKeyDown}
      />
    );

    expect(screen.getByText('Type @ to select document groups')).toBeInTheDocument();
  });

  it('should show suggestions when typing @', async () => {
    render(
      <InlineGroupSelector
        value="@"
        onChange={mockOnChange}
        onKeyDown={mockOnKeyDown}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Marketing')).toBeInTheDocument();
      expect(screen.getByText('Analytics')).toBeInTheDocument();
      expect(screen.getByText('Design')).toBeInTheDocument();
    });

    expect(screen.getByText('@marketing')).toBeInTheDocument();
    expect(screen.getByText('@analytics')).toBeInTheDocument();
    expect(screen.getByText('@design')).toBeInTheDocument();
  });

  it('should filter suggestions based on search term', async () => {
    render(
      <InlineGroupSelector
        value="@mar"
        onChange={mockOnChange}
        onKeyDown={mockOnKeyDown}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Marketing')).toBeInTheDocument();
      expect(screen.queryByText('Analytics')).not.toBeInTheDocument();
      expect(screen.queryByText('Design')).not.toBeInTheDocument();
    });
  });

  it('should select group when clicking on suggestion', async () => {
    const mockSetSelectedGroupIds = jest.fn();
    jest.mocked(require('@/lib/stores/chatStore').useChatStore).mockReturnValue({
      selectedGroupIds: [],
      setSelectedGroupIds: mockSetSelectedGroupIds
    });

    render(
      <InlineGroupSelector
        value="@"
        onChange={mockOnChange}
        onKeyDown={mockOnKeyDown}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Marketing')).toBeInTheDocument();
    });

    await user.click(screen.getByText('Marketing'));

    expect(mockSetSelectedGroupIds).toHaveBeenCalledWith(['group-1']);
    expect(mockOnChange).toHaveBeenCalledWith(expect.stringContaining('@marketing '));
  });

  it('should navigate suggestions with arrow keys', async () => {
    render(
      <InlineGroupSelector
        value="@"
        onChange={mockOnChange}
        onKeyDown={mockOnKeyDown}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Marketing')).toBeInTheDocument();
    });

    const input = screen.getByRole('textbox');

    // Arrow down should select first item
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await waitFor(() => {
      const marketingItem = screen.getByText('Marketing').closest('div');
      expect(marketingItem).toHaveClass('bg-accent');
    });

    // Arrow down again should select second item
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    await waitFor(() => {
      const analyticsItem = screen.getByText('Analytics').closest('div');
      expect(analyticsItem).toHaveClass('bg-accent');
    });
  });

  it('should close suggestions on Escape', async () => {
    render(
      <InlineGroupSelector
        value="@"
        onChange={mockOnChange}
        onKeyDown={mockOnKeyDown}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Marketing')).toBeInTheDocument();
    });

    const input = screen.getByRole('textbox');
    fireEvent.keyDown(input, { key: 'Escape' });

    await waitFor(() => {
      expect(screen.queryByText('Marketing')).not.toBeInTheDocument();
    });
  });

  it('should show empty state when no groups match', async () => {
    render(
      <InlineGroupSelector
        value="@nonexistent"
        onChange={mockOnChange}
        onKeyDown={mockOnKeyDown}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/No groups found matching "nonexistent"/)).toBeInTheDocument();
    });
  });

  it('should display selected groups as badges', () => {
    const mockSetSelectedGroupIds = jest.fn();
    jest.mocked(require('@/lib/stores/chatStore').useChatStore).mockReturnValue({
      selectedGroupIds: ['group-1', 'group-2'],
      setSelectedGroupIds: mockSetSelectedGroupIds
    });

    render(
      <InlineGroupSelector
        value=""
        onChange={mockOnChange}
        onKeyDown={mockOnKeyDown}
      />
    );

    expect(screen.getByText('📁 Marketing')).toBeInTheDocument();
    expect(screen.getByText('📊 Analytics')).toBeInTheDocument();
  });

  it('should remove group when clicking X on badge', async () => {
    const mockSetSelectedGroupIds = jest.fn();
    jest.mocked(require('@/lib/stores/chatStore').useChatStore).mockReturnValue({
      selectedGroupIds: ['group-1'],
      setSelectedGroupIds: mockSetSelectedGroupIds
    });

    render(
      <InlineGroupSelector
        value="@marketing "
        onChange={mockOnChange}
        onKeyDown={mockOnKeyDown}
      />
    );

    const removeButton = screen.getByLabelText('Remove Marketing group');
    await user.click(removeButton);

    expect(mockSetSelectedGroupIds).toHaveBeenCalledWith([]);
    expect(mockOnChange).toHaveBeenCalledWith('');
  });

  it('should show keyboard shortcuts help', async () => {
    render(
      <InlineGroupSelector
        value="@"
        onChange={mockOnChange}
        onKeyDown={mockOnKeyDown}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('↑↓ navigate')).toBeInTheDocument();
      expect(screen.getByText('Enter select')).toBeInTheDocument();
      expect(screen.getByText('Esc close')).toBeInTheDocument();
    });
  });

  it('should close suggestions when clicking outside', async () => {
    render(
      <div>
        <InlineGroupSelector
          value="@"
          onChange={mockOnChange}
          onKeyDown={mockOnKeyDown}
        />
        <div data-testid="outside-element">Outside</div>
      </div>
    );

    await waitFor(() => {
      expect(screen.getByText('Marketing')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('outside-element'));

    await waitFor(() => {
      expect(screen.queryByText('Marketing')).not.toBeInTheDocument();
    });
  });
});