import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import { join } from 'path';

export interface CacheEntry {
  transcription: string;
  confidence: number;
  language?: string;
  timestamp: Date;
  fileHash: string;
}

export interface CacheStats {
  hits: number;
  misses: number;
  total: number;
  hitRate: number;
  size: number;
  lastCleanup: Date;
}

@Injectable()
export class AudioCacheService {
  private readonly logger = new Logger(AudioCacheService.name);
  private readonly cache: Map<string, CacheEntry> = new Map();
  private readonly cacheFile: string;
  private readonly ttl: number; // Time to live in milliseconds
  private readonly maxCacheSize: number;
  private stats = { hits: 0, misses: 0, total: 0 };
  private lastCleanup = new Date();

  constructor(private readonly configService: ConfigService) {
    this.cacheFile = join(process.cwd(), 'temp', 'audio-cache.json');
    this.ttl = 30 * 24 * 60 * 60 * 1000; // 30 days in milliseconds
    this.maxCacheSize = 1000; // Maximum number of entries

    this.loadCacheFromFile();
    this.schedulePeriodicCleanup();
  }

  /**
   * Generate hash for audio file content
   */
  async generateFileHash(filePath: string): Promise<string> {
    try {
      const fileBuffer = await fs.readFile(filePath);
      return createHash('sha256').update(fileBuffer).digest('hex');
    } catch (error) {
      this.logger.error(`Failed to generate hash for file ${filePath}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get transcription from cache
   */
  async getFromCache(fileHash: string): Promise<CacheEntry | null> {
    this.stats.total++;

    const entry = this.cache.get(fileHash);

    if (!entry) {
      this.stats.misses++;
      this.logger.debug(`Cache miss for hash: ${fileHash.substring(0, 8)}...`);
      return null;
    }

    // Check if entry has expired
    const now = new Date();
    const age = now.getTime() - entry.timestamp.getTime();

    if (age > this.ttl) {
      this.cache.delete(fileHash);
      this.stats.misses++;
      this.logger.debug(`Cache entry expired for hash: ${fileHash.substring(0, 8)}...`);
      return null;
    }

    this.stats.hits++;
    this.logger.debug(`Cache hit for hash: ${fileHash.substring(0, 8)}... (confidence: ${entry.confidence})`);

    // Update timestamp to extend TTL for frequently accessed entries
    entry.timestamp = new Date();

    return entry;
  }

  /**
   * Save transcription to cache
   */
  async saveToCache(
    fileHash: string,
    transcription: string,
    confidence: number,
    language?: string,
  ): Promise<void> {
    const entry: CacheEntry = {
      transcription,
      confidence,
      language,
      timestamp: new Date(),
      fileHash,
    };

    // Check cache size limit
    if (this.cache.size >= this.maxCacheSize) {
      await this.evictOldestEntries();
    }

    this.cache.set(fileHash, entry);
    this.logger.debug(`Cached transcription for hash: ${fileHash.substring(0, 8)}... (confidence: ${entry.confidence})`);

    // Periodically save to file
    if (this.cache.size % 10 === 0) {
      await this.saveCacheToFile();
    }
  }

  /**
   * Invalidate cache entries
   */
  async invalidateCache(pattern?: string): Promise<void> {
    if (pattern) {
      // Invalidate entries matching pattern
      let deletedCount = 0;
      for (const [hash, entry] of this.cache.entries()) {
        if (hash.includes(pattern) || entry.transcription.includes(pattern)) {
          this.cache.delete(hash);
          deletedCount++;
        }
      }
      this.logger.log(`Invalidated ${deletedCount} cache entries matching pattern: ${pattern}`);
    } else {
      // Clear all cache
      const size = this.cache.size;
      this.cache.clear();
      this.logger.log(`Cleared all cache entries (${size} items)`);
    }

    await this.saveCacheToFile();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): CacheStats {
    const hitRate = this.stats.total > 0 ? (this.stats.hits / this.stats.total) * 100 : 0;

    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      total: this.stats.total,
      hitRate: Math.round(hitRate * 100) / 100,
      size: this.cache.size,
      lastCleanup: this.lastCleanup,
    };
  }

  /**
   * Perform cache cleanup
   */
  async performCleanup(): Promise<void> {
    const now = new Date();
    let deletedCount = 0;

    for (const [hash, entry] of this.cache.entries()) {
      const age = now.getTime() - entry.timestamp.getTime();

      if (age > this.ttl) {
        this.cache.delete(hash);
        deletedCount++;
      }
    }

    this.lastCleanup = new Date();
    this.logger.log(`Cache cleanup completed: deleted ${deletedCount} expired entries, ${this.cache.size} entries remaining`);

    if (deletedCount > 0) {
      await this.saveCacheToFile();
    }

    // Check if cache is getting too large and evict if necessary
    if (this.cache.size > this.maxCacheSize * 0.8) {
      await this.evictOldestEntries(Math.floor(this.maxCacheSize * 0.6));
    }
  }

  /**
   * Evict oldest entries from cache
   */
  private async evictOldestEntries(targetSize?: number): Promise<void> {
    const entries = Array.from(this.cache.entries());
    entries.sort((a, b) => a[1].timestamp.getTime() - b[1].timestamp.getTime());

    const targetCount = targetSize || Math.floor(this.maxCacheSize * 0.7);
    const entriesToDelete = entries.slice(0, entries.length - targetCount);

    for (const [hash] of entriesToDelete) {
      this.cache.delete(hash);
    }

    this.logger.debug(`Evicted ${entriesToDelete.length} oldest cache entries`);
  }

  /**
   * Load cache from file
   */
  private async loadCacheFromFile(): Promise<void> {
    try {
      const data = await fs.readFile(this.cacheFile, 'utf-8');
      const cacheData = JSON.parse(data);

      if (cacheData.entries && Array.isArray(cacheData.entries)) {
        for (const entry of cacheData.entries) {
          // Convert timestamp string back to Date
          entry.timestamp = new Date(entry.timestamp);
          this.cache.set(entry.fileHash, entry);
        }
      }

      if (cacheData.stats) {
        this.stats = cacheData.stats;
      }

      this.logger.log(`Loaded ${this.cache.size} entries from cache file`);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        this.logger.warn(`Failed to load cache from file: ${error.message}`);
      }
      // Start with empty cache if file doesn't exist or is corrupted
    }
  }

  /**
   * Save cache to file
   */
  private async saveCacheToFile(): Promise<void> {
    try {
      const cacheDir = join(process.cwd(), 'temp');
      await fs.mkdir(cacheDir, { recursive: true });

      const cacheData = {
        entries: Array.from(this.cache.values()),
        stats: this.stats,
        lastSaved: new Date().toISOString(),
      };

      await fs.writeFile(this.cacheFile, JSON.stringify(cacheData, null, 2));
    } catch (error) {
      this.logger.error(`Failed to save cache to file: ${error.message}`);
    }
  }

  /**
   * Schedule periodic cleanup
   */
  private schedulePeriodicCleanup(): void {
    // Run cleanup every hour
    setInterval(async () => {
      await this.performCleanup();
    }, 60 * 60 * 1000);

    this.logger.log('Scheduled periodic cache cleanup (every hour)');
  }

  /**
   * Check cache health
   */
  async checkHealth(): Promise<{ healthy: boolean; issues: string[] }> {
    const issues: string[] = [];

    // Check cache size
    if (this.cache.size > this.maxCacheSize) {
      issues.push(`Cache size (${this.cache.size}) exceeds maximum (${this.maxCacheSize})`);
    }

    // Check hit rate
    const hitRate = this.stats.total > 0 ? (this.stats.hits / this.stats.total) * 100 : 0;
    if (hitRate < 20 && this.stats.total > 100) {
      issues.push(`Low cache hit rate: ${hitRate.toFixed(1)}%`);
    }

    // Check file accessibility
    try {
      await fs.access(this.cacheFile);
    } catch (error) {
      issues.push(`Cache file not accessible: ${error.message}`);
    }

    return {
      healthy: issues.length === 0,
      issues,
    };
  }

  /**
   * Export cache data for analysis
   */
  exportCacheData(): {
    entries: CacheEntry[];
    stats: CacheStats;
    metadata: {
      ttl: number;
      maxSize: number;
      exportTime: string;
    };
  } {
    return {
      entries: Array.from(this.cache.values()),
      stats: this.getCacheStats(),
      metadata: {
        ttl: this.ttl,
        maxSize: this.maxCacheSize,
        exportTime: new Date().toISOString(),
      },
    };
  }

  /**
   * Warm up cache with common transcriptions
   */
  async warmUpCache(commonPhrases: Array<{ text: string; confidence: number }>): Promise<void> {
    for (const phrase of commonPhrases) {
      const hash = createHash('sha256').update(phrase.text).digest('hex');
      await this.saveToCache(hash, phrase.text, phrase.confidence, 'en');
    }

    this.logger.log(`Warmed up cache with ${commonPhrases.length} common phrases`);
  }

  /**
   * Get cache entries by confidence range
   */
  getEntriesByConfidence(minConfidence: number, maxConfidence: number = 1): CacheEntry[] {
    return Array.from(this.cache.values()).filter(
      entry => entry.confidence >= minConfidence && entry.confidence <= maxConfidence
    );
  }

  /**
   * Get cache entries by language
   */
  getEntriesByLanguage(language: string): CacheEntry[] {
    return Array.from(this.cache.values()).filter(
      entry => entry.language === language
    );
  }

  /**
   * Cleanup on service shutdown
   */
  async onModuleDestroy(): Promise<void> {
    await this.saveCacheToFile();
    this.logger.log('Audio cache service shutdown: cache saved to file');
  }
}