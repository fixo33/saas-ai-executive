# Epic 2: Document Upload & Processing Pipeline

**Goal:** Enable users to upload business documents (PDF, XLSX, DOCX) through a web interface, process them using the Python AI worker (text extraction, chunking, embedding generation with OpenAI text-embedding-3-large), and store embeddings in PostgreSQL with pgvector. Display upload progress and processing status in real-time. All documents are strictly isolated by tenant_id to ensure multi-tenant security.

## Story 2.1: Build Document Upload UI with File Selection and Validation

As a user,
I want to select and upload business documents from my computer,
so that the AI can analyze them for strategic recommendations.

### Acceptance Criteria

1. Next.js `/documents` page displays document upload interface with drag-and-drop zone (using shadcn/ui components)
2. File input accepts PDF, XLSX, DOCX file types only (enforced in file picker and validation)
3. Client-side validation rejects files larger than 10MB, displays error message
4. Client-side validation rejects unsupported file types, displays error message
5. Selected files display in a list with filename, size, and type before upload
6. Upload button is disabled until at least one valid file is selected
7. Multiple files can be selected and uploaded in a single batch
8. UI displays professional styling consistent with shadcn/ui design system

## Story 2.2: Implement File Upload API Endpoint with Tenant Isolation

As a backend system,
I want to receive uploaded documents via API and store them with tenant isolation,
so that each company's documents are securely separated.

### Acceptance Criteria

1. POST `/api/documents/upload` endpoint accepts multipart/form-data file uploads
2. Endpoint is protected by JWT authentication middleware (requires valid token)
3. File type validation confirms uploaded file is PDF, XLSX, or DOCX (checks MIME type and file extension)
4. File size validation rejects files over 10MB with 400 Bad Request
5. Files are stored in local filesystem at `/uploads/{tenant_id}/{filename}` with unique naming (UUID prefix)
6. Document metadata record is created in database with tenant_id from JWT, filename, file_type, upload_date, processing_status='pending'
7. API response returns document ID, filename, upload status, and timestamp
8. Error responses return appropriate codes: 400 for validation, 401 for auth, 500 for storage errors
9. Manual testing: authenticated user can upload valid PDF, XLSX, DOCX files successfully

## Story 2.3: Display Document Upload Progress and Status

As a user,
I want to see real-time upload progress and processing status,
so that I know when my documents are ready for use.

### Acceptance Criteria

1. Upload progress bar displays percentage completion during file upload using browser upload progress events
2. After upload completes, UI displays processing status: 'pending', 'processing', 'completed', 'failed'
3. Document list on `/documents` page polls GET `/api/documents` endpoint every 3 seconds to refresh status
4. Each document in list displays: filename, upload date, processing status badge (colored by status)
5. Status badge uses shadcn/ui Badge component with distinct colors: gray (pending), blue (processing), green (completed), red (failed)
6. If processing fails, error message is displayed with document in list
7. Upload button is re-enabled after upload completes (success or failure)
8. Manual testing: user uploads document, sees progress bar, sees status update from pending → processing → completed

## Story 2.4: Build Python Service for PDF Text Extraction and Chunking

As a Python AI worker,
I want to extract text from uploaded PDFs and split them into chunks,
so that documents can be processed for semantic search.

### Acceptance Criteria

1. Python service has endpoint POST `/ai/process-document` that accepts document_id, tenant_id, file_path
2. Service uses LangChain's PyPDFLoader to extract text from PDF files
3. Extracted text is split into chunks using RecursiveCharacterTextSplitter with chunk_size=1000, chunk_overlap=200
4. Each chunk is stored in DocumentChunk table with: document_id, tenant_id, content (text), chunk_index, metadata (page number if available)
5. Processing updates Document.processing_status to 'processing' at start, 'completed' on success, 'failed' on error
6. Errors during extraction or chunking are logged and return 500 with error details
7. Service verifies tenant_id matches Document.tenant_id before processing (security check)
8. Unit test: PDF file is successfully chunked into expected number of chunks with correct content

## Story 2.5: Implement DOCX and XLSX Text Extraction

As a Python AI worker,
I want to extract text from DOCX and XLSX files,
so that all supported document types can be processed.

### Acceptance Criteria

1. Python service uses LangChain's Docx2txtLoader for DOCX text extraction
2. Python service uses LangChain's UnstructuredExcelLoader or pandas for XLSX text extraction (extracting cell values as text)
3. DOCX and XLSX documents are chunked using the same RecursiveCharacterTextSplitter parameters as PDFs (1000/200)
4. Extracted chunks from DOCX/XLSX are stored in DocumentChunk table with proper tenant_id isolation
5. Processing handles errors gracefully for corrupted or password-protected files (status='failed', error logged)
6. Metadata includes file type (DOCX/XLSX) and sheet name for XLSX files
7. Unit test: DOCX file extracts text correctly, XLSX file extracts cell content correctly
8. Manual test: user uploads DOCX and XLSX, both process to 'completed' status

## Story 2.6: Generate Embeddings for Document Chunks Using OpenAI

As a Python AI worker,
I want to generate vector embeddings for each document chunk,
so that semantic search can retrieve relevant content.

### Acceptance Criteria

1. Python service calls OpenAI Embeddings API with model `text-embedding-3-large` for each chunk
2. Embedding vectors (3072 dimensions) are stored in DocumentChunk.embedding column (pgvector type)
3. Embeddings are generated in batches to optimize API usage (batch size: 10-20 chunks)
4. OpenAI API key is loaded from environment variable `OPENAI_API_KEY`
5. API errors (rate limits, authentication failures) are caught and logged, processing status set to 'failed'
6. Successful embedding generation updates Document.processing_status to 'completed'
7. Database query verifies embeddings are correctly stored as vector(3072) type
8. Integration test: end-to-end document upload → text extraction → chunking → embedding generation completes successfully

## Story 2.7: Integrate NestJS API with Python AI Worker for Document Processing

As the NestJS API,
I want to trigger Python AI worker to process uploaded documents,
so that embeddings are generated automatically after upload.

### Acceptance Criteria

1. After file upload, NestJS sends HTTP POST request to Python service `/ai/process-document` with document_id, tenant_id, file_path
2. NestJS handles async processing—does not wait for Python service to complete (returns 202 Accepted to client immediately)
3. Python service URL is configured via environment variable `AI_WORKER_URL`
4. NestJS logs success/failure of Python service request initiation
5. If Python service is unreachable, document status remains 'pending' and error is logged (does not block upload response)
6. GET `/api/documents` endpoint returns updated processing status from database (populated by Python worker)
7. Integration test: upload document via NestJS → Python worker receives request → embeddings generated → status updates to 'completed'
8. Manual test: upload document, verify status progresses through pending → processing → completed within 2 minutes

## Story 2.8: Display Uploaded Documents List with Processing Status

As a user,
I want to see all my uploaded documents with their processing status,
so that I know which documents are ready for AI queries.

### Acceptance Criteria

1. `/documents` page displays table/list of all documents for authenticated user's tenant
2. GET `/api/documents` endpoint returns documents filtered by tenant_id from JWT (strict isolation)
3. Each document row shows: filename, file type icon (PDF/DOCX/XLSX), upload date, processing status badge
4. Documents are sorted by upload date (most recent first)
5. Processing status updates automatically via polling (every 3 seconds) without page reload
6. Completed documents display checkmark icon, failed documents display error icon with tooltip
7. Empty state shows helpful message: "No documents uploaded yet. Upload your first document to get started."
8. Manual test: user sees their uploaded documents, cannot see documents from other tenants, status updates in real-time

## Story 2.9: Implement Document Deletion with Usage Counter Decrement

As a user,
I want to delete documents I no longer need,
so that I can free up space in my document limit and manage my uploaded files.

### Acceptance Criteria

1. Each document in `/documents` list has a "Delete" icon/button (trash icon using shadcn/ui)
2. Clicking delete shows confirmation modal: "Delete {filename}? This cannot be undone. All associated data will be removed."
3. DELETE `/api/documents/:documentId` endpoint verifies document belongs to authenticated user's tenant
4. Endpoint returns 403 Forbidden if document belongs to different tenant
5. Document deletion cascades: removes Document record, all associated DocumentChunk records, and physical file from storage
6. TenantUsage.documents_count is decremented by 1 after successful deletion (atomic transaction)
7. If user is at document limit (15 trial, 100 premium), deletion allows them to upload new documents
8. Deletion removes all embeddings and chunks from pgvector to free vector storage
9. API returns 200 OK with message: "Document deleted successfully"
10. Frontend removes document from list immediately after successful deletion (optimistic UI update)
11. Integration test: upload document → delete it → verify database records removed → verify usage counter decremented
12. Manual test: reach document limit → delete one document → verify can upload new document

---
