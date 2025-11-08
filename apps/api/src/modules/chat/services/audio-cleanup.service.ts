import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { AudioService } from './audio.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { promises as fs } from 'fs';
import { join } from 'path';

export interface CleanupMetrics {
  filesDeleted: number;
  bytesFreed: number;
  cleanupRuns: number;
  cleanupErrors: number;
  avgDuration: number;
  lastCleanupDuration: number;
  currentTempDirSize: number;
}

@Injectable()
export class AudioCleanupService {
  private readonly logger = new Logger(AudioCleanupService.name);
  private metrics: CleanupMetrics = {
    filesDeleted: 0,
    bytesFreed: 0,
    cleanupRuns: 0,
    cleanupErrors: 0,
    avgDuration: 0,
    lastCleanupDuration: 0,
    currentTempDirSize: 0,
  };
  private readonly tempDir: string;

  constructor(
    private readonly audioService: AudioService,
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    // Get temp directory from audio config
    this.tempDir = process.env.AUDIO_TEMP_DIR || join(process.cwd(), 'temp', 'audio');
    this.initializeMetrics();
  }

  /**
   * Initialize metrics from storage or defaults
   */
  private async initializeMetrics(): Promise<void> {
    try {
      const metricsFile = join(this.tempDir, 'cleanup-metrics.json');
      const data = await fs.readFile(metricsFile, 'utf-8');
      const savedMetrics = JSON.parse(data);

      // Restore metrics, but reset runtime values
      this.metrics = {
        ...savedMetrics,
        currentTempDirSize: 0,
        lastCleanupDuration: 0,
      };

      this.logger.log(`Cleanup metrics initialized: ${this.metrics.cleanupRuns} previous runs`);
    } catch (error) {
      this.logger.log('No existing metrics found, starting fresh');
      this.metrics = {
        filesDeleted: 0,
        bytesFreed: 0,
        cleanupRuns: 0,
        cleanupErrors: 0,
        avgDuration: 0,
        lastCleanupDuration: 0,
        currentTempDirSize: 0,
      };
    }
  }

  /**
   * Save metrics to file
   */
  private async saveMetrics(): Promise<void> {
    try {
      await fs.mkdir(this.tempDir, { recursive: true });
      const metricsFile = join(this.tempDir, 'cleanup-metrics.json');
      await fs.writeFile(metricsFile, JSON.stringify(this.metrics, null, 2));
    } catch (error) {
      this.logger.warn(`Failed to save metrics: ${error.message}`);
    }
  }

  /**
   * Calculate directory size
   */
  private async calculateDirectorySize(dirPath: string): Promise<number> {
    try {
      let totalSize = 0;
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = join(dirPath, entry.name);

        if (entry.isDirectory()) {
          totalSize += await this.calculateDirectorySize(fullPath);
        } else if (entry.isFile()) {
          const stats = await fs.stat(fullPath);
          totalSize += stats.size;
        }
      }

      return totalSize;
    } catch (error) {
      this.logger.warn(`Failed to calculate directory size for ${dirPath}: ${error.message}`);
      return 0;
    }
  }

  /**
   * Enhanced cleanup with detailed metrics
   */
  private async performEnhancedCleanup(): Promise<{
    filesDeleted: number;
    bytesFreed: number;
    orphanedFiles: number;
  }> {
    const startTime = Date.now();
    let filesDeleted = 0;
    let bytesFreed = 0;
    let orphanedFiles = 0;

    try {
      // Get expired files from database
      const now = new Date();
      const expiredFiles = await this.prisma.audioFile.findMany({
        where: {
          expiresAt: {
            lt: now,
          },
        },
        select: {
          id: true,
          filePath: true,
          fileSize: true,
        },
      });

      // Delete expired files
      for (const file of expiredFiles) {
        try {
          await fs.unlink(file.filePath);
          bytesFreed += file.fileSize || 0;
          filesDeleted++;
        } catch (error) {
          this.logger.warn(`Failed to delete expired audio file: ${file.filePath}, error: ${error.message}`);
        }

        await this.prisma.audioFile.delete({
          where: { id: file.id },
        });
      }

      // Find and clean up orphaned files (files that exist but not in database)
      try {
        const dbFilePaths = new Set(
          (await this.prisma.audioFile.findMany({
            select: { filePath: true },
          })).map(f => f.filePath)
        );

        const tempFiles = await fs.readdir(this.tempDir, { withFileTypes: true });

        for (const file of tempFiles) {
          if (file.isFile()) {
            const fullPath = join(this.tempDir, file.name);

            if (!dbFilePaths.has(fullPath)) {
              try {
                const stats = await fs.stat(fullPath);
                await fs.unlink(fullPath);
                bytesFreed += stats.size;
                orphanedFiles++;
              } catch (error) {
                this.logger.warn(`Failed to delete orphaned file: ${fullPath}, error: ${error.message}`);
              }
            }
          }
        }
      } catch (error) {
        this.logger.warn(`Error during orphaned file cleanup: ${error.message}`);
      }

      const duration = Date.now() - startTime;

      // Update metrics
      this.metrics.filesDeleted += filesDeleted;
      this.metrics.bytesFreed += bytesFreed;
      this.metrics.cleanupRuns++;
      this.metrics.lastCleanupDuration = duration;
      this.metrics.avgDuration =
        (this.metrics.avgDuration * (this.metrics.cleanupRuns - 1) + duration) / this.metrics.cleanupRuns;

      // Calculate current temp directory size
      this.metrics.currentTempDirSize = await this.calculateDirectorySize(this.tempDir);

      // Log detailed results
      this.logger.log(
        `Cleanup job completed in ${duration}ms: ` +
        `deleted ${filesDeleted} expired files, ` +
        `${orphanedFiles} orphaned files, ` +
        `freed ${(bytesFreed / 1024 / 1024).toFixed(2)}MB, ` +
        `temp dir size: ${(this.metrics.currentTempDirSize / 1024 / 1024).toFixed(2)}MB`
      );

      return { filesDeleted, bytesFreed, orphanedFiles };

    } catch (error) {
      this.metrics.cleanupErrors++;
      const duration = Date.now() - startTime;
      this.logger.error(`Enhanced cleanup failed after ${duration}ms: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Scheduled job to clean up expired audio files
   * Runs every hour at the top of the hour
   */
  @Cron('0 * * * *') // Every hour at minute 0
  async handleScheduledCleanup(): Promise<void> {
    this.logger.log('Starting scheduled audio file cleanup...');

    try {
      const result = await this.performEnhancedCleanup();
      await this.saveMetrics();

      this.logger.log(`Scheduled audio cleanup completed successfully`);
    } catch (error) {
      this.logger.error(
        `Scheduled audio cleanup failed: ${error.message}`,
        error.stack,
      );
      await this.saveMetrics();
    }
  }

  /**
   * Manual cleanup trigger (for testing or admin use)
   */
  async triggerManualCleanup(): Promise<{
    filesDeleted: number;
    bytesFreed: number;
    orphanedFiles: number;
    duration: number;
  }> {
    this.logger.log('Starting manual audio file cleanup...');

    try {
      const startTime = Date.now();
      const result = await this.performEnhancedCleanup();
      const duration = Date.now() - startTime;

      await this.saveMetrics();

      this.logger.log(`Manual audio cleanup completed successfully in ${duration}ms`);

      return { ...result, duration };
    } catch (error) {
      this.logger.error(
        `Manual audio cleanup failed: ${error.message}`,
        error.stack,
      );
      await this.saveMetrics();
      throw error;
    }
  }

  /**
   * Get current cleanup metrics
   */
  getCleanupMetrics(): CleanupMetrics {
    return { ...this.metrics };
  }

  /**
   * Get cleanup health status
   */
  async getCleanupHealth(): Promise<{
    healthy: boolean;
    issues: string[];
    metrics: CleanupMetrics;
    recommendations: string[];
  }> {
    const issues: string[] = [];
    const recommendations: string[] = [];

    // Check for high error rate
    if (this.metrics.cleanupRuns > 10) {
      const errorRate = (this.metrics.cleanupErrors / this.metrics.cleanupRuns) * 100;
      if (errorRate > 10) {
        issues.push(`High cleanup error rate: ${errorRate.toFixed(1)}%`);
        recommendations.push('Investigate cleanup failures and check disk permissions');
      }
    }

    // Check for large temp directory
    const maxSizeMB = 500; // 500MB threshold
    const currentSizeMB = this.metrics.currentTempDirSize / 1024 / 1024;
    if (currentSizeMB > maxSizeMB) {
      issues.push(`Large temp directory: ${currentSizeMB.toFixed(2)}MB`);
      recommendations.push('Consider increasing cleanup frequency or reducing file retention time');
    }

    // Check for slow cleanup performance
    if (this.metrics.avgDuration > 30000) { // 30 seconds
      issues.push(`Slow cleanup performance: ${this.metrics.avgDuration}ms average`);
      recommendations.push('Optimize cleanup queries or consider cleanup throttling');
    }

    // Check if cleanup has run recently
    const lastRun = this.metrics.lastCleanupDuration;
    if (lastRun === 0 && this.metrics.cleanupRuns > 0) {
      issues.push('Cleanup metrics incomplete');
      recommendations.push('Restart cleanup service to restore metrics');
    }

    const healthy = issues.length === 0;

    return {
      healthy,
      issues,
      metrics: this.getCleanupMetrics(),
      recommendations,
    };
  }

  /**
   * Force cleanup of files older than specified hours
   */
  async forceCleanupOlderThan(hours: number): Promise<{
    filesDeleted: number;
    bytesFreed: number;
  }> {
    this.logger.log(`Force cleanup: deleting files older than ${hours} hours`);

    const cutoffTime = new Date();
    cutoffTime.setHours(cutoffTime.getHours() - hours);

    const oldFiles = await this.prisma.audioFile.findMany({
      where: {
        createdAt: {
          lt: cutoffTime,
        },
      },
      select: {
        id: true,
        filePath: true,
        fileSize: true,
      },
    });

    let filesDeleted = 0;
    let bytesFreed = 0;

    for (const file of oldFiles) {
      try {
        await fs.unlink(file.filePath);
        bytesFreed += file.fileSize || 0;
        filesDeleted++;

        await this.prisma.audioFile.delete({
          where: { id: file.id },
        });
      } catch (error) {
        this.logger.warn(`Failed to delete old file: ${file.filePath}, error: ${error.message}`);
      }
    }

    this.logger.log(
      `Force cleanup completed: deleted ${filesDeleted} files, ` +
      `freed ${(bytesFreed / 1024 / 1024).toFixed(2)}MB`
    );

    return { filesDeleted, bytesFreed };
  }
}