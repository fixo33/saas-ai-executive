import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';

export function configureSentry() {
  const dsn = process.env.SENTRY_DSN;
  const environment = process.env.NODE_ENV || 'development';

  // Only configure Sentry in production or staging environments
  if (environment === 'production' && dsn) {
    Sentry.init({
      dsn,
      environment,
      tracesSampleRate: 0.2, // 20% of transactions for performance monitoring
      profilesSampleRate: 0.1, // 10% of transactions for profiling

      // Add integrations
      integrations: [
        // Enable HTTP requests tracing
        Sentry.httpIntegration({
          // Track outgoing HTTP requests
          tracing: true,
        }),

        // Enable Node.js performance monitoring
        nodeProfilingIntegration(),

        // Express integration for request context
        Sentry.expressIntegration({
          // Specify which routes to track
          requestHandler: {
            // Don't track health checks
            shouldHandleRequest: (req) => !req.path?.includes('/health'),
          },
        }),
      ],

      // Set release version for better error tracking
      release: process.env.npm_package_version || '1.0.0',

      // Before sending events, add custom context
      beforeSend(event) {
        // Filter out certain errors if needed
        if (event.exception) {
          const error = event.exception.values?.[0];

          // Don't send validation errors to Sentry (they're client issues)
          if (error?.value?.includes('VALIDATION_ERROR')) {
            return null;
          }
        }

        // Add custom tags
        event.tags = {
          ...event.tags,
          service: 'api-gateway',
        };

        return event;
      },

      // Custom context for all events
      initialScope: {
        tags: {
          service: 'api-gateway',
        },
        // Server name for multi-instance deployments
        serverName: process.env.HOSTNAME || 'unknown',
      },
    });

    console.log('✅ Sentry initialized for production environment');
  } else {
    console.log('ℹ️ Sentry disabled (not in production or no DSN configured)');
  }
}

/**
 * Capture an exception with additional context
 */
export function captureException(
  exception: unknown,
  context?: {
    correlationId?: string;
    tenantId?: string;
    userId?: string;
    errorCode?: string;
    [key: string]: any;
  }
) {
  if (process.env.NODE_ENV !== 'production') {
    return; // Only send to Sentry in production
  }

  Sentry.withScope((scope) => {
    // Add tags for better filtering in Sentry
    scope.setTag('service', 'api-gateway');

    if (context?.errorCode) {
      scope.setTag('error_code', context.errorCode);
    }

    if (context?.tenantId) {
      scope.setTag('tenant_id', context.tenantId);
    }

    if (context?.userId) {
      scope.setUser({ id: context.userId });
    }

    // Add extra context
    if (context?.correlationId) {
      scope.setExtra('correlation_id', context.correlationId);
    }

    // Remove any sensitive data from context before sending
    const sanitizedContext = { ...context };
    delete sanitizedContext?.password;
    delete sanitizedContext?.token;
    delete sanitizedContext?.apiKey;
    delete sanitizedContext?.jwt;

    scope.setExtras(sanitizedContext);

    // Capture the exception
    Sentry.captureException(exception);
  });
}

/**
 * Capture a message with context
 */
export function captureMessage(
  message: string,
  level: Sentry.SeverityLevel = 'info',
  context?: {
    correlationId?: string;
    tenantId?: string;
    [key: string]: any;
  }
) {
  if (process.env.NODE_ENV !== 'production') {
    return; // Only send to Sentry in production
  }

  Sentry.withScope((scope) => {
    scope.setTag('service', 'api-gateway');

    if (context?.tenantId) {
      scope.setTag('tenant_id', context.tenantId);
    }

    if (context?.correlationId) {
      scope.setExtra('correlation_id', context.correlationId);
    }

    scope.setExtras(context || {});
    Sentry.captureMessage(message, level);
  });
}