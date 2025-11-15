# Guía Completa de Despliegue - SaaS AI Executive

## Estado Actual de tu Setup

✅ **Ya levantaste:**
- Base de datos PostgreSQL en puerto `5435`
- Redis en puerto `6389`

📋 **Próximos pasos:**
1. Configurar variables de entorno
2. Desplegar servicios (API, Web, Worker)
3. Ejecutar migraciones de base de datos
4. Verificar salud de los servicios

---

## 1. Estructura del Proyecto

```
saas-ai-executive/
├── apps/
│   ├── api/          # Backend NestJS (Puerto 3001)
│   ├── web/          # Frontend Next.js (Puerto 3000)
│   └── ai-worker/    # Servicio Python (Puerto 8000)
├── packages/shared/  # Código compartido
├── compose/          # Configuración Docker Compose
│   ├── docker-compose.yml
│   ├── docker-compose.dev.yml
│   └── postgres/
├── docker/           # Dockerfiles
├── scripts/          # Scripts de utilidad
└── docs/             # Documentación
```

### Servicios

| Servicio | Tipo | Puerto | Descripción |
|----------|------|--------|-------------|
| **db** | PostgreSQL + pgvector | 5435 → 5432 | Base de datos principal |
| **redis** | Redis | 6389 → 6379 | Cache y sesiones |
| **web** | Next.js | 3000 | Interfaz de usuario |
| **api** | NestJS | 3001 | API REST |
| **worker** | Python Flask | 8000 | Procesamiento de documentos y IA |

---

## 2. Configuración de Variables de Entorno

### 2.1 Crear archivo `.env` en `compose/`

```bash
cd compose/
cp .env.example .env
```

### 2.2 Editar `compose/.env` con tus valores

```bash
# Database
POSTGRES_DB=saas_ai_executive
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres

# API
JWT_SECRET=tu-secreto-jwt-super-seguro-aqui
NODE_ENV=development

# Web
NEXTAUTH_SECRET=tu-secreto-nextauth-super-seguro
NEXTAUTH_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3001

# AI Worker
OPENAI_API_KEY=tu-api-key-de-openai
PYTHONPATH=/app

# Frontend
FRONTEND_URL=http://localhost:3000
```

### 2.3 Generar secretos seguros (Producción)

```bash
# Generar JWT_SECRET
openssl rand -base64 32

# Generar NEXTAUTH_SECRET
openssl rand -base64 32
```

---

## 3. Estructura de la Base de Datos

### 3.1 Tablas principales

```sql
-- Tenants (Multi-tenant)
tenants
├── id (UUID)
├── company_name
├── company_context (JSON)
└── ...

-- Usuarios
users
├── id (UUID)
├── tenant_id (FK)
├── email
├── password_hash
├── subscription_status
└── ...

-- Documentos
documents
├── id (UUID)
├── tenant_id (FK)
├── filename
├── file_path
├── processing_status
└── ...

-- Chunks (para RAG)
document_chunks
├── id (UUID)
├── document_id (FK)
├── embedding (pgvector)
├── content
└── ...

-- Chat Sessions
chat_sessions
├── id (UUID)
├── tenant_id (FK)
├── user_id (FK)
├── title
└── ...

-- Document Groups
document_groups
├── id (UUID)
├── tenant_id (FK)
├── name
├── description
└── ...

-- Límites y Uso
tenant_limits      # Plan limits
tenant_usage       # Current usage tracking
```

### 3.2 Extensiones necesarias

- **pgvector**: Para embeddings de IA
- **UUID-ossp**: Para generación de UUIDs

✅ Ambas se crean automáticamente en `compose/postgres/init.sql`

---

## 4. Migraciones de Base de Datos

### 4.1 Migraciones existentes

El proyecto tiene estas migraciones Prisma:

```
migrations/
├── 20251003171753_init/
│   └── migration.sql         # Tablas básicas
├── 20251003171900_add_document_tables/
│   └── migration.sql         # Documentos y chunks
├── 20251011165820_update_tenant_usage_fields/
│   └── migration.sql         # Campos de uso
├── 20251016170026_add_document_groups/
│   └── migration.sql         # Grupos de documentos
├── 20251105_add_company_context_to_tenant/
│   └── migration.sql         # Contexto de empresa
├── 20251106_add_context_versions_and_message_context/
│   └── migration.sql         # Versionamiento de contexto
├── 20251107_add_audio_support/
│   └── migration.sql         # Soporte de audio
└── 001_convert_embedding_to_vector.sql  # Conversión a pgvector
```

### 4.2 Ejecutar migraciones

**Opción 1: Script proporcionado**

```bash
# Ejecutar todas las migraciones
./scripts/migrate.sh deploy

# Ver estado
./scripts/migrate.sh status

# Generar cliente de Prisma
./scripts/migrate.sh generate
```

**Opción 2: Manual con Docker Compose**

```bash
cd compose

# Asegurar que API está corriendo
docker-compose up -d api

# Esperar a que esté listo (30-40 segundos)
sleep 40

# Ejecutar migraciones
docker-compose exec api npm run prisma:migrate:deploy

# Generar cliente Prisma
docker-compose exec api npm run prisma:generate
```

**Opción 3: Dentro del contenedor**

```bash
cd compose
docker-compose exec api bash

# Dentro del contenedor
cd /app
npm run prisma:migrate:deploy
npm run prisma:generate
```

---

## 5. Pasos de Despliegue Completo

### 5.1 Prerequisitos

```bash
# Verificar Docker
docker --version          # v24.0+
docker compose version    # v2.20+

# Verificar que tu docker-compose.yml con BD y Redis está corriendo
docker compose ps
# Debe mostrar postgres y redis en estado "Up"
```

### 5.2 Paso 1: Configurar variables de entorno

```bash
cd compose
cp .env.example .env

# Editar con tus valores
nano .env
```

### 5.3 Paso 2: Levantar servicios de aplicación

```bash
# Desde la raíz del proyecto
cd compose

# Opción A: Levantar todos los servicios
docker-compose up -d

# Opción B: Levantar solo la BD si no la levantaste aún
docker-compose up -d db

# Esperar a que la DB esté healthy (30-40 segundos)
docker-compose ps db
```

### 5.4 Paso 3: Ejecutar migraciones

```bash
# Esperar a que el contenedor API esté listo
sleep 40

# Ejecutar migraciones
docker-compose exec api npm run prisma:migrate:deploy

# Generar cliente Prisma (IMPORTANTE)
docker-compose exec api npm run prisma:generate

# Verificar estado
docker-compose exec api npm run prisma:migrate:status
```

### 5.5 Paso 4: Verificar servicios

```bash
# Ver estado de todos los servicios
docker-compose ps

# Debe ver:
# - db (PostgreSQL) - Up
# - api (NestJS) - Up
# - web (Next.js) - Up
# - worker (Python) - Up

# Ver logs
docker-compose logs -f api
docker-compose logs -f web
docker-compose logs -f worker
```

### 5.6 Paso 5: Verificar conectividad

```bash
# Health checks del API
curl http://localhost:3001/health

# Health checks del Web
curl http://localhost:3000/health

# Health checks del Worker
curl http://localhost:8000/health
```

---

## 6. Acceso a Servicios

| Servicio | URL | Credenciales |
|----------|-----|--------------|
| **Frontend** | http://localhost:3000 | - |
| **API** | http://localhost:3001 | - |
| **API Docs** | http://localhost:3001/api | - |
| **Worker** | http://localhost:8000 | - |
| **Database** | localhost:5435 | postgres/postgres |
| **pgAdmin** | http://localhost:5050 (si está en dev) | admin@example.com/admin |

---

## 7. Comandos Útiles

### Docker Compose

```bash
# Ver estado
docker-compose ps

# Ver logs
docker-compose logs -f [servicio]
docker-compose logs -f api
docker-compose logs -f web

# Entrar a un contenedor
docker-compose exec [servicio] bash
docker-compose exec api bash

# Reiniciar un servicio
docker-compose restart api

# Parar todo
docker-compose down

# Parar y eliminar volúmenes
docker-compose down -v
```

### Base de Datos

```bash
# Conectar a PostgreSQL
docker-compose exec db psql -U postgres -d saas_ai_executive

# Ver todas las tablas
\dt

# Ver estructura de una tabla
\d users

# Salir
\q
```

### Prisma

```bash
# Abrir Prisma Studio (UI para explorar datos)
docker-compose exec api npm run prisma:studio

# Generar cliente
docker-compose exec api npm run prisma:generate

# Ver migraciones aplicadas
docker-compose exec api npm run prisma:migrate:status
```

---

## 8. Troubleshooting

### Error: "Cannot connect to database"

```bash
# Verificar que la BD está corriendo
docker-compose ps db

# Ver logs de la BD
docker-compose logs db

# Esperar más tiempo (la BD puede tardar en estar lista)
sleep 60
```

### Error: "Prisma client not found"

```bash
# Generar cliente Prisma
docker-compose exec api npm run prisma:generate
```

### Error: "Port already in use"

```bash
# Ver qué usa los puertos
lsof -i :3000
lsof -i :3001
lsof -i :8000
lsof -i :5435

# Matar proceso
kill -9 [PID]

# O cambiar puerto en docker-compose.yml
```

### Error: "Migration not found"

```bash
# Resetear migraciones (CUIDADO: borra datos)
docker-compose exec api npm run prisma:migrate:reset

# O empezar de cero
docker-compose down -v
docker-compose up -d
docker-compose exec api npm run prisma:migrate:deploy
```

### Verificar conexión a BD

```bash
# Desde el contenedor API
docker-compose exec api npm run test:db

# Desde el host
psql postgresql://postgres:postgres@localhost:5435/saas_ai_executive
```

---

## 9. Configuración de Producción

### 9.1 Diferencias Dev vs Prod

**Desarrollo:**
- Hot reload habilitado
- Volúmenes montados para código
- Servicios con `restart: unless-stopped`
- Variables DEBUG activas

**Producción:**
- Código compilado en imagen Docker
- Sin volúmenes de desarrollo
- Health checks activos
- Secrets seguros
- Logging centralizado

### 9.2 Variables de Producción

```bash
# Copiar plantilla de producción
cp compose/.env.prod.example compose/.env.prod

# Variables críticas para producción:
NODE_ENV=production
JWT_SECRET=[GENERAR CON: openssl rand -base64 32]
NEXTAUTH_SECRET=[GENERAR CON: openssl rand -base64 32]
OPENAI_API_KEY=[TU API KEY]
DATABASE_URL=postgresql://[USER]:[PASS]@[HOST]:[PORT]/[DB]
FRONTEND_URL=[TU DOMINIO]
```

### 9.3 Build para Producción

```bash
# Construir imágenes
docker-compose build

# Usar versiones de producción
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

---

## 10. Testing y Validación

### 10.1 Tests unitarios

```bash
# API
docker-compose exec api npm test

# Web
docker-compose exec web npm test
```

### 10.2 Tests E2E

```bash
# API E2E
docker-compose exec api npm run test:e2e

# Web (Cypress)
docker-compose exec web npm run test:e2e
```

### 10.3 Tests de seguridad

```bash
# Validar aislamiento de tenants
docker-compose exec api npm run test:security
```

---

## 11. Checklist de Despliegue

- [ ] Docker y Docker Compose instalados
- [ ] Variables de entorno configuradas en `compose/.env`
- [ ] Contenedores de BD y Redis corriendo
- [ ] Otros servicios levantados (`docker-compose up -d`)
- [ ] Migraciones ejecutadas (`./scripts/migrate.sh deploy`)
- [ ] Cliente Prisma generado (`docker-compose exec api npm run prisma:generate`)
- [ ] Health checks pasando (curl http://localhost:3001/health)
- [ ] Frontend accesible en http://localhost:3000
- [ ] API accesible en http://localhost:3001
- [ ] Logs sin errores críticos (`docker-compose logs`)

---

## 12. Siguientes Pasos

1. **Crear usuario de prueba**
   ```bash
   docker-compose exec api npm run test:setup-users
   ```

2. **Acceder a la aplicación**
   - Frontend: http://localhost:3000

3. **Configurar OpenAI API**
   - Agregar `OPENAI_API_KEY` en `.env`
   - Reiniciar servicios: `docker-compose restart worker api`

4. **Subir documentos de prueba**
   - Acceder a http://localhost:3000
   - Subir un PDF o DOCX
   - El worker procesará automáticamente

5. **Probar chat con RAG**
   - El chat usará los documentos para contexto

---

## 13. Referencias

- Docs: `/docs/DOCKER-SETUP.md`
- Docs Dev: `/docs/DOCKER-DEV.md`
- Troubleshooting: `/docs/DOCKER-TROUBLESHOOTING.md`
- Schema: `/apps/api/prisma/schema.prisma`
- Migraciones: `/apps/api/prisma/migrations/`

---

**Last Updated:** 2025-01-14
**Status:** Ready for deployment
