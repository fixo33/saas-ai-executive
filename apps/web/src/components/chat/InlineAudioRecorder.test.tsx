import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { InlineAudioRecorder } from './InlineAudioRecorder';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import '@testing-library/jest-dom';

// Mock dependencies
jest.mock('@/hooks/useAudioRecorder');
jest.mock('./waveform-visualizer', () => ({
  WaveformVisualizer: ({ isRecording }: { isRecording: boolean }) => (
    <div data-testid="waveform-visualizer">{isRecording ? 'Recording' : 'Idle'}</div>
  ),
}));

// Mock navigator.mediaDevices and permissions
const mockGetUserMedia = jest.fn();
const mockPermissionsQuery = jest.fn();

beforeAll(() => {
  Object.defineProperty(global.navigator, 'mediaDevices', {
    value: {
      getUserMedia: mockGetUserMedia,
    },
    writable: true,
  });

  Object.defineProperty(global.navigator, 'permissions', {
    value: {
      query: mockPermissionsQuery,
    },
    writable: true,
  });

  Object.defineProperty(global.window, 'isSecureContext', {
    value: true,
    writable: true,
  });
});

describe('InlineAudioRecorder', () => {
  const mockOnComplete = jest.fn();
  const mockOnCancel = jest.fn();
  const mockStartRecording = jest.fn();
  const mockStopRecording = jest.fn();
  const mockCancelRecording = jest.fn();
  const mockPauseRecording = jest.fn();
  const mockResumeRecording = jest.fn();

  const defaultAudioRecorderReturn = {
    isRecording: false,
    isPaused: false,
    elapsedTime: 0,
    waveformData: new Uint8Array(128),
    recordedBlob: null,
    error: null,
    audioLevel: 0,
    startRecording: mockStartRecording,
    stopRecording: mockStopRecording,
    pauseRecording: mockPauseRecording,
    resumeRecording: mockResumeRecording,
    cancelRecording: mockCancelRecording,
    getAudioLevel: jest.fn(() => 0),
    getCurrentWaveformData: jest.fn(() => new Uint8Array(128)),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (useAudioRecorder as jest.Mock).mockReturnValue(defaultAudioRecorderReturn);
    mockGetUserMedia.mockResolvedValue({});
    mockPermissionsQuery.mockResolvedValue({
      state: 'granted',
      addEventListener: jest.fn(),
    });
  });

  it('renders loading state initially', () => {
    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    expect(screen.getByText(/checking microphone permissions/i)).toBeInTheDocument();
  });

  it('starts recording automatically when permission is granted', async () => {
    mockPermissionsQuery.mockResolvedValue({
      state: 'granted',
      addEventListener: jest.fn(),
    });

    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(mockStartRecording).toHaveBeenCalled();
    });
  });

  it('shows permission request UI when permission is needed', async () => {
    mockPermissionsQuery.mockResolvedValue({
      state: 'prompt',
      addEventListener: jest.fn(),
    });

    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/microphone access required/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /allow microphone/i })).toBeInTheDocument();
    });
  });

  it('shows Firefox-specific error when permission is denied in Firefox', async () => {
    // Mock Firefox user agent
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:91.0) Gecko/20100101 Firefox/91.0',
      writable: true,
    });

    mockPermissionsQuery.mockResolvedValue({
      state: 'denied',
      addEventListener: jest.fn(),
    });

    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/firefox microphone access required/i)).toBeInTheDocument();
      expect(screen.getByText(/look for the microphone icon in your firefox address bar/i)).toBeInTheDocument();
    });
  });

  it('shows HTTPS requirement error for Firefox on non-HTTPS', async () => {
    // Mock Firefox user agent
    Object.defineProperty(navigator, 'userAgent', {
      value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:91.0) Gecko/20100101 Firefox/91.0',
      writable: true,
    });

    // Mock non-secure context
    Object.defineProperty(window, 'isSecureContext', {
      value: false,
      writable: true,
    });

    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/firefox requires https for microphone access/i)).toBeInTheDocument();
    });
  });

  it('displays recording interface when recording', async () => {
    (useAudioRecorder as jest.Mock).mockReturnValue({
      ...defaultAudioRecorderReturn,
      isRecording: true,
      elapsedTime: 45,
    });

    mockPermissionsQuery.mockResolvedValue({
      state: 'granted',
      addEventListener: jest.fn(),
    });

    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/recording/i)).toBeInTheDocument();
      expect(screen.getByText(/00:45/)).toBeInTheDocument();
      expect(screen.getByTestId('waveform-visualizer')).toBeInTheDocument();
    });
  });

  it('stops recording and calls onComplete when stop button is clicked', async () => {
    const mockBlob = new Blob(['audio'], { type: 'audio/webm' });
    mockStopRecording.mockResolvedValue(mockBlob);

    (useAudioRecorder as jest.Mock).mockReturnValue({
      ...defaultAudioRecorderReturn,
      isRecording: true,
    });

    mockPermissionsQuery.mockResolvedValue({
      state: 'granted',
      addEventListener: jest.fn(),
    });

    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/stop recording and send/i)).toBeInTheDocument();
    });

    const stopButton = screen.getByLabelText(/stop recording and send/i);
    fireEvent.click(stopButton);

    await waitFor(() => {
      expect(mockStopRecording).toHaveBeenCalled();
      expect(mockOnComplete).toHaveBeenCalledWith(mockBlob);
    });
  });

  it('cancels recording when cancel button is clicked', async () => {
    (useAudioRecorder as jest.Mock).mockReturnValue({
      ...defaultAudioRecorderReturn,
      isRecording: true,
    });

    mockPermissionsQuery.mockResolvedValue({
      state: 'granted',
      addEventListener: jest.fn(),
    });

    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/cancel recording/i)).toBeInTheDocument();
    });

    const cancelButton = screen.getByLabelText(/cancel recording/i);
    fireEvent.click(cancelButton);

    expect(mockCancelRecording).toHaveBeenCalled();
    expect(mockOnCancel).toHaveBeenCalled();
  });

  it('toggles pause/resume when pause button is clicked', async () => {
    // Mock MediaRecorder.prototype to include pause method
    Object.defineProperty(MediaRecorder.prototype, 'pause', {
      value: jest.fn(),
      writable: true,
    });

    (useAudioRecorder as jest.Mock).mockReturnValue({
      ...defaultAudioRecorderReturn,
      isRecording: true,
      isPaused: false,
    });

    mockPermissionsQuery.mockResolvedValue({
      state: 'granted',
      addEventListener: jest.fn(),
    });

    const { rerender } = render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/pause recording/i)).toBeInTheDocument();
    });

    // Click pause
    const pauseButton = screen.getByLabelText(/pause recording/i);
    fireEvent.click(pauseButton);

    expect(mockPauseRecording).toHaveBeenCalled();

    // Update to paused state
    (useAudioRecorder as jest.Mock).mockReturnValue({
      ...defaultAudioRecorderReturn,
      isRecording: true,
      isPaused: true,
    });

    rerender(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/resume recording/i)).toBeInTheDocument();
    });

    // Click resume
    const resumeButton = screen.getByLabelText(/resume recording/i);
    fireEvent.click(resumeButton);

    expect(mockResumeRecording).toHaveBeenCalled();
  });

  it('shows countdown warning when approaching max duration', async () => {
    (useAudioRecorder as jest.Mock).mockReturnValue({
      ...defaultAudioRecorderReturn,
      isRecording: true,
      elapsedTime: 280, // 4:40, 20 seconds remaining
    });

    mockPermissionsQuery.mockResolvedValue({
      state: 'granted',
      addEventListener: jest.fn(),
    });

    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/-00:20/)).toBeInTheDocument();
    });
  });

  it('displays audio level indicator during recording', async () => {
    (useAudioRecorder as jest.Mock).mockReturnValue({
      ...defaultAudioRecorderReturn,
      isRecording: true,
      audioLevel: 75,
    });

    mockPermissionsQuery.mockResolvedValue({
      state: 'granted',
      addEventListener: jest.fn(),
    });

    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/75%/)).toBeInTheDocument();
    });
  });

  it('handles retry button click after permission denial', async () => {
    mockPermissionsQuery.mockResolvedValue({
      state: 'denied',
      addEventListener: jest.fn(),
    });

    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });

    const retryButton = screen.getByRole('button', { name: /retry/i });
    fireEvent.click(retryButton);

    expect(mockStartRecording).toHaveBeenCalled();
  });

  it('displays error message from recorder hook', async () => {
    (useAudioRecorder as jest.Mock).mockReturnValue({
      ...defaultAudioRecorderReturn,
      error: 'Microphone is being used by another application',
    });

    mockPermissionsQuery.mockResolvedValue({
      state: 'granted',
      addEventListener: jest.fn(),
    });

    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/microphone is being used by another application/i)).toBeInTheDocument();
    });
  });

  it('is accessible with keyboard navigation', async () => {
    (useAudioRecorder as jest.Mock).mockReturnValue({
      ...defaultAudioRecorderReturn,
      isRecording: true,
    });

    mockPermissionsQuery.mockResolvedValue({
      state: 'granted',
      addEventListener: jest.fn(),
    });

    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
      />
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/stop recording and send/i)).toBeInTheDocument();
    });

    const stopButton = screen.getByLabelText(/stop recording and send/i);
    const cancelButton = screen.getByLabelText(/cancel recording/i);

    expect(stopButton).toHaveAttribute('aria-label');
    expect(cancelButton).toHaveAttribute('aria-label');
  });

  it('disables controls when disabled prop is true', async () => {
    (useAudioRecorder as jest.Mock).mockReturnValue({
      ...defaultAudioRecorderReturn,
      isRecording: true,
    });

    mockPermissionsQuery.mockResolvedValue({
      state: 'granted',
      addEventListener: jest.fn(),
    });

    render(
      <InlineAudioRecorder
        onComplete={mockOnComplete}
        onCancel={mockOnCancel}
        disabled={true}
      />
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/stop recording and send/i)).toBeInTheDocument();
    });

    const stopButton = screen.getByLabelText(/stop recording and send/i);
    expect(stopButton).toBeDisabled();
  });
});
