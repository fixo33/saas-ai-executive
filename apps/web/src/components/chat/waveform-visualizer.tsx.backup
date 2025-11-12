'use client';

import React, { useRef, useEffect } from 'react';
import { useWaveformVisualization } from '@/lib/audio/waveform-visualizer';
import type { WaveformVisualizerProps } from '@/types/audio';

export const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({
  frequencyData,
  isRecording,
  className = ''
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Use the waveform visualization hook
  useWaveformVisualization(canvasRef, frequencyData, isRecording);

  return (
    <div className={`relative w-full h-20 bg-gray-900 rounded-lg overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{ width: '100%', height: '100%' }}
      />

      {/* Add subtle gradient overlay for better visibility */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-gray-900/20 to-transparent" />

      {/* Recording indicator */}
      {isRecording && (
        <div className="absolute top-2 right-2 flex items-center space-x-2">
          <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
          <span className="text-xs text-red-400 font-medium">Recording</span>
        </div>
      )}

      {/* Idle state text */}
      {!isRecording && frequencyData.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs text-gray-500">Waiting for audio...</span>
        </div>
      )}
    </div>
  );
};

export default WaveformVisualizer;