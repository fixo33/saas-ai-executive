import {
  Controller,
  Post,
  UseGuards,
  Req,
  Headers,
  HttpCode,
  HttpStatus,
  Body,
} from '@nestjs/common';
import type { Request } from 'express';
import { StripeService } from './stripe.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CreatePortalSessionDto } from './dto';
import type { UserFromJwt } from '../../modules/auth/strategies/jwt.strategy';

// Extend the Request interface to include rawBody
declare global {
  namespace Express {
    interface Request {
      rawBody?: Buffer;
    }
  }
}

@Controller('stripe')
export class StripeController {
  constructor(private readonly stripeService: StripeService) {}

  @Post('create-checkout-session')
  @UseGuards(JwtAuthGuard)
  async createCheckoutSession(@Req() req: any) {
    const { email, userId, tenantId } = req.user;
    return this.stripeService.createCheckoutSession(email, userId, tenantId);
  }

  @Post('create-portal-session')
  @UseGuards(JwtAuthGuard)
  async createPortalSession(
    @Body() dto: CreatePortalSessionDto,
    @CurrentUser() user: UserFromJwt,
  ) {
    return this.stripeService.createCustomerPortalSession(
      user.userId,
      dto.return_url,
    );
  }

  @Post('webhooks')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Headers('stripe-signature') signature: string,
    @Req() req: Request,
  ) {
    const rawBody = req.rawBody;
    if (!rawBody) {
      throw new Error(
        'Raw body is required for webhook signature verification',
      );
    }

    return this.stripeService.handleWebhookEvent(signature, rawBody);
  }
}
