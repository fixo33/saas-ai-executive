'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Check, X, Pause, Play, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { formatDuration } from '@/lib/audio/audio-compression';

interface InlineAudioRecorderProps {
  onComplete: (audioBlob: Blob) => void;
  onCancel: () => void;
  disabled?: boolean;
  className?: string;
}

interface PermissionState {
  status: 'unknown' | 'checking' | 'granted' | 'denied' | 'prompt' | 'error';
  errorMessage?: string;
  requiresHttps?: boolean;
  isFirefox?: boolean;
}

const MAX_DURATION = 300; // 5 minutes

const InlineAudioRecorderComponent: React.FC<InlineAudioRecorderProps> = ({
  onComplete,
  onCancel,
  disabled = false,
  className
}) => {
  // 🔍 DEBUG: Log component lifecycle
  useEffect(() => {
    console.log('🟢 InlineAudioRecorder MOUNTED');
    return () => {
      console.log('🔴 InlineAudioRecorder UNMOUNTED - THIS SHOULD NOT HAPPEN DURING RECORDING!');
    };
  }, []);

  // 🔍 DEBUG: Log every re-render
  useEffect(() => {
    console.log('🔄 InlineAudioRecorder RENDER');
  });

  const {
    isRecording,
    isPaused,
    elapsedTime,
    error: recorderError,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    cancelRecording,
  } = useAudioRecorder();

  // 🔍 DEBUG: Log recording state changes
  useEffect(() => {
    console.log('📊 Recording State:', { isRecording, isPaused, elapsedTime });
  }, [isRecording, isPaused, elapsedTime]);

  const [permissionState, setPermissionState] = useState<PermissionState>({
    status: 'checking',
  });
  const [showPermissionHelp, setShowPermissionHelp] = useState(false);

  // Detect browser and security context
  const isFirefox = typeof navigator !== 'undefined' && navigator.userAgent.includes('Firefox');
  const isSecureContext = typeof window !== 'undefined' && window.isSecureContext;

  // Get Firefox-specific error messages
  const getFirefoxErrorMessage = useCallback((error: Error): string => {
    if (isFirefox) {
      switch (error.name) {
        case 'NotAllowedError':
          return 'Firefox requires microphone permission. Click the microphone icon in your address bar to allow access.';
        case 'NotFoundError':
          return 'No microphone found. Please connect a microphone and try again.';
        case 'NotReadableError':
          return 'Microphone is being used by another application. Please close other applications and try again.';
        case 'AbortError':
          return 'Microphone access was aborted. Please try again.';
        case 'NotSupportedError':
          return 'Your browser does not support audio recording.';
        case 'SecurityError':
          return 'Firefox requires HTTPS for microphone access. Please use a secure connection.';
        default:
          return `Firefox microphone error: ${error.message}`;
      }
    }

    // Generic error messages for other browsers
    switch (error.name) {
      case 'NotAllowedError':
        return 'Microphone permission denied. Please allow microphone access.';
      case 'NotFoundError':
        return 'No microphone found. Please connect a microphone.';
      case 'NotReadableError':
        return 'Microphone is already in use by another application.';
      default:
        return error.message || 'Failed to access microphone';
    }
  }, [isFirefox]);

  // Request microphone permission and start recording
  const handleStartRecording = useCallback(async () => {
    try {
      setPermissionState({ status: 'checking' });
      await startRecording();
      setPermissionState({ status: 'granted' });
      setShowPermissionHelp(false);
    } catch (error) {
      const errorMessage = getFirefoxErrorMessage(error as Error);
      setPermissionState({
        status: (error as Error).name === 'NotAllowedError' ? 'denied' : 'error',
        errorMessage,
        isFirefox,
      });
      setShowPermissionHelp(true);
    }
  }, [startRecording, isFirefox, getFirefoxErrorMessage]);

  // Check microphone permission status
  const checkPermissionStatus = useCallback(async () => {
    try {
      // Check if running on HTTPS (required for Firefox)
      if (isFirefox && !isSecureContext) {
        setPermissionState({
          status: 'error',
          errorMessage: 'Firefox requires HTTPS for microphone access',
          requiresHttps: true,
          isFirefox: true,
        });
        return;
      }

      // Check if getUserMedia is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setPermissionState({
          status: 'error',
          errorMessage: 'Your browser does not support audio recording',
        });
        return;
      }

      // Try to query permission status (may not be supported in all browsers)
      try {
        const permission = await navigator.permissions.query({ name: 'microphone' as PermissionName });

        if (permission.state === 'granted') {
          setPermissionState({ status: 'granted' });
          // Auto-start recording if permission is already granted
          void handleStartRecording();
        } else if (permission.state === 'denied') {
          setPermissionState({
            status: 'denied',
            errorMessage: isFirefox
              ? 'Microphone access denied. Click the microphone icon in your Firefox address bar to allow access.'
              : 'Microphone access denied. Please allow microphone access in your browser settings.',
            isFirefox,
          });
          setShowPermissionHelp(true);
        } else {
          // Permission state is 'prompt' - request permission
          setPermissionState({ status: 'prompt' });
          setShowPermissionHelp(true);
        }

        // Listen for permission changes
        permission.addEventListener('change', () => {
          if (permission.state === 'granted') {
            setPermissionState({ status: 'granted' });
            void handleStartRecording();
          } else if (permission.state === 'denied') {
            setPermissionState({
              status: 'denied',
              errorMessage: 'Microphone access denied',
              isFirefox,
            });
          }
        });
      } catch {
        // Permission API not supported (e.g., Firefox), request directly
        setPermissionState({ status: 'prompt', isFirefox });
        setShowPermissionHelp(isFirefox);

        // If not Firefox, attempt to start recording directly
        if (!isFirefox) {
          void handleStartRecording();
        }
      }
    } catch {
      // Error checking permission, continue without pre-check
      setPermissionState({
        status: 'prompt',
        isFirefox,
      });
    }
  }, [isFirefox, isSecureContext, handleStartRecording]);

  // Handle stop recording and complete
  const handleStopRecording = useCallback(async () => {
    try {
      const audioBlob = await stopRecording();
      onComplete(audioBlob);
    } catch (error) {
      console.error('Error stopping recording:', error);
    }
  }, [stopRecording, onComplete]);

  // Handle cancel
  const handleCancel = useCallback(() => {
    cancelRecording();
    onCancel();
  }, [cancelRecording, onCancel]);

  // Handle pause/resume
  const handleTogglePause = useCallback(() => {
    if (isPaused) {
      resumeRecording();
    } else {
      pauseRecording();
    }
  }, [isPaused, pauseRecording, resumeRecording]);

  // Calculate countdown warning (last 30 seconds)
  const showCountdown = elapsedTime > MAX_DURATION - 30;
  const remainingTime = MAX_DURATION - elapsedTime;

  // Check permissions on mount
  useEffect(() => {
    checkPermissionStatus();
  }, [checkPermissionStatus]);

  // Show error from recorder
  useEffect(() => {
    if (recorderError) {
      setPermissionState({
        status: 'error',
        errorMessage: recorderError,
      });
      setShowPermissionHelp(true);
    }
  }, [recorderError]);

  return (
    <div
      className={cn(
        'relative bg-card-glassmorphism backdrop-blur-glassmorphism border border-border-glassmorphism rounded-xl shadow-lg p-4 transition-all duration-300',
        className
      )}
    >
      {/* Permission Help UI */}
      {showPermissionHelp && (permissionState.status === 'prompt' || permissionState.status === 'denied' || permissionState.status === 'error') && (
        <div className="space-y-4">
          {/* Error/Warning Banner */}
          <div className={cn(
            'p-4 rounded-lg border',
            permissionState.status === 'error' || permissionState.status === 'denied'
              ? 'bg-destructive/10 border-destructive/20'
              : 'bg-orange-50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-800'
          )}>
            <div className="flex items-start gap-3">
              <AlertCircle className={cn(
                'h-5 w-5 flex-shrink-0 mt-0.5',
                permissionState.status === 'error' || permissionState.status === 'denied'
                  ? 'text-destructive'
                  : 'text-orange-600 dark:text-orange-400'
              )} />
              <div className="flex-1 space-y-2">
                <h3 className={cn(
                  'font-semibold text-sm',
                  permissionState.status === 'error' || permissionState.status === 'denied'
                    ? 'text-destructive'
                    : 'text-orange-800 dark:text-orange-200'
                )}>
                  {permissionState.isFirefox ? 'Firefox Microphone Access Required' : 'Microphone Access Required'}
                </h3>
                <p className={cn(
                  'text-sm',
                  permissionState.status === 'error' || permissionState.status === 'denied'
                    ? 'text-destructive/90'
                    : 'text-orange-700 dark:text-orange-300'
                )}>
                  {permissionState.errorMessage}
                </p>

                {/* Firefox-specific instructions */}
                {permissionState.isFirefox && permissionState.status === 'denied' && (
                  <ol className="text-sm text-orange-700 dark:text-orange-300 space-y-1 mt-2 list-decimal list-inside">
                    <li>Look for the microphone icon in your Firefox address bar</li>
                    <li>Click on it and select &quot;Allow&quot; for this site</li>
                    <li>Click &quot;Retry&quot; below to start recording</li>
                    {permissionState.requiresHttps && <li className="font-semibold">Make sure you&apos;re visiting this site via HTTPS</li>}
                  </ol>
                )}

                {/* HTTPS requirement warning */}
                {permissionState.requiresHttps && (
                  <p className="text-sm font-semibold text-orange-800 dark:text-orange-200 mt-2">
                    ⚠️ This site must be accessed via HTTPS to use the microphone in Firefox.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {permissionState.status !== 'error' && (
              <Button
                onClick={handleStartRecording}
                disabled={disabled || permissionState.requiresHttps}
                className="flex-1"
              >
                {permissionState.status === 'denied' ? 'Retry' : 'Allow Microphone'}
              </Button>
            )}
            <Button
              onClick={handleCancel}
              variant="outline"
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Recording Interface */}
      {permissionState.status === 'granted' && (isRecording || isPaused) && (
        <div className="space-y-6">
          {/* Recording Status - Centered with Pulsing Dot */}
          <div className="flex flex-col items-center justify-center space-y-3 py-8">
            {/* Large Pulsing Dot */}
            <div className="relative flex items-center justify-center">
              <div className={cn(
                'w-16 h-16 rounded-full flex items-center justify-center',
                isPaused ? 'bg-yellow-500' : 'bg-red-500'
              )}>
                {/* Pulsing ring animation (CSS only, no React re-renders) */}
                {!isPaused && (
                  <style jsx>{`
                    @keyframes pulse-ring {
                      0% {
                        transform: scale(1);
                        opacity: 1;
                      }
                      100% {
                        transform: scale(1.5);
                        opacity: 0;
                      }
                    }
                  `}</style>
                )}
                <div className={cn(
                  'absolute inset-0 rounded-full',
                  !isPaused && 'animate-ping bg-red-500 opacity-75'
                )} />
              </div>
            </div>

            {/* Status Text */}
            <span className="text-lg font-medium">
              {isPaused ? 'Paused' : 'Recording...'}
            </span>

            {/* Timer */}
            <div className="flex items-center gap-2">
              <span className={cn(
                'text-2xl font-mono font-semibold',
                showCountdown && 'text-destructive'
              )}>
                {formatDuration(elapsedTime)}
              </span>
              <span className="text-sm text-muted-foreground">
                / {formatDuration(MAX_DURATION)}
              </span>
            </div>

            {/* Countdown Warning */}
            {showCountdown && (
              <div className="bg-destructive/90 backdrop-blur-sm px-3 py-1.5 rounded-full">
                <span className="text-xs text-destructive-foreground font-bold">
                  {formatDuration(remainingTime)} remaining
                </span>
              </div>
            )}
          </div>

          {/* Control Buttons */}
          <div className="flex items-center justify-center gap-3">
            {/* Cancel Button */}
            <Button
              onClick={handleCancel}
              variant="outline"
              size="lg"
              className="h-12 w-12 rounded-full"
              aria-label="Cancel recording"
            >
              <X className="h-5 w-5" />
            </Button>

            {/* Pause/Resume Button (if supported) */}
            {'pause' in MediaRecorder.prototype && (
              <Button
                onClick={handleTogglePause}
                variant="outline"
                size="lg"
                className="h-12 w-12 rounded-full"
                aria-label={isPaused ? 'Resume recording' : 'Pause recording'}
              >
                {isPaused ? (
                  <Play className="h-5 w-5" />
                ) : (
                  <Pause className="h-5 w-5" />
                )}
              </Button>
            )}

            {/* Stop and Complete Button */}
            <Button
              onClick={handleStopRecording}
              disabled={disabled}
              size="lg"
              className="h-16 w-16 rounded-full bg-primary hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all"
              aria-label="Stop recording and send"
            >
              <Check className="h-8 w-8" />
            </Button>
          </div>

          {/* Helper Text */}
          <p className="text-xs text-center text-muted-foreground">
            Click the checkmark to finish and send your audio message
          </p>
        </div>
      )}

      {/* Loading State */}
      {permissionState.status === 'checking' && !showPermissionHelp && (
        <div className="flex items-center justify-center py-8">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground">Checking microphone permissions...</p>
          </div>
        </div>
      )}
    </div>
  );
};

// Memoize to prevent unnecessary re-renders when parent updates
export const InlineAudioRecorder = React.memo(InlineAudioRecorderComponent);

export default InlineAudioRecorder;
