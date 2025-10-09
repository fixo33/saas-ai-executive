import { ReactNode } from 'react';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt?: Date;
  annotations?: any[];
}

export interface UseChatOptions {
  api: string;
  initialMessages?: Message[];
  onError?: (error: Error) => void;
}

export interface UseChatResult {
  messages: Message[];
  input: string;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  error?: Error;
  reload?: () => void;
  stop?: () => void;
}

export function useChat(options: UseChatOptions): UseChatResult {
  // Mock implementation - tests will override this
  return {
    messages: [],
    input: '',
    handleInputChange: () => {},
    handleSubmit: () => {},
    isLoading: false,
  };
}