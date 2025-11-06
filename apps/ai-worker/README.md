# AI Worker Service

Python-based AI Worker service for document processing, text extraction, and RAG (Retrieval-Augmented Generation).

## Overview

The AI Worker service handles:
- **PDF text extraction** using LangChain's PyPDFLoader
- **DOCX text extraction** using LangChain's Docx2txtLoader
- **XLSX text extraction** using LangChain's UnstructuredExcelLoader
- Text chunking with RecursiveCharacterTextSplitter (1000 chars, 200 overlap)
- **Vector embeddings generation** using OpenAI text-embedding-3-large (3072 dimensions)
- Semantic search and RAG query processing

### Supported File Types
- **PDF** (.pdf) - Multi-page document processing
- **DOCX** (.docx) - Microsoft Word documents
- **XLSX** (.xlsx) - Microsoft Excel spreadsheets (multi-sheet support)

## Tech Stack

- **Python**: 3.11+
- **FastAPI**: Web framework for REST API
- **Uvicorn**: ASGI server
- **LangChain**: Document loaders and text splitters
  - `PyPDFLoader`: PDF text extraction
  - `Docx2txtLoader`: DOCX text extraction
  - `UnstructuredExcelLoader`: XLSX text extraction
- **SQLAlchemy**: Database ORM
- **PostgreSQL**: Database with pgvector extension
- **OpenAI**: Embeddings API (text-embedding-3-large model)
- **pgvector**: Vector similarity search extension
- **tenacity**: Retry logic for API calls
- **pytest**: Testing framework

### Dependencies for Document Processing
- **pypdf**: PDF parsing
- **docx2txt**: DOCX text extraction
- **unstructured**: Advanced document parsing
- **openpyxl**: Excel file parsing

## Prerequisites

- Python 3.11 or higher
- PostgreSQL database with pgvector extension
- Virtual environment (recommended)

## Setup Instructions

### 1. Create Virtual Environment

```bash
cd apps/ai-worker
python -m venv venv

# Activate virtual environment
# On Windows (Git Bash):
source venv/Scripts/activate
# On macOS/Linux:
source venv/bin/activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file in `apps/ai-worker/` directory:

```bash
cp .env.example .env
```

Edit `.env` and configure:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/ai_executive_db
OPENAI_API_KEY=your_openai_api_key_here
PORT=8000
LOG_LEVEL=INFO
```

**Required Environment Variables:**
- `DATABASE_URL`: PostgreSQL connection string
- `OPENAI_API_KEY`: OpenAI API key for embeddings (Story 2.6)
- `PORT`: Port to run the service (default: 8000)

### 4. Verify Database Connection

```bash
python -m app.test_connection
```

## Running the Service

### Development Mode (with auto-reload)

```bash
cd apps/ai-worker
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Production Mode

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

The service will start on `http://localhost:8000`

### API Documentation

Once running, access interactive API documentation:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## API Endpoints

### Health Check

```http
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-10-08T10:00:00.000000"
}
```

### Process Document

```http
POST /ai/process-document
```

**Request Body (PDF):**
```json
{
  "document_id": "550e8400-e29b-41d4-a716-446655440000",
  "tenant_id": "660e8400-e29b-41d4-a716-446655440000",
  "file_path": "/uploads/tenant-id/uuid-filename.pdf",
  "file_type": "pdf"
}
```

**Request Body (DOCX):**
```json
{
  "document_id": "550e8400-e29b-41d4-a716-446655440000",
  "tenant_id": "660e8400-e29b-41d4-a716-446655440000",
  "file_path": "/uploads/tenant-id/uuid-document.docx",
  "file_type": "docx"
}
```

**Request Body (XLSX):**
```json
{
  "document_id": "550e8400-e29b-41d4-a716-446655440000",
  "tenant_id": "660e8400-e29b-41d4-a716-446655440000",
  "file_path": "/uploads/tenant-id/uuid-spreadsheet.xlsx",
  "file_type": "xlsx"
}
```

**Success Response (200 OK):**
```json
{
  "document_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "completed",
  "chunks_created": 78
}
```

**Embedding Generation Details:**
- **Model**: OpenAI `text-embedding-3-large` (3072 dimensions)
- **Batch Processing**: 15 chunks per API call to optimize usage
- **Storage**: Embeddings stored as `vector(3072)` type in PostgreSQL
- **Index**: IVFFlat index for efficient similarity search
- **Error Handling**: API failures set document status to 'failed' with detailed logging

**Error Responses:**
- `400 Bad Request`: Invalid file path or file not found
- `403 Forbidden`: Tenant ID mismatch (security violation)
- `500 Internal Server Error`: Processing failed (corrupted file, password-protected, extraction error, etc.)

**Notes:**
- Password-protected DOCX/XLSX files are not supported and return 500 error
- Corrupted files are detected and return appropriate error messages
- Multi-sheet XLSX files: all sheets processed and stored with sheet name in metadata

### Generate Strategic Response (with Optional Company Context)

```http
POST /ai/generate
```

**Request Body (without company context):**
```json
{
  "query_text": "What is our strategic direction for 2025?",
  "tenant_id": "660e8400-e29b-41d4-a716-446655440000",
  "session_id": "770e8400-e29b-41d4-a716-446655440000",
  "language": "es",
  "stream": false
}
```

**Request Body (with company context):**
```json
{
  "query_text": "What is our strategic direction for 2025?",
  "tenant_id": "660e8400-e29b-41d4-a716-446655440000",
  "session_id": "770e8400-e29b-41d4-a716-446655440000",
  "language": "es",
  "stream": false,
  "company_context": {
    "description": "A cloud-based AI platform specializing in executive advisory",
    "industry": "Software/Technology",
    "company_size": "51-100",
    "main_products": ["AI Advisory Platform", "Data Analytics Suite"],
    "target_customers": "C-suite executives and strategic planners",
    "business_model": "SaaS with enterprise licensing",
    "strategic_goals": ["Expand to LATAM market", "Achieve ISO 27001 certification"],
    "cultural_values": ["Innovation", "Transparency", "Customer Success"],
    "technical_constraints": "Must comply with GDPR and SOC 2 Type II",
    "preferred_tone": "Professional and strategic",
    "confidentiality_level": "internal"
  },
  "use_context": true
}
```

**Success Response (200 OK):**
```json
{
  "response_text": "## Opciones\n1. **Option A**...\n## Recomendación\n**Recommend A**...",
  "citations": [
    {
      "document_id": "550e8400-e29b-41d4-a716-446655440000",
      "document_name": "Strategic Plan 2025.pdf",
      "chunk_content": "The company aims to expand...",
      "relevance_score": 0.95
    }
  ],
  "session_id": "770e8400-e29b-41d4-a716-446655440000"
}
```

#### Company Context Parameters

**CompanyContext** (Optional)

| Field | Type | Required | Max Length | Description |
|-------|------|----------|-----------|-------------|
| `description` | string | Yes | 2000 | Company description and overview |
| `industry` | string | Yes | 200 | Primary industry or sector |
| `company_size` | string | Yes | - | Employee count: "1-10", "11-50", "51-100", "101-500", "501-1000", "1000+" |
| `main_products` | array[string] | Yes | 10 items | List of main products/services |
| `target_customers` | string | Yes | 500 | Description of target customer segments |
| `business_model` | string | Yes | 500 | Business model description |
| `strategic_goals` | array[string] | No | 5 items | Strategic goals and initiatives |
| `cultural_values` | array[string] | No | 5 items | Cultural values and principles |
| `technical_constraints` | string | No | 500 | Technical constraints or compliance requirements |
| `preferred_tone` | string | No | 100 | Preferred tone for responses (e.g., "professional", "casual") |
| `confidentiality_level` | string | No | - | Default "public", options: "public", "internal", "confidential" |

#### Company Context Features

- **Personalization**: Responses are tailored to the company's specific context, industry, and business model
- **Security**: Context is validated against injection patterns (SQL, prompt injection, command injection)
- **Token Tracking**: Token usage is logged for prompt budgeting and performance monitoring
- **Fallback**: If context is unavailable, the system gracefully falls back to general knowledge mode
- **Streaming**: Company context works with both streaming and non-streaming response modes

#### Token Usage Estimation

Token usage is tracked and logged for all requests. Estimated token costs:
- Base system prompt: ~150 tokens
- Company context: ~50-100 tokens (depends on field lengths)
- Document context: ~500-1000 tokens
- User query: ~20-50 tokens
- **Total input**: ~700-1300 tokens (within GPT-4's context window)

Access logs via:
```bash
# View last 20 lines of logs
tail -20 logs/ai_worker.log | grep "Token usage"
```

## Testing

### Run All Tests

```bash
cd apps/ai-worker
pytest
```

### Run with Coverage

```bash
pytest --cov=app --cov-report=html
```

View coverage report: `htmlcov/index.html`

### Run Specific Test File

```bash
# Unit tests
pytest tests/test_document_processor.py

# Embedding service tests (Story 2.6)
pytest tests/test_embedding_service.py

# Vector operations tests (pgvector)
pytest tests/test_vector_operations.py

# DOCX extraction tests
pytest tests/test_docx_extraction.py

# XLSX extraction tests
pytest tests/test_xlsx_extraction.py

# Integration tests (including embedding pipeline)
pytest tests/test_process_document_api.py
```

### Run with Verbose Output

```bash
pytest -v
```

## Project Structure

```
apps/ai-worker/
├── app/
│   ├── __init__.py
│   ├── main.py                    # FastAPI app initialization
│   ├── config.py                  # Environment configuration
│   ├── database.py                # Database connection and session
│   ├── models.py                  # SQLAlchemy models
│   ├── routers/
│   │   ├── __init__.py
│   │   └── document_processing.py # Document processing endpoints
│   └── services/
│       ├── __init__.py
│       ├── document_processor.py  # Document extraction, chunking, and embedding logic
│       └── embedding_service.py   # OpenAI embedding generation service
├── tests/
│   ├── __init__.py
│   ├── conftest.py                # Pytest fixtures
│   ├── fixtures/                  # Test fixture files
│   │   ├── sample.docx           # Valid DOCX for testing
│   │   ├── sample.xlsx           # Valid XLSX for testing
│   │   ├── corrupted.docx        # Corrupted DOCX for error testing
│   │   └── corrupted.xlsx        # Corrupted XLSX for error testing
│   ├── test_document_processor.py # Unit tests (PDF)
│   ├── test_docx_extraction.py   # Unit tests (DOCX)
│   ├── test_xlsx_extraction.py   # Unit tests (XLSX)
│   ├── test_embedding_service.py # Unit tests (EmbeddingService)
│   ├── test_vector_operations.py # pgvector index and similarity tests
│   └── test_process_document_api.py # Integration tests
├── venv/                          # Virtual environment (not in git)
├── .env                           # Environment variables (not in git)
├── alembic/                       # Database migrations
│   └── versions/
│       └── 001_add_embedding_column.py # Migration for embedding column
├── .env.example                   # Environment template
├── requirements.txt               # Python dependencies
└── README.md                      # This file
```

## Development Workflow

### 1. Document Processing Flow

1. **Upload**: Document uploaded via NestJS API (Story 2.2)
2. **Trigger**: NestJS API calls `/ai/process-document` endpoint (Story 2.7)
3. **Validation**: AI Worker validates tenant_id matches document
4. **Processing**:
   - Updates status to 'processing'
   - **Routes based on file_type**:
     - **PDF**: PyPDFLoader extracts text by page
     - **DOCX**: Docx2txtLoader extracts text from Word document
     - **XLSX**: UnstructuredExcelLoader extracts cell content from all sheets
   - Splits text into chunks (1000 chars, 200 overlap)
   - **NEW (Story 2.6)**: Generates embeddings for chunks using OpenAI text-embedding-3-large
   - Stores chunks in DocumentChunk table with embeddings and metadata:
     - **PDF chunks**: `{"page": 0, "file_type": "pdf"}`
     - **DOCX chunks**: `{"file_type": "docx"}`
     - **XLSX chunks**: `{"sheet": "Sheet1", "file_type": "xlsx"}`
     - **All chunks**: `embedding` field with 3072-dimensional vector
5. **Completion**: Updates status to 'completed' or 'failed'
6. **Frontend**: User sees status updates via polling (Story 2.3)

### 2. Text Chunking Configuration

- **Chunk Size**: 1000 characters
- **Chunk Overlap**: 200 characters
- **Splitter**: RecursiveCharacterTextSplitter
- **Separators**: `["\n\n", "\n", " ", ""]`

### 3. Security

- **Tenant Isolation**: All operations verify tenant_id matches document.tenant_id
- **Error Sanitization**: File paths never exposed in client-facing error messages
- **Logging**: All security violations logged for auditing

## Troubleshooting

### Import Error: No module named 'app'

Ensure you're running commands from the `apps/ai-worker` directory:
```bash
cd apps/ai-worker
pytest
```

### Database Connection Error

1. Verify DATABASE_URL in `.env`
2. Ensure PostgreSQL is running
3. Test connection: `python -m app.test_connection`

### PyPDF Import Error

Ensure dependencies installed:
```bash
pip install -r requirements.txt
```

### Tests Failing

1. Verify test database configured
2. Check that all dependencies installed
3. Run specific test: `pytest tests/test_document_processor.py -v`

## Future Enhancements

- **Story 2.6**: ✅ **COMPLETED** - Generate embeddings for chunks using OpenAI API
- **Story 2.7**: Integrate with NestJS API for automatic processing
- **Story 2.8**: Implement semantic search endpoint
- **Story 2.9**: Build RAG query pipeline

## Recent Implementation (Story 2.6)

### What's New:
- **EmbeddingService**: OpenAI integration with text-embedding-3-large model
- **Vector Storage**: pgvector extension with 3072-dimensional embeddings
- **Batch Processing**: 15 chunks per API call for optimal performance
- **Error Handling**: Comprehensive retry logic and failure handling
- **Comprehensive Testing**: Unit tests, integration tests, and vector operations tests

### Key Features:
- **3072-dimensional embeddings** for high-precision semantic search
- **IVFFlat index** for efficient vector similarity queries
- **Tenant isolation** maintained for all embedding operations
- **Batch processing** to optimize OpenAI API usage
- **Robust error handling** with automatic retries and proper status updates

## Contributing

1. Create feature branch from `main`
2. Write tests for new features
3. Ensure all tests pass: `pytest`
4. Ensure coverage meets requirements: `pytest --cov=app`
5. Create pull request

## License

Proprietary - All rights reserved
