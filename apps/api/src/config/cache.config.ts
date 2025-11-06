/**
 * Cache configuration
 * Loads Redis connection settings and caching options from environment variables
 */
export const cacheConfig = {
  /**
   * Enable/disable caching globally
   * Set CACHE_ENABLED=false to disable caching (useful for debugging)
   * Default: true
   */
  enabled: process.env.CACHE_ENABLED !== 'false',

  /**
   * Default TTL (Time To Live) for cache entries in seconds
   * Default: 3600 seconds (1 hour)
   */
  ttl: parseInt(process.env.CACHE_TTL_SECONDS || '3600', 10),

  /**
   * Redis connection URL
   * Format: redis://[username:password@]host:port[/database]
   * Default: redis://localhost:6379
   */
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',

  /**
   * Redis connection host (alternative to URL)
   */
  redisHost: process.env.REDIS_HOST || 'localhost',

  /**
   * Redis connection port
   */
  redisPort: parseInt(process.env.REDIS_PORT || '6379', 10),

  /**
   * Redis password (if required)
   */
  redisPassword: process.env.REDIS_PASSWORD,

  /**
   * Redis database number
   */
  redisDb: parseInt(process.env.REDIS_DB || '0', 10),

  /**
   * Maximum number of retries for Redis operations
   */
  maxRetries: parseInt(process.env.CACHE_MAX_RETRIES || '3', 10),

  /**
   * Retry delay in milliseconds
   */
  retryDelay: parseInt(process.env.CACHE_RETRY_DELAY_MS || '1000', 10),
}
