import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

// Extend the Request interface to include rawBody
declare global {
  namespace Express {
    interface Request {
      rawBody?: Buffer;
    }
  }
}

@Injectable()
export class StripeWebhookMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // For Stripe webhooks, we need to preserve the raw body for signature verification
    if (req.originalUrl === '/v1/stripe/webhook') {
      let data = Buffer.alloc(0);

      req.on('data', (chunk: Buffer) => {
        data = Buffer.concat([data, chunk]);
      });

      req.on('end', () => {
        req.rawBody = data;
        // Try to parse JSON for regular request processing
        try {
          req.body = JSON.parse(data.toString());
        } catch (error) {
          // If JSON parsing fails, keep body undefined
          // The webhook handler will handle raw body verification
        }
        next();
      });
    } else {
      next();
    }
  }
}
