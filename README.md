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

**Frontend (apps/web):**
```bash
cd apps/web
cp .env.local.example .env.local
# Edit .env.local with your configuration
```

**Backend (apps/api):**
```bash
cd apps/api
cp .env.example .env
# Edit .env with your configuration (DATABASE_URL, JWT_SECRET, etc.)
```

**AI Worker (apps/ai-worker):**
```bash
cd apps/ai-worker
cp .env.example .env
# Edit .env with your configuration (DATABASE_URL, OPENAI_API_KEY, etc.)
```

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
