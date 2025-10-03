# Monitoring and Observability

## Monitoring Stack

- **Frontend Monitoring:** Vercel Analytics + Sentry
- **Backend Monitoring:** AWS CloudWatch + Sentry
- **Error Tracking:** Sentry (all layers)
- **Performance Monitoring:** Sentry Performance + CloudWatch Insights

**Sentry Configuration:**
```typescript
// Frontend (Next.js)
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1, // 10% of transactions
  enabled: process.env.NODE_ENV === 'production',
});

// Backend (NestJS)
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  integrations: [
    new Sentry.Integrations.Http({ tracing: true }),
    new Sentry.Integrations.Express({ app }),
  ],
  tracesSampleRate: 0.2, // 20% of transactions
});
```

---

## Key Metrics

### Frontend Metrics

**Core Web Vitals:**
- **LCP (Largest Contentful Paint):** < 2.5s
- **FID (First Input Delay):** < 100ms
- **CLS (Cumulative Layout Shift):** < 0.1

**Custom Metrics:**
- Chat message send → response time (p95 < 8s)
- Document upload → processing completion time
- Page load time by route

**Error Tracking:**
- JavaScript errors (stack traces)
- Failed API calls (endpoint, status, error message)
- User interaction errors (component, action)

---

### Backend Metrics

**Request Metrics:**
- Request rate (requests/min)
- Error rate (4xx/5xx as %)
- Response time (p50, p95, p99)
- Throughput (bytes/sec)

**Database Metrics:**
- Query execution time (p95)
- Connection pool usage (%)
- Slow queries (> 1s)

**AI Worker Metrics:**
- Document processing time (avg, p95)
- RAG query latency (p95)
- OpenAI API latency
- Embedding generation rate (embeddings/min)

**CloudWatch Dashboards:**
```typescript
// Custom CloudWatch metrics
const metrics = new CloudWatch({
  namespace: 'SaasAIExecutive',
  dimensions: [
    { Name: 'Environment', Value: process.env.NODE_ENV },
    { Name: 'Service', Value: 'api' },
  ],
});

// Track custom metric
await metrics.putMetricData({
  MetricData: [{
    MetricName: 'DocumentProcessingTime',
    Value: processingTimeMs,
    Unit: 'Milliseconds',
    Timestamp: new Date(),
  }],
});
```

---

## Alerting Strategy

**Critical Alerts (PagerDuty/Email):**
- Error rate > 5% (5-minute window)
- Response time p95 > 5s (10-minute window)
- Database connections > 80% (5-minute window)
- AI Worker failure rate > 10%

**Warning Alerts (Slack):**
- Error rate > 2%
- Response time p95 > 2s
- Disk usage > 70%
- OpenAI API errors

**Usage Alerts (Email):**
- Tenant approaching limits (90% usage)
- Trial expiration in 2 days
- Unusual spike in API calls (possible attack)

---

## Logging Standards

**Structured JSON Logging:**
```typescript
// Winston logger configuration
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: {
    service: 'api',
    environment: process.env.NODE_ENV,
  },
  transports: [
    new winston.transports.Console(),
    new winston.transports.CloudWatch({
      logGroupName: '/aws/ecs/saas-ai-api',
      logStreamName: process.env.ECS_TASK_ID,
    }),
  ],
});

// Usage
logger.info('Document uploaded', {
  tenant_id: tenantId,
  document_id: documentId,
  file_size: fileSize,
  duration_ms: processingTime,
});

logger.error('RAG query failed', {
  tenant_id: tenantId,
  error: error.message,
  stack: error.stack,
});
```

---

**Document Complete** 🎉

