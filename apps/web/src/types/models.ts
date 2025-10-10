/**
 * Citation type for displaying source document references
 */

export interface Citation {
  /** Unique identifier for the document */
  document_id: string;
  /** Display name of the source document */
  document_name: string;
  /** Full content of the referenced chunk (will be truncated in UI) */
  chunk_content: string;
  /** Relevance score from 0-1 indicating semantic similarity */
  relevance_score: number;
}