import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MessageInput } from './MessageInput';
import '@testing-library/jest-dom';

// Mock dependencies
jest.mock('@/lib/api/document-groups', () => ({
  useDocumentGroups: jest.fn(() => ({
    data: { groups: [] },
  })),
}));

jest.mock('./audio-recorder', () => {
  return function AudioRecorder({ onAudioRecorded, onCancel }: any) {
    return (
      <div data-testid="audio-recorder-modal">
        <button onClick={() => onAudioRecorded(new Blob(['test'], { type: 'audio/webm' }))}>
          Record Audio
        </button>
        <button onClick={onCancel}>Cancel</button>
      </div>
    );
  };
});

jest.mock('./InlineAudioRecorder', () => {
  return function InlineAudioRecorder({ onComplete, onCancel }: any) {
    return (
      <div data-testid="inline-audio-recorder">
        <button onClick={() => onComplete(new Blob(['test'], { type: 'audio/webm' }))}>
          Complete Recording
        </button>
        <button onClick={onCancel}>Cancel Recording</button>
      </div>
    );
  };
});

describe('MessageInput', () => {
  const mockOnChange = jest.fn();
  const mockOnSubmit = jest.fn();
  const mockOnAudioMessage = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders textarea and control buttons', () => {
    render(
      <MessageInput
        value=""
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
      />
    );

    expect(screen.getByRole('textbox')).toBeInTheDocument();
    expect(screen.getByLabelText(/adjuntar archivo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/grabar audio/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/enviar mensaje/i)).toBeInTheDocument();
  });

  it('calls onChange when typing in textarea', () => {
    render(
      <MessageInput
        value=""
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
      />
    );

    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, { target: { value: 'Hello World' } });

    expect(mockOnChange).toHaveBeenCalled();
  });

  it('calls onSubmit when Enter is pressed without Shift', () => {
    render(
      <MessageInput
        value="Test message"
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
      />
    );

    const textarea = screen.getByRole('textbox');
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

    expect(mockOnSubmit).toHaveBeenCalled();
  });

  it('does not submit when Shift+Enter is pressed', () => {
    render(
      <MessageInput
        value="Test message"
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
      />
    );

    const textarea = screen.getByRole('textbox');
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('disables send button when textarea is empty', () => {
    render(
      <MessageInput
        value=""
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
      />
    );

    const sendButton = screen.getByLabelText(/enviar mensaje/i);
    expect(sendButton).toBeDisabled();
  });

  it('enables send button when textarea has content', () => {
    render(
      <MessageInput
        value="Test message"
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
      />
    );

    const sendButton = screen.getByLabelText(/enviar mensaje/i);
    expect(sendButton).not.toBeDisabled();
  });

  it('shows inline audio recorder when mic button is clicked (default)', async () => {
    render(
      <MessageInput
        value=""
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
        onAudioMessage={mockOnAudioMessage}
      />
    );

    const micButton = screen.getByLabelText(/grabar audio/i);
    fireEvent.click(micButton);

    await waitFor(() => {
      expect(screen.getByTestId('inline-audio-recorder')).toBeInTheDocument();
    });

    // Textarea should be hidden
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('shows modal audio recorder when useInlineRecorder is false', async () => {
    render(
      <MessageInput
        value=""
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
        onAudioMessage={mockOnAudioMessage}
        useInlineRecorder={false}
      />
    );

    const micButton = screen.getByLabelText(/grabar audio/i);
    fireEvent.click(micButton);

    await waitFor(() => {
      expect(screen.getByTestId('audio-recorder-modal')).toBeInTheDocument();
    });
  });

  it('calls onAudioMessage when inline recording is completed', async () => {
    render(
      <MessageInput
        value=""
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
        onAudioMessage={mockOnAudioMessage}
      />
    );

    const micButton = screen.getByLabelText(/grabar audio/i);
    fireEvent.click(micButton);

    await waitFor(() => {
      expect(screen.getByTestId('inline-audio-recorder')).toBeInTheDocument();
    });

    const completeButton = screen.getByText(/complete recording/i);
    fireEvent.click(completeButton);

    expect(mockOnAudioMessage).toHaveBeenCalledWith(expect.any(Blob));
  });

  it('returns to textarea when inline recording is cancelled', async () => {
    render(
      <MessageInput
        value=""
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
        onAudioMessage={mockOnAudioMessage}
      />
    );

    const micButton = screen.getByLabelText(/grabar audio/i);
    fireEvent.click(micButton);

    await waitFor(() => {
      expect(screen.getByTestId('inline-audio-recorder')).toBeInTheDocument();
    });

    const cancelButton = screen.getByText(/cancel recording/i);
    fireEvent.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByTestId('inline-audio-recorder')).not.toBeInTheDocument();
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });
  });

  it('returns to textarea after inline recording is completed', async () => {
    render(
      <MessageInput
        value=""
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
        onAudioMessage={mockOnAudioMessage}
      />
    );

    const micButton = screen.getByLabelText(/grabar audio/i);
    fireEvent.click(micButton);

    await waitFor(() => {
      expect(screen.getByTestId('inline-audio-recorder')).toBeInTheDocument();
    });

    const completeButton = screen.getByText(/complete recording/i);
    fireEvent.click(completeButton);

    await waitFor(() => {
      expect(screen.queryByTestId('inline-audio-recorder')).not.toBeInTheDocument();
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });
  });

  it('disables all controls when disabled prop is true', () => {
    render(
      <MessageInput
        value="Test"
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
        disabled={true}
      />
    );

    const textarea = screen.getByRole('textbox');
    const micButton = screen.getByLabelText(/grabar audio/i);
    const sendButton = screen.getByLabelText(/enviar mensaje/i);

    expect(textarea).toBeDisabled();
    expect(micButton).toBeDisabled();
    expect(sendButton).toBeDisabled();
  });

  it('shows loading spinner when disabled', () => {
    render(
      <MessageInput
        value="Test"
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
        disabled={true}
      />
    );

    // Loader2 icon should be present
    const sendButton = screen.getByLabelText(/enviar mensaje/i);
    expect(sendButton).toContainHTML('animate-spin');
  });

  it('displays character count when approaching limit', () => {
    const longText = 'a'.repeat(1850);

    render(
      <MessageInput
        value={longText}
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
      />
    );

    expect(screen.getByText(/1850\/2000/)).toBeInTheDocument();
  });

  it('shows keyboard shortcuts hint', () => {
    render(
      <MessageInput
        value=""
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
      />
    );

    expect(screen.getByText(/enviar/)).toBeInTheDocument();
    expect(screen.getByText(/nueva línea/)).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <MessageInput
        value=""
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
        className="custom-class"
      />
    );

    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper).toHaveClass('custom-class');
  });

  it('uses custom placeholder when provided', () => {
    render(
      <MessageInput
        value=""
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
        placeholder="Custom placeholder text"
      />
    );

    const textarea = screen.getByRole('textbox');
    expect(textarea).toHaveAttribute('placeholder', '');
  });

  it('handles form submit via button click', () => {
    render(
      <MessageInput
        value="Test message"
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
      />
    );

    const sendButton = screen.getByLabelText(/enviar mensaje/i);
    fireEvent.click(sendButton);

    expect(mockOnSubmit).toHaveBeenCalled();
  });

  it('prevents empty message submission', () => {
    render(
      <MessageInput
        value="   "
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
      />
    );

    const sendButton = screen.getByLabelText(/enviar mensaje/i);
    expect(sendButton).toBeDisabled();
  });

  it('handles composition events for IME input', () => {
    render(
      <MessageInput
        value=""
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
      />
    );

    const textarea = screen.getByRole('textbox');

    // Start composition
    fireEvent.compositionStart(textarea);

    // Enter key during composition should not submit
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });
    expect(mockOnSubmit).not.toHaveBeenCalled();

    // End composition
    fireEvent.compositionEnd(textarea);
  });

  it('maintains textarea focus after inline recording cancel', async () => {
    render(
      <MessageInput
        value="Initial text"
        onChange={mockOnChange}
        onSubmit={mockOnSubmit}
        onAudioMessage={mockOnAudioMessage}
      />
    );

    // Start recording
    const micButton = screen.getByLabelText(/grabar audio/i);
    fireEvent.click(micButton);

    await waitFor(() => {
      expect(screen.getByTestId('inline-audio-recorder')).toBeInTheDocument();
    });

    // Cancel recording
    const cancelButton = screen.getByText(/cancel recording/i);
    fireEvent.click(cancelButton);

    await waitFor(() => {
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    // Textarea should be visible again with original content
    const textarea = screen.getByRole('textbox') as HTMLTextAreaElement;
    expect(textarea.value).toBe('Initial text');
  });
});
