# Unified Project Structure

Monorepo structure using npm workspaces for the fullstack application.

```
saas-ai-executive/
├── .github/                          # CI/CD workflows
│   └── workflows/
│       ├── ci.yml                    # Run tests on PR
│       ├── deploy-web.yml            # Deploy Next.js to Vercel
│       └── deploy-backend.yml        # Deploy NestJS + Python to AWS
├── apps/
│   ├── web/                          # Next.js 15+ frontend
│   │   ├── src/
│   │   │   ├── app/                  # App Router pages
│   │   │   ├── components/           # React components
│   │   │   ├── lib/                  # Utils, API clients, stores
│   │   │   └── types/                # TypeScript types
│   │   ├── public/                   # Static assets
│   │   ├── .env.local.example
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   ├── api/                          # NestJS backend
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── modules/              # Feature modules
│   │   │   ├── common/               # Guards, interceptors, filters
│   │   │   ├── config/               # Configuration
│   │   │   └── prisma/               # Prisma service
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── migrations/
│   │   ├── test/                     # E2E tests
│   │   ├── uploads/                  # Local file storage (MVP)
│   │   ├── .env.example
│   │   ├── nest-cli.json
│   │   ├── tsconfig.json
│   │   └── package.json
│   └── ai-worker/                    # Python AI service
│       ├── app/
│       │   ├── main.py               # FastAPI app
│       │   ├── routers/              # API routes
│       │   ├── services/             # Business logic
│       │   │   ├── document_processor.py
│       │   │   ├── vector_store.py
│       │   │   ├── rag_pipeline.py
│       │   │   └── embedding_service.py
│       │   ├── models.py             # SQLAlchemy models
│       │   └── config.py
│       ├── tests/                    # pytest tests
│       ├── requirements.txt
│       ├── Dockerfile
│       └── .env.example
├── packages/                         # Shared packages
│   ├── shared/                       # Shared TypeScript code
│   │   ├── src/
│   │   │   ├── types/                # Shared types
│   │   │   │   ├── user.ts
│   │   │   │   ├── document.ts
│   │   │   │   ├── chat.ts
│   │   │   │   └── index.ts
│   │   │   ├── constants/            # Shared constants
│   │   │   │   ├── plans.ts
│   │   │   │   ├── limits.ts
│   │   │   │   └── index.ts
│   │   │   └── utils/                # Shared utilities
│   │   │       ├── validators.ts
│   │   │       └── formatters.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   └── config/                       # Shared configs
│       ├── eslint/
│       │   └── .eslintrc.js
│       ├── typescript/
│       │   └── tsconfig.base.json
│       └── jest/
│           └── jest.config.js
├── infrastructure/                   # IaC (Phase 2)
│   ├── aws/
│   │   ├── ecs.tf                    # ECS cluster, services
│   │   ├── rds.tf                    # PostgreSQL database
│   │   ├── s3.tf                     # S3 buckets
│   │   └── ses.tf                    # Email service
│   └── terraform.tfvars.example
├── docs/                             # Documentation
│   ├── prd.md                        # Product Requirements
│   ├── architecture.md               # This document
│   ├── brief.md                      # Project brief
│   └── api/                          # API documentation
│       └── openapi.yaml
├── scripts/                          # Utility scripts
│   ├── setup.sh                      # Local setup script
│   ├── seed-db.ts                    # Database seeding
│   └── migrate.sh                    # Run migrations
├── .env.example                      # Root env template
├── .gitignore
├── package.json                      # Root package.json (workspaces)
├── package-lock.json
├── tsconfig.json                     # Root TypeScript config
└── README.md
```

---
