import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { AudioErrorMessage } from './audio-error-message'

describe('AudioErrorMessage', () => {
  const defaultProps = {
    errorType: 'upload_failed' as const,
    onRetry: jest.fn(),
    onTypeInstead: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders upload failed error correctly', () => {
    render(<AudioErrorMessage {...defaultProps} />)

    expect(screen.getByText('Error al subir audio')).toBeInTheDocument()
    expect(screen.getByText(/No se pudo subir tu archivo de audio/)).toBeInTheDocument()
    expect(screen.getByText('Reintentar')).toBeInTheDocument()
    expect(screen.getByText('Escribir manualmente')).toBeInTheDocument()
  })

  it('renders transcription failed error correctly', () => {
    render(<AudioErrorMessage {...defaultProps} errorType="transcription_failed" />)

    expect(screen.getByText('Error al transcribir audio')).toBeInTheDocument()
    expect(screen.getByText(/El audio se subió pero no se pudo transcribir correctamente/)).toBeInTheDocument()
  })

  it('renders network error correctly', () => {
    render(<AudioErrorMessage {...defaultProps} errorType="network_error" />)

    expect(screen.getByText('Error de conexión')).toBeInTheDocument()
    expect(screen.getByText(/Hay problemas con tu conexión a internet/)).toBeInTheDocument()
  })

  it('renders timeout error correctly', () => {
    render(<AudioErrorMessage {...defaultProps} errorType="timeout" />)

    expect(screen.getByText('Tiempo de espera agotado')).toBeInTheDocument()
    expect(screen.getByText(/La subida está tomando demasiado tiempo/)).toBeInTheDocument()
  })

  it('calls onRetry when retry button is clicked', () => {
    const onRetry = jest.fn()
    render(<AudioErrorMessage {...defaultProps} onRetry={onRetry} />)

    const retryButton = screen.getByText('Reintentar')
    fireEvent.click(retryButton)
    expect(onRetry).toHaveBeenCalled()
  })

  it('calls onTypeInstead when type button is clicked', () => {
    const onTypeInstead = jest.fn()
    render(<AudioErrorMessage {...defaultProps} onTypeInstead={onTypeInstead} />)

    const typeButton = screen.getByText('Escribir manualmente')
    fireEvent.click(typeButton)
    expect(onTypeInstead).toHaveBeenCalled()
  })

  it('calls onClose when close button is provided and clicked', () => {
    const onClose = jest.fn()
    render(<AudioErrorMessage {...defaultProps} onClose={onClose} />)

    const closeButton = screen.getByRole('button', { name: '' })
    fireEvent.click(closeButton)
    expect(onClose).toHaveBeenCalled()
  })

  it('does not show close button when onClose is not provided', () => {
    const { container } = render(<AudioErrorMessage {...defaultProps} />)

    const closeButton = container.querySelector('[aria-label="Close"]')
    expect(closeButton).not.toBeInTheDocument()
  })

  it('shows correct error icons', () => {
    const { container } = render(<AudioErrorMessage {...defaultProps} />)

    const icon = container.querySelector('svg')
    expect(icon).toBeInTheDocument()
    expect(icon).toHaveClass('text-red-500')
  })

  it('has proper accessibility attributes', () => {
    render(<AudioErrorMessage {...defaultProps} />)

    // Check that buttons have proper text content for accessibility
    const retryButton = screen.getByRole('button', { name: /reintentar/i })
    const typeButton = screen.getByRole('button', { name: /escribir manualmente/i })

    expect(retryButton).toBeInTheDocument()
    expect(typeButton).toBeInTheDocument()
  })

  it('handles unknown error type gracefully', () => {
    render(<AudioErrorMessage {...defaultProps} errorType="unknown" as any} />)

    expect(screen.getByText('Error desconocido')).toBeInTheDocument()
    expect(screen.getByText(/Ocurrió un error inesperado/)).toBeInTheDocument()
  })

  it('applies correct styling classes', () => {
    const { container } = render(<AudioErrorMessage {...defaultProps} />)

    const wrapper = container.firstChild
    expect(wrapper).toHaveClass('bg-red-50', 'dark:bg-red-900/20', 'border', 'border-red-200', 'dark:border-red-800')
  })

  it('renders icons in buttons correctly', () => {
    render(<AudioErrorMessage {...defaultProps} />)

    const retryButton = screen.getByText('Reintentar')
    const typeButton = screen.getByText('Escribir manualmente')

    expect(retryButton.querySelector('svg')).toBeInTheDocument()
    expect(typeButton.querySelector('svg')).toBeInTheDocument()
  })
})