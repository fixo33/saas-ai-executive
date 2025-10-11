-- Update TenantUsage table fields to match new schema requirements
-- Story 5.7: Create Usage Tracking Tables and Schema

-- Rename documents_uploaded to documents_count
ALTER TABLE tenant_usage RENAME COLUMN documents_uploaded TO documents_count;

-- Add new messages_total field with default value 0
ALTER TABLE tenant_usage ADD COLUMN messages_total INTEGER NOT NULL DEFAULT 0;

-- Rename last_monthly_reset to usage_reset_date
ALTER TABLE tenant_usage RENAME COLUMN last_monthly_reset TO usage_reset_date;

-- Verify the updated table structure
-- Updated tenant_usage table should now have:
-- - documents_count (renamed from documents_uploaded)
-- - messages_this_month (unchanged)
-- - messages_total (new field)
-- - usage_reset_date (renamed from last_monthly_reset)
-- - last_message_at (unchanged)