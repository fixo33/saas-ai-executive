# Caching Strategy Documentation

## Overview

The API implements Redis-based caching for company context data to improve performance and reduce database load. The caching system is designed with graceful degradation—the application continues to function normally even if Redis is unavailable.

## Architecture

### Components

1. **CacheService** (`src/common/services/cache.service.ts`)
   - Abstraction over Redis client (ioredis)
   - Handles connection management and error handling
   - Provides graceful degradation when Redis is unavailable

2. **CacheMetricsService** (`src/common/services/cache-metrics.service.ts`)
   - Tracks cache performance metrics
   - Records hits, misses, and latency statistics
   - Calculates percentiles (p50, p95, p99) for monitoring

3. **TenantContextService** (`src/modules/tenant/services/tenant-context.service.ts`)
   - Implements caching for company context retrieval
   - Automatically invalidates cache on context updates
   - Coalesces concurrent requests to prevent duplicate queries

## Cache Key Design

### Pattern

```
tenant:context:{tenantId}
```

### Examples

```
tenant:context:550e8400-e29b-41d4-a716-446655440000
tenant:context:123e4567-e89b-12d3-a456-426614174000
```

### Rationale

- **Namespaced**: Allows multiple cache types without conflicts
- **Tenant-scoped**: Automatic multi-tenant isolation
- **Simple format**: Easy to debug and monitor

## TTL Strategy

### Company Context: 1 hour (3600 seconds)

**Rationale:**
- Context data changes infrequently (updated manually by users)
- 1-hour TTL balances freshness with performance
- Cache is immediately invalidated on manual updates (write-through invalidation)

### Configuration

TTL is configurable via environment variable:

```bash
CACHE_TTL_SECONDS=3600  # Default: 1 hour
```

## Cache Invalidation

### Automatic Invalidation

Cache is automatically invalidated when:

1. **Context Updated** (`updateContext()`)
   - Partial or full context updates
   - Cache invalidated before response returned

2. **Context Field Updated** (`updateContextField()`)
   - Single field atomic updates
   - Immediate cache invalidation

3. **Context Reset** (`resetContext()`)
   - Context cleared to empty object
   - Cache invalidated

4. **Context Reverted** (`revertContext()`)
   - Rollback to previous version
   - Cache invalidated

### Manual Invalidation

Use the `invalidateContextCache(tenantId)` method:

```typescript
await tenantContextService.invalidateContextCache(tenantId)
```

## Request Coalescing

### Problem

Multiple concurrent requests for the same tenant context can cause duplicate database queries.

### Solution

The `TenantContextService` uses an in-memory Map to track pending requests:

```typescript
private pendingRequests = new Map<string, Promise<CompanyContextResponseDto>>()
```

### How It Works

1. First request arrives → Query starts → Promise stored in Map
2. Additional concurrent requests → Reuse existing Promise
3. Query completes → Result returned to all requesters → Promise removed from Map

### Benefits

- Reduces database load during traffic spikes
- Prevents race conditions
- No additional infrastructure required

## Performance Impact

### Latency Reduction

| Operation | Without Cache | With Cache (Hit) | Improvement |
|-----------|--------------|------------------|-------------|
| Get Context | ~100-150ms | <50ms | 50-100ms faster |

### Database Load Reduction

- **Estimated reduction**: ~80% fewer context queries
- **Benefit**: Lower database resource usage
- **Scalability**: Supports more concurrent users

### Cache Hit Rate Goals

- **Target**: >80% hit rate
- **Excellent**: >95% hit rate
- **Monitoring**: Track via `CacheMetricsService`

## Configuration

### Environment Variables

```bash
# Enable/disable caching
CACHE_ENABLED=true

# Cache TTL in seconds
CACHE_TTL_SECONDS=3600

# Redis connection URL
REDIS_URL=redis://localhost:6379

# Alternative: Individual Redis settings
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# Retry configuration
CACHE_MAX_RETRIES=3
CACHE_RETRY_DELAY_MS=1000
```

### Redis Setup

#### Development (Docker)

```bash
docker run -d -p 6379:6379 redis:latest
```

#### Development (Local)

```bash
# macOS
brew install redis
brew services start redis

# Ubuntu/Debian
sudo apt-get install redis-server
sudo systemctl start redis

# Windows
# Download from https://github.com/microsoftarchive/redis/releases
```

## Monitoring

### Cache Health Monitoring

To check Redis cache availability programmatically, use the `CacheService.isRedisAvailable()` method:

```typescript
const isHealthy = this.cacheService.isRedisAvailable()
```

You can also retrieve detailed stats:

```typescript
const stats = await this.cacheService.getStats()
// Returns: { available: boolean, enabled: boolean, info?: string }
```

**Note:** A dedicated `/health/redis` HTTP endpoint can be added in future if load balancer health checks require it.

### Metrics API

Get cache metrics programmatically:

```typescript
const metrics = tenantContextService.getMetrics()

console.log(metrics)
// {
//   hits: 950,
//   misses: 50,
//   hitRate: 95,
//   cacheLatency: {
//     p50: 12,
//     p95: 25,
//     p99: 40,
//     avg: 15,
//     count: 950
//   },
//   dbLatency: {
//     p50: 105,
//     p95: 145,
//     p99: 180,
//     avg: 120,
//     count: 50
//   }
// }
```

### Logs

Cache operations are logged at DEBUG level:

```
[CacheService] Cache hit: tenant:context:550e8400-e29b-41d4-a716-446655440000 (12ms)
[CacheService] Cache miss: tenant:context:550e8400-e29b-41d4-a716-446655440000
[CacheService] Cache populated: tenant:context:550e8400-e29b-41d4-a716-446655440000
[CacheService] Cache invalidated: tenant:context:550e8400-e29b-41d4-a716-446655440000
```

Set log level to DEBUG to see cache operations:

```bash
LOG_LEVEL=debug npm run start:dev
```

## Graceful Degradation

### Error Handling Philosophy

**Redis errors should NEVER break the API.**

### How It Works

1. **Connection Failures**: Service continues using database queries
2. **Operation Errors**: Logged as warnings, operations continue
3. **Cache Disabled**: All cache operations return immediately without errors

### Example Error Handling

```typescript
try {
  const cached = await this.cache.get(cacheKey)
  if (cached) {
    return cached
  }
} catch (error) {
  this.logger.warn(`Cache error: ${error.message}, falling back to DB`)
  // Continue to database query
}
```

### Testing Graceful Degradation

Test with Redis unavailable:

```bash
# Disable cache
CACHE_ENABLED=false npm run start:dev

# Or stop Redis
docker stop <redis-container-id>
```

The API should work normally, just slower.

## Troubleshooting

### Cache Not Working

**Check Redis connection:**

```bash
curl http://localhost:3001/health/redis
```

**Check environment variables:**

```bash
echo $CACHE_ENABLED
echo $REDIS_URL
```

**Check Redis is running:**

```bash
redis-cli ping
# Should return: PONG
```

### Low Cache Hit Rate

**Possible causes:**

1. **TTL too short**: Increase `CACHE_TTL_SECONDS`
2. **Frequent context updates**: Expected behavior
3. **Cold start**: Normal after deployment

**Monitor metrics:**

```typescript
const metrics = tenantContextService.getMetrics()
console.log(`Hit rate: ${metrics.hitRate}%`)
```

### High Latency Despite Cache

**Check cache latency vs DB latency:**

```typescript
const metrics = tenantContextService.getMetrics()
console.log(`Cache avg: ${metrics.cacheLatency.avg}ms`)
console.log(`DB avg: ${metrics.dbLatency.avg}ms`)
```

**If cache latency is high:**
- Check Redis server resources
- Check network latency to Redis
- Consider Redis optimization (persistence settings, memory limits)

## Best Practices

### DO

✅ Let the cache fail gracefully—don't break the application
✅ Monitor cache hit rates and latency
✅ Invalidate cache immediately after writes
✅ Use request coalescing for concurrent requests
✅ Log cache operations at DEBUG level

### DON'T

❌ Don't use cache for time-sensitive data (< 1 minute staleness tolerance)
❌ Don't store sensitive data without encryption
❌ Don't rely on cache for correctness—only performance
❌ Don't use `invalidatePattern()` frequently (it scans all keys)
❌ Don't flush cache in production (`flushAll()` is blocked)

## Future Optimizations

### Planned

- Cache warming on startup (pre-load tenant contexts)
- Prometheus metrics export for historical analysis
- Grafana dashboards for visualization
- Alert on cache hit rate <80%

### Possible

- Event-based cache invalidation via message queue
- Context version caching (separate from full context)
- Partial context updates (only cache changed fields)
- Multi-level caching (L1: in-memory, L2: Redis)

## References

- [Redis Documentation](https://redis.io/documentation)
- [ioredis GitHub](https://github.com/redis/ioredis)
- [NestJS Caching](https://docs.nestjs.com/techniques/caching)
- [Cache Invalidation Patterns](https://aws.amazon.com/builders-library/caching-challenges-and-strategies/)
