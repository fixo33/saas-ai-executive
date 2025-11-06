#!/bin/bash

# Docker Cleanup Script
# Usage: ./scripts/cleanup.sh [all|images|volumes|networks]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_DIR="$(dirname "$SCRIPT_DIR")/compose"

# Get cleanup type
TYPE=${1:-"images"}

echo "🧹 Docker Cleanup Script"
echo "=================================="

# Change to compose directory
cd "$COMPOSE_DIR"

case $TYPE in
    "all")
        echo -e "${BLUE}🔄 Full cleanup - This will remove all containers, images, volumes, and networks${NC}"
        read -p "⚠️ Are you sure you want to continue? (yes/no): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
            echo "🛑 Stopping and removing containers..."
            docker-compose down -v --remove-orphans

            echo "🗑️ Removing all images..."
            docker rmi $(docker images -q) 2>/dev/null || true

            echo "📦 Removing unused volumes..."
            docker volume prune -f

            echo "🌐 Removing unused networks..."
            docker network prune -f

            echo "🧽 System cleanup..."
            docker system prune -a -f

            echo -e "${GREEN}✅ Full cleanup completed!${NC}"
        else
            echo -e "${YELLOW}❌ Cleanup cancelled${NC}"
        fi
        ;;
    "images")
        echo "🗑️ Removing unused Docker images..."
        docker image prune -a -f
        echo -e "${GREEN}✅ Image cleanup completed!${NC}"
        ;;
    "volumes")
        echo -e "${BLUE}📦 Removing unused Docker volumes...${NC}"
        echo -e "${YELLOW}⚠️ Warning: This will delete all data in unused volumes${NC}"
        read -p "Are you sure? (yes/no): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
            docker volume prune -f
            echo -e "${GREEN}✅ Volume cleanup completed!${NC}"
        else
            echo -e "${YELLOW}❌ Volume cleanup cancelled${NC}"
        fi
        ;;
    "networks")
        echo "🌐 Removing unused Docker networks..."
        docker network prune -f
        echo -e "${GREEN}✅ Network cleanup completed!${NC}"
        ;;
    "containers")
        echo "🛑 Removing stopped containers..."
        docker container prune -f
        echo -e "${GREEN}✅ Container cleanup completed!${NC}"
        ;;
    *)
        echo -e "${RED}❌ Unknown cleanup type: $TYPE${NC}"
        echo ""
        echo "Usage: $0 [all|images|volumes|networks|containers]"
        echo ""
        echo "  all        - Complete cleanup (removes everything)"
        echo "  images     - Remove unused images"
        echo "  volumes    - Remove unused volumes (DELETES DATA)"
        echo "  networks   - Remove unused networks"
        echo "  containers - Remove stopped containers"
        exit 1
        ;;
esac

# Show disk space after cleanup
echo ""
echo "💾 Docker disk usage:"
docker system df