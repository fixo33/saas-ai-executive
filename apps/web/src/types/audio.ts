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

// Audio Chat Integration Types (Story 9.3)
export interface AudioMessage extends ChatMessage {
  inputType: 'audio';
  audioFileId: string;
  confidence: number;
  originalAudioUrl?: string;
}

export interface AudioUploadProgress {
  status: 'uploading' | 'processing' | 'complete' | 'error';
  progress: number; // 0-100
  errorMessage?: string;
}

export interface AudioUploadParams {
  sessionId: string;
  file: Blob;
  onProgress?: (percent: number) => void;
}

export interface AudioUploadResponse {
  fileId: string;
  transcription: string;
  confidence: number;
  duration: number;
}

export interface AudioErrorProps {
  errorType: 'upload_failed' | 'transcription_failed' | 'network_error' | 'timeout';
  onRetry: () => void;
  onTypeInstead: () => void;
  onClose?: () => void;
}

export interface AudioMessageBadgeProps {
  confidence: number;
  hasAudio: boolean;
  onPlayAudio?: () => void;
  size?: 'sm' | 'md';
  className?: string;
}

export interface AudioPlaybackProps {
  audioUrl: string;
  transcription: string;
  confidence: number;
  duration?: number;
  onClose: () => void;
  allowDownload?: boolean;
}

// Re-export ChatMessage from shared types for convenience
export type ChatMessage = import('@saas-ai-executive/shared').ChatMessage;