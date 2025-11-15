-- Create Table: document_groups
CREATE TABLE "document_groups" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenant_id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "color" VARCHAR(7),
    "icon" VARCHAR(50),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "document_groups_pkey" PRIMARY KEY ("id")
);

-- Create Table: document_group_memberships
CREATE TABLE "document_group_memberships" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "document_id" UUID NOT NULL,
    "group_id" UUID NOT NULL,
    "added_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "document_group_memberships_pkey" PRIMARY KEY ("id")
);

-- Create Index: document_groups_tenant_id_idx
CREATE INDEX "document_groups_tenant_id_idx" ON "document_groups"("tenant_id");

-- Create Index: document_group_memberships_document_id_idx
CREATE INDEX "document_group_memberships_document_id_idx" ON "document_group_memberships"("document_id");

-- Create Index: document_group_memberships_group_id_idx
CREATE INDEX "document_group_memberships_group_id_idx" ON "document_group_memberships"("group_id");

-- Create Unique Index: document_group_memberships_document_id_group_id_key
CREATE UNIQUE INDEX "document_group_memberships_document_id_group_id_key" ON "document_group_memberships"("document_id", "group_id");

-- Add Foreign Key: document_groups_tenant_id_fkey
ALTER TABLE "document_groups" ADD CONSTRAINT "document_groups_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Add Foreign Key: document_group_memberships_document_id_fkey
ALTER TABLE "document_group_memberships" ADD CONSTRAINT "document_group_memberships_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Add Foreign Key: document_group_memberships_group_id_fkey
ALTER TABLE "document_group_memberships" ADD CONSTRAINT "document_group_memberships_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "document_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;