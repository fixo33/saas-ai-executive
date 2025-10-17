# AI Executive Assistant for SMBs

AI-powered executive assistant platform for small and medium businesses, featuring document analysis, strategic insights, and multi-tenant architecture.

## Project Structure

```
saas-ai-executive/
├── apps/
│   ├── web/                          # Next.js 15+ frontend
│   │   ├── src/
│   │   │   ├── app/                  # App Router pages
│   │   │   ├── components/           # React components
│   │   │   ├── lib/                  # Utils, API clients
│   │   │   └── types/                # TypeScript types
│   │   ├── .env.local.example
│   │   ├── next.config.ts            # TypeScript config
│   │   └── package.json
│   ├── api/                          # NestJS backend
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── health/               # Health check module
│   │   │   └── common/               # Guards, interceptors
│   │   ├── .env.example
│   │   └── package.json
│   └── ai-worker/                    # Python AI service
│       ├── app/
│       │   ├── main.py
│       │   ├── routers/
│       │   ├── services/
│       │   ├── models.py
│       │   └── config.py
│       ├── requirements.txt
│       └── .env.example
├── packages/
│   └── shared/                       # Shared TypeScript types
│       ├── src/
│       │   ├── types/
│       │   ├── constants/
│       │   └── utils/
│       └── package.json
├── docker-compose.yml                # PostgreSQL + pgvector
├── package.json                      # Root workspaces config
└── README.md
```

## Prerequisites

- **Node.js**: 20.0.0 or higher
- **npm**: 10.0.0 or higher
- **Python**: 3.11 or higher
- **Docker**: Latest version (for PostgreSQL)
- **Git**: Latest version

## Initial Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd saas-ai-executive
```

### 2. Install Dependencies

```bash
# Install all workspace dependencies
npm install

# Install shared package dependencies
cd packages/shared && npm install && cd ../..
```

### 3. Set Up Environment Variables

⚠️ **SECURITY WARNING:** Never commit `.env` files or API keys to version control!

#### Copy Example Files

```bash
# Root (optional - for shared variables)
cp .env.example .env

# Frontend (Next.js)
cp apps/web/.env.local.example apps/web/.env.local

# Backend (NestJS)
cp apps/api/.env.example apps/api/.env

# AI Worker (Python)
cp apps/ai-worker/.env.example apps/ai-worker/.env
```

#### Generate JWT Secret

```bash
# Generate a cryptographically secure JWT secret (32+ characters)
node scripts/generate-jwt-secret.js

# Copy the output to apps/api/.env as JWT_SECRET
```

#### Configure Required Variables

**Frontend (`apps/web/.env.local`):**
```bash
# IMPORTANT: Client-side Next.js vars MUST use NEXT_PUBLIC_ prefix
NEXT_PUBLIC_API_URL=http://localhost:3001/v1
```

**Backend (`apps/api/.env`):**
```bash
# Database connection string
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/saas_ai_executive

# JWT Secret (generate with: node scripts/generate-jwt-secret.js)
JWT_SECRET=<paste-generated-secret-here>

# OpenAI API Key (get from: https://platform.openai.com/api-keys)
OPENAI_API_KEY=sk-proj-your-api-key-here

# AI Worker URL
AI_WORKER_URL=http://localhost:8000

# Server Port
PORT=3001

# Stripe Configuration (see: [Stripe Setup Guide](./docs/stripe-setup.md))
STRIPE_SECRET_KEY=sk_test_your-secret-key-here
STRIPE_PUBLISHABLE_KEY=pk_test_your-publishable-key-here
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-secret-here
STRIPE_PREMIUM_PRICE_ID=price_your-price-id-here
```

**AI Worker (`apps/ai-worker/.env`):**
```bash
# Database connection string (same as NestJS)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/saas_ai_executive

# OpenAI API Key (same as NestJS)
OPENAI_API_KEY=sk-proj-your-api-key-here

# Server Port
PORT=8000
```

#### Environment Variables Reference

| Variable | Service | Required | Description |
|----------|---------|----------|-------------|
| `DATABASE_URL` | api, ai-worker | ✅ Yes | PostgreSQL connection string |
| `JWT_SECRET` | api | ✅ Yes | JWT signing secret (32+ chars) |
| `OPENAI_API_KEY` | api, ai-worker | ✅ Yes | OpenAI API key |
| `AI_WORKER_URL` | api | ⚠️ Default: http://localhost:8000 | Python worker URL |
| `NEXT_PUBLIC_API_URL` | web | ✅ Yes | Backend API URL |
| `PORT` | api, ai-worker | ⚠️ Defaults: 3001, 8000 | Server ports |

**Note:** Missing required environment variables will cause the application to fail at startup with a clear error message listing the missing variables.

### 4. Set Up Python Virtual Environment

```bash
cd apps/ai-worker
python -m venv venv

# Activate virtual environment:
# On Windows (Git Bash):
source venv/Scripts/activate
# On macOS/Linux:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt
```

### 5. Start PostgreSQL Database

```bash
# From project root
docker-compose up -d

# Verify PostgreSQL is running
docker ps

# Verify pgvector extension is installed
docker exec -it saas-ai-executive-postgres psql -U postgres -d saas_ai_executive -c "CREATE EXTENSION IF NOT EXISTS vector;"
```

## Running Services Locally

### Start All Services

Open **three separate terminal windows**:

**Terminal 1 - Frontend (Next.js):**
```bash
npm run dev:web
# Or: cd apps/web && npm run dev
```
Access at: http://localhost:3000

**Terminal 2 - Backend (NestJS):**
```bash
npm run dev:api
# Or: cd apps/api && npm run start:dev
```
Access at: http://localhost:3001

**Terminal 3 - AI Worker (Python):**
```bash
cd apps/ai-worker
source venv/Scripts/activate  # Windows Git Bash
# source venv/bin/activate    # macOS/Linux
uvicorn app.main:app --reload --port 8000
```
Access at: http://localhost:8000

## Health Check Verification

Verify all services are running correctly:

```bash
# Next.js frontend
curl http://localhost:3000/health

# NestJS backend
curl http://localhost:3001/health

# Python AI Worker
curl http://localhost:8000/health
```

Expected responses:
- **Next.js**: `{"status":"ok"}`
- **NestJS**: `{"status":"ok","timestamp":"2025-10-03T..."}`
- **Python**: `{"status":"ok","timestamp":"2025-10-03T..."}`

## Development Scripts

```bash
# Frontend
npm run dev:web          # Start Next.js dev server
npm run build:web        # Build Next.js for production
npm run lint:web         # Lint frontend code

# Backend
npm run dev:api          # Start NestJS dev server
npm run build:api        # Build NestJS for production
npm run lint:api         # Lint backend code

# Database
docker-compose up -d     # Start PostgreSQL
docker-compose down      # Stop PostgreSQL
docker-compose logs -f   # View PostgreSQL logs
```

## Technology Stack

- **Frontend**: Next.js 15.1+, TypeScript 5.3+, Tailwind CSS 3.4+
- **Backend**: NestJS 11.x, TypeScript 5.3+
- **AI Worker**: Python 3.11+, FastAPI, LangChain 0.1.x
- **Database**: PostgreSQL 15+ with pgvector extension
- **Monorepo**: npm workspaces

## Design System

Our project uses **Design System v2.0** with glassmorphism aesthetics and accessibility-first principles.

### 🎨 Key Features
- **Blue/Purple Gradient Theme**: Modern, expressive color palette
- **Glassmorphism Effects**: Semi-transparent cards with backdrop blur
- **OKLCH Color Space**: Perceptually uniform colors
- **WCAG 2.1 AA Compliance**: Full accessibility support
- **Component Library**: Comprehensive shadcn/ui-based components

### 📚 Documentation
- **[Complete Design System Guide](./docs/design-system.md)** - Full documentation
- **[Component Showcase](./apps/web/src/app/\[locale\]/\(marketing\)/design-system)** - Interactive examples
- **[Contributing Guidelines](./docs/CONTRIBUTING.md)** - How to use and contribute to the design system
- **[Component Guidelines](./docs/design-system/component-guidelines.md)** - Detailed component usage

### 🚀 Quick Start
```typescript
// Using design tokens
<div className="bg-background text-primary">
  <h1 className="text-4xl font-bold">Hero Title</h1>
  <p className="text-secondary">Body text</p>
  <Button variant="default">Primary Action</Button>
</div>

// Component examples
<Card variant="glass">
  <CardHeader>
    <CardTitle>Feature Title</CardTitle>
  </CardHeader>
</Card>

<Badge variant="green">Success</Badge>
<Alert variant="destructive">Error message</Alert>
```

### 🎯 Design Tokens
All styling uses design tokens from `docs/design-tokens.json`:
- Colors: OKLCH-based color system
- Typography: Consistent font scale and weights
- Spacing: 4px grid system
- Components: Pre-defined variants and states

### 🔗 Resources
- **[Live Design System](http://localhost:3000/design-system)** - Interactive component showcase (when running locally)
- **[Design Tokens JSON](./docs/design-tokens.json)** - Machine-readable token definitions
- **[Component Documentation](./docs/design-system/component-guidelines.md)** - Usage guidelines and best practices

## Architecture

This project uses a **hybrid microservices architecture**:

- **Frontend**: Next.js (App Router) deployed to Vercel
- **Backend**: NestJS API Gateway handling HTTP requests and authentication
- **AI Worker**: Python FastAPI service for LangChain RAG pipelines
- **Data Layer**: PostgreSQL with pgvector for vector similarity search

## Security Warning

⚠️ **NEVER commit `.env` files or API keys to version control!**

All sensitive configuration is stored in `.env` files which are git-ignored. Always use the `.env.example` files as templates.

## Troubleshooting

### Port Already in Use

If you see "port already in use" errors:

```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:3000 | xargs kill -9
```

### PostgreSQL Connection Issues

```bash
# Check if PostgreSQL is running
docker ps

# Restart PostgreSQL
docker-compose restart postgres

# View PostgreSQL logs
docker-compose logs -f postgres
```

### Python Dependencies Issues

```bash
# Recreate virtual environment
cd apps/ai-worker
rm -rf venv
python -m venv venv
source venv/Scripts/activate  # Windows
pip install -r requirements.txt
```

## Next Steps

After completing the initial setup, proceed with:

1. Database schema setup with Prisma
2. Authentication implementation
3. Document upload functionality
4. RAG pipeline integration
5. Frontend UI components

## Contributing

See project documentation in `/docs` for development guidelines and architecture details.

## License

Proprietary - All rights reserved
