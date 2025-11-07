import {
  compressAudioToMP3,
  getFileSizeInKB,
  getFileSizeString,
  getDurationInSeconds,
  formatDuration,
  getSupportedAudioMimeType,
  isAudioRecordingSupported,
  isPauseResumeSupported
} from './audio-compression';

// Mock AudioContext
class MockAudioContext {
  static decodeAudioData = jest.fn();
  close = jest.fn();
}

Object.defineProperty(window, 'AudioContext', {
  value: MockAudioContext,
  writable: true
});

Object.defineProperty(window, 'webkitAudioContext', {
  value: MockAudioContext,
  writable: true
});

// Mock Blob
class MockBlob {
  constructor(public data: any[] = [], public options: { type?: string } = {}) {
    this.size = data.length;
    this.type = options.type || 'application/octet-stream';
  }

  size: number;
  type: string;

  arrayBuffer() {
    return Promise.resolve(new ArrayBuffer(this.size));
  }
}

global.Blob = MockBlob as any;

describe('audio-compression', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('compressAudioToMP3', () => {
    it('should return compressed blob as-is for supported formats', async () => {
      const mp3Blob = new MockBlob([], { type: 'audio/mp3' });
      const webmBlob = new MockBlob([], { type: 'audio/webm;codecs=opus' });

      const result1 = await compressAudioToMP3(mp3Blob);
      const result2 = await compressAudioToMP3(webmBlob);

      expect(result1).toBe(mp3Blob);
      expect(result2).toBe(webmBlob);
    });

    it('should handle compression failure gracefully', async () => {
      const wavBlob = new MockBlob([], { type: 'audio/wav' });

      // Mock AudioContext.decodeAudioData to fail
      MockAudioContext.decodeAudioData.mockRejectedValue(new Error('Decoding failed'));

      const result = await compressAudioToMP3(wavBlob);

      expect(result).toBe(wavBlob); // Should return original blob on failure
    });
  });

  describe('getFileSizeInKB', () => {
    it('should convert bytes to KB correctly', () => {
      const blob1 = new MockBlob(new Array(1024)); // 1 KB
      const blob2 = new MockBlob(new Array(5120)); // 5 KB

      expect(getFileSizeInKB(blob1)).toBe(1);
      expect(getFileSizeInKB(blob2)).toBe(5);
    });

    it('should round to nearest KB', () => {
      const blob = new MockBlob(new Array(1567)); // 1.53 KB

      expect(getFileSizeInKB(blob)).toBe(2);
    });
  });

  describe('getFileSizeString', () => {
    it('should show KB for files under 1MB', () => {
      const blob = new MockBlob(new Array(500)); // 0.5 KB

      expect(getFileSizeString(blob)).toBe('0 KB');
    });

    it('should show MB for files over 1MB', () => {
      const blob = new MockBlob(new Array(2048000)); // 2 MB

      expect(getFileSizeString(blob)).toBe('2.0 MB');
    });

    it('should show decimal MB for partial MB sizes', () => {
      const blob = new MockBlob(new Array(1536000)); // 1.5 MB

      expect(getFileSizeString(blob)).toBe('1.5 MB');
    });
  });

  describe('getDurationInSeconds', () => {
    it('should get duration from audio blob', async () => {
      const blob = new MockBlob();

      // Mock AudioBuffer
      const mockAudioBuffer = {
        duration: 125.5
      };

      MockAudioContext.decodeAudioData.mockResolvedValue(mockAudioBuffer);

      const duration = await getDurationInSeconds(blob);

      expect(duration).toBe(126); // Rounded
      expect(MockAudioContext.decodeAudioData).toHaveBeenCalled();
    });

    it('should handle decoding errors', async () => {
      const blob = new MockBlob();

      MockAudioContext.decodeAudioData.mockRejectedValue(new Error('Decoding failed'));

      const duration = await getDurationInSeconds(blob);

      expect(duration).toBe(0);
    });
  });

  describe('formatDuration', () => {
    it('should format seconds as MM:SS', () => {
      expect(formatDuration(0)).toBe('00:00');
      expect(formatDuration(5)).toBe('00:05');
      expect(formatDuration(65)).toBe('01:05');
      expect(formatDuration(125)).toBe('02:05');
      expect(formatDuration(3600)).toBe('60:00'); // 1 hour
    });

    it('should pad with zeros', () => {
      expect(formatDuration(9)).toBe('00:09');
      expect(formatDuration(10)).toBe('00:10');
    });
  });

  describe('getSupportedAudioMimeType', () => {
    const originalMediaRecorder = global.MediaRecorder;

    afterEach(() => {
      global.MediaRecorder = originalMediaRecorder;
    });

    it('should prefer opus codec if supported', () => {
      global.MediaRecorder = {
        isTypeSupported: jest.fn().mockReturnValue(true)
      } as any;

      const mimeType = getSupportedAudioMimeType();
      expect(mimeType).toBe('audio/webm;codecs=opus');
    });

    it('should fallback to mp4 if opus not supported', () => {
      global.MediaRecorder = {
        isTypeSupported: jest.fn()
          .mockReturnValueOnce(false) // opus not supported
          .mockReturnValueOnce(true)  // mp4 supported
      } as any;

      const mimeType = getSupportedAudioMimeType();
      expect(mimeType).toBe('audio/mp4');
    });

    it('should fallback to webm if others not supported', () => {
      global.MediaRecorder = {
        isTypeSupported: jest.fn()
          .mockReturnValueOnce(false) // opus not supported
          .mockReturnValueOnce(false) // mp4 not supported
          .mockReturnValueOnce(true)  // webm supported
      } as any;

      const mimeType = getSupportedAudioMimeType();
      expect(mimeType).toBe('audio/webm');
    });

    it('should fallback to ogg if nothing else supported', () => {
      global.MediaRecorder = {
        isTypeSupported: jest.fn().mockReturnValue(false)
      } as any;

      const mimeType = getSupportedAudioMimeType();
      expect(mimeType).toBe('audio/ogg');
    });
  });

  describe('isAudioRecordingSupported', () => {
    it('should return true when mediaDevices API is available', () => {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getUserMedia: jest.fn() },
        writable: true
      });

      expect(isAudioRecordingSupported()).toBe(true);
    });

    it('should return false when mediaDevices API is not available', () => {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: undefined,
        writable: true
      });

      expect(isAudioRecordingSupported()).toBe(false);
    });
  });

  describe('isPauseResumeSupported', () => {
    it('should return false for Safari', () => {
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1',
        writable: true
      });

      expect(isPauseResumeSupported()).toBe(false);
    });

    it('should return true for Chrome', () => {
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        writable: true
      });

      expect(isPauseResumeSupported()).toBe(true);
    });

    it('should return true for Safari with Chrome in UA (Chrome on Mac)', () => {
      Object.defineProperty(navigator, 'userAgent', {
        value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        writable: true
      });

      expect(isPauseResumeSupported()).toBe(true);
    });
  });
});