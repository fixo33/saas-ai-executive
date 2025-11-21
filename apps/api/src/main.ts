import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { CorrelationIdInterceptor } from './common/interceptors/correlation-id.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { configureSentry } from './config/sentry.config';
import * as bodyParser from 'body-parser';
import helmet from 'helmet';

async function bootstrap() {
  // Configure Sentry error tracking (only in production)
  configureSentry();

  const app = await NestFactory.create(AppModule, {
    rawBody: true, // Enable raw body for webhook signature verification
  });

  // Configure Security Headers with Helmet
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"], // Allow inline styles for UI libraries
          scriptSrc: ["'self'"], // Only allow scripts from same origin
          imgSrc: ["'self'", 'data:', 'https:'], // Allow images from same origin, data URIs, and HTTPS
          connectSrc: ["'self'"], // API calls only to same origin
          fontSrc: ["'self'", 'data:'],
          objectSrc: ["'none'"],
          mediaSrc: ["'self'"],
          frameSrc: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false, // Disable for compatibility with third-party resources
      hsts: {
        maxAge: 31536000, // 1 year
        includeSubDomains: true,
        preload: true,
      },
    }),
  );

  // Configurar CORS
  app.enableCors({
    origin: [
      'http://localhost:3000', // Next.js dev server
      'http://127.0.0.1:3000',
      'https://localhost:3003',
      process.env.FRONTEND_URL || 'http://localhost:3000', // Para producción
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-CSRF-Token', // CSRF protection token
      'Accept',
      'Origin',
      'x-tenant-id',
      'X-Correlation-ID',
      'stripe-signature', // Add Stripe signature header for webhooks
    ],
    credentials: true, // Para cookies y autenticación
  });

  // Configure body-parser to preserve raw body for webhook signature verification
  app.use(
    bodyParser.json({
      limit: '50mb',
      verify: (req: any, res, buf) => {
        // Preserve raw body for webhook verification
        if (req.url === '/v1/stripe/webhooks') {
          req.rawBody = buf;
        }
      },
    }),
  );
  app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip non-whitelisted properties
      forbidNonWhitelisted: true, // Throw error if non-whitelisted
      transform: true, // Auto-transform payloads to DTO instances
    }),
  );

  app.setGlobalPrefix('v1');

  // Register correlation ID interceptor globally
  app.useGlobalInterceptors(new CorrelationIdInterceptor());

  // Register global exception filter
  const configService = app.get(ConfigService);
  app.useGlobalFilters(new HttpExceptionFilter(configService));

  await app.listen(process.env.PORT ?? 3001);
}
void bootstrap();
