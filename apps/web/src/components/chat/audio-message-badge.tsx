'use client'

import React from 'react'
import { Mic, AlertTriangle, Play, Info } from 'lucide-react'

interface AudioMessageBadgeProps {
  confidence: number
  hasAudio: boolean
  onPlayAudio?: () => void
  size?: 'sm' | 'md'
  className?: string
}

export const AudioMessageBadge: React.FC<AudioMessageBadgeProps> = ({
  confidence,
  hasAudio,
  onPlayAudio,
  size = 'md',
  className = '',
}) => {
  const getConfidenceColor = () => {
    if (confidence >= 0.9) return 'text-green-500'
    if (confidence >= 0.8) return 'text-green-400'
    if (confidence >= 0.7) return 'text-yellow-500'
    if (confidence >= 0.5) return 'text-orange-500'
    return 'text-red-500'
  }

  const getConfidenceIcon = () => {
    if (confidence >= 0.8) return null
    return <AlertTriangle className="w-3 h-3" />
  }

  const getConfidenceLabel = () => {
    if (confidence >= 0.9) return 'Excelente'
    if (confidence >= 0.8) return 'Buena'
    if (confidence >= 0.7) return 'Aceptable'
    if (confidence >= 0.5) return 'Regular'
    return 'Débil'
  }

  const sizeClasses = {
    sm: {
      badge: 'text-xs px-2 py-1',
      icon: 'w-3 h-3',
      text: 'text-xs',
    },
    md: {
      badge: 'text-sm px-3 py-1.5',
      icon: 'w-4 h-4',
      text: 'text-sm',
    },
  }

  const currentSize = sizeClasses[size]

  const getTooltipText = () => {
    const confidencePercent = Math.round(confidence * 100)
    return `Transcrito desde audio (confianza: ${confidencePercent}% - ${getConfidenceLabel()})`
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Audio Badge */}
      <div className="group relative inline-flex items-center gap-1.5 bg-gray-100 dark:bg-gray-700 rounded-full">
        {/* Microphone Icon */}
        <div className="flex items-center">
          {hasAudio && onPlayAudio ? (
            <button
              onClick={onPlayAudio}
              className={`p-1.5 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full transition-colors ${currentSize.badge}`}
              title="Reproducir audio original"
            >
              <Play className={`text-blue-500 ${currentSize.icon}`} />
            </button>
          ) : (
            <div className={`p-1.5 ${currentSize.badge}`}>
              <Mic className={`text-blue-500 ${currentSize.icon}`} />
            </div>
          )}
        </div>

        {/* Transcription Label */}
        <span className={`${currentSize.text} text-gray-600 dark:text-gray-300 font-medium`}>
          Transcripción
        </span>

        {/* Confidence Indicator (if low) */}
        {confidence < 0.8 && (
          <div className="flex items-center gap-1">
            <div className={`${getConfidenceColor()}`}>
              {getConfidenceIcon()}
            </div>
          </div>
        )}

        {/* Tooltip */}
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 dark:bg-gray-700 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
          <div className="flex items-center gap-2">
            <Info className="w-3 h-3" />
            <span>{getTooltipText()}</span>
          </div>
          {/* Arrow */}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-1">
            <div className="border-4 border-transparent border-t-gray-900 dark:border-t-gray-700" />
          </div>
        </div>
      </div>

      {/* Confidence Warning (only if < 80%) */}
      {confidence < 0.8 && (
        <div className={`flex items-center gap-1 ${currentSize.text} ${getConfidenceColor()}`}>
          <AlertTriangle className={currentSize.icon} />
          <span className="hidden sm:inline">
            {confidence < 0.5 ? 'Muy baja' : 'Baja'} confianza
          </span>
        </div>
      )}
    </div>
  )
}

export default AudioMessageBadge