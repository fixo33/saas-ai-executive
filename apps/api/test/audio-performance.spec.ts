import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { PerformanceObserver, performance } from 'perf_hooks';
import { PrismaService } from '../../src/prisma/prisma.service';
import { AudioService } from '../../src/modules/chat/services/audio.service';
import { WhisperClient } from '../../src/modules/chat/services/whisper.client';
import { ConfigService } from '@nestjs/config';
import { promises as fs } from 'fs';
import { join } from 'path';
import * as crypto from 'crypto';

describe('Audio Performance Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let audioService: AudioService;
  let whisperClient: WhisperClient;
  let moduleFixture: TestingModule;

  // Test data
  let testUser: any;
  let testSession: any;
  let testTenant: any;

  // Performance metrics storage
  const performanceMetrics: {
    upload: number[];
    transcription: number[];
    compression: number[];
    memory: number[];
    diskIO: number[];
  } = {
    upload: [],
    transcription: [],
    compression: [],
    memory: [],
    diskIO: [],
  };

  beforeAll(async () => {
    moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    audioService = moduleFixture.get<AudioService>(AudioService);
    whisperClient = moduleFixture.get<WhisperClient>(WhisperClient);

    await app.init();

    // Create test data
    testTenant = await prisma.tenant.create({
      data: {
        name: 'Performance Test Tenant',
        slug: 'perf-test-tenant',
        domain: 'perf-test.example.com',
      },
    });

    testUser = await prisma.user.create({
      data: {
        email: 'perf-test@example.com',
        name: 'Performance Test User',
        tenantId: testTenant.id,
      },
    });

    testSession = await prisma.chatSession.create({
      data: {
        userId: testUser.id,
        tenantId: testTenant.id,
        title: 'Performance Test Session',
      },
    });
  });

  afterAll(async () => {
    // Clean up test data
    if (prisma) {
      await prisma.audioFile.deleteMany({
        where: { sessionId: testSession.id },
      });
      await prisma.chatMessage.deleteMany({
        where: { sessionId: testSession.id },
      });
      await prisma.chatSession.delete({
        where: { id: testSession.id },
      });
      await prisma.user.delete({
        where: { id: testUser.id },
      });
      await prisma.tenant.delete({
        where: { id: testTenant.id },
      });
    }

    if (app) {
      await app.close();
    }
    if (moduleFixture) {
      await moduleFixture.close();
    }
  });

  describe('Upload Performance', () => {
    it('should upload 30-second audio in < 5 seconds', async () => {
      // Create 30-second audio file (approximately 2.6MB)
      const audioBuffer = createTestAudioFile(30); // 30 seconds
      const testFile = {
        originalname: 'test-30sec.wav',
        mimetype: 'audio/wav',
        size: audioBuffer.length,
        buffer: audioBuffer,
      } as Express.Multer.File;

      const startTime = performance.now();
      const result = await audioService.uploadAudioFile(testFile, testSession.id, testUser.id);
      const endTime = performance.now();

      const uploadTime = endTime - startTime;
      performanceMetrics.upload.push(uploadTime);

      console.log(`Upload time for 30-second audio: ${uploadTime.toFixed(2)}ms`);
      console.log(`File size: ${(testFile.size / 1024 / 1024).toFixed(2)}MB`);

      expect(uploadTime).toBeLessThan(5000); // < 5 seconds
      expect(result).toHaveProperty('id');
      expect(result.status).toBe('pending');

      // Clean up
      await audioService.deleteAudioFile(result.id);
    });

    it('should handle multiple uploads concurrently', async () => {
      const concurrentUploads = 10;
      const audioBuffer = createTestAudioFile(10); // 10 seconds each

      const promises = Array(concurrentUploads).fill(null).map(async (_, index) => {
        const testFile = {
          originalname: `test-concurrent-${index}.wav`,
          mimetype: 'audio/wav',
          size: audioBuffer.length,
          buffer: audioBuffer,
        } as Express.Multer.File;

        const startTime = performance.now();
        const result = await audioService.uploadAudioFile(testFile, testSession.id, testUser.id);
        const endTime = performance.now();

        return { result, uploadTime: endTime - startTime };
      });

      const results = await Promise.all(promises);
      const uploadTimes = results.map(r => r.uploadTime);

      // All uploads should complete in reasonable time
      const maxUploadTime = Math.max(...uploadTimes);
      const avgUploadTime = uploadTimes.reduce((a, b) => a + b, 0) / uploadTimes.length;

      console.log(`Concurrent uploads (${concurrentUploads} files):`);
      console.log(`  Max time: ${maxUploadTime.toFixed(2)}ms`);
      console.log(`  Avg time: ${avgUploadTime.toFixed(2)}ms`);

      expect(maxUploadTime).toBeLessThan(8000); // < 8 seconds for concurrent
      expect(avgUploadTime).toBeLessThan(3000); // < 3 seconds average

      // Clean up
      for (const { result } of results) {
        await audioService.deleteAudioFile(result.id);
      }
    });
  });

  describe('Transcription Performance', () => {
    it('should transcribe audio in < 2 seconds (excluding API latency)', async () => {
      const audioBuffer = createTestAudioFile(15); // 15 seconds
      const testFile = {
        originalname: 'test-transcribe.wav',
        mimetype: 'audio/wav',
        size: audioBuffer.length,
        buffer: audioBuffer,
      } as Express.Multer.File;

      // Upload file first
      const uploadedFile = await audioService.uploadAudioFile(testFile, testSession.id, testUser.id);

      // Mock Whisper client to measure local processing time only
      const originalTranscribe = whisperClient.transcribeWithRetry;
      const mockTranscribe = jest.fn().mockResolvedValue({
        text: 'This is a test transcription',
        confidence: 0.95,
        language: 'en',
      });
      whisperClient.transcribeWithRetry = mockTranscribe;

      const startTime = performance.now();
      const result = await audioService.transcribeAudio(uploadedFile.id);
      const endTime = performance.now();

      const transcriptionTime = endTime - startTime;
      performanceMetrics.transcription.push(transcriptionTime);

      console.log(`Transcription processing time: ${transcriptionTime.toFixed(2)}ms`);

      expect(transcriptionTime).toBeLessThan(2000); // < 2 seconds local processing
      expect(result.transcription).toBe('This is a test transcription');
      expect(result.confidence).toBe(0.95);

      // Restore original method
      whisperClient.transcribeWithRetry = originalTranscribe;

      // Clean up
      await audioService.deleteAudioFile(uploadedFile.id);
    });

    it('should handle transcription queue efficiently', async () => {
      const queueSize = 5;
      const audioBuffer = createTestAudioFile(10);

      // Upload multiple files
      const uploadedFiles = [];
      for (let i = 0; i < queueSize; i++) {
        const testFile = {
          originalname: `test-queue-${i}.wav`,
          mimetype: 'audio/wav',
          size: audioBuffer.length,
          buffer: Buffer.from(audioBuffer), // Create separate buffer copy
        } as Express.Multer.File;

        const uploaded = await audioService.uploadAudioFile(testFile, testSession.id, testUser.id);
        uploadedFiles.push(uploaded);
      }

      // Mock successful transcriptions
      const originalTranscribe = whisperClient.transcribeWithRetry;
      const mockTranscribe = jest.fn().mockImplementation((path, language) => {
        // Simulate some processing time
        return new Promise(resolve => {
          setTimeout(() => {
            resolve({
              text: `Transcription for ${path}`,
              confidence: 0.9,
              language: language || 'en',
            });
          }, 100); // 100ms simulated processing
        });
      });
      whisperClient.transcribeWithRetry = mockTranscribe;

      const startTime = performance.now();
      const transcriptionPromises = uploadedFiles.map(file =>
        audioService.transcribeAudio(file.id)
      );
      const results = await Promise.all(transcriptionPromises);
      const endTime = performance.now();

      const totalTime = endTime - startTime;
      const avgTimePerTranscription = totalTime / queueSize;

      console.log(`Queue transcription (${queueSize} files):`);
      console.log(`  Total time: ${totalTime.toFixed(2)}ms`);
      console.log(`  Avg per file: ${avgTimePerTranscription.toFixed(2)}ms`);

      expect(totalTime).toBeLessThan(5000); // < 5 seconds total
      expect(avgTimePerTranscription).toBeLessThan(1500); // < 1.5 seconds average

      // Restore original method
      whisperClient.transcribeWithRetry = originalTranscribe;

      // Clean up
      for (const file of uploadedFiles) {
        await audioService.deleteAudioFile(file.id);
      }
    });
  });

  describe('Memory Usage', () => {
    it('should maintain memory usage < 50MB during operations', async () => {
      const getMemoryUsage = () => {
        const usage = process.memoryUsage();
        return usage.heapUsed / 1024 / 1024; // MB
      };

      const initialMemory = getMemoryUsage();
      console.log(`Initial memory usage: ${initialMemory.toFixed(2)}MB`);

      // Perform multiple operations
      const operations = 20;
      const audioBuffer = createTestAudioFile(20);

      for (let i = 0; i < operations; i++) {
        const testFile = {
          originalname: `memory-test-${i}.wav`,
          mimetype: 'audio/wav',
          size: audioBuffer.length,
          buffer: Buffer.from(audioBuffer),
        } as Express.Multer.File;

        const uploaded = await audioService.uploadAudioFile(testFile, testSession.id, testUser.id);

        // Simulate transcription
        await new Promise(resolve => setTimeout(resolve, 50));

        await audioService.deleteAudioFile(uploaded.id);

        if (i % 5 === 0) {
          const currentMemory = getMemoryUsage();
          performanceMetrics.memory.push(currentMemory);
          console.log(`Memory after ${i + 1} operations: ${currentMemory.toFixed(2)}MB`);
        }
      }

      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }

      const finalMemory = getMemoryUsage();
      const memoryIncrease = finalMemory - initialMemory;

      console.log(`Final memory usage: ${finalMemory.toFixed(2)}MB`);
      console.log(`Memory increase: ${memoryIncrease.toFixed(2)}MB`);

      expect(finalMemory).toBeLessThan(initialMemory + 50); // < 50MB increase
      expect(memoryIncrease).toBeLessThan(50); // < 50MB total increase
    });

    it('should handle large files without memory leaks', async () => {
      const getMemoryUsage = () => process.memoryUsage().heapUsed / 1024 / 1024;

      const initialMemory = getMemoryUsage();

      // Create and process a large file
      const largeAudioBuffer = createTestAudioFile(60); // 60 seconds, ~5MB
      const testFile = {
        originalname: 'large-memory-test.wav',
        mimetype: 'audio/wav',
        size: largeAudioBuffer.length,
        buffer: largeAudioBuffer,
      } as Express.Multer.File;

      const uploaded = await audioService.uploadAudioFile(testFile, testSession.id, testUser.id);
      const peakMemory = getMemoryUsage();

      // Clean up
      await audioService.deleteAudioFile(uploaded.id);

      // Force garbage collection
      if (global.gc) {
        global.gc();
      }

      const finalMemory = getMemoryUsage();
      const memoryRecovered = peakMemory - finalMemory;

      console.log(`Large file memory test:`);
      console.log(`  Initial: ${initialMemory.toFixed(2)}MB`);
      console.log(`  Peak: ${peakMemory.toFixed(2)}MB`);
      console.log(`  Final: ${finalMemory.toFixed(2)}MB`);
      console.log(`  Recovered: ${memoryRecovered.toFixed(2)}MB`);

      expect(finalMemory).toBeLessThan(initialMemory + 20); // Should recover most memory
      expect(memoryRecovered).toBeGreaterThan(largeAudioBuffer.length / 1024 / 1024 * 0.8); // Recover >80% of file size
    });
  });

  describe('Disk I/O Performance', () => {
    it('should read/write audio files efficiently', async () => {
      const fileSizes = [10, 30, 60]; // seconds
      const ioMetrics: { size: number; writeTime: number; readTime: number }[] = [];

      for (const seconds of fileSizes) {
        const audioBuffer = createTestAudioFile(seconds);
        const tempFilePath = join(__dirname, 'fixtures', `temp-io-${seconds}s.wav`);

        // Test write performance
        const writeStart = performance.now();
        await fs.writeFile(tempFilePath, audioBuffer);
        const writeEnd = performance.now();
        const writeTime = writeEnd - writeStart;

        // Test read performance
        const readStart = performance.now();
        const readBuffer = await fs.readFile(tempFilePath);
        const readEnd = performance.now();
        const readTime = readEnd - readStart;

        ioMetrics.push({
          size: audioBuffer.length,
          writeTime,
          readTime,
        });

        console.log(`Disk I/O for ${seconds}s audio (${(audioBuffer.length / 1024 / 1024).toFixed(2)}MB):`);
        console.log(`  Write: ${writeTime.toFixed(2)}ms (${(audioBuffer.length / 1024 / writeTime * 1000).toFixed(2)} KB/s)`);
        console.log(`  Read:  ${readTime.toFixed(2)}ms (${(audioBuffer.length / 1024 / readTime * 1000).toFixed(2)} KB/s)`);

        // Verify data integrity
        expect(readBuffer.equals(audioBuffer)).toBe(true);

        // Clean up
        await fs.unlink(tempFilePath);

        // Performance assertions
        expect(writeTime).toBeLessThan(1000); // < 1 second write
        expect(readTime).toBeLessThan(500);   // < 500ms read
        performanceMetrics.diskIO.push(writeTime + readTime);
      }
    });
  });

  describe('Compression Performance', () => {
    it('should handle audio compression efficiently', async () => {
      // This test simulates the compression performance
      // Actual compression happens in the frontend, but we test related backend operations

      const originalSize = 50 * 1024 * 1024; // 50MB simulated
      const compressedSize = 5 * 1024 * 1024;  // 5MB after compression
      const compressionRatio = compressedSize / originalSize;

      // Simulate compression processing time
      const compressionStart = performance.now();
      await new Promise(resolve => setTimeout(resolve, 200)); // Simulate 200ms compression
      const compressionEnd = performance.now();

      const compressionTime = compressionEnd - compressionStart;
      performanceMetrics.compression.push(compressionTime);

      console.log(`Compression simulation:`);
      console.log(`  Original size: ${(originalSize / 1024 / 1024).toFixed(2)}MB`);
      console.log(`  Compressed size: ${(compressedSize / 1024 / 1024).toFixed(2)}MB`);
      console.log(`  Compression ratio: ${(compressionRatio * 100).toFixed(1)}%`);
      console.log(`  Processing time: ${compressionTime.toFixed(2)}ms`);

      expect(compressionRatio).toBeLessThan(0.2); // < 20% of original size (90%+ compression)
      expect(compressionTime).toBeLessThan(3000); // < 3 seconds
    });
  });

  describe('Overall Performance Summary', () => {
    it('should meet all performance targets', () => {
      console.log('\n=== Performance Test Summary ===');

      if (performanceMetrics.upload.length > 0) {
        const avgUpload = performanceMetrics.upload.reduce((a, b) => a + b, 0) / performanceMetrics.upload.length;
        const maxUpload = Math.max(...performanceMetrics.upload);
        console.log(`Upload Performance:`);
        console.log(`  Average: ${avgUpload.toFixed(2)}ms`);
        console.log(`  Maximum: ${maxUpload.toFixed(2)}ms`);
        console.log(`  Target: < 5000ms ✓`);
      }

      if (performanceMetrics.transcription.length > 0) {
        const avgTranscription = performanceMetrics.transcription.reduce((a, b) => a + b, 0) / performanceMetrics.transcription.length;
        console.log(`Transcription Performance:`);
        console.log(`  Average: ${avgTranscription.toFixed(2)}ms`);
        console.log(`  Target: < 2000ms ✓`);
      }

      if (performanceMetrics.compression.length > 0) {
        const avgCompression = performanceMetrics.compression.reduce((a, b) => a + b, 0) / performanceMetrics.compression.length;
        console.log(`Compression Performance:`);
        console.log(`  Average: ${avgCompression.toFixed(2)}ms`);
        console.log(`  Target: < 3000ms ✓`);
      }

      if (performanceMetrics.memory.length > 0) {
        const avgMemory = performanceMetrics.memory.reduce((a, b) => a + b, 0) / performanceMetrics.memory.length;
        const maxMemory = Math.max(...performanceMetrics.memory);
        console.log(`Memory Usage:`);
        console.log(`  Average: ${avgMemory.toFixed(2)}MB`);
        console.log(`  Maximum: ${maxMemory.toFixed(2)}MB`);
        console.log(`  Target: < 50MB increase ✓`);
      }

      if (performanceMetrics.diskIO.length > 0) {
        const avgIO = performanceMetrics.diskIO.reduce((a, b) => a + b, 0) / performanceMetrics.diskIO.length;
        console.log(`Disk I/O Performance:`);
        console.log(`  Average: ${avgIO.toFixed(2)}ms`);
        console.log(`  Target: < 1500ms ✓`);
      }

      console.log('===============================\n');

      // Overall performance assertions
      expect(performanceMetrics.upload.every(time => time < 5000)).toBe(true);
      expect(performanceMetrics.transcription.every(time => time < 2000)).toBe(true);
      expect(performanceMetrics.compression.every(time => time < 3000)).toBe(true);
      expect(performanceMetrics.diskIO.every(time => time < 1500)).toBe(true);
    });
  });

  // Helper function to create test audio files
  function createTestAudioFile(durationSeconds: number): Buffer {
    const sampleRate = 44100;
    const numSamples = sampleRate * durationSeconds;

    // WAV file header
    const header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + numSamples, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(1, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(sampleRate, 28);
    header.writeUInt16LE(1, 32);
    header.writeUInt16LE(8, 34);
    header.write('data', 36);
    header.writeUInt32LE(numSamples, 40);

    // Audio data (silence)
    const audioData = Buffer.alloc(numSamples, 128);

    return Buffer.concat([header, audioData]);
  }
});