export interface AudioRecorderState {
  status: 'idle' | 'recording' | 'paused' | 'preview' | 'uploading' | 'error';
  recordedBlob: Blob | null;
  elapsedTime: number;
  waveformData: Uint8Array;
  audioLevel: number;
  error: string | null;
}

export interface AudioRecorderProps {
  onAudioRecorded: (blob: Blob) => void;
  onError: (error: string) => void;
  onCancel: () => void;
  maxDuration?: number;
  disabled?: boolean;
}

export interface UploadAudioResponse {
  fileId: string;
  transcription: string;
  confidence: number;
  duration: number;
}

export interface AudioRecorderReturn {
  // State
  isRecording: boolean;
  isPaused: boolean;
  elapsedTime: number;
  waveformData: Uint8Array;
  recordedBlob: Blob | null;
  error: string | null;
  audioLevel: number;

  // Methods
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<Blob>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  cancelRecording: () => void;
  getAudioLevel: () => number;
  getCurrentWaveformData: () => Uint8Array;
}

export interface WaveformVisualizerProps {
  frequencyData: Uint8Array;
  isRecording: boolean;
  className?: string;
}

export interface MicrophoneLevelProps {
  level: number;
  size?: 'sm' | 'md' | 'lg';
}