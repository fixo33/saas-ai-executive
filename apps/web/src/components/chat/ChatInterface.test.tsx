import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatInterface } from './ChatInterface';
import '@testing-library/jest-dom';

// Mock the AI SDK module
jest.mock('@ai-sdk/react', () => ({
  useChat: jest.fn(),
}));

import { useChat } from '@ai-sdk/react';
const mockUseChat = useChat as jest.MockedFunction<typeof useChat>;

// Default mock implementation
mockUseChat.mockReturnValue({
  messages: [
    {
      id: '1',
      role: 'user',
      content: '¿Cuál es nuestra estrategia de marketing?',
      createdAt: new Date('2025-01-01T10:00:00Z'),
    },
    {
      id: '2',
      role: 'assistant',
      content: 'Basado en tus documentos, tu estrategia de marketing se enfoca en...',
      createdAt: new Date('2025-01-01T10:00:01Z'),
    },
  ],
  input: '',
  handleInputChange: jest.fn(),
  handleSubmit: jest.fn(),
  isLoading: false,
  error: undefined,
});

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useParams: () => ({
    sessionId: 'test-session-123',
  }),
}));

describe('ChatInterface', () => {
  it('renders chat interface with messages', () => {
    render(<ChatInterface sessionId="test-session-123" />);

    expect(screen.getByText('¿Cuál es nuestra estrategia de marketing?')).toBeInTheDocument();
    expect(screen.getByText('Basado en tus documentos, tu estrategia de marketing se enfoca en...')).toBeInTheDocument();
  });

  it('renders empty state when no messages', async () => {
    mockUseChat.mockReturnValue({
      messages: [],
      input: '',
      handleInputChange: jest.fn(),
      handleSubmit: jest.fn(),
      isLoading: false,
      error: null,
    });

    render(<ChatInterface sessionId="test-session-123" />);

    await waitFor(() => {
      expect(screen.getByText(/¿Listo para comenzar?/)).toBeInTheDocument();
      expect(screen.getByText(/Haz una pregunta estratégica sobre tu negocio/)).toBeInTheDocument();
    });
  });

  it('displays loading indicator when loading', async () => {
    mockUseChat.mockReturnValue({
      messages: [],
      input: '',
      handleInputChange: jest.fn(),
      handleSubmit: jest.fn(),
      isLoading: true,
      error: null,
    });

    render(<ChatInterface sessionId="test-session-123" />);

    await waitFor(() => {
      expect(screen.getByText('escribiendo...')).toBeInTheDocument();
    });
  });

  it('displays error message when there is an error', async () => {
    mockUseChat.mockReturnValue({
      messages: [],
      input: '',
      handleInputChange: jest.fn(),
      handleSubmit: jest.fn(),
      isLoading: false,
      error: new Error('Network error'),
    });

    render(<ChatInterface sessionId="test-session-123" />);

    await waitFor(() => {
      expect(screen.getByText(/Error: No se pudo conectar con el servidor/)).toBeInTheDocument();
    });
  });

  it('sends message when form is submitted', async () => {
    const mockHandleSubmit = jest.fn();
    mockUseChat.mockReturnValue({
      messages: [],
      input: 'Test message',
      handleInputChange: jest.fn(),
      handleSubmit: mockHandleSubmit,
      isLoading: false,
      error: null,
    });

    const user = userEvent.setup();
    render(<ChatInterface sessionId="test-session-123" />);

    const sendButton = screen.getByRole('button', { name: /enviar mensaje/i });
    await user.click(sendButton);

    expect(mockHandleSubmit).toHaveBeenCalledTimes(1);
  });

  it('updates input when typing', async () => {
    const mockHandleInputChange = jest.fn();
    mockUseChat.mockReturnValue({
      messages: [],
      input: '',
      handleInputChange: mockHandleInputChange,
      handleSubmit: jest.fn(),
      isLoading: false,
      error: null,
    });

    const user = userEvent.setup();
    render(<ChatInterface sessionId="test-session-123" />);

    const input = screen.getByPlaceholderText(/haz una pregunta estratégica sobre tu negocio/i);
    await user.type(input, 'Hello');

    expect(mockHandleInputChange).toHaveBeenCalledTimes(5); // Once for each character
  });

  it('disables send button when input is empty', () => {
    render(<ChatInterface sessionId="test-session-123" />);

    const sendButton = screen.getByRole('button', { name: /enviar mensaje/i });
    expect(sendButton).toBeDisabled();
  });

  it('disables input and button when loading', async () => {
    mockUseChat.mockReturnValue({
      messages: [],
      input: '',
      handleInputChange: jest.fn(),
      handleSubmit: jest.fn(),
      isLoading: true,
      error: null,
    });

    render(<ChatInterface sessionId="test-session-123" />);

    const input = screen.getByPlaceholderText(/haz una pregunta estratégica sobre tu negocio/i);
    const sendButton = screen.getByRole('button', { name: /enviar mensaje/i });

    expect(input).toBeDisabled();
    expect(sendButton).toBeDisabled();
  });
});