import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { AudioService } from './audio.service';

@Injectable()
export class AudioCleanupService {
  private readonly logger = new Logger(AudioCleanupService.name);

  constructor(private readonly audioService: AudioService) {}

  /**
   * Scheduled job to clean up expired audio files
   * Runs every hour at the top of the hour
   */
  @Cron('0 * * * *') // Every hour at minute 0
  async handleScheduledCleanup(): Promise<void> {
    this.logger.log('Starting scheduled audio file cleanup...');

    try {
      const startTime = Date.now();
      await this.audioService.cleanupExpiredFiles();
      const duration = Date.now() - startTime;

      this.logger.log(`Scheduled audio cleanup completed in ${duration}ms`);
    } catch (error) {
      this.logger.error(
        `Scheduled audio cleanup failed: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Manual cleanup trigger (for testing or admin use)
   */
  async triggerManualCleanup(): Promise<void> {
    this.logger.log('Starting manual audio file cleanup...');

    try {
      const startTime = Date.now();
      await this.audioService.cleanupExpiredFiles();
      const duration = Date.now() - startTime;

      this.logger.log(`Manual audio cleanup completed in ${duration}ms`);
    } catch (error) {
      this.logger.error(
        `Manual audio cleanup failed: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}