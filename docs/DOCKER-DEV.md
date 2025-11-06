# Docker Development Guide

This guide covers development workflows using Docker for the SaaS AI Executive application.

## Quick Start

```bash
# Start development environment
cd compose
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# Check health status
../scripts/health-check.sh

# View logs
../scripts/logs.sh --follow
```

## Development Features

### Hot Reload
All services support hot-reload for rapid development:

- **Web (Next.js)**: Changes to `src/`, `public/`, `messages/` trigger rebuild
- **API (NestJS)**: Changes to `src/` trigger automatic restart
- **Worker (Python)**: Changes to `app/` trigger automatic restart
- **Shared Package**: Changes to `src/` trigger rebuild in dependent services

### Development Services

#### pgAdmin
Database administration interface available at http://localhost:5050
- **Email**: admin@example.com
- **Password**: admin

Connect to database:
- **Host**: db
- **Port**: 5432
- **Database**: saas_ai_executive
- **Username**: postgres
- **Password**: postgres

#### Service URLs
- **Web App**: http://localhost:3000
- **API**: http://localhost:3001
- **AI Worker**: http://localhost:8000
- **Database**: localhost:5432

## Development Workflows

### 1. Code Changes
```bash
# Make changes to source code
# Changes are automatically reflected due to volume mounts

# If hot-reload doesn't work, restart specific service
cd compose && docker-compose restart web
```

### 2. Database Development
```bash
# Run migrations
./scripts/migrate.sh deploy

# Reset database (dangerous - deletes all data)
./scripts/migrate.sh reset

# Push schema changes (development only)
./scripts/migrate.sh push

# Create backup before major changes
./scripts/backup.sh before_migration
```

### 3. Testing
```bash
# Run tests in containers
docker-compose exec web npm test
docker-compose exec api npm test

# Run specific test file
docker-compose exec api npm test -- user.service.spec.ts
```

### 4. Debugging
```bash
# Access container shell
docker-compose exec web sh
docker-compose exec api bash
docker-compose exec worker bash

# View logs for specific service
docker-compose logs -f web
docker-compose logs -f api
docker-compose logs -f worker
```

## Environment Variables

### Development Environment (.env.local)
```bash
# Database
POSTGRES_DB=saas_ai_executive
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres

# Authentication
JWT_SECRET=dev-jwt-secret
NEXTAUTH_SECRET=dev-secret-key

# OpenAI
OPENAI_API_KEY=your-openai-key

# URLs
FRONTEND_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### Accessing Environment Variables in Code
```javascript
// Next.js
process.env.NEXT_PUBLIC_API_URL

// NestJS
process.env.DATABASE_URL

// Python
import os
api_key = os.getenv('OPENAI_API_KEY')
```

## Volume Mounts

### Web App
```yaml
volumes:
  - ../apps/web/src:/app/apps/web/src        # Hot reload source
  - ../apps/web/public:/app/apps/web/public  # Static files
  - ../packages/shared:/app/packages/shared  # Shared package
```

### API
```yaml
volumes:
  - ../apps/api/src:/app/apps/api/src        # Hot reload source
  - ../apps/api/prisma:/app/apps/api/prisma  # Database schema
  - ../packages/shared:/app/packages/shared  # Shared package
  - uploads_data:/app/uploads                 # File uploads
```

### Worker
```yaml
volumes:
  - ../apps/ai-worker/app:/app/app          # Hot reload source
  - uploads_data:/app/uploads                 # File uploads
```

## Common Development Tasks

### Adding New Dependencies

#### Node.js Packages (Web/API)
```bash
# Add to web app
cd apps/web && npm install new-package

# Add to API
cd apps/api && npm install new-package

# Rebuild containers to pick up new dependencies
cd compose && docker-compose up -d --build web api
```

#### Python Packages (Worker)
```bash
# Add to requirements.txt
echo "new-package==1.0.0" >> apps/ai-worker/requirements.txt

# Rebuild worker container
cd compose && docker-compose up -d --build worker
```

### Database Schema Changes

#### Using Prisma Migrations
```bash
# Create migration
cd apps/api && npx prisma migrate dev --name add_new_field

# Deploy migration
./scripts/migrate.sh deploy

# Generate client
./scripts/migrate.sh generate
```

### Adding New Services

1. Create Dockerfile in `docker/` directory
2. Add service configuration to `compose/docker-compose.yml`
3. Add development overrides to `compose/docker-compose.dev.yml`
4. Update utility scripts as needed

## Performance Monitoring

### Resource Usage
```bash
# Check container resource usage
docker stats

# Check disk usage
docker system df

# Check volume usage
docker system df -v
```

### Database Performance
```bash
# Connect to database
docker-compose exec db psql -U postgres -d saas_ai_executive

# Check active connections
SELECT count(*) FROM pg_stat_activity;

# Check slow queries (requires pg_stat_statements extension)
SELECT query, mean_time, calls
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;
```

## Troubleshooting Development Issues

### Hot Reload Not Working
```bash
# Check volume mounts
docker-compose exec web ls -la apps/web/src

# Restart service
docker-compose restart web

# Check logs for errors
docker-compose logs web
```

### Database Connection Issues
```bash
# Check database health
docker-compose exec db pg_isready -U postgres

# Test connection from API container
docker-compose exec api npm run db:test
```

### Port Conflicts
```bash
# Check what's using the port
lsof -i :3000
netstat -tulpn | grep :3000

# Change port in docker-compose.dev.yml
ports:
  - "3002:3000"  # Use different host port
```

### Build Issues
```bash
# Clear build cache
docker builder prune -f

# Rebuild from scratch
docker-compose build --no-cache web

# Check build logs
docker-compose build web
```

## Best Practices

### Development Workflow
1. Make small, incremental changes
2. Test changes locally before committing
3. Use meaningful commit messages
4. Create backups before database changes
5. Keep development and production environments separate

### Code Organization
- Use shared types from `packages/shared`
- Follow the established file structure
- Keep Docker configurations in version control
- Use environment-specific variables

### Security
- Never commit secrets to version control
- Use different passwords for development and production
- Keep development services isolated from production
- Regularly update dependencies

## Next Steps

1. [Production Deployment](./DOCKER-PROD.md) - Deploy to production
2. [Troubleshooting Guide](./DOCKER-TROUBLESHOOTING.md) - Common issues
3. [CI/CD Setup](../.github/workflows/docker-build-push.yml) - Automated builds