import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { AudioMessageBadge } from './audio-message-badge'

describe('AudioMessageBadge', () => {
  const defaultProps = {
    confidence: 0.85,
    hasAudio: true,
  }

  it('renders audio badge with high confidence', () => {
    render(<AudioMessageBadge {...defaultProps} />)

    expect(screen.getByText('Transcripción')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir audio original' })).toBeInTheDocument()
    expect(screen.queryByText(/confianza/)).not.toBeInTheDocument()
  })

  it('renders without play button when no audio available', () => {
    render(<AudioMessageBadge {...defaultProps} hasAudio={false} />)

    expect(screen.getByText('Transcripción')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows confidence warning for low confidence (< 80%)', () => {
    render(<AudioMessageBadge {...defaultProps} confidence={0.6} />)

    expect(screen.getByText('Transcripción')).toBeInTheDocument()
    expect(screen.getByText('Baja confianza')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir audio original' })).toBeInTheDocument()
  })

  it('shows very low confidence warning for very low confidence (< 50%)', () => {
    render(<AudioMessageBadge {...defaultProps} confidence={0.4} />)

    expect(screen.getByText('Transcripción')).toBeInTheDocument()
    expect(screen.getByText('Muy baja confianza')).toBeInTheDocument()
  })

  it('calls onPlayAudio when play button is clicked', () => {
    const onPlayAudio = jest.fn()
    render(<AudioMessageBadge {...defaultProps} onPlayAudio={onPlayAudio} />)

    const playButton = screen.getByRole('button', { name: 'Reproducir audio original' })
    fireEvent.click(playButton)
    expect(onPlayAudio).toHaveBeenCalled()
  })

  it('shows correct tooltip text on hover', () => {
    render(<AudioMessageBadge {...defaultProps} confidence={0.85} />)

    const badge = screen.getByText('Transcripción').parentElement?.parentElement
    expect(badge).toBeInTheDocument()

    // Hover to show tooltip
    fireEvent.mouseEnter(badge!)

    // The tooltip should contain the confidence percentage
    expect(screen.getByText(/confianza: 85% - Buena/)).toBeInTheDocument()
  })

  it('renders in small size correctly', () => {
    render(<AudioMessageBadge {...defaultProps} size="sm" />)

    const badge = screen.getByText('Transcripción').parentElement
    expect(badge).toHaveClass('text-xs')
  })

  it('renders in medium size by default', () => {
    render(<AudioMessageBadge {...defaultProps} />)

    const badge = screen.getByText('Transcripción').parentElement
    expect(badge).toHaveClass('text-sm')
  })

  it('applies custom className', () => {
    render(<AudioMessageBadge {...defaultProps} className="custom-class" />)

    const container = screen.getByText('Transcripción').parentElement?.parentElement
    expect(container).toHaveClass('custom-class')
  })

  it('shows correct confidence levels', () => {
    const confidenceLevels = [
      { confidence: 0.95, expectedLabel: 'Excelente' },
      { confidence: 0.85, expectedLabel: 'Buena' },
      { confidence: 0.75, expectedLabel: 'Aceptable' },
      { confidence: 0.55, expectedLabel: 'Regular' },
      { confidence: 0.45, expectedLabel: 'Débil' },
    ]

    confidenceLevels.forEach(({ confidence, expectedLabel }) => {
      const { unmount } = render(
        <AudioMessageBadge {...defaultProps} confidence={confidence} />
      )

      const badge = screen.getByText('Transcripción').parentElement?.parentElement
      expect(badge).toBeInTheDocument()

      // Hover to show tooltip
      fireEvent.mouseEnter(badge!)

      const expectedPercent = Math.round(confidence * 100)
      expect(screen.getByText(new RegExp(`confianza: ${expectedPercent}% - ${expectedLabel}`))).toBeInTheDocument()

      unmount()
    })
  })

  it('shows warning icon only for confidence < 80%', () => {
    const { rerender } = render(<AudioMessageBadge {...defaultProps} confidence={0.85} />)
    expect(screen.queryByTestId('warning-icon')).not.toBeInTheDocument()

    rerender(<AudioMessageBadge {...defaultProps} confidence={0.75} />)
    expect(screen.getByTestId('warning-icon')).toBeInTheDocument()
  })
})