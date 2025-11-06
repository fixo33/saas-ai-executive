# Docker Compose Configuration

This directory contains Docker Compose configurations for the SaaS AI Executive application.

## Files Overview

- `docker-compose.yml` - Base configuration shared across environments
- `docker-compose.dev.yml` - Development-specific overrides
- `docker-compose.prod.yml` - Production-specific overrides (coming in Task 3)
- `.env.example` - Environment variables template
- `postgres/` - PostgreSQL configuration with pgvector support
- `traefik/` - Traefik reverse proxy configuration (coming in Task 3)

## Services

- **web** - Next.js frontend application (port 3000)
- **api** - NestJS backend API (port 3001)
- **worker** - Python AI worker service (port 8000)
- **db** - PostgreSQL 15 database with pgvector (port 5432)
- **pgadmin** - pgAdmin database admin tool (port 5050, dev only)

## Network Configuration

All services communicate via the `saas-network` with static IP addresses:
- web: 172.28.1.2
- api: 172.28.1.3
- db: 172.28.1.4
- worker: 172.28.1.5
- pgadmin: 172.28.1.6 (dev only)

## Development Usage

```bash
# Copy environment file
cp .env.example .env.local

# Start all services
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## Access Points

- Web App: http://localhost:3000
- API: http://localhost:3001
- AI Worker: http://localhost:8000
- PostgreSQL: localhost:5432
- pgAdmin: http://localhost:5050 (dev only)

## Health Checks

All services include health checks that are verified before dependent services start.