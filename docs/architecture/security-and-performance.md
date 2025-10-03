# Security and Performance

## Security Requirements

### Frontend Security

**Content Security Policy (CSP):**
```typescript
// next.config.ts
import type { NextConfig } from 'next'

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: `
      default-src 'self';
      script-src 'self' 'unsafe-eval' 'unsafe-inline' https://vercel.live;
      style-src 'self' 'unsafe-inline';
      img-src 'self' data: https:;
      font-src 'self';
      connect-src 'self' https://api.asistente-ejecutivo.com https://api.openai.com;
      frame-ancestors 'none';
    `.replace(/\s{2,}/g, ' ').trim()
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY'
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff'
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin'
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()'
  }
]

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ]
  },
}

export default nextConfig
```

**XSS Prevention:**
- React automatic escaping (JSX)
- DOMPurify for user-generated content (markdown rendering)
- No `dangerouslySetInnerHTML` usage
- Zod validation for all user inputs

**Secure Storage:**
- JWT tokens in httpOnly cookies (not localStorage for production)
- Sensitive data encrypted in transit (HTTPS only)
- No sensitive data in localStorage/sessionStorage

---

### Backend Security

**Input Validation:**
```typescript
// Zod schema example
import { z } from 'zod';

export const UploadDocumentDto = z.object({
  file: z.custom<Express.Multer.File>(),
  metadata: z.object({
    tags: z.array(z.string()).optional(),
  }).optional(),
});

// Usage in controller
@Post()
async uploadDocument(
  @Body(new ZodValidationPipe(UploadDocumentDto)) dto: any
) {
  // Validated input
}
```

**Rate Limiting:**
```typescript
// main.ts
import rateLimit from 'express-rate-limit';

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP',
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Specific limits for sensitive endpoints
app.use('/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many login attempts',
}));
```

**CORS Policy:**
```typescript
// main.ts
app.enableCors({
  origin: [
    'https://asistente-ejecutivo.com',
    'https://staging.asistente-ejecutivo.com',
    process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : '',
  ].filter(Boolean),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});
```

---

### Authentication Security

**Token Strategy:**
- JWT with 7-day expiration
- Refresh token mechanism (Phase 2)
- Token rotation on sensitive operations
- Blacklist for revoked tokens (Redis in Phase 2)

**Session Management:**
```typescript
// JWT payload structure
interface JWTPayload {
  sub: string;        // user_id
  tenant_id: string;
  email: string;
  iat: number;        // Issued at
  exp: number;        // Expiration
}

// Token generation
const token = this.jwtService.sign(
  { sub: user.id, tenant_id: user.tenant_id, email: user.email },
  { expiresIn: '7d', secret: process.env.JWT_SECRET }
);
```

**Password Policy:**
- Minimum 8 characters
- Must contain: uppercase, lowercase, number, special character
- bcrypt hashing with 10 salt rounds
- Password reset via email (AWS SES)

---

## Performance Optimization

### Frontend Performance

**Bundle Size Target:**
- Initial bundle: < 200 KB (gzipped)
- Route-based code splitting (automatic with Next.js App Router)
- Dynamic imports for heavy components

```typescript
// Dynamic import example
const HeavyChatComponent = dynamic(() => import('@/components/chat/ChatInterface'), {
  loading: () => <LoadingSpinner />,
  ssr: false,
});
```

**Loading Strategy:**
- Critical CSS inlined
- Images lazy-loaded with next/image
- Fonts preloaded (local fonts preferred)
- Prefetch for likely navigation paths

```typescript
// Link with prefetch
<Link href="/chat" prefetch={true}>
  Go to Chat
</Link>
```

**Caching Strategy (Frontend):**
```typescript
// TanStack Query cache config
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
```

---

### Backend Performance

**Response Time Target:**
- API endpoints: < 200ms (p95)
- RAG queries: < 8 seconds (p95)
- Document processing: Async (no timeout)

**Database Optimization:**
- Indexed queries (tenant_id, created_at, etc.)
- Connection pooling (Prisma: 10 connections)
- Query result pagination (max 100 items)
- N+1 query prevention (Prisma includes)

```typescript
// Optimized query with includes
const sessions = await prisma.chatSession.findMany({
  where: { tenant_id: tenantId },
  include: {
    _count: {
      select: { messages: true }
    }
  },
  take: 20,
  orderBy: { updated_at: 'desc' }
});
```

**Caching Strategy (Backend):**
- **MVP:** No caching (simplicity)
- **Phase 2:** Redis for:
  - Session data (7-day TTL)
  - Frequently accessed embeddings
  - Usage counters (avoid DB reads)

---
