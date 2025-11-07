import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { AudioPlayback } from './audio-playback'

// Mock HTMLAudioElement
Object.defineProperty(window, 'HTMLAudioElement', {
  writable: true,
  value: jest.fn().mockImplementation(() => ({
    play: jest.fn(),
    pause: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    load: jest.fn(),
    paused: true,
    currentTime: 0,
    duration: 0,
    volume: 1,
  })),
})

describe('AudioPlayback', () => {
  const defaultProps = {
    audioUrl: 'https://example.com/audio.mp3',
    transcription: 'This is a test transcription',
    confidence: 0.85,
    onClose: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders audio playback modal correctly', () => {
    render(<AudioPlayback {...defaultProps} />)

    expect(screen.getByText('Reproducción de Audio')).toBeInTheDocument()
    expect(screen.getByText('Transcripción:')).toBeInTheDocument()
    expect(screen.getByText('This is a test transcription')).toBeInTheDocument()
    expect(screen.getByText('Confianza de transcripción:')).toBeInTheDocument()
    expect(screen.getByText('85% (Buena)')).toBeInTheDocument()
  })

  it('displays correct confidence level and color', () => {
    render(<AudioPlayback {...defaultProps} confidence={0.6} />)

    expect(screen.getByText('60% (Regular)')).toBeInTheDocument()
    const confidenceElement = screen.getByText('60% (Regular)')
    expect(confidenceElement).toHaveClass('text-yellow-600')
  })

  it('displays duration when provided', () => {
    render(<AudioPlayback {...defaultProps} duration={15.5} />)

    expect(screen.getByText('Duración: 15.5s')).toBeInTheDocument()
  })

  it('shows download button when allowed', () => {
    render(<AudioPlayback {...defaultProps} allowDownload={true} />)

    expect(screen.getByText('Descargar')).toBeInTheDocument()
  })

  it('hides download button when not allowed', () => {
    render(<AudioPlayback {...defaultProps} allowDownload={false} />)

    expect(screen.queryByText('Descargar')).not.toBeInTheDocument()
  })

  it('calls onClose when close button is clicked', () => {
    const onClose = jest.fn()
    render(<AudioPlayback {...defaultProps} onClose={onClose} />)

    const closeButton = screen.getByRole('button', { name: '' })
    fireEvent.click(closeButton)
    expect(onClose).toHaveBeenCalled()
  })

  it('calls onClose when Cerrar button is clicked', () => {
    const onClose = jest.fn()
    render(<AudioPlayback {...defaultProps} onClose={onClose} />)

    const closeButton = screen.getByText('Cerrar')
    fireEvent.click(closeButton)
    expect(onClose).toHaveBeenCalled()
  })

  it('handles play/pause functionality', async () => {
    const mockPlay = jest.fn()
    const mockPause = jest.fn()

    // Mock audio element with play/pause methods
    const mockAudio = {
      play: mockPlay,
      pause: mockPause,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      paused: true,
      currentTime: 0,
      duration: 30,
      volume: 1,
    }

    jest.spyOn(window, 'HTMLAudioElement').mockImplementation(() => mockAudio as any)

    render(<AudioPlayback {...defaultProps} />)

    const playButton = screen.getByRole('button')
    expect(playButton).toBeInTheDocument()

    // Initially should show play button
    expect(playButton.querySelector('svg')).toHaveClass('lucide-play')

    // Click to play
    fireEvent.click(playButton)
    expect(mockPlay).toHaveBeenCalled()

    // Simulate audio playing state change
    mockAudio.paused = false
    fireEvent.click(playButton)
    expect(mockPause).toHaveBeenCalled()
  })

  it('handles volume control', () => {
    render(<AudioPlayback {...defaultProps} />)

    const volumeSlider = screen.getByRole('slider', { name: '' })
    expect(volumeSlider).toBeInTheDocument()

    // Change volume
    fireEvent.change(volumeSlider, { target: { value: '0.5' } })
    expect(screen.getByText('50%')).toBeInTheDocument()
  })

  it('handles progress bar seeking', () => {
    render(<AudioPlayback {...defaultProps} />)

    const progressBar = screen.getByRole('slider')
    expect(progressBar).toBeInTheDocument()

    // Seek to different position
    fireEvent.change(progressBar, { target: { value: '15' } })
    expect(progressBar).toHaveValue('15')
  })

  it('formats time correctly', () => {
    render(<AudioPlayback {...defaultProps} />)

    // Check initial time display
    expect(screen.getByText('0:00')).toBeInTheDocument()
  })

  it('displays different confidence levels correctly', () => {
    const testCases = [
      { confidence: 0.95, expected: '95% (Excelente)', color: 'text-green-600' },
      { confidence: 0.85, expected: '85% (Buena)', color: 'text-green-600' },
      { confidence: 0.65, expected: '65% (Regular)', color: 'text-yellow-600' },
      { confidence: 0.45, expected: '45% (Baja)', color: 'text-red-600' },
    ]

    testCases.forEach(({ confidence, expected, color }) => {
      const { unmount } = render(
        <AudioPlayback {...defaultProps} confidence={confidence} />
      )

      expect(screen.getByText(expected)).toBeInTheDocument()
      expect(screen.getByText(expected)).toHaveClass(color)
      unmount()
    })
  })

  it('calls downloadAudio when download button is clicked', () => {
    // Mock document.createElement and link functionality
    const mockLink = {
      href: '',
      download: '',
      click: jest.fn(),
    }
    const mockCreateElement = jest.spyOn(document, 'createElement').mockReturnValue(mockLink as any)
    const mockAppendChild = jest.spyOn(document.body, 'appendChild').mockImplementation()
    const mockRemoveChild = jest.spyOn(document.body, 'removeChild').mockImplementation()

    render(<AudioPlayback {...defaultProps} allowDownload={true} />)

    const downloadButton = screen.getByText('Descargar')
    fireEvent.click(downloadButton)

    expect(mockCreateElement).toHaveBeenCalledWith('a')
    expect(mockLink.href).toBe(defaultProps.audioUrl)
    expect(mockLink.download).toMatch(/audio-message-.*\.mp3/)
    expect(mockLink.click).toHaveBeenCalled()

    mockCreateElement.mockRestore()
    mockAppendChild.mockRestore()
    mockRemoveChild.mockRestore()
  })
})