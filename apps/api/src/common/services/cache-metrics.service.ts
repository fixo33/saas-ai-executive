import { Injectable, Logger } from '@nestjs/common'

/**
 * Service for tracking cache performance metrics
 * Records cache hits, misses, and latency for monitoring
 */
@Injectable()
export class CacheMetricsService {
  private readonly logger = new Logger(CacheMetricsService.name)

  // In-memory metrics storage
  private metrics = {
    hits: new Map<string, number>(),
    misses: new Map<string, number>(),
    latencies: new Map<string, number[]>(),
    dbLatencies: new Map<string, number[]>(),
  }

  /**
   * Record a cache hit
   * @param resource Resource type (e.g., 'context')
   * @param latencyMs Latency in milliseconds
   */
  recordCacheHit(resource: string, latencyMs: number): void {
    // Increment hit counter
    const currentHits = this.metrics.hits.get(resource) || 0
    this.metrics.hits.set(resource, currentHits + 1)

    // Record latency
    if (!this.metrics.latencies.has(resource)) {
      this.metrics.latencies.set(resource, [])
    }
    this.metrics.latencies.get(resource)!.push(latencyMs)

    // Log cache hit at debug level
    this.logger.debug(
      `Cache hit: ${resource} (latency: ${latencyMs}ms, total hits: ${currentHits + 1})`,
    )
  }

  /**
   * Record a cache miss
   * @param resource Resource type (e.g., 'context')
   */
  recordCacheMiss(resource: string): void {
    const currentMisses = this.metrics.misses.get(resource) || 0
    this.metrics.misses.set(resource, currentMisses + 1)

    this.logger.debug(
      `Cache miss: ${resource} (total misses: ${currentMisses + 1})`,
    )
  }

  /**
   * Record database query latency (for comparison with cache)
   * @param resource Resource type
   * @param latencyMs Latency in milliseconds
   */
  recordDbLatency(resource: string, latencyMs: number): void {
    if (!this.metrics.dbLatencies.has(resource)) {
      this.metrics.dbLatencies.set(resource, [])
    }
    this.metrics.dbLatencies.get(resource)!.push(latencyMs)

    this.logger.debug(`DB query: ${resource} (latency: ${latencyMs}ms)`)
  }

  /**
   * Get cache hit rate for a resource
   * @param resource Resource type
   * @returns Hit rate as percentage (0-100)
   */
  getHitRate(resource: string): number {
    const hits = this.metrics.hits.get(resource) || 0
    const misses = this.metrics.misses.get(resource) || 0
    const total = hits + misses

    if (total === 0) {
      return 0
    }

    return (hits / total) * 100
  }

  /**
   * Calculate percentile from latency array
   * @param latencies Array of latency values
   * @param percentile Percentile to calculate (e.g., 50, 95, 99)
   * @returns Percentile value
   */
  private calculatePercentile(latencies: number[], percentile: number): number {
    if (latencies.length === 0) {
      return 0
    }

    const sorted = [...latencies].sort((a, b) => a - b)
    const index = Math.ceil((percentile / 100) * sorted.length) - 1
    return sorted[Math.max(0, index)]
  }

  /**
   * Get latency statistics for a resource
   * @param resource Resource type
   * @returns Latency statistics (p50, p95, p99, avg)
   */
  getLatencyStats(resource: string): {
    p50: number
    p95: number
    p99: number
    avg: number
    count: number
  } {
    const latencies = this.metrics.latencies.get(resource) || []

    if (latencies.length === 0) {
      return { p50: 0, p95: 0, p99: 0, avg: 0, count: 0 }
    }

    const sum = latencies.reduce((a, b) => a + b, 0)
    const avg = sum / latencies.length

    return {
      p50: this.calculatePercentile(latencies, 50),
      p95: this.calculatePercentile(latencies, 95),
      p99: this.calculatePercentile(latencies, 99),
      avg: Math.round(avg * 100) / 100,
      count: latencies.length,
    }
  }

  /**
   * Get DB latency statistics for comparison
   * @param resource Resource type
   * @returns DB latency statistics
   */
  getDbLatencyStats(resource: string): {
    p50: number
    p95: number
    p99: number
    avg: number
    count: number
  } {
    const latencies = this.metrics.dbLatencies.get(resource) || []

    if (latencies.length === 0) {
      return { p50: 0, p95: 0, p99: 0, avg: 0, count: 0 }
    }

    const sum = latencies.reduce((a, b) => a + b, 0)
    const avg = sum / latencies.length

    return {
      p50: this.calculatePercentile(latencies, 50),
      p95: this.calculatePercentile(latencies, 95),
      p99: this.calculatePercentile(latencies, 99),
      avg: Math.round(avg * 100) / 100,
      count: latencies.length,
    }
  }

  /**
   * Get all metrics for a resource
   * @param resource Resource type
   * @returns Complete metrics summary
   */
  getMetrics(resource: string): {
    hits: number
    misses: number
    hitRate: number
    cacheLatency: {
      p50: number
      p95: number
      p99: number
      avg: number
      count: number
    }
    dbLatency: {
      p50: number
      p95: number
      p99: number
      avg: number
      count: number
    }
  } {
    return {
      hits: this.metrics.hits.get(resource) || 0,
      misses: this.metrics.misses.get(resource) || 0,
      hitRate: this.getHitRate(resource),
      cacheLatency: this.getLatencyStats(resource),
      dbLatency: this.getDbLatencyStats(resource),
    }
  }

  /**
   * Get all metrics for all resources
   * @returns All metrics grouped by resource
   */
  getAllMetrics(): Map<string, any> {
    const allResources = new Set([
      ...this.metrics.hits.keys(),
      ...this.metrics.misses.keys(),
      ...this.metrics.latencies.keys(),
      ...this.metrics.dbLatencies.keys(),
    ])

    const result = new Map<string, any>()
    allResources.forEach((resource) => {
      result.set(resource, this.getMetrics(resource))
    })

    return result
  }

  /**
   * Reset all metrics (useful for testing)
   */
  reset(): void {
    this.metrics.hits.clear()
    this.metrics.misses.clear()
    this.metrics.latencies.clear()
    this.metrics.dbLatencies.clear()
    this.logger.log('Metrics reset')
  }

  /**
   * Log metrics summary
   * @param resource Optional resource to log (logs all if not provided)
   */
  logMetrics(resource?: string): void {
    if (resource) {
      const metrics = this.getMetrics(resource)
      this.logger.log(
        `Metrics for ${resource}: ${JSON.stringify(metrics, null, 2)}`,
      )
    } else {
      const allMetrics = this.getAllMetrics()
      this.logger.log(
        `All metrics: ${JSON.stringify(Object.fromEntries(allMetrics), null, 2)}`,
      )
    }
  }
}
