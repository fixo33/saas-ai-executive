import { Test, TestingModule } from '@nestjs/testing'

// Create a mock Redis class
const mockRedisInstance = {
  get: jest.fn(),
  setex: jest.fn(),
  del: jest.fn(),
  keys: jest.fn(),
  exists: jest.fn(),
  ttl: jest.fn(),
  info: jest.fn(),
  flushall: jest.fn(),
  quit: jest.fn(),
  on: jest.fn(function (this: any, event: string, handler: Function) {
    if (event === 'connect' || event === 'ready') {
      // Simulate successful connection
      setTimeout(() => handler(), 0)
    }
    return this
  }),
}

// CRITICAL: Mock config module BEFORE importing CacheService
// This prevents real Redis connection attempts during test initialization
jest.mock('../../config/cache.config', () => ({
  cacheConfig: {
    enabled: true, // Enable cache for tests (we'll inject mock Redis)
    ttl: 3600,
    redisUrl: 'redis://test', // Invalid URL prevents real connections
    redisHost: 'test-host',
    redisPort: 9999, // Non-standard port
    redisPassword: undefined,
    redisDb: 0,
    maxRetries: 0, // CRITICAL: Zero retries prevents long timeouts
    retryDelay: 1,
  },
}))

// Mock ioredis module
jest.mock('ioredis', () => {
  return jest.fn().mockImplementation(() => mockRedisInstance)
})

// Import AFTER mocks are configured
import { CacheService } from './cache.service'

describe('CacheService', () => {
  let service: CacheService

  beforeEach(async () => {
    // Clear all mocks
    jest.clearAllMocks()

    // Create module - constructor won't try to connect because cacheConfig.enabled = false
    const module: TestingModule = await Test.createTestingModule({
      providers: [CacheService],
    }).compile()

    service = module.get<CacheService>(CacheService)

    // Manually inject mock Redis instance and mark as available for tests
    // This allows us to test Redis operations without real connections
    ;(service as any).redis = mockRedisInstance
    ;(service as any).isAvailable = true
  })

  describe('get()', () => {
    it('should return cached value when key exists', async () => {
      const testData = { foo: 'bar' }
      mockRedisInstance.get.mockResolvedValue(JSON.stringify(testData))

      const result = await service.get('test-key')

      expect(result).toEqual(testData)
      expect(mockRedisInstance.get).toHaveBeenCalledWith('test-key')
    })

    it('should return null when key does not exist', async () => {
      mockRedisInstance.get.mockResolvedValue(null)

      const result = await service.get('missing-key')

      expect(result).toBeNull()
    })

    it('should return null and log warning on Redis error', async () => {
      mockRedisInstance.get.mockRejectedValue(new Error('Redis connection error'))

      const result = await service.get('test-key')

      expect(result).toBeNull()
    })

    it('should return null when Redis is not available', async () => {
      ;(service as any).isAvailable = false

      const result = await service.get('test-key')

      expect(result).toBeNull()
      expect(mockRedisInstance.get).not.toHaveBeenCalled()
    })
  })

  describe('set()', () => {
    it('should store value in cache with TTL', async () => {
      const testData = { foo: 'bar' }
      mockRedisInstance.setex.mockResolvedValue('OK')

      await service.set('test-key', testData, 3600)

      expect(mockRedisInstance.setex).toHaveBeenCalledWith(
        'test-key',
        3600,
        JSON.stringify(testData),
      )
    })

    it('should use default TTL when not specified', async () => {
      mockRedisInstance.setex.mockResolvedValue('OK')

      await service.set('test-key', { foo: 'bar' })

      expect(mockRedisInstance.setex).toHaveBeenCalledWith(
        'test-key',
        3600, // Default from config
        expect.any(String),
      )
    })

    it('should not throw on Redis error', async () => {
      mockRedisInstance.setex.mockRejectedValue(new Error('Redis error'))

      await expect(service.set('test-key', { foo: 'bar' })).resolves.not.toThrow()
    })

    it('should not call Redis when not available', async () => {
      ;(service as any).isAvailable = false

      await service.set('test-key', { foo: 'bar' })

      expect(mockRedisInstance.setex).not.toHaveBeenCalled()
    })
  })

  describe('del()', () => {
    it('should delete single key', async () => {
      mockRedisInstance.del.mockResolvedValue(1)

      const result = await service.del('test-key')

      expect(result).toBe(1)
      expect(mockRedisInstance.del).toHaveBeenCalledWith('test-key')
    })

    it('should delete multiple keys', async () => {
      mockRedisInstance.del.mockResolvedValue(3)

      const result = await service.del(['key1', 'key2', 'key3'])

      expect(result).toBe(3)
      expect(mockRedisInstance.del).toHaveBeenCalledWith('key1', 'key2', 'key3')
    })

    it('should return 0 when empty array provided', async () => {
      const result = await service.del([])

      expect(result).toBe(0)
      expect(mockRedisInstance.del).not.toHaveBeenCalled()
    })

    it('should return 0 on Redis error', async () => {
      mockRedisInstance.del.mockRejectedValue(new Error('Redis error'))

      const result = await service.del('test-key')

      expect(result).toBe(0)
    })
  })

  describe('invalidatePattern()', () => {
    it('should delete keys matching pattern', async () => {
      mockRedisInstance.keys.mockResolvedValue(['key1', 'key2', 'key3'])
      mockRedisInstance.del.mockResolvedValue(3)

      const result = await service.invalidatePattern('tenant:*')

      expect(mockRedisInstance.keys).toHaveBeenCalledWith('tenant:*')
      expect(mockRedisInstance.del).toHaveBeenCalledWith('key1', 'key2', 'key3')
      expect(result).toBe(3)
    })

    it('should return 0 when no keys match pattern', async () => {
      mockRedisInstance.keys.mockResolvedValue([])

      const result = await service.invalidatePattern('tenant:*')

      expect(result).toBe(0)
      expect(mockRedisInstance.del).not.toHaveBeenCalled()
    })

    it('should handle Redis error gracefully', async () => {
      mockRedisInstance.keys.mockRejectedValue(new Error('Redis error'))

      const result = await service.invalidatePattern('tenant:*')

      expect(result).toBe(0)
    })
  })

  describe('exists()', () => {
    it('should return true when key exists', async () => {
      mockRedisInstance.exists.mockResolvedValue(1)

      const result = await service.exists('test-key')

      expect(result).toBe(true)
    })

    it('should return false when key does not exist', async () => {
      mockRedisInstance.exists.mockResolvedValue(0)

      const result = await service.exists('test-key')

      expect(result).toBe(false)
    })
  })

  describe('ttl()', () => {
    it('should return TTL for key', async () => {
      mockRedisInstance.ttl.mockResolvedValue(3600)

      const result = await service.ttl('test-key')

      expect(result).toBe(3600)
    })

    it('should return -2 when key does not exist', async () => {
      mockRedisInstance.ttl.mockResolvedValue(-2)

      const result = await service.ttl('test-key')

      expect(result).toBe(-2)
    })
  })

  describe('isRedisAvailable()', () => {
    it('should return true when Redis is available', () => {
      ;(service as any).isAvailable = true

      expect(service.isRedisAvailable()).toBe(true)
    })

    it('should return false when cache is disabled', () => {
      process.env.CACHE_ENABLED = 'false'
      const disabledService = new CacheService()

      expect(disabledService.isRedisAvailable()).toBe(false)
    })

    it('should return false when Redis is not available', () => {
      ;(service as any).isAvailable = false

      expect(service.isRedisAvailable()).toBe(false)
    })
  })

  describe('getStats()', () => {
    it('should return stats when Redis is available', async () => {
      ;(service as any).isAvailable = true
      mockRedisInstance.info.mockResolvedValue('# Stats\ntotal_commands_processed:100')

      const stats = await service.getStats()

      expect(stats.available).toBe(true)
      expect(stats.enabled).toBe(true)
      expect(stats.info).toBeDefined()
    })

    it('should return basic stats when Redis is not available', async () => {
      ;(service as any).isAvailable = false

      const stats = await service.getStats()

      expect(stats.available).toBe(false)
      expect(stats.info).toBeUndefined()
    })
  })

  describe('flushAll()', () => {
    it('should flush all cache entries in non-production', async () => {
      process.env.NODE_ENV = 'development'
      mockRedisInstance.flushall.mockResolvedValue('OK')

      await service.flushAll()

      expect(mockRedisInstance.flushall).toHaveBeenCalled()
    })

    it('should not flush in production', async () => {
      process.env.NODE_ENV = 'production'

      await service.flushAll()

      expect(mockRedisInstance.flushall).not.toHaveBeenCalled()
    })
  })

  describe('onModuleDestroy()', () => {
    it('should close Redis connection gracefully', async () => {
      mockRedisInstance.quit.mockResolvedValue('OK')

      await service.onModuleDestroy()

      expect(mockRedisInstance.quit).toHaveBeenCalled()
    })

    it('should handle quit errors gracefully', async () => {
      mockRedisInstance.quit.mockRejectedValue(new Error('Connection already closed'))

      await expect(service.onModuleDestroy()).resolves.not.toThrow()
    })
  })

  describe('graceful degradation', () => {
    it('should continue working when CACHE_ENABLED=false', async () => {
      process.env.CACHE_ENABLED = 'false'
      const disabledService = new CacheService()

      // All operations should work without errors
      await expect(disabledService.get('key')).resolves.toBeNull()
      await expect(disabledService.set('key', 'value')).resolves.not.toThrow()
      await expect(disabledService.del('key')).resolves.toBe(0)
    })

    it('should fallback to working state on Redis failure', async () => {
      mockRedisInstance.get.mockRejectedValue(new Error('Connection lost'))
      mockRedisInstance.setex.mockRejectedValue(new Error('Connection lost'))

      // Should not throw errors
      await expect(service.get('key')).resolves.toBeNull()
      await expect(service.set('key', 'value')).resolves.not.toThrow()
    })
  })
})
