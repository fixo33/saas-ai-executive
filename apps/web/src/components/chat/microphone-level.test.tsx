import React from 'react';
import { render, screen } from '@testing-library/react';
import MicrophoneLevel from './microphone-level';

describe('MicrophoneLevel', () => {
  it('should render with default size (md)', () => {
    render(<MicrophoneLevel level={50} />);

    const container = screen.getByRole('progressbar');
    expect(container).toBeInTheDocument();
    expect(container).toHaveClass('w-24', 'h-3'); // md size
  });

  it('should render with small size', () => {
    render(<MicrophoneLevel level={50} size="sm" />);

    const container = screen.getByRole('progressbar');
    expect(container).toHaveClass('w-16', 'h-2'); // sm size
  });

  it('should render with large size', () => {
    render(<MicrophoneLevel level={50} size="lg" />);

    const container = screen.getByRole('progressbar');
    expect(container).toHaveClass('w-32', 'h-4'); // lg size
  });

  it('should show green indicator for good levels (0-39)', () => {
    render(<MicrophoneLevel level={30} />);

    const levelBar = screen.getByRole('progressbar').querySelector('.bg-green-500');
    expect(levelBar).toBeInTheDocument();
    expect(screen.getByText('Good')).toBeInTheDocument();
  });

  it('should show yellow indicator for OK levels (40-69)', () => {
    render(<MicrophoneLevel level={50} />);

    const levelBar = screen.getByRole('progressbar').querySelector('.bg-yellow-500');
    expect(levelBar).toBeInTheDocument();
    expect(screen.getByText('OK')).toBeInTheDocument();
  });

  it('should show red indicator for poor levels (70-100)', () => {
    render(<MicrophoneLevel level={80} />);

    const levelBar = screen.getByRole('progressbar').querySelector('.bg-red-500');
    expect(levelBar).toBeInTheDocument();
    expect(screen.getByText('Poor')).toBeInTheDocument();
  });

  it('should show gray indicator for no signal (0)', () => {
    render(<MicrophoneLevel level={0} />);

    const levelBar = screen.getByRole('progressbar').querySelector('.bg-gray-400');
    expect(levelBar).toBeInTheDocument();
    expect(screen.getByText('No signal')).toBeInTheDocument();
  });

  it('should display correct width percentage', () => {
    const { rerender } = render(<MicrophoneLevel level={50} />);

    let levelBar = screen.getByRole('progressbar').querySelector('.bg-green-500');
    expect(levelBar).toHaveStyle({ width: '50%' });

    rerender(<MicrophoneLevel level={75} />);
    levelBar = screen.getByRole('progressbar').querySelector('.bg-red-500');
    expect(levelBar).toHaveStyle({ width: '75%' });

    rerender(<MicrophoneLevel level={0} />);
    levelBar = screen.getByRole('progressbar').querySelector('.bg-gray-400');
    expect(levelBar).toHaveStyle({ width: '0%' });
  });

  it('should handle edge cases correctly', () => {
    render(<MicrophoneLevel level={100} />);

    const levelBar = screen.getByRole('progressbar').querySelector('.bg-red-500');
    expect(levelBar).toBeInTheDocument();
    expect(levelBar).toHaveStyle({ width: '100%' });
    expect(screen.getByText('Poor')).toBeInTheDocument();
  });

  it('should handle minimum level', () => {
    render(<MicrophoneLevel level={1} />);

    const levelBar = screen.getByRole('progressbar').querySelector('.bg-green-500');
    expect(levelBar).toBeInTheDocument();
    expect(levelBar).toHaveStyle({ width: '1%' });
  });

  it('should have proper accessibility attributes', () => {
    render(<MicrophoneLevel level={50} />);

    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
    // Note: You might want to add aria-valuemin, aria-valuemax, and aria-valuenow for better accessibility
  });

  it('should have transition classes for smooth animation', () => {
    render(<MicrophoneLevel level={50} />);

    const levelBar = screen.getByRole('progressbar').firstElementChild;
    expect(levelBar).toHaveClass('transition-all', 'duration-100', 'ease-out');
  });

  it('should have gradient overlay', () => {
    render(<MicrophoneLevel level={50} />);

    const gradientOverlay = screen.getByRole('progressbar').querySelector('.bg-gradient-to-r');
    expect(gradientOverlay).toBeInTheDocument();
  });

  it('should have rounded-full styling', () => {
    render(<MicrophoneLevel level={50} />);

    const container = screen.getByRole('progressbar');
    expect(container).toHaveClass('rounded-full');

    const levelBar = container.firstElementChild;
    expect(levelBar).toHaveClass('rounded-full');
  });

  it('should have proper text styling for labels', () => {
    render(<MicrophoneLevel level={50} size="lg" />);

    const textElement = screen.getByText('OK');
    expect(textElement).toHaveClass('text-base', 'text-gray-400', 'min-w-[60px]');
  });

  it('should maintain consistent layout across different sizes', () => {
    const { rerender } = render(<MicrophoneLevel level={50} size="sm" />);

    let container = screen.getByRole('progressbar').parentElement;
    expect(container).toHaveClass('flex', 'items-center', 'space-x-2');

    rerender(<MicrophoneLevel level={50} size="lg" />);
    container = screen.getByRole('progressbar').parentElement;
    expect(container).toHaveClass('flex', 'items-center', 'space-x-2');
  });
});