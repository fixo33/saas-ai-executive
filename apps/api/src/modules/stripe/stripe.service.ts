import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

@Injectable()
export class StripeService {
  private readonly stripe: Stripe;
  private readonly logger = new Logger(StripeService.name);

  constructor(private configService: ConfigService) {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');

    if (!secretKey) {
      this.logger.error(
        'STRIPE_SECRET_KEY is required but not defined in environment variables',
      );
      throw new Error('STRIPE_SECRET_KEY is required');
    }

    this.stripe = new Stripe(secretKey, {
      apiVersion: '2022-11-15',
    });

    this.logger.log('Stripe client initialized successfully');
  }

  /**
   * Create a Stripe Checkout Session for premium subscription
   * This is a placeholder method - full implementation will be in Story 7.9
   * @returns Placeholder checkout session response
   */
  async createCheckoutSession(): Promise<{ url: string }> {
    // Placeholder implementation - will be implemented in Story 7.9
    this.logger.log(
      'createCheckoutSession called - placeholder implementation',
    );
    return { url: 'placeholder' };
  }

  /**
   * Handle incoming Stripe webhook events
   * This is a placeholder method - full implementation will be in Story 7.10
   * @returns Placeholder webhook response
   */
  async handleWebhook(): Promise<{ received: boolean }> {
    // Placeholder implementation - will be implemented in Story 7.10
    this.logger.log('handleWebhook called - placeholder implementation');
    return { received: true };
  }

  /**
   * Get the Stripe client instance
   * @returns The initialized Stripe client
   */
  getStripeClient(): Stripe {
    return this.stripe;
  }

  /**
   * Validate that the Stripe service is properly configured
   * @returns boolean indicating if Stripe is properly configured
   */
  isConfigured(): boolean {
    try {
      const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
      const publishableKey = this.configService.get<string>(
        'STRIPE_PUBLISHABLE_KEY',
      );
      const webhookSecret = this.configService.get<string>(
        'STRIPE_WEBHOOK_SECRET',
      );

      return !!(secretKey && publishableKey && webhookSecret);
    } catch (error) {
      this.logger.error('Error checking Stripe configuration', error);
      return false;
    }
  }
}
