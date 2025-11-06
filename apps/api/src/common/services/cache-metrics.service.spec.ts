import { Test, TestingModule } from '@nestjs/testing'
import { CacheMetricsService } from './cache-metrics.service'

describe('CacheMetricsService', () => {
  let service: CacheMetricsService

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CacheMetricsService],
    }).compile()

    service = module.get<CacheMetricsService>(CacheMetricsService)
  })

  afterEach(() => {
    service.reset()
  })

  describe('recordCacheHit()', () => {
    it('should increment hit counter', () => {
      service.recordCacheHit('context', 10)
      service.recordCacheHit('context', 15)

      const metrics = service.getMetrics('context')
      expect(metrics.hits).toBe(2)
    })

    it('should record latency', () => {
      service.recordCacheHit('context', 10)
      service.recordCacheHit('context', 20)
      service.recordCacheHit('context', 30)

      const metrics = service.getMetrics('context')
      expect(metrics.cacheLatency.count).toBe(3)
      expect(metrics.cacheLatency.avg).toBe(20)
    })
  })

  describe('recordCacheMiss()', () => {
    it('should increment miss counter', () => {
      service.recordCacheMiss('context')
      service.recordCacheMiss('context')

      const metrics = service.getMetrics('context')
      expect(metrics.misses).toBe(2)
    })
  })

  describe('recordDbLatency()', () => {
    it('should record database query latency', () => {
      service.recordDbLatency('context', 100)
      service.recordDbLatency('context', 150)

      const metrics = service.getMetrics('context')
      expect(metrics.dbLatency.count).toBe(2)
      expect(metrics.dbLatency.avg).toBe(125)
    })
  })

  describe('getHitRate()', () => {
    it('should calculate correct hit rate', () => {
      service.recordCacheHit('context', 10)
      service.recordCacheHit('context', 10)
      service.recordCacheHit('context', 10)
      service.recordCacheMiss('context')

      const hitRate = service.getHitRate('context')
      expect(hitRate).toBe(75) // 3 hits / 4 total = 75%
    })

    it('should return 0 when no hits or misses', () => {
      const hitRate = service.getHitRate('context')
      expect(hitRate).toBe(0)
    })

    it('should return 100 when all hits', () => {
      service.recordCacheHit('context', 10)
      service.recordCacheHit('context', 10)

      const hitRate = service.getHitRate('context')
      expect(hitRate).toBe(100)
    })

    it('should return 0 when all misses', () => {
      service.recordCacheMiss('context')
      service.recordCacheMiss('context')

      const hitRate = service.getHitRate('context')
      expect(hitRate).toBe(0)
    })
  })

  describe('getLatencyStats()', () => {
    it('should calculate correct percentiles', () => {
      // Add latencies: 10, 20, 30, 40, 50, 60, 70, 80, 90, 100
      for (let i = 1; i <= 10; i++) {
        service.recordCacheHit('context', i * 10)
      }

      const stats = service.getLatencyStats('context')
      expect(stats.p50).toBe(50) // Median
      expect(stats.p95).toBe(100) // 95th percentile (10 values, ceil(9.5)=10)
      expect(stats.p99).toBe(100) // 99th percentile (10 values, ceil(9.9)=10)
      expect(stats.avg).toBe(55) // Average
      expect(stats.count).toBe(10)
    })

    it('should return zeros when no data', () => {
      const stats = service.getLatencyStats('context')
      expect(stats.p50).toBe(0)
      expect(stats.p95).toBe(0)
      expect(stats.p99).toBe(0)
      expect(stats.avg).toBe(0)
      expect(stats.count).toBe(0)
    })

    it('should handle single data point', () => {
      service.recordCacheHit('context', 100)

      const stats = service.getLatencyStats('context')
      expect(stats.p50).toBe(100)
      expect(stats.p95).toBe(100)
      expect(stats.p99).toBe(100)
      expect(stats.avg).toBe(100)
      expect(stats.count).toBe(1)
    })
  })

  describe('getDbLatencyStats()', () => {
    it('should calculate DB latency statistics', () => {
      service.recordDbLatency('context', 100)
      service.recordDbLatency('context', 200)
      service.recordDbLatency('context', 300)

      const stats = service.getDbLatencyStats('context')
      expect(stats.avg).toBe(200)
      expect(stats.count).toBe(3)
    })
  })

  describe('getMetrics()', () => {
    it('should return complete metrics summary', () => {
      service.recordCacheHit('context', 10)
      service.recordCacheHit('context', 20)
      service.recordCacheMiss('context')
      service.recordDbLatency('context', 100)

      const metrics = service.getMetrics('context')

      expect(metrics.hits).toBe(2)
      expect(metrics.misses).toBe(1)
      expect(metrics.hitRate).toBe(66.66666666666666)
      expect(metrics.cacheLatency.count).toBe(2)
      expect(metrics.dbLatency.count).toBe(1)
    })

    it('should return zeros for resource with no metrics', () => {
      const metrics = service.getMetrics('nonexistent')

      expect(metrics.hits).toBe(0)
      expect(metrics.misses).toBe(0)
      expect(metrics.hitRate).toBe(0)
      expect(metrics.cacheLatency.count).toBe(0)
      expect(metrics.dbLatency.count).toBe(0)
    })
  })

  describe('getAllMetrics()', () => {
    it('should return metrics for all resources', () => {
      service.recordCacheHit('context', 10)
      service.recordCacheHit('documents', 20)

      const allMetrics = service.getAllMetrics()

      expect(allMetrics.has('context')).toBe(true)
      expect(allMetrics.has('documents')).toBe(true)
      expect(allMetrics.size).toBe(2)
    })

    it('should return empty map when no metrics', () => {
      const allMetrics = service.getAllMetrics()

      expect(allMetrics.size).toBe(0)
    })
  })

  describe('reset()', () => {
    it('should clear all metrics', () => {
      service.recordCacheHit('context', 10)
      service.recordCacheMiss('context')

      service.reset()

      const metrics = service.getMetrics('context')
      expect(metrics.hits).toBe(0)
      expect(metrics.misses).toBe(0)
    })
  })

  describe('logMetrics()', () => {
    it('should log metrics for specific resource', () => {
      const logSpy = jest.spyOn(service['logger'], 'log')

      service.recordCacheHit('context', 10)
      service.logMetrics('context')

      expect(logSpy).toHaveBeenCalled()
    })

    it('should log all metrics when no resource specified', () => {
      const logSpy = jest.spyOn(service['logger'], 'log')

      service.recordCacheHit('context', 10)
      service.recordCacheHit('documents', 20)
      service.logMetrics()

      expect(logSpy).toHaveBeenCalled()
    })
  })

  describe('performance validation', () => {
    it('should verify cache latency is lower than DB latency', () => {
      // Simulate cache hits (fast)
      service.recordCacheHit('context', 10)
      service.recordCacheHit('context', 15)
      service.recordCacheHit('context', 20)

      // Simulate DB queries (slow)
      service.recordDbLatency('context', 100)
      service.recordDbLatency('context', 150)
      service.recordDbLatency('context', 200)

      const metrics = service.getMetrics('context')

      // Cache should be significantly faster than DB
      expect(metrics.cacheLatency.avg).toBeLessThan(50)
      expect(metrics.dbLatency.avg).toBeGreaterThan(100)
      expect(metrics.cacheLatency.avg).toBeLessThan(metrics.dbLatency.avg)
    })

    it('should track high cache hit rates', () => {
      // Simulate 95% hit rate
      for (let i = 0; i < 95; i++) {
        service.recordCacheHit('context', 10)
      }
      for (let i = 0; i < 5; i++) {
        service.recordCacheMiss('context')
      }

      const hitRate = service.getHitRate('context')
      expect(hitRate).toBe(95)
    })
  })
})
