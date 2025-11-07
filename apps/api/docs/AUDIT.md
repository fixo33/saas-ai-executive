# Audit Logging Documentation

## Overview

The audit logging system provides an immutable trail of all context modifications for security, compliance, and forensic analysis.

## Features

- **Immutable**: Logs cannot be modified or deleted by users
- **Comprehensive**: Captures all CRUD operations
- **Detailed**: Includes before/after snapshots, user info, IP, user agent
- **Queryable**: Indexed for efficient historical queries
- **Compliant**: Meets GDPR and SOC 2 requirements
- **Automated Cleanup**: 90-day retention with automatic purging

## Audit Log Structure

### Database Schema

```sql
CREATE TABLE audit_logs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  operation VARCHAR(50) NOT NULL,     -- CREATE, UPDATE, PATCH, DELETE, REVERT
  entity_type VARCHAR(50) NOT NULL,   -- CONTEXT, USER, DOCUMENT
  entity_id TEXT,                     -- ID of modified entity
  old_value JSONB,                    -- Previous state
  new_value JSONB,                    -- New state
  ip_address VARCHAR(45),             -- IPv4 or IPv6
  user_agent VARCHAR(500),            -- Browser/client info
  created_at TIMESTAMPTZ NOT NULL,    -- Timestamp

  INDEX (tenant_id, created_at),
  INDEX (user_id),
  INDEX (operation)
);
```

### Operation Types

- **CREATE**: New entity created
- **UPDATE**: Full entity update
- **PATCH**: Partial entity update
- **DELETE**: Entity deleted
- **REVERT**: Entity restored to previous version

### Entity Types

- **CONTEXT**: Company context modifications
- **USER**: User account changes (future)
- **DOCUMENT**: Document operations (future)

## Usage

### Service API

```typescript
import { AuditLogService } from '@/common/services/audit-log.service'

// Log a context operation
await auditLogService.logContextOperation({
  tenantId: 'tenant-123',
  userId: 'user-456',
  operation: 'UPDATE',
  oldValue: { description: 'Old description' },
  newValue: { description: 'New description' },
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
})

// Get audit logs for tenant
const result = await auditLogService.getAuditLogs('tenant-123', {
  limit: 50,
  offset: 0,
  operation: 'UPDATE',
  startDate: new Date('2025-01-01'),
  endDate: new Date('2025-01-31'),
})

// Get user activity
const userLogs = await auditLogService.getUserAuditLogs('user-456', 50)

// Get statistics
const stats = await auditLogService.getAuditStats('tenant-123')
// Returns: { total, byOperation, lastActivity }
```

### Automatic Logging

Context operations are automatically logged when using `TenantContextService`:

```typescript
// Automatically logged with full audit trail
await tenantContextService.updateContext(tenantId, newContext)
```

## Querying Audit Logs

### SQL Examples

```sql
-- Get all context updates for a tenant
SELECT * FROM audit_logs
WHERE tenant_id = 'tenant-123'
  AND entity_type = 'CONTEXT'
  AND operation = 'UPDATE'
ORDER BY created_at DESC
LIMIT 50;

-- Find who changed a specific field
SELECT
  user_id,
  operation,
  old_value->'description' as old_description,
  new_value->'description' as new_description,
  created_at
FROM audit_logs
WHERE tenant_id = 'tenant-123'
  AND old_value->'description' IS DISTINCT FROM new_value->'description'
ORDER BY created_at DESC;

-- Get activity summary per user
SELECT
  user_id,
  operation,
  COUNT(*) as count
FROM audit_logs
WHERE tenant_id = 'tenant-123'
  AND created_at >= NOW() - INTERVAL '30 days'
GROUP BY user_id, operation
ORDER BY count DESC;

-- Detect suspicious patterns
SELECT
  user_id,
  ip_address,
  COUNT(*) as failed_attempts
FROM audit_logs
WHERE operation = 'CREATE'
  AND created_at >= NOW() - INTERVAL '1 hour'
GROUP BY user_id, ip_address
HAVING COUNT(*) > 20;
```

### API Endpoints (Future)

```typescript
// GET /api/audit-logs?tenantId=xxx&limit=50&operation=UPDATE
// Returns paginated audit logs

// GET /api/audit-logs/stats?tenantId=xxx
// Returns audit statistics

// GET /api/audit-logs/export?tenantId=xxx&format=csv
// Exports audit logs (GDPR requirement)
```

## Retention Policy

### Automatic Cleanup

- **Retention Period**: 90 days by default
- **Cleanup Schedule**: Daily at 2:00 AM
- **Task**: `CleanupAuditLogsTask`
- **Location**: `apps/api/src/schedules/tasks/cleanup-audit-logs.task.ts`

### Manual Cleanup

```typescript
// Delete logs older than 90 days
const deletedCount = await auditLogService.cleanupOldLogs(90)

// Delete logs older than 30 days (custom retention)
const deletedCount = await auditLogService.cleanupOldLogs(30)
```

### Configuration

```typescript
// In environment variables
AUDIT_LOG_RETENTION_DAYS=90  // Default: 90 days
```

## Security Considerations

### Immutability

- Audit logs **CANNOT** be modified after creation
- No UPDATE or DELETE operations allowed via API
- Only system tasks can purge old logs
- Database constraints enforce immutability

### Access Control

- Only authenticated users can create logs (automatic)
- Only tenant admins can view logs (future)
- Only system admins can export logs
- No user can delete logs before retention expires

### Data Privacy

- Sensitive fields should be excluded from snapshots
- PII should be masked in logs
- Old logs are securely deleted after retention
- GDPR right-to-deletion honored

## Compliance

### GDPR

- **Right to Access**: Users can export their audit logs
- **Right to Deletion**: Logs deleted after retention period
- **Data Minimization**: Only necessary data stored
- **Accountability**: Complete audit trail maintained

### SOC 2

- **CC6.1**: Logs all authorized/unauthorized access attempts
- **CC6.2**: Immutable audit trail prevents tampering
- **CC6.3**: Logs include who, what, when, where
- **CC7.2**: Monitoring and alerting on audit events

## Monitoring & Alerting

### Key Metrics

1. **Log Volume**: Logs created per hour
2. **Operation Distribution**: CREATE vs UPDATE vs DELETE
3. **Failure Rates**: Failed operations per user/tenant
4. **Suspicious Patterns**: Unusual activity (>20 ops/hour)

### Alert Triggers

```typescript
// Example: Alert on suspicious activity
if (logsLastHour > 50) {
  alertSecurityTeam({
    level: 'WARNING',
    message: 'Unusually high audit log volume',
    tenantId,
    userId,
    count: logsLastHour,
  })
}
```

## Troubleshooting

### Log Not Created

**Symptoms**: Operation succeeded but no audit log

**Causes**:
1. AuditLogService not injected
2. Database connection failed
3. Transaction rolled back

**Solution**:
```typescript
// Audit logging errors are caught and logged, not thrown
// Check application logs for errors:
grep "Failed to create audit log" logs/app.log
```

### Logs Growing Too Large

**Symptoms**: `audit_logs` table exceeds 10GB

**Causes**:
1. Retention period too long
2. High activity tenant
3. Cleanup task not running

**Solution**:
```bash
# Check cleanup task status
grep "audit logs cleanup" logs/app.log

# Manually trigger cleanup
curl -X POST http://localhost:3001/admin/cleanup-audit-logs

# Reduce retention period
export AUDIT_LOG_RETENTION_DAYS=30
```

### Query Performance

**Symptoms**: Slow audit log queries

**Causes**:
1. Missing indexes
2. Large date range
3. Full table scan

**Solution**:
```sql
-- Verify indexes exist
SELECT * FROM pg_indexes
WHERE tablename = 'audit_logs';

-- Add missing indexes if needed
CREATE INDEX IF NOT EXISTS audit_logs_tenant_created
ON audit_logs(tenant_id, created_at DESC);

-- Use pagination
SELECT * FROM audit_logs
WHERE tenant_id = 'xxx'
ORDER BY created_at DESC
LIMIT 50 OFFSET 0;
```

## Best Practices

1. **Always log mutations**: Every create/update/delete
2. **Include context**: IP address, user agent, tenant ID
3. **Capture snapshots**: Before and after states
4. **Don't log sensitive data**: Exclude passwords, tokens
5. **Monitor volume**: Alert on unusual activity
6. **Test retention**: Verify cleanup task works
7. **Secure access**: Only authorized users view logs
8. **Export capability**: Support GDPR data exports

## Future Enhancements

- [ ] Real-time audit log streaming
- [ ] Advanced search and filtering UI
- [ ] Anomaly detection algorithms
- [ ] Integration with SIEM tools
- [ ] Automated compliance reports
- [ ] Audit log encryption at rest
- [ ] Multi-region replication
