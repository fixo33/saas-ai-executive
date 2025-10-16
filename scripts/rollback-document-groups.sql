-- Rollback script for Story 7.4: Document Groups Schema
-- WARNING: This will delete all document group data
-- Usage: psql $DATABASE_URL -f rollback-document-groups.sql

BEGIN;

-- Drop membership table first (foreign key dependency)
DROP TABLE IF EXISTS document_group_memberships CASCADE;

-- Drop groups table
DROP TABLE IF EXISTS document_groups CASCADE;

COMMIT;

-- Output confirmation
DO $$
BEGIN
    RAISE NOTICE 'Document groups rollback completed successfully.';
    RAISE NOTICE 'Both document_groups and document_group_memberships tables have been dropped.';
END $$;