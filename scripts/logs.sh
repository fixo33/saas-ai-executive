#!/bin/bash

# Docker Logs Aggregation Script
# Usage: ./scripts/logs.sh [service_name] [--follow] [--tail=100]

set -e

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_DIR="$(dirname "$SCRIPT_DIR")/compose"

# Parse arguments
SERVICE=""
FOLLOW=""
TAIL=""

while [[ $# -gt 0 ]]; do
    case $1 in
        --follow|-f)
            FOLLOW="--follow"
            shift
            ;;
        --tail=*)
            TAIL="$1"
            shift
            ;;
        *)
            SERVICE="$1"
            shift
            ;;
    esac
done

# Change to compose directory
cd "$COMPOSE_DIR"

if [ -n "$SERVICE" ]; then
    echo "📋 Showing logs for service: $SERVICE"
    echo "=================================="
    docker-compose logs $FOLLOW $TAIL "$SERVICE"
else
    echo "📋 Showing logs for all services"
    echo "=================================="

    # Show logs for each service with header
    services=("web" "api" "worker" "db")

    for service in "${services[@]}"; do
        echo ""
        echo "🏷️ $service:"
        echo "----------------------------------"
        docker-compose logs --tail=10 "$service" 2>/dev/null || echo "No logs available for $service"
    done

    echo ""
    echo "=================================="
    echo "💡 To follow logs in real-time: $0 [service_name] --follow"
    echo "💡 To show more lines: $0 [service_name] --tail=100"
fi