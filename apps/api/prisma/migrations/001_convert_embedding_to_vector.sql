-- Migration: Convert DocumentChunk embedding from BYTEA to VECTOR(3072)
-- This enables pgvector similarity search with cosine_distance operator

-- First, ensure pgvector extension is installed
CREATE EXTENSION IF NOT EXISTS vector;

-- Drop the old BYTEA column (we will recreate it as VECTOR)
ALTER TABLE document_chunks DROP COLUMN IF EXISTS embedding;

-- Add the new VECTOR column
ALTER TABLE document_chunks ADD COLUMN embedding VECTOR(3072);

-- Note: Vector indexes not created due to 3072 dimensions exceeding limits
-- We can add approximate indexes later if needed or rely on exact search for now

-- Add comment to the column
COMMENT ON COLUMN document_chunks.embedding IS 'Vector embedding for semantic search (3072 dimensions, text-embedding-3-large)';