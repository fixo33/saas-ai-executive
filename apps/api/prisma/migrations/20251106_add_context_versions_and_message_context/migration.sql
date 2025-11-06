-- Migration: Add ContextVersion table and ChatMessage.contextVersionUsed
-- Story 8.4: Company Context Preview & Chat UX Enhancements

-- CreateTable: context_versions
CREATE TABLE "context_versions" (
    "id" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "context" JSONB NOT NULL,
    "changes" JSONB,
    "changed_by" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "context_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "context_versions_tenant_id_version_idx" ON "context_versions"("tenant_id", "version");

-- AddForeignKey
ALTER TABLE "context_versions" ADD CONSTRAINT "context_versions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable: chat_messages - Add context_version_used
ALTER TABLE "chat_messages" ADD COLUMN "context_version_used" INTEGER;
