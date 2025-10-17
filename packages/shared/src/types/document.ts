export type DocumentFileType = 'pdf' | 'docx' | 'xlsx';

export type ProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface DocumentGroup {
  id: string;
  tenant_id: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  document_count?: number;
  created_at: Date;
  updated_at: Date;
}

export interface Document {
  id: string;
  filename: string;
  file_type: DocumentFileType;
  file_path: string;
  file_size_bytes: number;
  processing_status: ProcessingStatus;
  error_message?: string;
  upload_date: Date;
  updated_at: Date;
  groups?: DocumentGroup[];
}

export interface DocumentListResponse {
  documents: Document[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
}

export interface DocumentChunk {
  id: string;
  documentId: string;
  content: string;
  embedding: number[];
  metadata: Record<string, any>;
  createdAt: Date;
}

export interface DeleteDocumentResponse {
  message: string;
}
