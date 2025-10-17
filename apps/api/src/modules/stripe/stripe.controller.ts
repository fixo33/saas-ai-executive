import { Controller, Post, UseGuards, Req, Body, Headers, HttpCode, HttpStatus } from '@nestjs/common';
import { StripeService } from './stripe.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { StripeWebhook } from '../../common/decorators/stripe-webhook.decorator';

@Controller('stripe')
export class StripeController {
  constructor(private readonly stripeService: StripeService) {}

  @Post('create-checkout-session')
  @UseGuards(JwtAuthGuard)
  async createCheckoutSession(@Req() req: any) {
    const { email, userId, tenantId } = req.user;
    return this.stripeService.createCheckoutSession(email, userId, tenantId);
  }

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @StripeWebhook() body: string,
    @Headers('stripe-signature') signature: string,
  ) {
    return this.stripeService.handleWebhook(body, signature);
  }
}
