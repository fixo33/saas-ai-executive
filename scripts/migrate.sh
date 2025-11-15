#!/bin/bash

# Database Migration Script for Prisma
# Usage: ./scripts/migrate.sh [deploy|reset|status]

set -e

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_DIR="$(dirname "$SCRIPT_DIR")/compose"

# Check if command is provided
COMMAND=${1:-"deploy"}

echo "🗃️ Running Prisma migration: $COMMAND"

# Change to compose directory
cd "$COMPOSE_DIR"

# Ensure API service is running
if ! docker compose ps api | grep -q "Up"; then
    echo "🚀 Starting API service for migrations..."
    docker compose up -d api
    sleep 10
fi

case $COMMAND in
    "deploy")
        echo "📤 Deploying database migrations..."
        docker compose exec api npx prisma migrate deploy
        echo "✅ Migrations deployed successfully!"
        ;;
    "dev")
        echo "📤 Running dev migrations (uses shadow database)..."
        docker compose exec api npx prisma migrate dev
        echo "✅ Dev migrations applied successfully!"
        ;;
    "generate")
        echo "🔧 Generating Prisma client..."
        docker compose exec api npx prisma generate
        echo "✅ Prisma client generated!"
        ;;
    "reset")
        echo "⚠️ Resetting database (this will delete all data)..."
        read -p "Are you sure? (yes/no): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
            docker compose exec api npm run prisma:migrate:reset
            echo "✅ Database reset successfully!"
        else
            echo "❌ Reset cancelled"
            exit 1
        fi
        ;;
    "status")
        echo "📊 Migration status:"
        docker compose exec api npm run prisma:migrate:status
        ;;
    "push")
        echo "📤 Pushing schema to database (dev only)..."
        docker compose exec api npm run prisma:db:push
        echo "✅ Schema pushed successfully!"
        ;;
    *)
        echo "❌ Unknown command: $COMMAND"
        echo "Usage: $0 [deploy|generate|reset|status|push]"
        exit 1
        ;;
esac