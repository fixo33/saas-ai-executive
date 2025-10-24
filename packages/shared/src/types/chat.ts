export type MessageRole = 'user' | 'assistant' | 'system';

export enum ResponseType {
  RAG_ANSWER = 'RAG_ANSWER',
  GENERAL_KNOWLEDGE = 'GENERAL_KNOWLEDGE',
}

export enum FallbackReason {
  NO_DOCUMENTS = 'NO_DOCUMENTS',
  LOW_RELEVANCE = 'LOW_RELEVANCE',
}

export interface Citation {
  document_id: string;
  document_name: string;
  group_id?: string;
  group_name?: string;
  group_color?: string;
  chunk_content: string;
  relevance_score: number;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  role: MessageRole;
  content: string;
  citations: Citation[] | null; // Only for assistant messages
  created_at: Date;

  // NEW: Hybrid fallback metadata
  response_type?: ResponseType; // Optional for backward compatibility
  fallback_reason?: FallbackReason;
  similarity_scores?: number[];
  threshold_used?: number;
}

export interface ChatSession {
  id: string;
  tenant_id: string;
  user_id: string;
  title: string;
  created_at: Date;
  updated_at: Date;
}

export interface ChatSessionWithStats {
  id: string;
  title: string;
  message_count: number;
  last_message_preview: string | null;
  created_at: Date;
  updated_at: Date;
}

// For streaming responses (AI SDK format)
export interface StreamingMessage {
  id: string;
  role: MessageRole;
  content: string; // Incrementally updated
  citations?: Citation[];

  // NEW: Hybrid fallback metadata for streaming
  response_type?: ResponseType; // Optional for backward compatibility
  fallback_reason?: FallbackReason;
  similarity_scores?: number[];
  threshold_used?: number;
}
