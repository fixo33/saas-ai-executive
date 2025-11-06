#!/bin/bash

# Database Restore Script for PostgreSQL
# Usage: ./scripts/restore.sh backup_file.sql.gz

set -e

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_DIR="$(dirname "$SCRIPT_DIR")/compose"

# Check if backup file is provided
if [ $# -eq 0 ]; then
    echo "❌ Error: No backup file specified"
    echo "Usage: $0 <backup_file.sql.gz>"
    echo "Available backups in $(ls "$COMPOSE_DIR/backups" 2>/dev/null || echo "no backups found"):"
    ls "$COMPOSE_DIR/backups" 2>/dev/null || echo "  No backup directory found"
    exit 1
fi

BACKUP_FILE="$1"
BACKUP_PATH="$COMPOSE_DIR/backups/$BACKUP_FILE"

# Check if backup file exists
if [ ! -f "$BACKUP_PATH" ]; then
    echo "❌ Error: Backup file not found: $BACKUP_PATH"
    echo "Available backups:"
    ls "$COMPOSE_DIR/backups" 2>/dev/null || echo "  No backup directory found"
    exit 1
fi

# Environment variables
POSTGRES_DB=${POSTGRES_DB:-saas_ai_executive}
POSTGRES_USER=${POSTGRES_USER:-postgres}

echo "🔄 Starting database restore..."
echo "Backup file: $BACKUP_PATH"
echo "Database: $POSTGRES_DB"

# Confirmation
read -p "⚠️  This will replace the current database. Are you sure? (yes/no): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
    echo "❌ Restore cancelled"
    exit 1
fi

# Change to compose directory
cd "$COMPOSE_DIR"

# Stop application services to prevent conflicts
echo "🛑 Stopping application services..."
docker-compose stop web api worker

# Extract backup if it's compressed
TEMP_BACKUP="${BACKUP_PATH%.gz}"
if [[ "$BACKUP_PATH" == *.gz ]]; then
    echo "📦 Extracting backup..."
    gunzip -c "$BACKUP_PATH" > "$TEMP_BACKUP"
    RESTORE_FILE="$TEMP_BACKUP"
else
    RESTORE_FILE="$BACKUP_PATH"
fi

# Drop and recreate database
echo "🗑️ Dropping existing database..."
docker-compose exec -T db psql -U "$POSTGRES_USER" -c "DROP DATABASE IF EXISTS $POSTGRES_DB;"
echo "📝 Creating new database..."
docker-compose exec -T db psql -U "$POSTGRES_USER" -c "CREATE DATABASE $POSTGRES_DB;"

# Restore database
echo "📥 Restoring database..."
docker-compose exec -T db psql -U "$POSTGRES_USER" "$POSTGRES_DB" < "$RESTORE_FILE"

# Cleanup temp file
if [ "$TEMP_BACKUP" != "$BACKUP_PATH" ]; then
    rm -f "$TEMP_BACKUP"
fi

# Re-create pgvector extension
echo "🔧 Recreating pgvector extension..."
docker-compose exec -T db psql -U "$POSTGRES_USER" "$POSTGRES_DB" -c "CREATE EXTENSION IF NOT EXISTS vector;"

# Restart all services
echo "🚀 Restarting all services..."
docker-compose up -d

echo "✅ Database restore completed successfully!"
echo "🔗 You can now access your applications:"
echo "   Web: http://localhost:3000"
echo "   API: http://localhost:3001"