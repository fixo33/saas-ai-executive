# Coding Standards

## Critical Fullstack Rules

- **Type Sharing:** Always define types in `packages/shared` and import from there. Never duplicate type definitions across frontend/backend.

- **API Calls:** Never make direct HTTP calls - always use the service layer (`lib/api/*` in frontend, service classes in backend).

- **Environment Variables:** Access only through config objects, never `process.env` directly in business logic.

- **Error Handling:** All API routes must use the standard error handler. Frontend must catch and display errors gracefully.

- **State Updates:** Never mutate state directly - use proper state management patterns (Zustand `set()`, React `setState()`).

- **Tenant Isolation:** Every database query MUST filter by `tenant_id`. Use Prisma middleware or guards to enforce this.

- **Authentication:** Never skip JWT validation. All protected routes must use `@UseGuards(JwtAuthGuard)`.

- **File Uploads:** Always validate file type and size. Never trust client-side validation.

- **SQL Injection Prevention:** Use Prisma/SQLAlchemy ORM only. Never construct raw SQL queries with user input.

---

## Naming Conventions

| Element | Frontend | Backend | Example |
|---------|----------|---------|---------|
| **Components** | PascalCase | - | `ChatInterface.tsx` |
| **Hooks** | camelCase with 'use' | - | `useAuth.ts` |
| **Pages (App Router)** | kebab-case folders | - | `app/(dashboard)/chat/page.tsx` |
| **API Routes** | - | kebab-case | `/api/user-profile` |
| **NestJS Controllers** | - | PascalCase + 'Controller' | `DocumentsController` |
| **NestJS Services** | - | PascalCase + 'Service' | `DocumentsService` |
| **Database Tables** | - | snake_case | `document_chunks` |
| **Database Columns** | - | snake_case | `tenant_id`, `created_at` |
| **Environment Variables** | UPPER_SNAKE_CASE | UPPER_SNAKE_CASE | `DATABASE_URL` |
| **Constants** | UPPER_SNAKE_CASE | UPPER_SNAKE_CASE | `MAX_FILE_SIZE_MB` |

---

## Next.js 15.1+ Best Practices

**Verified with Context7 - Official Next.js Repository v15.1.8**

- **Server Components by Default:** Use Server Components for data fetching and static content. Only mark components as Client Components (`'use client'`) when they need interactivity, browser APIs, or React hooks.

- **TypeScript Configuration:** Use `next.config.ts` (TypeScript) instead of `next.config.js` for type safety and autocompletion.

```typescript
// next.config.ts (recommended)
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    typedRoutes: true, // Enable type-safe navigation
  },
}

export default nextConfig
```

- **Typed Routes:** Enable `experimental.typedRoutes: true` for compile-time route validation and autocomplete.

- **Dynamic Rendering:** Use `connection()` from `next/server` to opt into dynamic rendering when reading runtime environment variables:

```typescript
import { connection } from 'next/server'

export default async function Component() {
  await connection()
  // This ensures runtime evaluation
  const value = process.env.MY_VALUE
  // ...
}
```

- **Loading UI and Streaming:** Implement progressive rendering with `loading.tsx` files and React Suspense to prevent route blocking:

```typescript
// app/dashboard/loading.tsx
export default function Loading() {
  return <DashboardSkeleton />
}

// app/dashboard/page.tsx
import { Suspense } from 'react'

export default function Page() {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <ChatInterface />
    </Suspense>
  )
}
```

- **Parallel Data Fetching:** Fetch data in parallel to reduce network waterfalls:

```typescript
// Good - parallel fetching
const [user, documents] = await Promise.all([
  fetchUser(),
  fetchDocuments(),
])

// Bad - sequential fetching
const user = await fetchUser()
const documents = await fetchDocuments() // Waits for user first
```

- **Incremental Static Regeneration (ISR):** Use `revalidate` for cached pages that need periodic updates:

```typescript
export const revalidate = 60 // Revalidate every 60 seconds

export default async function Page() {
  const data = await fetch('https://api.example.com/data')
  return <div>{/* ... */}</div>
}
```

- **Error Boundaries:** Implement `error.tsx` files for graceful error handling at route segment level.

- **Metadata API:** Use the Metadata API for SEO instead of manual `<head>` tags:

```typescript
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Asistente Ejecutivo IA',
  description: 'Tu asistente de negocio impulsado por IA',
}
```

---

## NestJS 11.x Best Practices

**Verified with Context7 - Official NestJS Repository v11.1.6**

- **DTOs for Validation:** Always create Data Transfer Objects (DTOs) for request/response validation:

```typescript
import { IsEmail, IsNotEmpty, MinLength } from 'class-validator'

export class CreateUserDto {
  @IsEmail()
  @IsNotEmpty()
  email: string

  @MinLength(8)
  @IsNotEmpty()
  password: string

  @IsNotEmpty()
  name: string
}
```

- **Dependency Injection Scopes:** Use appropriate injection scopes (`@Injectable({ scope: Scope.DEFAULT })` for singletons, `Scope.REQUEST` for per-request instances).

- **Guards Before Interceptors:** Guards execute before interceptors in the request pipeline. Place authentication/authorization guards first:

```typescript
@Controller('documents')
@UseGuards(JwtAuthGuard, TenantGuard) // Guards first
@UseInterceptors(LoggingInterceptor)    // Then interceptors
export class DocumentsController {
  // ...
}
```

- **Exception Filters:** Use custom exception filters for centralized error handling:

```typescript
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse()
    const status = exception.getStatus()

    response.status(status).json({
      error: {
        code: exception.name,
        message: exception.message,
        timestamp: new Date().toISOString(),
      },
    })
  }
}
```

- **Module Organization:** Follow modular architecture - one module per feature domain (users, documents, chat, etc.).

- **Service Layer Separation:** Controllers handle HTTP concerns only. Move all business logic to services.

- **Validation Pipes:** Enable global validation pipe in `main.ts`:

```typescript
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,       // Strip non-whitelisted properties
  forbidNonWhitelisted: true, // Throw error if non-whitelisted
  transform: true,       // Auto-transform payloads to DTO instances
}))
```

---

## Prisma 5.x Best Practices

**Verified with Context7 - Official Prisma Repository**

- **Always Regenerate Client:** Run `npx prisma generate` after every schema change. Add to your workflow:

```bash