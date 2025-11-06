# Utility Scripts

This directory contains utility scripts for managing the Dockerized SaaS AI Executive application.

## Database Scripts

### `backup.sh` - Database Backup
Creates a compressed backup of the PostgreSQL database.

```bash
# Create backup with timestamp name
./scripts/backup.sh

# Create backup with custom name
./scripts/backup.sh my_backup
```

### `restore.sh` - Database Restore
Restores the database from a backup file.

```bash
# Restore from backup
./scripts/restore.sh backup_20241106_143000.sql.gz
```

### `migrate.sh` - Database Migrations
Manages Prisma database migrations.

```bash
# Deploy migrations
./scripts/migrate.sh deploy

# Generate Prisma client
./scripts/migrate.sh generate

# Reset database (dangerous!)
./scripts/migrate.sh reset

# Check migration status
./scripts/migrate.sh status

# Push schema (development only)
./scripts/migrate.sh push
```

### `health-check.sh` - Health Monitoring
Checks the health status of all services.

```bash
# Check all services
./scripts/health-check.sh
```

## Docker Scripts

### `docker-build.sh` - Build Images
Builds all Docker images with specified tag.

```bash
# Build with latest tag
./scripts/docker-build.sh

# Build with custom tag
./scripts/docker-build.sh v1.0.0
```

### `docker-push.sh` - Push Images
Builds and pushes images to a Docker registry.

```bash
# Push latest to default registry
./scripts/docker-push.sh

# Push with custom tag and registry
./scripts/docker-push.sh v1.0.0 my-registry.com
```

### `logs.sh` - View Logs
Shows logs for Docker containers.

```bash
# Show recent logs for all services
./scripts/logs.sh

# Follow logs for specific service
./scripts/logs.sh web --follow

# Show more lines
./scripts/logs.sh api --tail=100
```

### `cleanup.sh` - Docker Cleanup
Cleans up Docker resources.

```bash
# Remove unused images
./scripts/cleanup.sh images

# Remove stopped containers
./scripts/cleanup.sh containers

# Remove unused volumes (DELETES DATA)
./scripts/cleanup.sh volumes

# Full cleanup (removes everything)
./scripts/cleanup.sh all
```

## Quick Start Commands

### Development Setup
```bash
# Copy environment file
cp compose/.env.example compose/.env.local

# Build all images
./scripts/docker-build.sh

# Start development environment
cd compose && docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# Check health status
./scripts/health-check.sh

# View logs
./scripts/logs.sh --follow
```

### Production Deployment
```bash
# Copy production environment
cp compose/.env.prod.example compose/.env.prod
# Edit .env.prod with your actual values

# Build and push images
./scripts/docker-build.sh v1.0.0
./scripts/docker-push.sh v1.0.0 your-registry.com

# Start production environment
cd compose && docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Check health status
./scripts/health-check.sh
```

### Database Management
```bash
# Run migrations
./scripts/migrate.sh deploy

# Create backup
./scripts/backup.sh

# Restore from backup
./scripts/restore.sh backup_file.sql.gz
```