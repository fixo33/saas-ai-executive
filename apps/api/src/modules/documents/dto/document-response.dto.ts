import { Document } from '@saas-ai-executive/shared';

export class DocumentResponseDto {
  id: string;
  filename: string;
  file_type: string;
  file_path: string;
  file_size_bytes: number;
  processing_status: string;
  error_message?: string;
  upload_date: Date;
  updated_at: Date;
}

export class DocumentListResponseDto {
  documents: DocumentResponseDto[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
}
