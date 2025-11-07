import { renderHook, act, waitFor } from '@testing-library/react';
import { useAudioRecorder } from './useAudioRecorder';

// Mock Web Audio API
const mockGetUserMedia = jest.fn();
Object.defineProperty(navigator, 'mediaDevices', {
  value: {
    getUserMedia: mockGetUserMedia
  },
  writable: true
});

// Mock MediaRecorder
class MockMediaRecorder {
  stream: MediaStream;
  mimeType: string;
  state: 'inactive' | 'recording' | 'paused' = 'inactive';
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;

  constructor(stream: MediaStream, options?: { mimeType?: string }) {
    this.stream = stream;
    this.mimeType = options?.mimeType || 'audio/webm';
  }

  start() {
    this.state = 'recording';
  }

  stop() {
    this.state = 'inactive';
    this.onstop?.();
  }

  pause() {
    this.state = 'paused';
  }

  resume() {
    this.state = 'recording';
  }

  static isTypeSupported(mimeType: string) {
    return mimeType === 'audio/webm;codecs=opus' || mimeType === 'audio/webm';
  }
}

Object.defineProperty(window, 'MediaRecorder', {
  value: MockMediaRecorder,
  writable: true
});

// Mock AudioContext
class MockAudioContext {
  state: 'suspended' | 'running' | 'closed' = 'running';
  sampleRate = 44100;

  createMediaStreamSource() {
    return {
      connect: jest.fn()
    };
  }

  createAnalyser() {
    return {
      fftSize: 256,
      frequencyBinCount: 128,
      smoothingTimeConstant: 0.8,
      getByteFrequencyData: jest.fn()
    };
  }

  close() {
    this.state = 'closed';
  }
}

Object.defineProperty(window, 'AudioContext', {
  value: MockAudioContext,
  writable: true
});

// Mock requestAnimationFrame
global.requestAnimationFrame = jest.fn((cb) => setTimeout(cb, 16));
global.cancelAnimationFrame = jest.fn();

// Mock MediaStream
class MockMediaStream {
  getTracks() {
    return [{
      stop: jest.fn()
    }];
  }
}

// Mock Blob
global.Blob = class MockBlob {
  constructor(data: any[], options?: { type?: string }) {
    this.size = data.length;
    this.type = options?.type || 'audio/webm';
  }
  size: number;
  type: string;
} as any;

describe('useAudioRecorder', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should initialize with correct default state', () => {
    const { result } = renderHook(() => useAudioRecorder());

    expect(result.current.isRecording).toBe(false);
    expect(result.current.isPaused).toBe(false);
    expect(result.current.elapsedTime).toBe(0);
    expect(result.current.recordedBlob).toBe(null);
    expect(result.current.error).toBe(null);
    expect(result.current.audioLevel).toBe(0);
    expect(result.current.waveformData).toBeInstanceOf(Uint8Array);
  });

  it('should start recording successfully', async () => {
    const mockStream = new MockMediaStream() as MediaStream;
    mockGetUserMedia.mockResolvedValue(mockStream);

    const { result } = renderHook(() => useAudioRecorder());

    await act(async () => {
      await result.current.startRecording();
    });

    expect(mockGetUserMedia).toHaveBeenCalledWith({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: 44100,
      },
    });

    expect(result.current.isRecording).toBe(true);
    expect(result.current.error).toBe(null);
  });

  it('should handle permission denied error', async () => {
    const error = new Error('Permission denied');
    error.name = 'NotAllowedError';
    mockGetUserMedia.mockRejectedValue(error);

    const { result } = renderHook(() => useAudioRecorder());

    await act(async () => {
      await result.current.startRecording();
    });

    expect(result.current.error).toBe('Microphone permission denied');
    expect(result.current.isRecording).toBe(false);
  });

  it('should handle no microphone found error', async () => {
    const error = new Error('No device');
    error.name = 'NotFoundError';
    mockGetUserMedia.mockRejectedValue(error);

    const { result } = renderHook(() => useAudioRecorder());

    await act(async () => {
      await result.current.startRecording();
    });

    expect(result.current.error).toBe('No microphone found');
    expect(result.current.isRecording).toBe(false);
  });

  it('should handle browser not supported error', async () => {
    const error = new Error('Not supported');
    error.name = 'NotSupportedError';
    mockGetUserMedia.mockRejectedValue(error);

    const { result } = renderHook(() => useAudioRecorder());

    await act(async () => {
      await result.current.startRecording();
    });

    expect(result.current.error).toBe('Browser doesn\'t support audio recording');
    expect(result.current.isRecording).toBe(false);
  });

  it('should handle microphone configuration error', async () => {
    const error = new Error('Overconstrained');
    error.name = 'OverconstrainedError';
    mockGetUserMedia.mockRejectedValue(error);

    const { result } = renderHook(() => useAudioRecorder());

    await act(async () => {
      await result.current.startRecording();
    });

    expect(result.current.error).toBe('Microphone configuration unsupported');
    expect(result.current.isRecording).toBe(false);
  });

  it('should stop recording and return blob', async () => {
    const mockStream = new MockMediaStream() as MediaStream;
    mockGetUserMedia.mockResolvedValue(mockStream);

    const { result } = renderHook(() => useAudioRecorder());

    // Start recording
    await act(async () => {
      await result.current.startRecording();
    });

    expect(result.current.isRecording).toBe(true);

    // Stop recording
    let blob: Blob;
    await act(async () => {
      blob = await result.current.stopRecording();
    });

    expect(blob).toBeDefined();
    expect(blob).toBeInstanceOf(Blob);
    expect(result.current.isRecording).toBe(false);
    expect(result.current.recordedBlob).toBe(blob);
  });

  it('should pause recording', async () => {
    const mockStream = new MockMediaStream() as MediaStream;
    mockGetUserMedia.mockResolvedValue(mockStream);

    const { result } = renderHook(() => useAudioRecorder());

    // Start recording
    await act(async () => {
      await result.current.startRecording();
    });

    // Pause recording
    act(() => {
      result.current.pauseRecording();
    });

    expect(result.current.isPaused).toBe(true);
  });

  it('should resume recording', async () => {
    const mockStream = new MockMediaStream() as MediaStream;
    mockGetUserMedia.mockResolvedValue(mockStream);

    const { result } = renderHook(() => useAudioRecorder());

    // Start recording
    await act(async () => {
      await result.current.startRecording();
    });

    // Pause recording
    act(() => {
      result.current.pauseRecording();
    });

    expect(result.current.isPaused).toBe(true);

    // Resume recording
    act(() => {
      result.current.resumeRecording();
    });

    expect(result.current.isPaused).toBe(false);
  });

  it('should cancel recording', async () => {
    const mockStream = new MockMediaStream() as MediaStream;
    mockGetUserMedia.mockResolvedValue(mockStream);

    const { result } = renderHook(() => useAudioRecorder());

    // Start recording
    await act(async () => {
      await result.current.startRecording();
    });

    expect(result.current.isRecording).toBe(true);

    // Cancel recording
    act(() => {
      result.current.cancelRecording();
    });

    expect(result.current.isRecording).toBe(false);
    expect(result.current.recordedBlob).toBe(null);
    expect(result.current.elapsedTime).toBe(0);
    expect(result.current.error).toBe(null);
  });

  it('should update elapsed time', async () => {
    const mockStream = new MockMediaStream() as MediaStream;
    mockGetUserMedia.mockResolvedValue(mockStream);

    const { result } = renderHook(() => useAudioRecorder());

    // Start recording
    await act(async () => {
      await result.current.startRecording();
    });

    // Fast-forward time
    act(() => {
      jest.advanceTimersByTime(1000); // 1 second
    });

    await waitFor(() => {
      expect(result.current.elapsedTime).toBeGreaterThan(0);
    });
  });

  it('should auto-stop at max duration', async () => {
    const mockStream = new MockMediaStream() as MediaStream;
    mockGetUserMedia.mockResolvedValue(mockStream);

    const { result } = renderHook(() => useAudioRecorder());

    // Start recording
    await act(async () => {
      await result.current.startRecording();
    });

    expect(result.current.isRecording).toBe(true);

    // Fast-forward 5 minutes (max duration)
    act(() => {
      jest.advanceTimersByTime(300000); // 300 seconds
    });

    await waitFor(() => {
      expect(result.current.isRecording).toBe(false);
    });
  });

  it('should return current audio level', async () => {
    const { result } = renderHook(() => useAudioRecorder());

    const level = result.current.getAudioLevel();
    expect(typeof level).toBe('number');
    expect(level).toBeGreaterThanOrEqual(0);
    expect(level).toBeLessThanOrEqual(100);
  });

  it('should return current waveform data', async () => {
    const { result } = renderHook(() => useAudioRecorder());

    const waveformData = result.current.getCurrentWaveformData();
    expect(waveformData).toBeInstanceOf(Uint8Array);
  });

  it('should handle error when stopping without recording', async () => {
    const { result } = renderHook(() => useAudioRecorder());

    await expect(result.current.stopRecording()).rejects.toThrow('No recording in progress');
  });
});