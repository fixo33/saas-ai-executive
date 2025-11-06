#!/bin/bash

# Health Check Script for All Services
# Usage: ./scripts/health-check.sh

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_DIR="$(dirname "$SCRIPT_DIR")/compose"

echo "🏥 Checking health status of all services..."
echo "=================================="

# Change to compose directory
cd "$COMPOSE_DIR"

# Function to check service health
check_service() {
    local service=$1
    local url=$2
    local name=$3

    echo -n "🔍 Checking $name... "

    # Check if service container is running
    if docker-compose ps "$service" | grep -q "Up"; then
        # Check health endpoint if URL is provided
        if [ -n "$url" ]; then
            # Try to access health endpoint
            if curl -f -s --max-time 10 "$url" > /dev/null 2>&1; then
                echo -e "${GREEN}✅ Healthy${NC}"
                return 0
            else
                echo -e "${YELLOW}⚠️ Running but health check failed${NC}"
                return 1
            fi
        else
            echo -e "${GREEN}✅ Running${NC}"
            return 0
        fi
    else
        echo -e "${RED}❌ Down${NC}"
        return 1
    fi
}

# Check all services
overall_status=0

check_service "db" "" "PostgreSQL Database" || overall_status=1
check_service "web" "http://localhost:3000/health" "Web Application (Next.js)" || overall_status=1
check_service "api" "http://localhost:3001/health" "API Service (NestJS)" || overall_status=1
check_service "worker" "http://localhost:8000/health" "AI Worker (Python)" || overall_status=1

# Check pgAdmin in development mode
if [ -f ".env.local" ] && grep -q "NODE_ENV=development" .env.local; then
    check_service "pgadmin" "http://localhost:5050" "pgAdmin (Development)" || overall_status=1
fi

echo "=================================="

# Overall status
if [ $overall_status -eq 0 ]; then
    echo -e "${GREEN}🎉 All services are healthy!${NC}"

    # Show service URLs
    echo ""
    echo "🔗 Service URLs:"
    echo "   Web App:     http://localhost:3000"
    echo "   API:         http://localhost:3001"
    echo "   AI Worker:   http://localhost:8000"
    echo "   PostgreSQL:  localhost:5432"

    if [ -f ".env.local" ] && grep -q "NODE_ENV=development" .env.local; then
        echo "   pgAdmin:     http://localhost:5050"
    fi
else
    echo -e "${RED}❌ Some services are not healthy!${NC}"
    echo ""
    echo "🔧 Troubleshooting:"
    echo "   Check logs: docker-compose logs -f [service-name]"
    echo "   Restart:   docker-compose restart [service-name]"
    echo "   Status:    docker-compose ps"
fi

exit $overall_status