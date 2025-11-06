#!/bin/bash

# Database Backup Script for PostgreSQL
# Usage: ./scripts/backup.sh [backup_name]

set -e

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_DIR="$(dirname "$SCRIPT_DIR")/compose"
BACKUP_DIR="${COMPOSE_DIR}/backups"

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Get backup name or use timestamp
BACKUP_NAME=${1:-"backup_$(date +%Y%m%d_%H%M%S)"}
BACKUP_FILE="${BACKUP_DIR}/${BACKUP_NAME}.sql"

# Environment variables
POSTGRES_DB=${POSTGRES_DB:-saas_ai_executive}
POSTGRES_USER=${POSTGRES_USER:-postgres}

echo "🗄️ Starting database backup..."
echo "Backup file: $BACKUP_FILE"

# Change to compose directory
cd "$COMPOSE_DIR"

# Run backup command
docker-compose exec -T db pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" > "$BACKUP_FILE"

# Compress backup
gzip "$BACKUP_FILE"
BACKUP_FILE="${BACKUP_FILE}.gz"

echo "✅ Backup completed successfully!"
echo "Backup location: $BACKUP_FILE"
echo "Size: $(du -h "$BACKUP_FILE" | cut -f1)"

# Cleanup old backups (keep last 10)
cd "$BACKUP_DIR"
ls -t *.sql.gz | tail -n +11 | xargs -r rm -f

echo "🧹 Cleaned up old backups (kept last 10)"