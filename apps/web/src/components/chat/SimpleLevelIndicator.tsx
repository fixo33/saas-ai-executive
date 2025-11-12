'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface SimpleLevelIndicatorProps {
  audioLevel: number; // 0-100
  className?: string;
}

export const SimpleLevelIndicator: React.FC<SimpleLevelIndicatorProps> = ({
  audioLevel,
  className
}) => {
  const bars = 10;
  const filledBars = Math.ceil((audioLevel / 100) * bars);

  return (
    <div className={cn('flex items-center justify-center gap-3', className)}>
      {/* Audio level bars */}
      <div className="flex items-end gap-1.5" role="meter" aria-label={`Audio level: ${audioLevel}%`} aria-valuenow={audioLevel} aria-valuemin={0} aria-valuemax={100}>
        {Array.from({ length: bars }).map((_, i) => {
          const isActive = i < filledBars;
          const height = 16 + (i * 3); // Staggered heights: 16px to 43px

          return (
            <div
              key={i}
              className={cn(
                'w-2 rounded-full transition-all duration-150 ease-out',
                isActive
                  ? i < 3
                    ? 'bg-green-500'
                    : i < 7
                    ? 'bg-yellow-500'
                    : 'bg-red-500'
                  : 'bg-gray-300 dark:bg-gray-700'
              )}
              style={{
                height: `${height}px`,
              }}
            />
          );
        })}
      </div>

      {/* Level percentage - subtle and non-distracting */}
      <span className="text-xs font-mono text-muted-foreground tabular-nums w-10">
        {audioLevel}%
      </span>
    </div>
  );
};

export default SimpleLevelIndicator;
