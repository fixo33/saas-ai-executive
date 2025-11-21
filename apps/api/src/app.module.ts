import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ValidationPipe } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthController } from './health/health.controller';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { ChatModule } from './modules/chat/chat.module';
import { ContactModule } from './modules/contact/contact.module';
import { SubscriptionModule } from './modules/subscription/subscription.module';
import { AdminModule } from './modules/admin/admin.module';
import { UsageModule } from './modules/usage/usage.module';
import { DocumentGroupsModule } from './modules/document-groups/document-groups.module';
import { StripeModule } from './modules/stripe/stripe.module';
import { PrismaModule } from './prisma/prisma.module';
import { TrialExpirationMiddleware } from './common/middleware/trial-expiration.middleware';
import { StripeWebhookMiddleware } from './common/middleware/stripe-webhook.middleware';
import { SchedulesModule } from './schedules/schedules.module';
import { TenantModule } from './modules/tenant/tenant.module';
import { envValidationSchema } from './config/env.validation';
import { CacheService } from './common/services/cache.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validationSchema: envValidationSchema,
      validationOptions: {
        allowUnknown: true, // Allow system environment variables
        abortEarly: false, // Show all validation errors at once
      },
    }),
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 60000, // Time window: 60 seconds (1 minute)
        limit: 5, // Max 5 requests per time window for general endpoints
      },
      {
        name: 'streaming',
        ttl: 60000, // Time window: 60 seconds (1 minute)
        limit: 10, // Max 10 streaming requests per time window
      },
      {
        name: 'context-update',
        ttl: 3600000, // Time window: 1 hour (3600 seconds)
        limit: 10, // Max 10 context updates per hour per tenant
      },
      {
        name: 'documents-polling',
        ttl: 60000, // Time window: 60 seconds (1 minute)
        limit: 60, // Max 60 requests per minute - allows polling every 1-2 seconds for document status
        // Justification: Frontend polls GET /documents every 2s while processing documents
        // 30 requests/min from polling + 30 for user actions = ~60 requests/min is reasonable
      },
    ]),
    HttpModule.register({
      timeout: 300000, // 5 minutes
      maxRedirects: 5,
    }),
    PrismaModule,
    SchedulesModule,
    AuthModule,
    UsersModule,
    DocumentsModule,
    ChatModule,
    ContactModule,
    SubscriptionModule,
    AdminModule,
    UsageModule,
    DocumentGroupsModule,
    StripeModule,
    TenantModule,
  ],
  controllers: [AppController, HealthController],
  providers: [
    AppService,
    CacheService,
    TrialExpirationMiddleware,
    StripeWebhookMiddleware,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: 'APP_PIPE',
      useClass: ValidationPipe,
      useValue: {
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      },
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TrialExpirationMiddleware).forRoutes('*'); // Apply to all routes

    consumer.apply(StripeWebhookMiddleware).forRoutes('stripe'); // Apply to Stripe routes for webhook processing
  }
}
