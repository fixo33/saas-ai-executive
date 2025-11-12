import React from 'react';
import { render, screen } from '@testing-library/react';
import WaveformVisualizer from './waveform-visualizer';

// Mock canvas context
const mockContext = {
  fillStyle: '',
  fillRect: jest.fn(),
  clearRect: jest.fn(),
  fillText: jest.fn(),
  beginPath: jest.fn(),
  closePath: jest.fn(),
  moveTo: jest.fn(),
  lineTo: jest.fn(),
  arc: jest.fn(),
  scale: jest.fn(),
  createLinearGradient: jest.fn(() => ({
    addColorStop: jest.fn()
  })),
  createRadialGradient: jest.fn(() => ({
    addColorStop: jest.fn()
  })),
  stroke: jest.fn(),
  save: jest.fn(),
  restore: jest.fn(),
  translate: jest.fn(),
  rotate: jest.fn(),
  drawImage: jest.fn(),
  createPattern: jest.fn(),
  getContext: jest.fn(),
  getBoundingClientRect: jest.fn(() => ({
    width: 100,
    height: 80
  }))
} as any;

const mockCanvas = {
  getContext: jest.fn(() => mockContext),
  width: 0,
  height: 0,
  style: {}
} as any;

// Mock canvas element
HTMLCanvasElement.prototype.getContext = jest.fn(() => mockContext);

// Mock requestAnimationFrame
global.requestAnimationFrame = jest.fn((cb) => {
  setTimeout(cb, 16);
  return 1;
});

global.cancelAnimationFrame = jest.fn();

// Mock device pixel ratio
Object.defineProperty(window, 'devicePixelRatio', {
  value: 2,
  writable: true
});

describe('WaveformVisualizer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render with default props', () => {
    render(<WaveformVisualizer frequencyData={new Uint8Array(128)} isRecording={false} />);

    const canvas = screen.getByRole('img'); // Canvas elements have role="img" by default
    expect(canvas).toBeInTheDocument();
    expect(canvas).toHaveClass('absolute', 'inset-0', 'w-full', 'h-full');
  });

  it('should render with custom className', () => {
    render(
      <WaveformVisualizer
        frequencyData={new Uint8Array(128)}
        isRecording={false}
        className="custom-class"
      />
    );

    const container = screen.getByRole('img').parentElement;
    expect(container).toHaveClass('relative', 'w-full', 'h-20', 'bg-gray-900', 'rounded-lg', 'overflow-hidden', 'custom-class');
  });

  it('should show "Waiting for audio..." text when not recording and no frequency data', () => {
    render(<WaveformVisualizer frequencyData={new Uint8Array(0)} isRecording={false} />);

    expect(screen.getByText('Waiting for audio...')).toBeInTheDocument();
  });

  it('should show recording indicator when recording', () => {
    render(<WaveformVisualizer frequencyData={new Uint8Array(128)} isRecording={true} />);

    expect(screen.getByText('Recording')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /recording/i })).toBeInTheDocument();
  });

  it('should not show recording indicator when not recording', () => {
    render(<WaveformVisualizer frequencyData={new Uint8Array(128)} isRecording={false} />);

    expect(screen.queryByText('Recording')).not.toBeInTheDocument();
  });

  it('should have proper accessibility attributes', () => {
    render(<WaveformVisualizer frequencyData={new Uint8Array(128)} isRecording={true} />);

    const recordingIndicator = screen.getByRole('button', { name: /recording/i });
    expect(recordingIndicator).toBeInTheDocument();
  });

  it('should have gradient overlay', () => {
    const { container } = render(
      <WaveformVisualizer frequencyData={new Uint8Array(128)} isRecording={false} />
    );

    const gradientOverlay = container.querySelector('.absolute.inset-0.pointer-events-none.bg-gradient-to-t');
    expect(gradientOverlay).toBeInTheDocument();
  });

  it('should use responsive sizing', () => {
    const { container } = render(
      <WaveformVisualizer frequencyData={new Uint8Array(128)} isRecording={false} />
    );

    const mainContainer = container.querySelector('.relative.w-full.h-20');
    expect(mainContainer).toBeInTheDocument();
  });

  it('should have correct container styling for dark theme', () => {
    const { container } = render(
      <WaveformVisualizer frequencyData={new Uint8Array(128)} isRecording={false} />
    );

    const mainContainer = container.querySelector('.bg-gray-900');
    expect(mainContainer).toBeInTheDocument();
  });

  it('should handle empty frequency data gracefully', () => {
    render(<WaveformVisualizer frequencyData={new Uint8Array(0)} isRecording={true} />);

    // Should still render the recording indicator even with no frequency data
    expect(screen.getByText('Recording')).toBeInTheDocument();
    expect(screen.getByText('Waiting for audio...')).toBeInTheDocument();
  });

  it('should handle large frequency data arrays', () => {
    const largeData = new Uint8Array(512);
    largeData.fill(128);

    render(<WaveformVisualizer frequencyData={largeData} isRecording={true} />);

    expect(screen.getByText('Recording')).toBeInTheDocument();
  });

  it('should properly clean up animation frame on unmount', () => {
    const { unmount } = render(
      <WaveformVisualizer frequencyData={new Uint8Array(128)} isRecording={true} />
    );

    unmount();

    // Note: In a real scenario, you'd need to test that the cleanup effect runs
    // This is more of an integration test that would need useEffect spy
    expect(global.cancelAnimationFrame).toHaveBeenCalled();
  });
});