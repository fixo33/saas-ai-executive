-- Add company context columns to Tenant table
ALTER TABLE "tenants" ADD COLUMN "company_context" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "tenants" ADD COLUMN "context_updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "tenants" ADD COLUMN "context_version" INTEGER NOT NULL DEFAULT 1;

-- Create GIN index for efficient JSONB queries
CREATE INDEX "idx_tenant_company_context" ON "tenants" USING GIN("company_context");
