import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common'
import Redis from 'ioredis'
import { cacheConfig } from '../../config/cache.config'

/**
 * Cache service abstraction over Redis
 * Provides graceful degradation when Redis is unavailable
 */
@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name)
  private redis: Redis | null = null
  private isAvailable = false

  constructor() {
    if (!cacheConfig.enabled) {
      this.logger.warn('Cache is disabled via CACHE_ENABLED=false')
      return
    }

    try {
      // Initialize Redis client
      this.redis = new Redis(cacheConfig.redisUrl, {
        maxRetriesPerRequest: cacheConfig.maxRetries,
        retryStrategy: (times: number) => {
          if (times > cacheConfig.maxRetries) {
            this.logger.error(
              `Redis connection failed after ${cacheConfig.maxRetries} retries`,
            )
            this.isAvailable = false
            return null // Stop retrying
          }
          return Math.min(times * cacheConfig.retryDelay, 3000)
        },
      })

      // Handle Redis events
      this.redis.on('connect', () => {
        this.logger.log('Redis connected successfully')
        this.isAvailable = true
      })

      this.redis.on('ready', () => {
        this.logger.log('Redis ready to accept commands')
        this.isAvailable = true
      })

      this.redis.on('error', (error) => {
        this.logger.warn(`Redis error: ${error.message}`)
        this.isAvailable = false
      })

      this.redis.on('close', () => {
        this.logger.warn('Redis connection closed')
        this.isAvailable = false
      })

      this.redis.on('reconnecting', () => {
        this.logger.log('Redis reconnecting...')
      })
    } catch (error) {
      this.logger.error(`Failed to initialize Redis: ${error.message}`)
      this.redis = null
      this.isAvailable = false
    }
  }

  /**
   * Get a value from cache
   * @param key Cache key
   * @returns Cached value or null if not found
   */
  async get<T>(key: string): Promise<T | null> {
    if (!this.isRedisAvailable()) {
      return null
    }

    try {
      const value = await this.redis!.get(key)
      if (!value) {
        return null
      }
      return JSON.parse(value) as T
    } catch (error) {
      this.logger.warn(`Cache get error for key "${key}": ${error.message}`)
      return null
    }
  }

  /**
   * Set a value in cache with TTL
   * @param key Cache key
   * @param value Value to cache
   * @param ttlSeconds Time to live in seconds (default from config)
   */
  async set<T>(
    key: string,
    value: T,
    ttlSeconds: number = cacheConfig.ttl,
  ): Promise<void> {
    if (!this.isRedisAvailable()) {
      return
    }

    try {
      const serialized = JSON.stringify(value)
      await this.redis!.setex(key, ttlSeconds, serialized)
    } catch (error) {
      this.logger.warn(`Cache set error for key "${key}": ${error.message}`)
    }
  }

  /**
   * Delete a single key or multiple keys from cache
   * @param keys Single key or array of keys to delete
   * @returns Number of keys deleted
   */
  async del(keys: string | string[]): Promise<number> {
    if (!this.isRedisAvailable()) {
      return 0
    }

    try {
      const keyArray = Array.isArray(keys) ? keys : [keys]
      if (keyArray.length === 0) {
        return 0
      }
      return await this.redis!.del(...keyArray)
    } catch (error) {
      this.logger.warn(`Cache delete error: ${error.message}`)
      return 0
    }
  }

  /**
   * Invalidate cache entries by pattern
   * WARNING: Use with caution - scans all keys (slow for large datasets)
   * @param pattern Key pattern (e.g., "tenant:context:*")
   * @returns Number of keys deleted
   */
  async invalidatePattern(pattern: string): Promise<number> {
    if (!this.isRedisAvailable()) {
      return 0
    }

    try {
      const keys = await this.redis!.keys(pattern)
      if (keys.length === 0) {
        return 0
      }
      return await this.redis!.del(...keys)
    } catch (error) {
      this.logger.warn(
        `Cache pattern invalidation error for "${pattern}": ${error.message}`,
      )
      return 0
    }
  }

  /**
   * Check if a key exists in cache
   * @param key Cache key
   * @returns True if key exists
   */
  async exists(key: string): Promise<boolean> {
    if (!this.isRedisAvailable()) {
      return false
    }

    try {
      const result = await this.redis!.exists(key)
      return result === 1
    } catch (error) {
      this.logger.warn(`Cache exists check error for "${key}": ${error.message}`)
      return false
    }
  }

  /**
   * Get remaining TTL for a key
   * @param key Cache key
   * @returns TTL in seconds, -1 if no TTL, -2 if key doesn't exist
   */
  async ttl(key: string): Promise<number> {
    if (!this.isRedisAvailable()) {
      return -2
    }

    try {
      return await this.redis!.ttl(key)
    } catch (error) {
      this.logger.warn(`Cache TTL check error for "${key}": ${error.message}`)
      return -2
    }
  }

  /**
   * Check if Redis is available and cache is enabled
   */
  isRedisAvailable(): boolean {
    if (!cacheConfig.enabled) {
      return false
    }
    if (!this.redis) {
      return false
    }
    return this.isAvailable
  }

  /**
   * Get cache statistics
   * @returns Cache statistics object
   */
  async getStats(): Promise<{
    available: boolean
    enabled: boolean
    info?: any
  }> {
    const stats = {
      available: this.isAvailable,
      enabled: cacheConfig.enabled,
    }

    if (this.isRedisAvailable()) {
      try {
        const info = await this.redis!.info('stats')
        return { ...stats, info }
      } catch (error) {
        this.logger.warn(`Failed to get Redis stats: ${error.message}`)
      }
    }

    return stats
  }

  /**
   * Flush all cache entries (USE WITH CAUTION)
   * Only available in non-production environments
   */
  async flushAll(): Promise<void> {
    if (!this.isRedisAvailable()) {
      return
    }

    if (process.env.NODE_ENV === 'production') {
      this.logger.error('flushAll() is not allowed in production')
      return
    }

    try {
      await this.redis!.flushall()
      this.logger.warn('Cache flushed: all entries deleted')
    } catch (error) {
      this.logger.error(`Cache flush error: ${error.message}`)
    }
  }

  /**
   * Cleanup on module destroy
   */
  async onModuleDestroy() {
    if (this.redis) {
      try {
        await this.redis.quit()
        this.logger.log('Redis connection closed gracefully')
      } catch (error) {
        this.logger.warn(`Error closing Redis connection: ${error.message}`)
      }
    }
  }
}
