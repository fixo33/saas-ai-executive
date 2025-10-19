# Developer Guide

This guide provides comprehensive information for developers working on the SaaS AI Executive platform.

## Table of Contents

1. [Introduction](#introduction)
2. [Getting Started](#getting-started)
3. [Architecture Overview](#architecture-overview)
4. [Navigation Architecture](#navigation-architecture)
5. [Document Groups](#document-groups)
6. [Selective RAG Implementation](#selective-rag-implementation)
7. [Stripe Integration](#stripe-integration)
8. [Testing](#testing)
9. [Deployment](#deployment)
10. [Development Best Practices](#development-best-practices)

## Introduction

The SaaS AI Executive platform is a Next.js 15+ application with a NestJS backend, providing AI-powered document analysis and chat capabilities. The platform includes user authentication, document management, subscription billing, and multi-language support.

### Key Technologies

- **Frontend**: Next.js 15.1+, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: NestJS 11.x, TypeScript, Prisma ORM
- **Database**: PostgreSQL 15+ with pgvector extension
- **AI/ML**: Python LangChain worker, OpenAI GPT-5
- **Payments**: Stripe integration
- **Testing**: Jest, Playwright, Supertest

## Getting Started

### Prerequisites

- Node.js 20.x or higher
- PostgreSQL 15+ with pgvector extension
- Python 3.11+ (for AI worker)
- Stripe account (for payments)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd saas-ai-executive
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**

   Create `.env` files in both `apps/web` and `apps/api` directories. See the [Environment Variables](#environment-variables) section for details.

4. **Set up the database**
   ```bash
   cd apps/api
   npx prisma migrate dev
   npx prisma generate
   ```

5. **Start the development servers**
   ```bash
   # Start backend (port 3001)
   npm run dev:api

   # Start frontend (port 3000)
   npm run dev:web
   ```

6. **Start the AI worker** (optional, for RAG functionality)
   ```bash
   cd ai-worker
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   python main.py
   ```

### Environment Variables

#### Backend (`apps/api/.env`)

```bash
# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/saas_ai_executive"

# Authentication
JWT_SECRET="your-jwt-secret-at-least-32-characters-long"

# OpenAI
OPENAI_API_KEY="your-openai-api-key"

# AI Worker
AI_WORKER_URL="http://localhost:8000"

# Server
PORT=3001
NODE_ENV="development"

# Stripe
STRIPE_SECRET_KEY="sk_test_your_stripe_secret_key"
STRIPE_PUBLISHABLE_KEY="pk_test_your_stripe_publishable_key"
STRIPE_WEBHOOK_SECRET="whsec_your_webhook_secret"
STRIPE_PREMIUM_PRICE_ID="price_your_price_id"

# Email (AWS SES)
SUPPORT_EMAIL="support@yourdomain.com"
SENDER_EMAIL="noreply@yourdomain.com"
AWS_SES_REGION="us-east-1"
AWS_ACCESS_KEY_ID="your_aws_access_key"
AWS_SECRET_ACCESS_KEY="your_aws_secret_key"

# Trial Configuration
TRIAL_DURATION_DAYS=7
FRONTEND_URL="http://localhost:3000"
```

#### Frontend (`apps/web/.env.local`)

```bash
# API
NEXT_PUBLIC_API_URL="http://localhost:3001/v1"

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_your_stripe_publishable_key"
```

## Architecture Overview

### Monorepo Structure

```
saas-ai-executive/
├── apps/
│   ├── web/                 # Next.js frontend application
│   └── api/                 # NestJS backend API
├── packages/
│   └── shared/              # Shared TypeScript types and utilities
├── ai-worker/               # Python LangChain service
├── docs/                    # Documentation
└── prisma/                  # Database schema and migrations
```

### Frontend Architecture

- **App Router**: Uses Next.js 15 App Router with Server Components
- **Component Structure**: shadcn/ui components with Tailwind CSS
- **State Management**: React Context + Zustand for complex state
- **Internationalization**: next-intl for multi-language support
- **Authentication**: JWT-based with context provider

### Backend Architecture

- **Modular Design**: NestJS modules for each feature domain
- **Database Layer**: Prisma ORM with PostgreSQL
- **Authentication**: Passport.js with JWT strategy
- **API Documentation**: OpenAPI/Swagger integration
- **Error Handling**: Global exception filters

## Navigation Architecture

### Chat-First Routing

Following Epic 7 requirements, the application uses chat-first routing:

1. **Post-Login Redirect**: Users are redirected to `/chat` instead of `/dashboard`
2. **Sidebar Navigation**: Main navigation through a collapsible sidebar
3. **Mobile Responsive**: Hamburger menu for mobile devices

### Component Hierarchy

```
app/
├── [locale]/
│   ├── (auth)/
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/
│   │   ├── chat/
│   │   │   └── page.tsx
│   │   ├── documents/
│   │   ├── profile/
│   │   └── usage/
│   └── layout.tsx
```

### Key Components

- **Sidebar**: `components/layout/Sidebar.tsx`
- **UserDropdown**: `components/layout/UserDropdown.tsx`
- **LanguageSelector**: `components/layout/LanguageSelector.tsx`
- **MobileMenuToggle**: `components/layout/MobileMenuToggle.tsx`

### Route Protection

Protected routes use middleware to ensure authentication:

```typescript
// middleware.ts
import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/login",
  },
});

export const config = {
  matcher: [
    "/chat/:path*",
    "/documents/:path*",
    "/profile/:path*",
    "/usage/:path*",
  ],
};
```

## Document Groups

### Database Schema

Document groups are implemented using two main tables:

```sql
-- Document groups table
CREATE TABLE document_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  color VARCHAR(50) NOT NULL DEFAULT 'blue',
  icon VARCHAR(50) NOT NULL DEFAULT 'folder',
  tenant_id UUID NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id)
);

-- Document group membership table
CREATE TABLE document_group_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL,
  group_id UUID NOT NULL,
  tenant_id UUID NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(document_id, group_id),
  FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
  FOREIGN KEY (group_id) REFERENCES document_groups(id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id)
);
```

### API Endpoints

#### Document Groups CRUD

- `GET /api/document-groups` - List all groups for tenant
- `POST /api/document-groups` - Create new group
- `GET /api/document-groups/:id` - Get specific group
- `PUT /api/document-groups/:id` - Update group
- `DELETE /api/document-groups/:id` - Delete group

#### Document Assignment

- `POST /api/documents/:id/groups` - Assign document to group(s)
- `DELETE /api/documents/:id/groups/:groupId` - Remove document from group

### Frontend Components

- **DocumentGroupsList**: `components/documents/DocumentGroupsList.tsx`
- **DocumentGroupCard**: `components/documents/DocumentGroupCard.tsx`
- **CreateGroupModal**: `components/documents/CreateGroupModal.tsx`
- **GroupFilter**: `components/documents/GroupFilter.tsx`

### State Management

Document groups state is managed using Zustand:

```typescript
// stores/document-groups-store.ts
interface DocumentGroupsState {
  groups: DocumentGroup[];
  selectedGroups: string[];
  isLoading: boolean;

  // Actions
  fetchGroups: () => Promise<void>;
  createGroup: (data: CreateGroupDto) => Promise<void>;
  updateGroup: (id: string, data: UpdateGroupDto) => Promise<void>;
  deleteGroup: (id: string) => Promise<void>;
  setSelectedGroups: (groupIds: string[]) => void;
}
```

## Selective RAG Implementation

### Overview

Selective RAG allows users to restrict document retrieval to specific document groups during chat conversations.

### Frontend Implementation

#### Group Selector Component

```typescript
// components/chat/GroupSelector.tsx
interface GroupSelectorProps {
  selectedGroups: string[];
  onGroupsChange: (groupIds: string[]) => void;
  disabled?: boolean;
}

export const GroupSelector: React.FC<GroupSelectorProps> = ({
  selectedGroups,
  onGroupsChange,
  disabled = false,
}) => {
  // Implementation with multi-select dropdown
};
```

#### Chat Integration

The group selector is integrated into the chat interface:

```typescript
// app/[locale]/(dashboard)/chat/page.tsx
const ChatPage = () => {
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);

  return (
    <div className="flex h-full">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <GroupSelector
          selectedGroups={selectedGroups}
          onGroupsChange={setSelectedGroups}
        />
        <ChatInterface selectedGroups={selectedGroups} />
      </div>
    </div>
  );
};
```

### Backend Implementation

#### Chat API Enhancement

The chat streaming endpoint accepts `group_ids` parameter:

```typescript
// controllers/chat.controller.ts
@Post('stream')
@UseGuards(JwtAuthGuard)
async streamChat(
  @Body() dto: StreamChatDto,
  @CurrentUser() user: UserFromJwt,
  @Res() res: Response,
) {
  const { message, sessionId, group_ids } = dto;

  // Pass group_ids to AI worker for selective retrieval
  await this.chatService.streamResponse({
    message,
    userId: user.userId,
    tenantId: user.tenantId,
    sessionId,
    group_ids,
  }, res);
}
```

#### AI Worker Integration

The Python AI worker filters document retrieval based on group_ids:

```python
# ai-worker/main.py
async def retrieve_documents(query: str, tenant_id: str, group_ids: List[str] = None):
    if group_ids:
        # Filter documents by groups
        documents = await get_documents_by_groups(tenant_id, group_ids)
    else:
        # Retrieve all documents
        documents = await get_all_documents(tenant_id)

    # Perform vector search on filtered documents
    return await vector_search(query, documents)
```

### Citations and Group Information

When displaying citations, the system shows which group each document belongs to:

```typescript
// components/chat/Citation.tsx
interface CitationProps {
  document: {
    id: string;
    title: string;
    groupName?: string;
    groupColor?: string;
  };
}

export const Citation: React.FC<CitationProps> = ({ document }) => {
  return (
    <div className="flex items-center gap-2">
      {document.groupColor && (
        <div
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: document.groupColor }}
        />
      )}
      <span className="text-sm">{document.title}</span>
      {document.groupName && (
        <span className="text-xs text-muted-foreground">
          ({document.groupName})
        </span>
      )}
    </div>
  );
};
```

## Stripe Integration

### Overview

The platform uses Stripe for subscription management with a premium tier.

### Configuration

#### Environment Setup

1. **Create Stripe Account**: Sign up at [Stripe Dashboard](https://dashboard.stripe.com/)
2. **Get API Keys**: Obtain test mode keys from Developers → API keys
3. **Create Product**: Set up a premium product with recurring price
4. **Configure Webhooks**: Set up webhook endpoint for subscription events

#### Test Mode Setup

```bash
# Test keys (these are examples, use your own)
STRIPE_SECRET_KEY="sk_test_51234567890abcdef"
STRIPE_PUBLISHABLE_KEY="pk_test_51234567890abcdef"
STRIPE_WEBHOOK_SECRET="whsec_1234567890abcdef"
STRIPE_PREMIUM_PRICE_ID="price_1234567890abcdef"
```

### Checkout Flow

#### Frontend Integration

```typescript
// components/stripe/CheckoutButton.tsx
import { loadStripe } from '@stripe/stripe-js';

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

export const CheckoutButton: React.FC = () => {
  const handleCheckout = async () => {
    const response = await fetch('/api/stripe/create-checkout-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });

    const { checkout_url } = await response.json();
    window.location.href = checkout_url;
  };

  return (
    <Button onClick={handleCheckout}>
      Upgrade to Premium
    </Button>
  );
};
```

#### Backend Session Creation

```typescript
// stripe/stripe.controller.ts
@Post('create-checkout-session')
@UseGuards(JwtAuthGuard)
async createCheckoutSession(@Req() req: any) {
  const { email, userId, tenantId } = req.user;
  return this.stripeService.createCheckoutSession(email, userId, tenantId);
}
```

```typescript
// stripe/stripe.service.ts
async createCheckoutSession(
  userEmail: string,
  userId: string,
  tenantId: string,
): Promise<{ checkout_url: string }> {
  const session = await this.stripe.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{ price: this.priceId, quantity: 1 }],
    customer_email: userEmail,
    metadata: { user_id: userId, tenant_id: tenantId },
    success_url: `${this.frontendUrl}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${this.frontendUrl}/profile`,
  });

  return { checkout_url: session.url };
}
```

### Webhook Handling

#### Webhook Endpoint

```typescript
// stripe/stripe.controller.ts
@Post('webhooks')
@HttpCode(HttpStatus.OK)
async handleWebhook(
  @Headers('stripe-signature') signature: string,
  @Req() req: Request,
) {
  const rawBody = req.rawBody;
  return this.stripeService.handleWebhookEvent(signature, rawBody);
}
```

#### Event Processing

```typescript
// stripe/stripe.service.ts
async handleWebhookEvent(signature: string, rawBody: Buffer) {
  const event = this.stripe.webhooks.constructEvent(
    rawBody,
    signature,
    this.webhookSecret,
  );

  switch (event.type) {
    case 'checkout.session.completed':
      await this.handleCheckoutComplete(event);
      break;
    case 'customer.subscription.updated':
      await this.handleSubscriptionUpdate(event);
      break;
    case 'customer.subscription.deleted':
      await this.handleSubscriptionDeleted(event);
      break;
  }

  return { received: true };
}
```

### Customer Portal

#### Portal Access

```typescript
// stripe/stripe.controller.ts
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
```

#### Frontend Portal Button

```typescript
// components/stripe/ManageSubscriptionButton.tsx
export const ManageSubscriptionButton: React.FC = () => {
  const handleManageSubscription = async () => {
    const response = await fetch('/api/stripe/create-portal-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        return_url: window.location.href,
      }),
    });

    const { portal_url } = await response.json();
    window.location.href = portal_url;
  };

  return (
    <Button variant="outline" onClick={handleManageSubscription}>
      Manage Subscription
    </Button>
  );
};
```

## Testing

### Frontend Testing

#### Unit Tests

```bash
# Run component tests
npm run test:web

# Run tests with coverage
npm run test:web -- --coverage
```

#### E2E Tests with Playwright

```bash
# Install Playwright browsers
npx playwright install

# Run E2E tests
npm run test:e2e

# Run tests in UI mode
npm run test:e2e:ui

# Run tests with debugging
npm run test:e2e:debug

# View test report
npm run test:e2e:report
```

### Backend Testing

#### Unit Tests

```bash
# Run backend unit tests
npm run test:api

# Run tests with coverage
npm run test:api -- --coverage
```

#### Integration Tests

```bash
# Run integration tests
npm run test:api:e2e
```

### Test Coverage Areas

#### Authentication Tests

- Login flows with valid/invalid credentials
- JWT token persistence
- Protected route redirects
- Logout functionality

#### Document Groups Tests

- CRUD operations for groups
- Document assignment/removal
- Group filtering
- Bulk operations

#### Chat Tests

- Message sending and streaming
- Group selection functionality
- Citation display
- Conversation history

#### Stripe Tests

- Checkout session creation
- Payment completion
- Subscription activation
- Customer portal access

## Deployment

### Environment Setup

#### Production Environment Variables

Key differences from development:

```bash
# Production
NODE_ENV="production"
DATABASE_URL="postgresql://user:password@prod-host:5432/saas_ai_executive_prod"
JWT_SECRET="production-jwt-secret-very-long-and-secure"
STRIPE_SECRET_KEY="sk_live_your_production_key"
STRIPE_PUBLISHABLE_KEY="pk_live_your_production_key"
NEXT_PUBLIC_API_URL="https://api.yourdomain.com/v1"
```

### Deployment Platforms

#### Frontend (Vercel)

1. **Install Vercel CLI**
   ```bash
   npm i -g vercel
   ```

2. **Deploy**
   ```bash
   cd apps/web
   vercel --prod
   ```

3. **Environment Variables**: Configure in Vercel dashboard

#### Backend (AWS ECS/Railway)

1. **Dockerfile**: Backend includes Dockerfile for containerization
2. **Environment**: Configure production environment variables
3. **Database**: Use managed PostgreSQL service
4. **Monitoring**: Set up application monitoring

### CI/CD Pipeline

#### GitHub Actions

```yaml
# .github/workflows/ci.yml
name: CI/CD Pipeline

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm run test:ci

      - name: Run E2E tests
        run: npm run test:e2e

      - name: Deploy to production
        if: github.ref == 'refs/heads/main'
        run: npm run deploy:prod
```

## Development Best Practices

### Code Quality

#### TypeScript Configuration

- Use strict TypeScript configuration
- Prefer explicit type annotations
- Use `import type` for type-only imports
- Enable `noUncheckedIndexedAccess` for safer array access

#### ESLint and Prettier

```bash
# Lint code
npm run lint

# Format code
npm run format

# Check types
npm run type-check
```

### Git Workflow

#### Branch Naming

- `feature/description` - New features
- `bugfix/description` - Bug fixes
- `hotfix/description` - Critical production fixes
- `refactor/description` - Code refactoring

#### Commit Messages

Use conventional commits:

```
feat: add document group filtering
fix: resolve login redirect issue
docs: update API documentation
test: add E2E tests for checkout flow
refactor: extract reusable auth components
```

### Database Best Practices

#### Migrations

```bash
# Create new migration
npx prisma migrate dev --name add_document_groups

# Reset database (development only)
npx prisma migrate reset

# Generate client after schema changes
npx prisma generate
```

#### Seeding

```bash
# Seed database with test data
npx prisma db seed
```

### Performance Optimization

#### Frontend

- Use React Server Components when possible
- Implement code splitting with dynamic imports
- Optimize images with Next.js Image component
- Use proper caching strategies

#### Backend

- Implement database query optimization
- Use connection pooling
- Add proper indexing
- Implement API rate limiting

### Security Best Practices

#### Authentication

- Use secure JWT secrets
- Implement proper token expiration
- Use HTTPS in production
- Validate all inputs

#### Data Protection

- Never expose sensitive data in frontend
- Use environment variables for secrets
- Implement proper tenant isolation
- Validate API requests

### Monitoring and Debugging

#### Logging

```typescript
// Use structured logging
this.logger.log({
  message: 'User login successful',
  userId: user.id,
  timestamp: new Date().toISOString(),
});
```

#### Error Handling

```typescript
// Global error filter
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    const status = exception instanceof HttpException
      ? exception.getStatus()
      : 500;

    response.status(status).json({
      error: {
        code: exception.name,
        message: exception.message,
        timestamp: new Date().toISOString(),
      },
    });
  }
}
```

## Troubleshooting

### Common Issues

#### Database Connection

```bash
# Check PostgreSQL is running
pg_isready -h localhost -p 5432

# Check connection string
psql "postgresql://postgres:password@localhost:5432/saas_ai_executive"
```

#### Stripe Webhooks

```bash
# Test webhook forwarding
stripe listen --forward-to localhost:3001/api/stripe/webhooks

# Verify webhook secret
stripe webhook_endpoints
```

#### AI Worker Connection

```bash
# Check Python dependencies
pip install -r requirements.txt

# Test AI worker locally
cd ai-worker
python main.py
```

### Debug Mode

#### Backend

```bash
# Run with debug logging
DEBUG=* npm run dev:api
```

#### Frontend

```bash
# Run with Next.js debug
NODE_OPTIONS='--inspect' npm run dev:web
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

### Code Review Guidelines

- Ensure code follows project style guidelines
- All new features must include tests
- Update documentation for API changes
- Verify accessibility compliance
- Check performance implications

## Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [NestJS Documentation](https://docs.nestjs.com)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Stripe Documentation](https://stripe.com/docs)
- [Playwright Documentation](https://playwright.dev)
- [shadcn/ui Documentation](https://ui.shadcn.com)

---

For questions or support, please contact the development team or create an issue in the project repository.