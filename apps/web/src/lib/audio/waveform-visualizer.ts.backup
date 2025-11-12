import { useEffect, useRef } from 'react';
import type { WaveformVisualizerProps } from '@/types/audio';

/**
 * Draw waveform on canvas element
 */
export function drawWaveform(
  canvasRef: React.RefObject<HTMLCanvasElement>,
  frequencyData: Uint8Array,
  isRecording: boolean = false
): void {
  const canvas = canvasRef.current;
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;

  // Clear canvas
  ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
  ctx.fillRect(0, 0, width, height);

  if (!isRecording || frequencyData.length === 0) {
    // Draw idle state - simple line in the middle
    ctx.strokeStyle = 'rgba(156, 163, 175, 0.5)'; // gray-400
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    return;
  }

  const barWidth = width / frequencyData.length;
  const centerY = height / 2;

  frequencyData.forEach((value, index) => {
    const barHeight = (value / 255) * (height / 2);
    const x = index * barWidth;

    // Create gradient based on intensity
    const intensity = value / 255;
    let color;

    if (intensity < 0.3) {
      // Green for low intensity
      color = `rgba(34, 197, 94, ${0.6 + intensity})`; // green-500
    } else if (intensity < 0.7) {
      // Yellow for medium intensity
      color = `rgba(234, 179, 8, ${0.6 + intensity})`; // yellow-500
    } else {
      // Red for high intensity
      color = `rgba(239, 68, 68, ${0.6 + intensity})`; // red-500
    }

    // Draw bar above center line
    ctx.fillStyle = color;
    ctx.fillRect(x, centerY - barHeight, barWidth - 1, barHeight);

    // Draw bar below center line (mirror effect)
    ctx.fillRect(x, centerY, barWidth - 1, barHeight);
  });
}

/**
 * Draw recording indicator (pulsing red dot)
 */
export function drawRecordingIndicator(
  canvasRef: React.RefObject<HTMLCanvasElement>,
  isRecording: boolean,
  isPaused: boolean = false
): void {
  const canvas = canvasRef.current;
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  const baseRadius = 8;
  const maxRadius = 12;

  // Clear previous indicator area
  ctx.clearRect(centerX - maxRadius - 5, centerY - maxRadius - 5, (maxRadius + 5) * 2, (maxRadius + 5) * 2);

  if (!isRecording) return;

  const time = Date.now() / 1000;
  let radius = baseRadius;
  let opacity = 1;

  if (!isPaused) {
    // Pulsing effect when recording
    const pulse = Math.sin(time * 4); // 4 pulses per second
    radius = baseRadius + (pulse + 1) * (maxRadius - baseRadius) / 2;
    opacity = 0.7 + (pulse + 1) * 0.15;
  } else {
    // Steady appearance when paused
    opacity = 0.6;
  }

  // Draw outer glow
  const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius + 5);
  if (isPaused) {
    gradient.addColorStop(0, `rgba(250, 204, 21, ${opacity})`); // yellow-400
    gradient.addColorStop(1, 'rgba(250, 204, 21, 0)');
  } else {
    gradient.addColorStop(0, `rgba(239, 68, 68, ${opacity})`); // red-500
    gradient.addColorStop(1, 'rgba(239, 68, 68, 0)');
  }

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius + 5, 0, Math.PI * 2);
  ctx.fill();

  // Draw inner circle
  ctx.fillStyle = isPaused ? 'rgb(250, 204, 21)' : 'rgb(239, 68, 68)';
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Hook for managing waveform visualization
 */
export function useWaveformVisualization(
  canvasRef: React.RefObject<HTMLCanvasElement>,
  frequencyData: Uint8Array,
  isRecording: boolean
) {
  const animationFrameRef = useRef<number>();

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;

    // Set canvas resolution for high DPI displays
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
    }

    // Animation loop
    const animate = () => {
      drawWaveform(canvasRef, frequencyData, isRecording);
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    if (isRecording && frequencyData.length > 0) {
      animate();
    } else {
      drawWaveform(canvasRef, new Uint8Array(128), false);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [frequencyData, isRecording, canvasRef]);
}

/**
 * Hook for managing recording indicator
 */
export function useRecordingIndicator(
  canvasRef: React.RefObject<HTMLCanvasElement>,
  isRecording: boolean,
  isPaused: boolean
) {
  const animationFrameRef = useRef<number>();

  useEffect(() => {
    if (!canvasRef.current) return;

    // Animation loop for pulsing effect
    const animate = () => {
      drawRecordingIndicator(canvasRef, isRecording, isPaused);
      if (isRecording && !isPaused) {
        animationFrameRef.current = requestAnimationFrame(animate);
      }
    };

    if (isRecording) {
      animate();
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isRecording, isPaused, canvasRef]);
}

/**
 * Get microphone level color based on amplitude
 */
export function getMicrophoneLevelColor(level: number): string {
  if (level === 0) return 'bg-gray-400'; // No signal
  if (level < 40) return 'bg-green-500'; // Good
  if (level < 70) return 'bg-yellow-500'; // OK
  return 'bg-red-500'; // Poor or too loud
}

/**
 * Get microphone level text based on amplitude
 */
export function getMicrophoneLevelText(level: number): string {
  if (level === 0) return 'No signal';
  if (level < 40) return 'Good';
  if (level < 70) return 'OK';
  return 'Poor';
}

/**
 * Calculate average audio level from frequency data
 */
export function calculateAudioLevel(frequencyData: Uint8Array): number {
  if (frequencyData.length === 0) return 0;

  const sum = frequencyData.reduce((acc, value) => acc + value, 0);
  const average = sum / frequencyData.length;

  // Normalize to 0-100 scale
  return Math.min(100, Math.round((average / 255) * 100 * 2));
}