'use client';

import React from 'react';
import type { MicrophoneLevelProps } from '@/types/audio';

/**
 * Get microphone level color based on amplitude
 */
function getMicrophoneLevelColor(level: number): string {
  if (level === 0) return 'bg-gray-400'; // No signal
  if (level < 40) return 'bg-green-500'; // Good
  if (level < 70) return 'bg-yellow-500'; // OK
  return 'bg-red-500'; // Poor or too loud
}

/**
 * Get microphone level text based on amplitude
 */
function getMicrophoneLevelText(level: number): string {
  if (level === 0) return 'No signal';
  if (level < 40) return 'Good';
  if (level < 70) return 'OK';
  return 'Poor';
}

export const MicrophoneLevel: React.FC<MicrophoneLevelProps> = ({
  level,
  size = 'md'
}) => {
  const sizeClasses = {
    sm: {
      container: 'w-16 h-2',
      bar: 'h-2',
      text: 'text-xs'
    },
    md: {
      container: 'w-24 h-3',
      bar: 'h-3',
      text: 'text-sm'
    },
    lg: {
      container: 'w-32 h-4',
      bar: 'h-4',
      text: 'text-base'
    }
  };

  const currentSize = sizeClasses[size];
  const color = getMicrophoneLevelColor(level);
  const text = getMicrophoneLevelText(level);

  return (
    <div className="flex items-center space-x-2">
      {/* Visual indicator */}
      <div className={`relative ${currentSize.container} bg-gray-700 rounded-full overflow-hidden`}>
        <div
          className={`absolute left-0 top-0 h-full transition-all duration-100 ease-out ${color} rounded-full`}
          style={{ width: `${level}%` }}
        />

        {/* Add subtle gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/10" />
      </div>

      {/* Text label */}
      <span className={`${currentSize.text} text-gray-400 min-w-[60px]`}>
        {text}
      </span>
    </div>
  );
};

export default MicrophoneLevel;