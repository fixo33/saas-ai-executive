import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { AudioUploadProgress } from './audio-upload-progress'

describe('AudioUploadProgress', () => {
  const defaultProps = {
    progress: 0,
    status: 'uploading' as const,
  }

  it('renders upload progress correctly', () => {
    render(<AudioUploadProgress {...defaultProps} progress={45} />)

    expect(screen.getByText('Subida de Audio')).toBeInTheDocument()
    expect(screen.getByText('Subiendo audio... 45%')).toBeInTheDocument()
    expect(screen.getByText('Progreso')).toBeInTheDocument()
    expect(screen.getByText('45% completado')).toBeInTheDocument()
  })

  it('renders processing state correctly', () => {
    render(<AudioUploadProgress {...defaultProps} status="processing" />)

    expect(screen.getByText('Procesando transcripción...')).toBeInTheDocument()
    expect(screen.getByText('Procesando...')).toBeInTheDocument()
  })

  it('renders complete state correctly', () => {
    const onCancel = jest.fn()
    render(
      <AudioUploadProgress
        {...defaultProps}
        status="complete"
        onCancel={onCancel}
      />
    )

    expect(screen.getByText('Subida completa')).toBeInTheDocument()
    expect(screen.getByText('Tu audio ha sido subido y procesado correctamente')).toBeInTheDocument()
    expect(screen.getByText('Continuar')).toBeInTheDocument()
  })

  it('renders error state correctly', () => {
    const onRetry = jest.fn()
    const onCancel = jest.fn()
    const errorMessage = 'Network error occurred'

    render(
      <AudioUploadProgress
        {...defaultProps}
        status="error"
        errorMessage={errorMessage}
        onRetry={onRetry}
        onCancel={onCancel}
      />
    )

    expect(screen.getByText('Error en la subida')).toBeInTheDocument()
    expect(screen.getByText(errorMessage)).toBeInTheDocument()
    expect(screen.getByText('Reintentar')).toBeInTheDocument()
    expect(screen.getByText('Cerrar')).toBeInTheDocument()
  })

  it('calls onCancel when close button is clicked in complete state', () => {
    const onCancel = jest.fn()
    render(
      <AudioUploadProgress
        {...defaultProps}
        status="complete"
        onCancel={onCancel}
      />
    )

    const closeButton = screen.getByRole('button', { name: '' })
    fireEvent.click(closeButton)
    expect(onCancel).toHaveBeenCalled()
  })

  it('calls onRetry when retry button is clicked in error state', () => {
    const onRetry = jest.fn()
    render(
      <AudioUploadProgress
        {...defaultProps}
        status="error"
        onRetry={onRetry}
      />
    )

    const retryButton = screen.getByText('Reintentar')
    fireEvent.click(retryButton)
    expect(onRetry).toHaveBeenCalled()
  })

  it('calls onCancel when cancel button is clicked during upload', () => {
    const onCancel = jest.fn()
    render(
      <AudioUploadProgress
        {...defaultProps}
        progress={30}
        onCancel={onCancel}
      />
    )

    const cancelButton = screen.getByText('Cancelar')
    fireEvent.click(cancelButton)
    expect(onCancel).toHaveBeenCalled()
  })

  it('displays estimated time when provided', () => {
    render(
      <AudioUploadProgress
        {...defaultProps}
        progress={50}
        estimatedTime={45}
      />
    )

    expect(screen.getByText('Tiempo estimado: 45s')).toBeInTheDocument()
  })

  it('formats time correctly for minutes', () => {
    render(
      <AudioUploadProgress
        {...defaultProps}
        progress={50}
        estimatedTime={120}
      />
    )

    expect(screen.getByText('Tiempo estimado: 2m')).toBeInTheDocument()
  })

  it('does not show cancel button in error state without retry', () => {
    const onCancel = jest.fn()
    render(
      <AudioUploadProgress
        {...defaultProps}
        status="error"
        onCancel={onCancel}
      />
    )

    expect(screen.queryByText('Reintentar')).not.toBeInTheDocument()
    expect(screen.getByText('Cerrar')).toBeInTheDocument()
  })
})