'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { compressAudioToMP3, getFileSizeString, formatDuration, isPauseResumeSupported } from '@/lib/audio/audio-compression';
import WaveformVisualizer from './waveform-visualizer';
import MicrophoneLevel from './microphone-level';
import type { AudioRecorderProps } from '@/types/audio';

const MAX_DURATION = 300; // 5 minutes

export const AudioRecorder: React.FC<AudioRecorderProps> = ({
  onAudioRecorded,
  onError,
  onCancel,
  maxDuration = MAX_DURATION,
  disabled = false
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackTime, setPlaybackTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const {
    isRecording,
    isPaused,
    elapsedTime,
    waveformData,
    recordedBlob,
    error,
    audioLevel,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    cancelRecording
  } = useAudioRecorder();

  // Determine component state
  const getState = () => {
    if (error) return 'error';
    if (isUploading) return 'uploading';
    if (recordedBlob) return 'preview';
    if (isRecording) return isPaused ? 'paused' : 'recording';
    return 'idle';
  };

  const state = getState();
  const remainingTime = maxDuration - elapsedTime;
  const showWarning = elapsedTime >= 270; // Warning at 4:30

  // Handle audio upload
  const handleSend = useCallback(async () => {
    if (!recordedBlob || isUploading) return;

    setIsUploading(true);
    try {
      // Compress audio
      const compressedBlob = await compressAudioToMP3(recordedBlob);
      onAudioRecorded(compressedBlob);
    } catch (err) {
      onError('Failed to process audio');
    } finally {
      setIsUploading(false);
    }
  }, [recordedBlob, isUploading, onAudioRecorded, onError]);

  // Handle cancel
  const handleCancel = useCallback(() => {
    if (recordedBlob) {
      onCancel();
    } else {
      cancelRecording();
    }
  }, [recordedBlob, onCancel, cancelRecording]);

  // Handle re-record
  const handleReRecord = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlaybackTime(0);
    setIsPlaying(false);
    setDuration(0);
    // The hook will handle cleaning up the previous recording
  }, []);

  // Handle audio playback
  const togglePlayback = useCallback(() => {
    if (!audioRef.current || !recordedBlob) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  }, [isPlaying, recordedBlob]);

  // Update playback time
  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) {
      setPlaybackTime(Math.floor(audioRef.current.currentTime));
    }
  }, []);

  // Handle audio loaded
  const handleLoadedMetadata = useCallback(() => {
    if (audioRef.current) {
      setDuration(Math.floor(audioRef.current.duration));
    }
  }, []);

  // Handle audio ended
  const handleAudioEnded = useCallback(() => {
    setIsPlaying(false);
    setPlaybackTime(0);
  }, []);

  // Auto-stop at max duration
  useEffect(() => {
    if (elapsedTime >= maxDuration && isRecording) {
      stopRecording();
    }
  }, [elapsedTime, maxDuration, isRecording, stopRecording]);

  // Setup audio element for preview
  useEffect(() => {
    let objectUrl: string | null = null;

    if (recordedBlob && !audioRef.current) {
      objectUrl = URL.createObjectURL(recordedBlob);
      const audio = new Audio(objectUrl);
      audio.addEventListener('timeupdate', handleTimeUpdate);
      audio.addEventListener('loadedmetadata', handleLoadedMetadata);
      audio.addEventListener('ended', handleAudioEnded);
      audioRef.current = audio;
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.removeEventListener('timeupdate', handleTimeUpdate);
        audioRef.current.removeEventListener('loadedmetadata', handleLoadedMetadata);
        audioRef.current.removeEventListener('ended', handleAudioEnded);
      }
      // Clean up object URL to prevent memory leaks
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [recordedBlob, handleTimeUpdate, handleLoadedMetadata, handleAudioEnded]);

  // Render error state
  if (state === 'error') {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <div className="text-red-500">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="flex-1">
            <p className="text-red-800 font-medium">Recording Error</p>
            <p className="text-red-600 text-sm mt-1">{error}</p>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="text-red-600 hover:text-red-800 text-sm font-medium"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Render recording states
  if (state === 'recording' || state === 'paused') {
    return (
      <div className={`bg-gray-900 rounded-lg p-4 ${showWarning ? 'ring-2 ring-yellow-500' : ''}`}>
        {/* Warning message */}
        {showWarning && (
          <div className="bg-yellow-500 text-yellow-900 text-xs px-2 py-1 rounded mb-2">
            Almost at time limit ({formatDuration(remainingTime)} remaining)
          </div>
        )}

        {/* Waveform visualization */}
        <WaveformVisualizer
          frequencyData={waveformData}
          isRecording={true}
          className="mb-4"
        />

        {/* Controls row */}
        <div className="flex items-center justify-between mb-3">
          {/* Time display */}
          <div className="text-white font-mono text-sm">
            {formatDuration(elapsedTime)} / {formatDuration(maxDuration)}
          </div>

          {/* Status indicator */}
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${isPaused ? 'bg-yellow-500' : 'bg-red-500 animate-pulse'}`} />
            <span className="text-white text-sm">
              {isPaused ? 'Paused' : 'Recording'}
            </span>
          </div>
        </div>

        {/* Microphone level */}
        <MicrophoneLevel level={audioLevel} size="sm" className="mb-4" />

        {/* Control buttons */}
        <div className="flex items-center space-x-2">
          {/* Pause/Resume button (only show if supported) */}
          {isPauseResumeSupported() && (
            <button
              onClick={isPaused ? resumeRecording : pauseRecording}
              disabled={disabled}
              className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
              aria-label={isPaused ? 'Resume recording' : 'Pause recording'}
            >
              {isPaused ? 'Resume' : 'Pause'}
            </button>
          )}

          {/* Stop button */}
          <button
            onClick={() => stopRecording()}
            disabled={disabled}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
            aria-label="Stop recording"
          >
            Stop
          </button>

          {/* Cancel button */}
          <button
            onClick={handleCancel}
            disabled={disabled}
            className="px-4 py-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-500 text-white rounded-lg transition-colors"
            aria-label="Cancel recording"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  // Render preview state
  if (state === 'preview') {
    return (
      <div className="bg-gray-900 rounded-lg p-4">
        {/* Audio player */}
        <div className="flex items-center space-x-3 mb-3">
          {/* Play/Pause button */}
          <button
            onClick={togglePlayback}
            disabled={disabled}
            className="w-10 h-10 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-full flex items-center justify-center transition-colors"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
              </svg>
            )}
          </button>

          {/* Progress bar */}
          <div className="flex-1 bg-gray-700 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all duration-100"
              style={{ width: duration > 0 ? `${(playbackTime / duration) * 100}%` : '0%' }}
            />
          </div>

          {/* Time display */}
          <div className="text-white text-sm font-mono min-w-[100px] text-right">
            {formatDuration(playbackTime)} / {formatDuration(duration)}
          </div>
        </div>

        {/* File info */}
        <div className="flex items-center justify-between mb-4 text-sm text-gray-400">
          <span>Size: {getFileSizeString(recordedBlob!)}</span>
          <span>Duration: {formatDuration(duration)}</span>
        </div>

        {/* Action buttons */}
        <div className="flex items-center space-x-2">
          {/* Re-record button */}
          <button
            onClick={handleReRecord}
            disabled={disabled}
            className="px-4 py-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-500 text-white rounded-lg transition-colors"
            aria-label="Record again"
          >
            Re-record
          </button>

          {/* Cancel button */}
          <button
            onClick={onCancel}
            disabled={disabled}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
            aria-label="Discard recording"
          >
            Cancel
          </button>

          {/* Send button */}
          <button
            onClick={handleSend}
            disabled={disabled || isUploading}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white rounded-lg transition-colors flex items-center space-x-2"
            aria-label="Send recording"
          >
            {isUploading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Sending...</span>
              </>
            ) : (
              <span>Send</span>
            )}
          </button>
        </div>
      </div>
    );
  }

  // Render idle state (should not be reached in normal flow)
  return null;
};

export default AudioRecorder;