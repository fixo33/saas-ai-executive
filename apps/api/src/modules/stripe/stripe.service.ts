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
   * @param userEmail User email for customer identification
   * @param userId User ID for metadata tracking
   * @param tenantId Tenant ID for metadata tracking
   * @returns Checkout session URL
   */
  async createCheckoutSession(
    userEmail: string,
    userId: string,
    tenantId: string,
  ): Promise<{ checkout_url: string }> {
    try {
      this.logger.log({
        message: 'Creating Stripe checkout session',
        user_id: userId,
        tenant_id: tenantId,
        timestamp: new Date().toISOString(),
      });

      const priceId = this.configService.get<string>('STRIPE_PREMIUM_PRICE_ID');
      const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';

      if (!priceId) {
        throw new Error('STRIPE_PREMIUM_PRICE_ID is required but not defined');
      }

      const session = await this.stripe.checkout.sessions.create({
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        customer_email: userEmail,
        metadata: {
          user_id: userId,
          tenant_id: tenantId,
        },
        success_url: `${frontendUrl}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${frontendUrl}/profile`,
      });

      this.logger.log({
        message: 'Stripe checkout session created',
        session_id: session.id,
        user_id: userId,
        checkout_url: session.url,
      });

      return { checkout_url: session.url };
    } catch (error) {
      this.logger.error({
        message: 'Failed to create Stripe checkout session',
        user_id: userId,
        tenant_id: tenantId,
        error: error.message,
        timestamp: new Date().toISOString(),
      });
      throw error;
    }
  }

  /**
   * Handle incoming Stripe webhook events
   * @param body Raw request body from Stripe
   * @param signature Stripe signature from request headers
   * @returns Webhook processing result
   */
  async handleWebhook(
    body: string,
    signature: string,
  ): Promise<{ received: boolean; event?: string; processed?: boolean }> {
    try {
      const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');

      if (!webhookSecret) {
        this.logger.error('STRIPE_WEBHOOK_SECRET is not configured');
        throw new Error('Webhook secret not configured');
      }

      const event = this.stripe.webhooks.constructEvent(
        body,
        signature,
        webhookSecret,
      );

      this.logger.log({
        message: 'Processing Stripe webhook event',
        event_type: event.type,
        event_id: event.id,
        timestamp: new Date().toISOString(),
      });

      let processed = false;

      switch (event.type) {
        case 'checkout.session.completed':
          await this.handleCheckoutSessionCompleted(event.data.object);
          processed = true;
          break;
        case 'invoice.payment_succeeded':
          await this.handleInvoicePaymentSucceeded(event.data.object);
          processed = true;
          break;
        case 'invoice.payment_failed':
          await this.handleInvoicePaymentFailed(event.data.object);
          processed = true;
          break;
        case 'customer.subscription.deleted':
          await this.handleSubscriptionDeleted(event.data.object);
          processed = true;
          break;
        default:
          this.logger.log(`Unhandled event type: ${event.type}`);
      }

      this.logger.log({
        message: 'Webhook event processed',
        event_type: event.type,
        event_id: event.id,
        processed,
      });

      return { received: true, event: event.type, processed };
    } catch (error) {
      this.logger.error({
        message: 'Webhook processing failed',
        error: error.message,
        timestamp: new Date().toISOString(),
      });
      throw error;
    }
  }

  /**
   * Handle successful checkout session completion
   */
  private async handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
    const { user_id, tenant_id } = session.metadata as {
      user_id: string;
      tenant_id: string;
    };

    this.logger.log({
      message: 'Checkout session completed',
      session_id: session.id,
      user_id,
      tenant_id,
      customer: session.customer,
    });

    // Here you would typically:
    // 1. Update user's subscription status in database
    // 2. Grant premium access
    // 3. Send confirmation email
    // For now, we'll just log the event
  }

  /**
   * Handle successful invoice payment
   */
  private async handleInvoicePaymentSucceeded(invoice: Stripe.Invoice) {
    this.logger.log({
      message: 'Invoice payment succeeded',
      invoice_id: invoice.id,
      customer: invoice.customer,
      subscription: invoice.subscription,
    });

    // Here you would typically:
    // 1. Extend subscription access
    // 2. Update payment records
  }

  /**
   * Handle failed invoice payment
   */
  private async handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
    this.logger.log({
      message: 'Invoice payment failed',
      invoice_id: invoice.id,
      customer: invoice.customer,
      subscription: invoice.subscription,
    });

    // Here you would typically:
    // 1. Notify user of payment failure
    // 2. Handle retry logic or grace period
  }

  /**
   * Handle subscription deletion/cancellation
   */
  private async handleSubscriptionDeleted(subscription: Stripe.Subscription) {
    this.logger.log({
      message: 'Subscription deleted',
      subscription_id: subscription.id,
      customer: subscription.customer,
    });

    // Here you would typically:
    // 1. Revoke premium access
    // 2. Update user subscription status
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
