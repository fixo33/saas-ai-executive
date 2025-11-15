#!/bin/bash

##############################################################################
# SaaS AI Executive - Quick Deployment Script
# Este script automatiza el despliegue completo del proyecto
##############################################################################

set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Funciones
print_header() {
    echo -e "\n${BLUE}╔════════════════════════════════════════╗${NC}"
    echo -e "${BLUE}║ $1${NC}"
    echo -e "${BLUE}╚════════════════════════════════════════╝${NC}\n"
}

print_step() {
    echo -e "${GREEN}✓${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_info() {
    echo -e "${YELLOW}ℹ${NC} $1"
}

print_header "SaaS AI Executive - Deployment Script"

# Verificar si el usuario está en la raíz del proyecto
if [ ! -f "docker-compose.yml" ] && [ ! -f "compose/docker-compose.yml" ]; then
    print_error "Este script debe ejecutarse desde la raíz del proyecto"
    exit 1
fi

print_info "Verificando Prerequisites..."

# Verificar Docker
if ! command -v docker &> /dev/null; then
    print_error "Docker no está instalado"
    exit 1
fi
print_step "Docker instalado: $(docker --version)"

# Verificar Docker Compose
if ! command -v docker compose &> /dev/null; then
    print_error "Docker Compose no está instalado"
    exit 1
fi
print_step "Docker Compose instalado: $(docker compose version)"

# Ir a directorio compose
cd compose || exit 1
print_step "En directorio: $(pwd)"

# Paso 1: Verificar .env
print_header "Paso 1: Configurar Variables de Entorno"

if [ ! -f ".env" ]; then
    print_info "Creando archivo .env desde plantilla..."
    if [ -f ".env.example" ]; then
        cp .env.example .env
        print_step "Archivo .env creado"
        print_info "⚠️  EDITA el archivo .env con tus valores:"
        print_info "   - JWT_SECRET"
        print_info "   - NEXTAUTH_SECRET"
        print_info "   - OPENAI_API_KEY (opcional para desarrollo)"
        echo ""
        read -p "¿Ya editaste .env con tus valores? (s/n): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Ss]$ ]]; then
            print_error "Por favor edita .env primero"
            exit 1
        fi
    else
        print_error "No se encontró .env.example"
        exit 1
    fi
else
    print_step "Archivo .env ya existe"
fi

# Paso 2: Verificar BD y Redis
print_header "Paso 2: Verificar Base de Datos y Redis"

DB_RUNNING=$(docker-compose ps db 2>/dev/null | grep -c "Up" || echo "0")
REDIS_RUNNING=$(docker-compose ps redis 2>/dev/null | grep -c "Up" || echo "0")

if [ "$DB_RUNNING" -eq 0 ]; then
    print_error "PostgreSQL no está corriendo"
    print_info "Levantando PostgreSQL..."
    docker-compose up -d db
    print_info "Esperando a que PostgreSQL esté listo..."
    sleep 30
else
    print_step "PostgreSQL está corriendo"
fi

if [ "$REDIS_RUNNING" -eq 0 ]; then
    print_info "Levantando Redis..."
    docker-compose up -d redis
    sleep 10
else
    print_step "Redis está corriendo"
fi

# Paso 3: Levantar todos los servicios
print_header "Paso 3: Levantar Servicios de Aplicación"

print_info "Levantando servicios (api, web, worker)..."
docker-compose up -d api web worker

print_info "Esperando a que los servicios estén listos..."
sleep 30

# Verificar que estén corriendo
for service in api web worker; do
    if docker-compose ps $service 2>/dev/null | grep -q "Up"; then
        print_step "$service está corriendo"
    else
        print_error "$service no está corriendo"
        docker-compose logs $service
        exit 1
    fi
done

# Paso 4: Ejecutar migraciones
print_header "Paso 4: Ejecutar Migraciones de Base de Datos"

print_info "Ejecutando migraciones de Prisma..."
if docker-compose exec api npm run prisma:migrate:deploy; then
    print_step "Migraciones ejecutadas exitosamente"
else
    print_error "Error al ejecutar migraciones"
    docker-compose logs api
    exit 1
fi

print_info "Generando cliente de Prisma..."
if docker-compose exec api npm run prisma:generate; then
    print_step "Cliente de Prisma generado"
else
    print_error "Error al generar cliente de Prisma"
    exit 1
fi

# Paso 5: Verificar estado
print_header "Paso 5: Verificar Estado de Servicios"

echo "Status de servicios:"
docker-compose ps

echo ""
print_info "Verificando health checks..."

# API Health
if curl -s http://localhost:3001/health > /dev/null; then
    print_step "API está saludable"
else
    print_error "API no está respondiendo"
fi

# Web Health
if curl -s http://localhost:3000/health > /dev/null; then
    print_step "Web está saludable"
else
    print_error "Web no está respondiendo"
fi

# Paso 6: Resumen
print_header "✅ Despliegue Completado"

echo -e "${GREEN}Los servicios están corriendo en:${NC}"
echo -e "  ${BLUE}Frontend:${NC} http://localhost:3000"
echo -e "  ${BLUE}API:${NC} http://localhost:3001"
echo -e "  ${BLUE}API Docs:${NC} http://localhost:3001/api"
echo -e "  ${BLUE}Worker:${NC} http://localhost:8000"
echo -e "  ${BLUE}Database:${NC} localhost:5435"
echo ""

echo -e "${YELLOW}Próximos pasos:${NC}"
echo "  1. Abre http://localhost:3000 en tu navegador"
echo "  2. (Opcional) Crea un usuario de prueba:"
echo "     docker-compose exec api npm run test:setup-users"
echo "  3. Sube documentos de prueba y prueba el chat"
echo ""

echo -e "${YELLOW}Logs en tiempo real:${NC}"
echo "  docker-compose logs -f api"
echo "  docker-compose logs -f web"
echo "  docker-compose logs -f worker"
echo ""

echo -e "${YELLOW}Detener servicios:${NC}"
echo "  docker-compose down"
echo ""

print_step "¡Listo para desarrollar!"
