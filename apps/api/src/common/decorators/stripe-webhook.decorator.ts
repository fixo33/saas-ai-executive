import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const StripeWebhook = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();

    // For Stripe webhooks, we need the raw body for signature verification
    // The raw body is typically available on request.rawBody if configured properly
    return request.rawBody || request.body;
  },
);
