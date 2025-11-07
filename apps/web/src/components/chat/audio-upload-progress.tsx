'use client'

import React from 'react'
import { X, AlertCircle, CheckCircle, Loader2, RefreshCw } from 'lucide-react'

interface AudioUploadProgressProps {
  progress: number
  status: 'uploading' | 'processing' | 'complete' | 'error'
  errorMessage?: string
  onRetry?: () => void
  onCancel?: () => void
  estimatedTime?: number
}

export const AudioUploadProgress: React.FC<AudioUploadProgressProps> = ({
  progress,
  status,
  errorMessage,
  onRetry,
  onCancel,
  estimatedTime,
}) => {
  const getStatusText = () => {
    switch (status) {
      case 'uploading':
        return `Subiendo audio... ${progress}%`
      case 'processing':
        return 'Procesando transcripción...'
      case 'complete':
        return 'Subida completa'
      case 'error':
        return 'Error en la subida'
      default:
        return ''
    }
  }

  const getStatusIcon = () => {
    switch (status) {
      case 'uploading':
      case 'processing':
        return <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
      case 'complete':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />
      default:
        return null
    }
  }

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${Math.ceil(seconds)}s`
    return `${Math.ceil(seconds / 60)}m`
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 m-4 max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            {getStatusIcon()}
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Subida de Audio
            </h3>
          </div>
          {(status === 'complete' || (status === 'error' && !onRetry)) && (
            <button
              onClick={onCancel}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Status Text */}
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
          {getStatusText()}
        </p>

        {/* Progress Bar */}
        {(status === 'uploading' || status === 'processing') && (
          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {status === 'uploading' ? 'Progreso' : 'Procesando...'}
              </span>
              {status === 'uploading' && estimatedTime && (
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Tiempo estimado: {formatTime(estimatedTime)}
                </span>
              )}
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-300 ease-out ${
                  status === 'uploading'
                    ? 'bg-blue-500'
                    : 'bg-yellow-500 animate-pulse'
                }`}
                style={{ width: status === 'processing' ? '100%' : `${progress}%` }}
              />
            </div>
            {status === 'uploading' && (
              <div className="flex justify-between items-center mt-1">
                <span className="text-xs text-gray-400">
                  {progress}% completado
                </span>
                {onCancel && (
                  <button
                    onClick={onCancel}
                    className="text-xs text-red-500 hover:text-red-600 transition-colors"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Complete State */}
        {status === 'complete' && (
          <div className="text-center py-4">
            <div className="text-green-600 dark:text-green-400 mb-2">
              Tu audio ha sido subido y procesado correctamente
            </div>
            <button
              onClick={onCancel}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              Continuar
            </button>
          </div>
        )}

        {/* Error State */}
        {status === 'error' && (
          <div className="text-center py-4">
            <div className="text-red-600 dark:text-red-400 mb-2">
              {errorMessage || 'Ocurrió un error al subir el audio'}
            </div>
            <div className="flex gap-3 justify-center">
              {onRetry && (
                <button
                  onClick={onRetry}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Reintentar
                </button>
              )}
              <button
                onClick={onCancel}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default AudioUploadProgress