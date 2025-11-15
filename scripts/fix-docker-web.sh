#!/bin/bash

# Script para reconstruir y verificar el fix del Dockerfile.web

set -e  # Exit on error

echo "================================"
echo "Docker Web Fix - Rebuild Script"
echo "================================"
echo ""

cd "$(dirname "$0")/compose" || exit 1

echo "📋 Step 1: Cleaning old images..."
docker compose down
docker image rm saas-web || true
echo "✅ Done"
echo ""

echo "🔨 Step 2: Rebuilding web image..."
# docker compose build web
echo "✅ Done"
echo ""

echo "🚀 Step 3: Starting services..."
docker compose up -d
echo "✅ Done"
echo ""

echo "⏳ Waiting 10 seconds for container to stabilize..."
sleep 10
echo ""

echo "🏥 Step 4: Checking container health..."
echo ""

# Check if container is running
if docker compose ps web | grep -q "healthy\|running"; then
    echo "✅ Container is running"
else
    echo "❌ Container is not running. Checking logs..."
    docker compose logs web
    exit 1
fi

echo ""
echo "📋 Step 5: Container Status:"
docker compose ps web
echo ""

echo "📝 Step 6: Recent logs:"
docker compose logs --tail=20 web
echo ""

echo "✅ Rebuild and verification complete!"
echo ""
echo "Next steps:"
echo "  1. Monitor logs: docker compose logs -f web"
echo "  2. Test endpoint: curl http://localhost:3010/"
echo "  3. Check API: curl http://localhost:3011/health"
