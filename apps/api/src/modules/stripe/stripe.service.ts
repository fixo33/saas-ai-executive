import { Injectable, Logger, HttpException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import Stripe from 'stripe';

@Injectable()
export class StripeService {
  private readonly stripe: Stripe;
  private readonly logger = new Logger(StripeService.name);

  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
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
      const frontendUrl =
        this.configService.get<string>('FRONTEND_URL') ||
        'http://localhost:3000';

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

      // Handle the case where session.url might be null
      if (!session.url) {
        throw new Error('Failed to generate checkout URL');
      }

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
   * Handle incoming Stripe webhook events with signature verification
   * @param signature Stripe signature from request headers
   * @param rawBody Raw request body from Stripe
   * @returns Webhook processing result
   */
  async handleWebhookEvent(
    signature: string,
    rawBody: Buffer,
  ): Promise<{ received: boolean }> {
    try {
      const webhookSecret = this.configService.get<string>(
        'STRIPE_WEBHOOK_SECRET',
      );

      if (!webhookSecret) {
        this.logger.error('STRIPE_WEBHOOK_SECRET is not configured');
        throw new HttpException('Webhook secret not configured', 500);
      }

      const event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret,
      );

      this.logger.log({
        message: 'Processing Stripe webhook event',
        event_type: event.type,
        event_id: event.id,
        timestamp: new Date().toISOString(),
      });

      // Check idempotency - skip if already processed
      const existingEvent = await this.prisma.stripeWebhookEvent.findUnique({
        where: { eventId: event.id },
      });

      if (existingEvent) {
        this.logger.log(`Event ${event.id} already processed, skipping`);
        return { received: true };
      }

      // Process event based on type
      switch (event.type) {
        case 'checkout.session.completed':
          await this.handleCheckoutComplete(event);
          break;
        case 'customer.subscription.updated':
          await this.handleSubscriptionUpdate(event);
          break;
        case 'customer.subscription.deleted':
          await this.handleSubscriptionDeleted(event);
          break;
        default:
          this.logger.log(`Unhandled event type: ${event.type}`);
      }

      // Record event as processed
      await this.prisma.stripeWebhookEvent.create({
        data: {
          eventId: event.id,
          eventType: event.type,
        },
      });

      this.logger.log({
        message: 'Webhook event processed successfully',
        event_type: event.type,
        event_id: event.id,
      });

      return { received: true };
    } catch (error) {
      this.logger.error({
        message: 'Webhook processing failed',
        error: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString(),
      });

      // Determine if retryable
      if (error.message.includes('signature')) {
        // Signature invalid - DO NOT retry (return 400)
        throw new HttpException('Invalid signature', 400);
      }

      // Database errors, business logic errors - return 500 to trigger Stripe retry
      throw new HttpException('Internal server error', 500);
    }
  }

  /**
   * Handle successful checkout session completion
   */
  private async handleCheckoutComplete(event: Stripe.Event): Promise<void> {
    const session = event.data.object as Stripe.Checkout.Session;

    // Extract metadata from checkout session
    const userId = session.metadata?.user_id;
    const tenantId = session.metadata?.tenant_id;
    const stripeCustomerId = session.customer as string;

    if (!userId || !tenantId) {
      this.logger.error('Missing metadata in checkout session', {
        session_id: session.id,
      });
      throw new HttpException('Invalid session metadata', 400);
    }

    this.logger.log({
      message: 'Processing checkout.session.completed',
      user_id: userId,
      tenant_id: tenantId,
      session_id: session.id,
      customer_id: stripeCustomerId,
    });

    // Use Prisma transaction to update User and TenantLimits atomically
    await this.prisma.$transaction(async (tx: any) => {
      // Update user subscription
      await tx.user.update({
        where: { id: userId },
        data: {
          subscriptionStatus: 'active',
          subscriptionExpiresAt: null,
          stripeCustomerId: stripeCustomerId,
        },
      });

      // Update tenant limits to premium
      await tx.tenantLimits.update({
        where: { tenantId: tenantId },
        data: {
          planType: 'premium',
          maxDocuments: 100,
          maxMessagesPerMonth: 1000,
        },
      });
    });

    this.logger.log({
      message: 'Subscription activated successfully',
      user_id: userId,
      tenant_id: tenantId,
    });
  }

  /**
   * Handle subscription updates
   */
  private async handleSubscriptionUpdate(event: Stripe.Event): Promise<void> {
    const subscription = event.data.object as Stripe.Subscription;
    const stripeCustomerId = subscription.customer as string;

    // Find user by stripe_customer_id
    const user = await this.prisma.user.findUnique({
      where: { stripeCustomerId: stripeCustomerId },
    });

    if (!user) {
      this.logger.warn(`User not found for customer ${stripeCustomerId}`);
      return;
    }

    // Determine new status based on subscription status
    const newStatus = subscription.status === 'active' ? 'active' : 'inactive';

    await this.prisma.user.update({
      where: { id: user.id },
      data: { subscriptionStatus: newStatus },
    });

    this.logger.log({
      message: 'Subscription status updated',
      user_id: user.id,
      new_status: newStatus,
    });
  }

  /**
   * Handle subscription deletion
   */
  private async handleSubscriptionDeleted(event: Stripe.Event): Promise<void> {
    const subscription = event.data.object as Stripe.Subscription;
    const stripeCustomerId = subscription.customer as string;

    const user = await this.prisma.user.findUnique({
      where: { stripeCustomerId: stripeCustomerId },
    });

    if (!user) {
      this.logger.warn(`User not found for customer ${stripeCustomerId}`);
      return;
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { subscriptionStatus: 'inactive' },
    });

    this.logger.log({
      message: 'Subscription deleted',
      user_id: user.id,
    });

    // TODO: Send email notification via EmailService
    // await this.emailService.sendSubscriptionCancelled(user.email);
  }

  /**
   * Create a Stripe Customer Portal session for subscription management
   * @param userId User ID for lookup
   * @param returnUrl URL to redirect to after portal session
   * @returns Portal session URL
   */
  async createCustomerPortalSession(
    userId: string,
    returnUrl: string,
  ): Promise<{ portal_url: string }> {
    try {
      // Fetch user with stripe_customer_id
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { stripeCustomerId: true, email: true },
      });

      if (!user || !user.stripeCustomerId) {
        this.logger.warn(`User ${userId} has no Stripe customer ID`);
        throw new HttpException(
          'No Stripe customer found. Please subscribe first.',
          400,
        );
      }

      // Create Customer Portal session
      const session = await this.stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: returnUrl,
      });

      this.logger.log({
        message: 'Customer portal session created',
        user_id: userId,
        customer_id: user.stripeCustomerId,
        portal_session_id: session.id,
      });

      return { portal_url: session.url };
    } catch (error) {
      this.logger.error('Stripe portal session creation failed', {
        error: error.message,
        user_id: userId,
      });

      if (error instanceof HttpException) {
        throw error;
      }

      throw new HttpException(
        'Failed to create portal session. Please try again.',
        500,
      );
    }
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
