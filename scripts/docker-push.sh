#!/bin/bash

# Docker Push Script
# Usage: ./scripts/docker-push.sh [tag_name] [registry]

set -e

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Get tag and registry
TAG=${1:-"latest"}
REGISTRY=${2:-"your-registry.com"}  # Replace with your actual registry

echo "📤 Pushing Docker images to registry..."
echo "Registry: $REGISTRY"
echo "Tag: $TAG"
echo "=================================="

# Change to project root
cd "$PROJECT_ROOT"

# Tag images for registry
echo "🏷️ Tagging images..."
docker tag saas-web:$TAG $REGISTRY/saas-web:$TAG
docker tag saas-api:$TAG $REGISTRY/saas-api:$TAG
docker tag saas-worker:$TAG $REGISTRY/saas-worker:$TAG

# Push images
echo "📤 Pushing web image..."
docker push $REGISTRY/saas-web:$TAG

echo "📤 Pushing API image..."
docker push $REGISTRY/saas-api:$TAG

echo "📤 Pushing worker image..."
docker push $REGISTRY/saas-worker:$TAG

echo "=================================="
echo "✅ All images pushed successfully!"

# Clean up local tags
echo "🧹 Cleaning up local registry tags..."
docker rmi $REGISTRY/saas-web:$TAG $REGISTRY/saas-api:$TAG $REGISTRY/saas-worker:$TAG 2>/dev/null || true