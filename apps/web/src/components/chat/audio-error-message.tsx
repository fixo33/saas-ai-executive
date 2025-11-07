'use client'

import React from 'react'
import { AlertTriangle, RefreshCw, X, Type } from 'lucide-react'

interface AudioErrorMessageProps {
  errorType: 'upload_failed' | 'transcription_failed' | 'network_error' | 'timeout'
  onRetry: () => void
  onTypeInstead: () => void
  onClose?: () => void
}

export const AudioErrorMessage: React.FC<AudioErrorMessageProps> = ({
  errorType,
  onRetry,
  onTypeInstead,
  onClose,
}) => {
  const getErrorTitle = () => {
    switch (errorType) {
      case 'upload_failed':
        return 'Error al subir audio'
      case 'transcription_failed':
        return 'Error al transcribir audio'
      case 'network_error':
        return 'Error de conexión'
      case 'timeout':
        return 'Tiempo de espera agotado'
      default:
        return 'Error desconocido'
    }
  }

  const getErrorMessage = () => {
    switch (errorType) {
      case 'upload_failed':
        return 'No se pudo subir tu archivo de audio. Por favor, intenta nuevamente o escribe tu mensaje.'
      case 'transcription_failed':
        return 'El audio se subió pero no se pudo transcribir correctamente. Intenta grabar nuevamente o escribe tu mensaje manualmente.'
      case 'network_error':
        return 'Hay problemas con tu conexión a internet. Verifica tu conexión e intenta nuevamente.'
      case 'timeout':
        return 'La subida está tomando demasiado tiempo. Intenta con un archivo más pequeño o escribe tu mensaje.'
      default:
        return 'Ocurrió un error inesperado. Por favor, intenta nuevamente.'
    }
  }

  const getErrorIcon = () => {
    return <AlertTriangle className="w-5 h-5 text-red-500" />
  }

  return (
    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
      <div className="flex items-start gap-3">
        {/* Error Icon */}
        <div className="flex-shrink-0 mt-0.5">
          {getErrorIcon()}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          <h4 className="text-sm font-medium text-red-800 dark:text-red-200 mb-1">
            {getErrorTitle()}
          </h4>

          {/* Message */}
          <p className="text-sm text-red-700 dark:text-red-300 mb-3">
            {getErrorMessage()}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Reintentar
            </button>
            <button
              onClick={onTypeInstead}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-gray-600 text-white text-sm rounded-md hover:bg-gray-700 transition-colors"
            >
              <Type className="w-4 h-4" />
              Escribir manualmente
            </button>
          </div>
        </div>

        {/* Close Button */}
        {onClose && (
          <button
            onClick={onClose}
            className="flex-shrink-0 text-red-400 hover:text-red-600 dark:hover:text-red-300 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  )
}

export default AudioErrorMessage