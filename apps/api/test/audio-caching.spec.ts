import { Test, TestingModule } from '@nestjs/testing';
import { AudioCacheService } from '../../src/modules/chat/services/audio-cache.service';
import { ConfigService } from '@nestjs/config';
import { promises as fs } from 'fs';
import { join } from 'path';
import { createHash } from 'crypto';

describe('Audio Caching Tests', () => {
  let cacheService: AudioCacheService;
  let moduleFixture: TestingModule;
  let cacheFile: string;

  beforeAll(async () => {
    cacheFile = join(__dirname, 'test-cache.json');

    moduleFixture = await Test.createTestingModule({
      providers: [
        AudioCacheService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue(null),
          },
        },
      ],
    }).compile();

    cacheService = moduleFixture.get<AudioCacheService>(AudioCacheService);

    // Override cache file location for testing
    (cacheService as any).cacheFile = cacheFile;
  });

  afterAll(async () => {
    await moduleFixture.close();

    // Clean up test cache file
    try {
      await fs.unlink(cacheFile);
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  beforeEach(async () => {
    // Clear cache before each test
    await cacheService.invalidateCache();
  });

  describe('Basic Cache Operations', () => {
    it('should save and retrieve cache entries', async () => {
      const fileHash = 'test-hash-123';
      const transcription = 'Hello world';
      const confidence = 0.95;

      // Save to cache
      await cacheService.saveToCache(fileHash, transcription, confidence, 'en');

      // Retrieve from cache
      const cached = await cacheService.getFromCache(fileHash);

      expect(cached).not.toBeNull();
      expect(cached.transcription).toBe(transcription);
      expect(cached.confidence).toBe(confidence);
      expect(cached.language).toBe('en');
      expect(cached.fileHash).toBe(fileHash);
      expect(cached.timestamp).toBeInstanceOf(Date);
    });

    it('should return null for non-existent entries', async () => {
      const result = await cacheService.getFromCache('non-existent-hash');
      expect(result).toBeNull();
    });

    it('should handle cache misses correctly', async () => {
      const stats = cacheService.getCacheStats();
      expect(stats.misses).toBe(0);

      await cacheService.getFromCache('non-existent-hash');

      const updatedStats = cacheService.getCacheStats();
      expect(updatedStats.misses).toBe(1);
      expect(updatedStats.total).toBe(1);
      expect(updatedStats.hits).toBe(0);
    });

    it('should handle cache hits correctly', async () => {
      const fileHash = 'test-hash-hit';
      await cacheService.saveToCache(fileHash, 'Test transcription', 0.9);

      const statsBefore = cacheService.getCacheStats();
      await cacheService.getFromCache(fileHash);
      const statsAfter = cacheService.getCacheStats();

      expect(statsAfter.hits).toBe(statsBefore.hits + 1);
      expect(statsAfter.total).toBe(statsBefore.total + 1);
    });
  });

  describe('Cache Expiration', () => {
    it('should expire entries after TTL', async () => {
      // Override TTL for testing
      const originalTTL = (cacheService as any).ttl;
      (cacheService as any).ttl = 100; // 100ms TTL

      const fileHash = 'test-expiration';
      await cacheService.saveToCache(fileHash, 'Will expire', 0.8);

      // Should be available immediately
      let cached = await cacheService.getFromCache(fileHash);
      expect(cached).not.toBeNull();

      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 150));

      // Should be expired
      cached = await cacheService.getFromCache(fileHash);
      expect(cached).toBeNull();

      // Restore original TTL
      (cacheService as any).ttl = originalTTL;
    });

    it('should update timestamp on cache hit', async () => {
      const fileHash = 'test-timestamp-update';
      await cacheService.saveToCache(fileHash, 'Test', 0.85);

      const cached1 = await cacheService.getFromCache(fileHash);
      const timestamp1 = cached1.timestamp;

      // Wait a bit and access again
      await new Promise(resolve => setTimeout(resolve, 10));
      const cached2 = await cacheService.getFromCache(fileHash);
      const timestamp2 = cached2.timestamp;

      expect(timestamp2.getTime()).toBeGreaterThan(timestamp1.getTime());
    });
  });

  describe('Cache Persistence', () => {
    it('should save cache to file', async () => {
      const fileHash = 'test-persistence';
      await cacheService.saveToCache(fileHash, 'Persistent transcription', 0.92);

      // Force save to file
      await (cacheService as any).saveCacheToFile();

      // Verify file exists
      const fileExists = await fs.access(cacheFile).then(() => true).catch(() => false);
      expect(fileExists).toBe(true);

      // Verify file content
      const fileContent = await fs.readFile(cacheFile, 'utf-8');
      const cacheData = JSON.parse(fileContent);

      expect(cacheData.entries).toBeDefined();
      expect(cacheData.entries.length).toBeGreaterThan(0);
      expect(cacheData.stats).toBeDefined();
    });

    it('should load cache from file', async () => {
      const fileHash = 'test-load-from-file';
      const transcription = 'Loaded from file';
      const confidence = 0.88;

      // Save entry and force write to file
      await cacheService.saveToCache(fileHash, transcription, confidence);
      await (cacheService as any).saveCacheToFile();

      // Create new cache service instance
      const newCacheService = new AudioCacheService({
        get: jest.fn().mockReturnValue(null),
      } as ConfigService);
      (newCacheService as any).cacheFile = cacheFile;

      // Load from file
      await (newCacheService as any).loadCacheFromFile();

      // Verify entry was loaded
      const cached = await newCacheService.getFromCache(fileHash);
      expect(cached).not.toBeNull();
      expect(cached.transcription).toBe(transcription);
      expect(cached.confidence).toBe(confidence);
    });
  });

  describe('Cache Invalidation', () => {
    it('should invalidate all cache entries', async () => {
      // Add multiple entries
      await cacheService.saveToCache('hash1', 'Transcription 1', 0.9);
      await cacheService.saveToCache('hash2', 'Transcription 2', 0.85);
      await cacheService.saveToCache('hash3', 'Transcription 3', 0.95);

      // Verify entries exist
      expect(await cacheService.getFromCache('hash1')).not.toBeNull();
      expect(await cacheService.getFromCache('hash2')).not.toBeNull();
      expect(await cacheService.getFromCache('hash3')).not.toBeNull();

      // Invalidate all
      await cacheService.invalidateCache();

      // Verify all entries are gone
      expect(await cacheService.getFromCache('hash1')).toBeNull();
      expect(await cacheService.getFromCache('hash2')).toBeNull();
      expect(await cacheService.getFromCache('hash3')).toBeNull();
    });

    it('should invalidate entries matching pattern', async () => {
      // Add entries
      await cacheService.saveToCache('test-hash-1', 'Hello world', 0.9);
      await cacheService.saveToCache('other-hash-2', 'Other text', 0.85);
      await cacheService.saveToCache('test-hash-3', 'Another hello', 0.95);

      // Invalidate entries with 'hello' in transcription
      await cacheService.invalidateCache('hello');

      // Verify matching entries are gone
      expect(await cacheService.getFromCache('test-hash-1')).toBeNull();
      expect(await cacheService.getFromCache('test-hash-3')).toBeNull();

      // Verify non-matching entry remains
      expect(await cacheService.getFromCache('other-hash-2')).not.toBeNull();
    });
  });

  describe('Cache Size Management', () => {
    it('should evict oldest entries when cache is full', async () => {
      // Override max cache size for testing
      const originalMaxSize = (cacheService as any).maxCacheSize;
      (cacheService as any).maxCacheSize = 3;

      // Fill cache beyond capacity
      await cacheService.saveToCache('hash1', 'Entry 1', 0.9);
      await cacheService.saveToCache('hash2', 'Entry 2', 0.85);
      await cacheService.saveToCache('hash3', 'Entry 3', 0.95);
      await cacheService.saveToCache('hash4', 'Entry 4', 0.88); // Should trigger eviction

      // Wait for eviction to complete
      await new Promise(resolve => setTimeout(resolve, 100));

      // Verify cache size is maintained
      const stats = cacheService.getCacheStats();
      expect(stats.size).toBeLessThanOrEqual(3);

      // Restore original max size
      (cacheService as any).maxCacheSize = originalMaxSize;
    });

    it('should handle cache cleanup correctly', async () => {
      // Override TTL for testing
      const originalTTL = (cacheService as any).ttl;
      (cacheService as any).ttl = 50; // 50ms TTL

      // Add entries
      await cacheService.saveToCache('cleanup1', 'Will be cleaned up', 0.9);
      await cacheService.saveToCache('cleanup2', 'Also cleaned up', 0.85);

      // Wait for entries to expire
      await new Promise(resolve => setTimeout(resolve, 100));

      // Perform cleanup
      await cacheService.performCleanup();

      // Verify expired entries are removed
      expect(await cacheService.getFromCache('cleanup1')).toBeNull();
      expect(await cacheService.getFromCache('cleanup2')).toBeNull();

      // Restore original TTL
      (cacheService as any).ttl = originalTTL;
    });
  });

  describe('Cache Statistics', () => {
    it('should provide accurate statistics', async () => {
      // Add some entries
      await cacheService.saveToCache('stats1', 'Stats test 1', 0.9);
      await cacheService.saveToCache('stats2', 'Stats test 2', 0.85);

      // Generate some hits and misses
      await cacheService.getFromCache('stats1'); // hit
      await cacheService.getFromCache('stats2'); // hit
      await cacheService.getFromCache('nonexistent'); // miss

      const stats = cacheService.getCacheStats();

      expect(stats.hits).toBe(2);
      expect(stats.misses).toBe(1);
      expect(stats.total).toBe(3);
      expect(stats.hitRate).toBeCloseTo(66.67, 1);
      expect(stats.size).toBe(2);
      expect(stats.lastCleanup).toBeInstanceOf(Date);
    });
  });

  describe('Cache Health Check', () => {
    it('should report healthy status for normal operation', async () => {
      const health = await cacheService.checkHealth();

      expect(health.healthy).toBe(true);
      expect(health.issues).toEqual([]);
    });

    it('should detect cache size issues', async () => {
      // Override max size to create issue
      const originalMaxSize = (cacheService as any).maxCacheSize;
      (cacheService as any).maxCacheSize = 1;

      // Add entry that exceeds size limit
      await cacheService.saveToCache('health1', 'Health test', 0.9);
      await cacheService.saveToCache('health2', 'Health test 2', 0.85);

      const health = await cacheService.checkHealth();

      expect(health.healthy).toBe(false);
      expect(health.issues.some(issue => issue.includes('exceeds maximum'))).toBe(true);

      // Restore original max size
      (cacheService as any).maxCacheSize = originalMaxSize;
    });

    it('should detect low hit rate', async () => {
      // Generate many misses
      for (let i = 0; i < 10; i++) {
        await cacheService.getFromCache(`miss-${i}`);
      }

      // Add one hit
      await cacheService.saveToCache('hit1', 'Hit test', 0.9);
      await cacheService.getFromCache('hit1');

      const health = await cacheService.checkHealth();

      // Hit rate should be low (~9%)
      expect(health.healthy).toBe(false);
      expect(health.issues.some(issue => issue.includes('Low cache hit rate'))).toBe(true);
    });
  });

  describe('Cache Export and Analysis', () => {
    it('should export cache data correctly', async () => {
      // Add test data
      await cacheService.saveToCache('export1', 'Export test 1', 0.95, 'en');
      await cacheService.saveToCache('export2', 'Export test 2', 0.85, 'es');

      const exportData = cacheService.exportCacheData();

      expect(exportData.entries).toBeDefined();
      expect(exportData.entries.length).toBe(2);
      expect(exportData.stats).toBeDefined();
      expect(exportData.metadata).toBeDefined();

      expect(exportData.metadata.ttl).toBeGreaterThan(0);
      expect(exportData.metadata.maxSize).toBeGreaterThan(0);
      expect(exportData.metadata.exportTime).toBeDefined();
    });

    it('should filter entries by confidence range', async () => {
      await cacheService.saveToCache('conf1', 'High confidence', 0.95);
      await cacheService.saveToCache('conf2', 'Medium confidence', 0.75);
      await cacheService.saveToCache('conf3', 'Low confidence', 0.55);

      const highConfidence = cacheService.getEntriesByConfidence(0.8);
      expect(highConfidence.length).toBe(1);
      expect(highConfidence[0].transcription).toBe('High confidence');

      const mediumConfidence = cacheService.getEntriesByConfidence(0.7, 0.8);
      expect(mediumConfidence.length).toBe(1);
      expect(mediumConfidence[0].transcription).toBe('Medium confidence');

      const allEntries = cacheService.getEntriesByConfidence(0.5);
      expect(allEntries.length).toBe(3);
    });

    it('should filter entries by language', async () => {
      await cacheService.saveToCache('lang1', 'English text', 0.9, 'en');
      await cacheService.saveToCache('lang2', 'Spanish text', 0.85, 'es');
      await cacheService.saveToCache('lang3', 'Another English', 0.95, 'en');

      const englishEntries = cacheService.getEntriesByLanguage('en');
      expect(englishEntries.length).toBe(2);

      const spanishEntries = cacheService.getEntriesByLanguage('es');
      expect(spanishEntries.length).toBe(1);

      const frenchEntries = cacheService.getEntriesByLanguage('fr');
      expect(frenchEntries.length).toBe(0);
    });
  });

  describe('Cache Warm-up', () => {
    it('should warm up cache with common phrases', async () => {
      const commonPhrases = [
        { text: 'Hello world', confidence: 0.95 },
        { text: 'How are you', confidence: 0.92 },
        { text: 'Thank you', confidence: 0.98 },
      ];

      await cacheService.warmUpCache(commonPhrases);

      // Verify phrases are cached
      for (const phrase of commonPhrases) {
        const expectedHash = createHash('sha256').update(phrase.text).digest('hex');
        const cached = await cacheService.getFromCache(expectedHash);
        expect(cached).not.toBeNull();
        expect(cached.transcription).toBe(phrase.text);
        expect(cached.confidence).toBe(phrase.confidence);
      }

      const stats = cacheService.getCacheStats();
      expect(stats.size).toBe(3);
    });
  });

  describe('Integration with Audio Service', () => {
    it('should work with realistic audio file hashes', async () => {
      // Simulate generating hash from audio file content
      const mockAudioContent = 'mock-audio-file-content';
      const fileHash = createHash('sha256').update(mockAudioContent).digest('hex');

      const transcription = 'This is a realistic transcription';
      const confidence = 0.91;

      // Save to cache
      await cacheService.saveToCache(fileHash, transcription, confidence, 'en');

      // Simulate audio service lookup
      const cached = await cacheService.getFromCache(fileHash);

      expect(cached).not.toBeNull();
      expect(cached.transcription).toBe(transcription);
      expect(cached.confidence).toBe(confidence);
      expect(cached.language).toBe('en');
    });

    it('should handle same audio uploaded multiple times', async () => {
      const fileHash = 'duplicate-audio-hash';
      const transcription = 'Same audio transcription';
      const confidence = 0.89;

      // First upload - should be cache miss
      const firstResult = await cacheService.getFromCache(fileHash);
      expect(firstResult).toBeNull();

      // Save to cache (simulating successful transcription)
      await cacheService.saveToCache(fileHash, transcription, confidence);

      // Second upload - should be cache hit
      const secondResult = await cacheService.getFromCache(fileHash);
      expect(secondResult).not.toBeNull();
      expect(secondResult.transcription).toBe(transcription);
      expect(secondResult.confidence).toBe(confidence);

      // Verify cache stats
      const stats = cacheService.getCacheStats();
      expect(stats.hits).toBe(1);
      expect(stats.misses).toBe(1);
      expect(stats.hitRate).toBe(50);
    });
  });
});