import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { CorrelationIdInterceptor } from './common/interceptors/correlation-id.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { configureSentry } from './config/sentry.config';

async function bootstrap() {
  // Configure Sentry error tracking (only in production)
  configureSentry();

  const app = await NestFactory.create(AppModule);

  // Configurar CORS
  app.enableCors({
    origin: [
      'http://localhost:3000', // Next.js dev server
      'http://127.0.0.1:3000',
      'https://localhost:3000',
      process.env.FRONTEND_URL || 'http://localhost:3000', // Para producción
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'Accept',
      'Origin',
      'x-tenant-id',
      'X-Correlation-ID',
    ],
    credentials: true, // Para cookies y autenticación
  });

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
