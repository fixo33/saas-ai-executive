import { useState, useRef, useCallback, useEffect } from 'react';
import type { AudioRecorderReturn } from '@/types/audio';

const MAX_DURATION = 300; // 5 minutes in seconds

export const useAudioRecorder = (): AudioRecorderReturn => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [waveformData, setWaveformData] = useState(new Uint8Array(128));
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);

  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Clean up resources
  const cleanup = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }

    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    mediaRecorderRef.current = null;
    analyserRef.current = null;
    chunksRef.current = [];
  }, []);

  // Analyze audio data for waveform and level
  const analyzeAudio = useCallback(() => {
    if (!analyserRef.current) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    // Calculate audio level (average frequency amplitude)
    const sum = dataArray.reduce((acc, value) => acc + value, 0);
    const average = sum / dataArray.length;
    const level = Math.min(100, (average / 255) * 100 * 2); // Normalize to 0-100
    setAudioLevel(Math.round(level));

    // Set waveform data for visualization
    setWaveformData(dataArray.slice(0, 128)); // Use first 128 frequency bins

    animationFrameRef.current = requestAnimationFrame(analyzeAudio);
  }, []);

  // Timer for elapsed time
  const startTimer = useCallback(() => {
    const startTime = Date.now() - (isPaused ? elapsedTime * 1000 : 0);

    timerIntervalRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      setElapsedTime(elapsed);

      // Auto-stop at max duration
      if (elapsed >= MAX_DURATION) {
        stopRecording();
      }
    }, 1000); // Update every second instead of 100ms for better performance
  }, [elapsedTime, isPaused]);

  // Start recording
  const startRecording = useCallback(async () => {
    try {
      setError(null);
      setRecordedBlob(null);
      setElapsedTime(0);

      // Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100,
        },
      });

      mediaStreamRef.current = stream;

      // Create audio context and analyser
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      analyserRef.current.smoothingTimeConstant = 0.8;

      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current);

      // Create media recorder
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : 'audio/webm';

      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setRecordedBlob(blob);
        setIsRecording(false);
        setIsPaused(false);

        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
        }
      };

      // Start recording
      mediaRecorderRef.current.start();
      setIsRecording(true);
      setIsPaused(false);

      // Start analyzing audio and timer
      analyzeAudio();
      startTimer();

    } catch (err) {
      let errorMessage = 'Failed to start recording';

      if (err instanceof Error) {
        switch (err.name) {
          case 'NotAllowedError':
            errorMessage = 'Microphone permission denied';
            break;
          case 'NotFoundError':
            errorMessage = 'No microphone found';
            break;
          case 'NotSupportedError':
            errorMessage = 'Browser doesn\'t support audio recording';
            break;
          case 'OverconstrainedError':
            errorMessage = 'Microphone configuration unsupported';
            break;
          default:
            errorMessage = err.message;
        }
      }

      setError(errorMessage);
      cleanup();
    }
  }, [analyzeAudio, startTimer, cleanup]);

  // Stop recording
  const stopRecording = useCallback(async (): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      if (!mediaRecorderRef.current || !isRecording) {
        reject(new Error('No recording in progress'));
        return;
      }

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: mediaRecorderRef.current?.mimeType || 'audio/webm'
        });
        setRecordedBlob(blob);
        setIsRecording(false);
        setIsPaused(false);
        cleanup();
        resolve(blob);
      };

      mediaRecorderRef.current.stop();
    });
  }, [isRecording, cleanup]);

  // Pause recording
  const pauseRecording = useCallback(() => {
    if (!mediaRecorderRef.current || !isRecording || isPaused) return;

    try {
      if ('pause' in mediaRecorderRef.current && typeof mediaRecorderRef.current.pause === 'function') {
        mediaRecorderRef.current.pause();
        setIsPaused(true);

        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
        }
      }
    } catch (err) {
      console.warn('Pause not supported by this browser');
    }
  }, [isRecording, isPaused]);

  // Resume recording
  const resumeRecording = useCallback(() => {
    if (!mediaRecorderRef.current || !isRecording || !isPaused) return;

    try {
      if ('resume' in mediaRecorderRef.current && typeof mediaRecorderRef.current.resume === 'function') {
        mediaRecorderRef.current.resume();
        setIsPaused(false);
        startTimer();
      }
    } catch (err) {
      console.warn('Resume not supported by this browser');
    }
  }, [isRecording, isPaused, startTimer]);

  // Cancel recording
  const cancelRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }

    cleanup();
    setIsRecording(false);
    setIsPaused(false);
    setElapsedTime(0);
    setRecordedBlob(null);
    setError(null);
    setAudioLevel(0);
    setWaveformData(new Uint8Array(128));
  }, [isRecording, cleanup]);

  // Get current audio level
  const getAudioLevel = useCallback((): number => {
    return audioLevel;
  }, [audioLevel]);

  // Get current waveform data
  const getCurrentWaveformData = useCallback((): Uint8Array => {
    return waveformData;
  }, [waveformData]);

  // Cleanup on unmount
  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  return {
    // State
    isRecording,
    isPaused,
    elapsedTime,
    waveformData,
    recordedBlob,
    error,
    audioLevel,

    // Methods
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    cancelRecording,
    getAudioLevel,
    getCurrentWaveformData,
  };
};