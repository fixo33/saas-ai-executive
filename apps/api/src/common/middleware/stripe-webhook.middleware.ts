import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class StripeWebhookMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // For Stripe webhooks, we need to preserve the raw body for signature verification
    if (req.originalUrl === '/v1/stripe/webhook') {
      let data = '';

      req.setEncoding('utf8');
      req.on('data', (chunk) => {
        data += chunk;
      });

      req.on('end', () => {
        req.rawBody = data;
        req.body = JSON.parse(data);
        next();
      });
    } else {
      next();
    }
  }
}