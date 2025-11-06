#!/bin/bash

# Docker Build Script
# Usage: ./scripts/docker-build.sh [latest|tag_name]

set -e

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Get tag or use 'latest'
TAG=${1:-"latest"}

echo "🐳 Building Docker images..."
echo "Tag: $TAG"
echo "=================================="

# Change to project root
cd "$PROJECT_ROOT"

# Build web image
echo "🏗️ Building web image..."
docker build -f docker/Dockerfile.web -t saas-web:$TAG .

# Build API image
echo "🏗️ Building API image..."
docker build -f docker/Dockerfile.api -t saas-api:$TAG .

# Build worker image
echo "🏗️ Building worker image..."
docker build -f docker/Dockerfile.worker -t saas-worker:$TAG .

echo "=================================="
echo "✅ All images built successfully!"

# Show image sizes
echo ""
echo "📊 Image sizes:"
docker images | grep "saas-\(web\|api\|worker\)" | awk '{printf "   %-15s %s %s\n", $1, $7, $8}'