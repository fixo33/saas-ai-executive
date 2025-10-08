# AI Worker Service

Python-based AI Worker service for document processing, text extraction, and RAG (Retrieval-Augmented Generation).

## Overview

The AI Worker service handles:
- PDF text extraction using LangChain's PyPDFLoader
- Text chunking with RecursiveCharacterTextSplitter
- Vector embeddings generation (OpenAI text-embedding-3-large)
- Semantic search and RAG query processing

## Tech Stack

- **Python**: 3.11+
- **FastAPI**: Web framework for REST API
- **Uvicorn**: ASGI server
- **LangChain**: Document loaders and text splitters
- **SQLAlchemy**: Database ORM
- **PostgreSQL**: Database with pgvector extension
- **pytest**: Testing framework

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

**Request Body:**
```json
{
  "document_id": "550e8400-e29b-41d4-a716-446655440000",
  "tenant_id": "660e8400-e29b-41d4-a716-446655440000",
  "file_path": "/uploads/tenant-id/uuid-filename.pdf",
  "file_type": "pdf"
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

**Error Responses:**
- `400 Bad Request`: Invalid file path or file not found
- `403 Forbidden`: Tenant ID mismatch (security violation)
- `500 Internal Server Error`: Processing failed (corrupted PDF, extraction error, etc.)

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

# Integration tests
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
│       └── document_processor.py  # PDF extraction and chunking logic
├── tests/
│   ├── __init__.py
│   ├── conftest.py                # Pytest fixtures
│   ├── test_document_processor.py # Unit tests
│   └── test_process_document_api.py # Integration tests
├── venv/                          # Virtual environment (not in git)
├── .env                           # Environment variables (not in git)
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
   - Extracts text from PDF using PyPDFLoader
   - Splits text into chunks (1000 chars, 200 overlap)
   - Stores chunks in DocumentChunk table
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

- **Story 2.6**: Generate embeddings for chunks using OpenAI API
- **Story 2.7**: Integrate with NestJS API for automatic processing
- **Story 2.8**: Implement semantic search endpoint
- **Story 2.9**: Build RAG query pipeline

## Contributing

1. Create feature branch from `main`
2. Write tests for new features
3. Ensure all tests pass: `pytest`
4. Ensure coverage meets requirements: `pytest --cov=app`
5. Create pull request

## License

Proprietary - All rights reserved
