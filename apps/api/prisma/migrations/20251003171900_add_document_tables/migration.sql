-- Manual migration for Document and DocumentChunk tables
-- These tables are managed by Python AI Worker via SQLAlchemy
-- Note: pgvector extension is required and should already be installed

-- CreateTable: documents
-- Note: tenant_id is TEXT to match Prisma's default UUID type mapping
CREATE TABLE "documents" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "tenant_id" TEXT NOT NULL,
    "filename" VARCHAR(255) NOT NULL,
    "file_type" VARCHAR(10) NOT NULL,
    "file_path" VARCHAR(500) NOT NULL,
    "file_size_bytes" INTEGER NOT NULL,
    "processing_status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "error_message" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "upload_date" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT "documents_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable: document_chunks
CREATE TABLE "document_chunks" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "document_id" UUID NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "chunk_index" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "embedding" vector(3072),  -- pgvector type with 3072 dimensions for text-embedding-3-large
    "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT "document_chunks_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "document_chunks_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex: documents tenant_id index
CREATE INDEX "documents_tenant_id_idx" ON "documents"("tenant_id");

-- CreateIndex: document_chunks composite index
CREATE INDEX "document_chunks_tenant_document_idx" ON "document_chunks"("tenant_id", "document_id");

-- Note: Vector index creation skipped due to pgvector 0.8.1 limitation
-- Both ivfflat and hnsw indexes have a 2000-dimension limit in pgvector 0.8.1
-- The embedding column is 3072 dimensions (text-embedding-3-large)
--
-- Options:
-- 1. Use brute-force search (acceptable for MVP with <10k documents per tenant)
-- 2. Upgrade to pgvector 0.9.0+ when available (supports >2000 dims)
-- 3. Use dimensionality reduction (PCA) to reduce to <2000 dims (loses accuracy)
-- 4. Switch to smaller embedding model like text-embedding-3-small (1536 dims)
--
-- For MVP: Using brute-force search with ORDER BY embedding <=> query_vector LIMIT k
-- Performance: ~10ms for 10k vectors on modern hardware

-- Comment
COMMENT ON TABLE "document_chunks" IS 'Document chunks with vector embeddings for semantic search';
COMMENT ON COLUMN "document_chunks"."embedding" IS '3072-dimensional vector embedding from OpenAI text-embedding-3-large (no index due to pgvector dimension limit)';
