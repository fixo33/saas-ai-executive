# Arquitectura de Despliegue - SaaS AI Executive

## Diagrama de Servicios

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         CLIENTE (Tu Navegador)                              │
└────────────────────────────┬────────────────────────────────────────────────┘
                             │ HTTP/HTTPS
                             ▼
        ┌──────────────────────────────────────────────────────────┐
        │                    FRONTEND (Next.js)                     │
        │                   Puerto: 3000                            │
        │  - UI/React Components                                   │
        │  - Authentication                                        │
        │  - Document Upload                                       │
        │  - Chat Interface                                        │
        └──────────────────────────────────────────────────────────┘
                             │ API Calls
                             ▼
        ┌──────────────────────────────────────────────────────────┐
        │                    API (NestJS)                           │
        │                   Puerto: 3001                            │
        │  - REST Endpoints                                        │
        │  - JWT Authentication                                    │
        │  - Document Management                                   │
        │  - Chat Management                                       │
        │  - Queue Jobs (Bull)                                     │
        │  - Webhook Processors                                    │
        └──────────────────────────────────────────────────────────┘
            │                      │                      │
            │ SQL Queries          │ Redis Ops         │ Job Queue
            ▼                      ▼                    ▼
        ┌──────────────┐      ┌──────────────┐   ┌──────────────────┐
        │ PostgreSQL   │      │  Redis       │   │  Worker (Python) │
        │ Port: 5435   │      │  Port: 6389  │   │  Port: 8000      │
        │              │      │              │   │                  │
        │ - Tenants    │      │ - Sessions   │   │ - Doc Processing │
        │ - Users      │      │ - Cache      │   │ - Embeddings     │
        │ - Documents  │      │ - Jobs       │   │ - LLM Calls      │
        │ - Chunks     │      │              │   │ - Audio Process  │
        │ - Chat       │      │              │   │                  │
        │ - Embeddings │      │              │   │                  │
        └──────────────┘      └──────────────┘   └──────────────────┘
            ▲                                            │
            │                                            │
            │ SQL                                        │ HTTP
            │                                            │
            └────────────────────────────────────────────┘
                    (Shared Database)
```

## Flujo de Despliegue

```
START
  │
  ├─► 1. Verificar Docker & Docker Compose
  │       docker --version
  │       docker compose version
  │
  ├─► 2. Configurar Variables de Entorno
  │       compose/.env (JWT_SECRET, NEXTAUTH_SECRET, etc)
  │
  ├─► 3. Levantar BD y Cache
  │       docker-compose up -d db redis
  │       └─► PostgreSQL: 5435
  │       └─► Redis: 6389
  │
  ├─► 4. Levantar Servicios de Aplicación
  │       docker-compose up -d api web worker
  │       └─► API: 3001
  │       └─► Web: 3000
  │       └─► Worker: 8000
  │       └─► Esperar 30-40 segundos
  │
  ├─► 5. Ejecutar Migraciones de Base de Datos
  │       docker-compose exec api npm run prisma:migrate:deploy
  │       └─► Crear tablas
  │       └─► Crear índices
  │       └─► Crear secuencias
  │
  ├─► 6. Generar Cliente de Prisma
  │       docker-compose exec api npm run prisma:generate
  │       └─► Necesario para que el API se conecte a BD
  │
  ├─► 7. Verificar Health Checks
  │       curl http://localhost:3001/health
  │       curl http://localhost:3000/health
  │       curl http://localhost:8000/health
  │
  ├─► 8. Validar Tablas de BD
  │       docker-compose exec db psql -U postgres -d saas_ai_executive
  │       \dt (ver todas las tablas)
  │
  └─► SUCCESS: Sistema listo para usar
      http://localhost:3000
```

## Flujo de Datos (Chat + RAG)

```
USUARIO EN FRONTEND
    │
    ├─► 1. Sube Documento (PDF, DOCX)
    │       │
    │       ├─► Frontend valida archivo
    │       │
    │       └─► POST /api/documents
    │           (envía al API)
    │
    ├─► 2. API Procesa el Documento
    │       │
    │       ├─► Almacena en DB: documents table
    │       │
    │       ├─► Crea job: "process_document"
    │       │
    │       └─► Redis Queue (Bull)
    │
    ├─► 3. Worker Procesa Documento (Async)
    │       │
    │       ├─► Extrae texto del archivo
    │       │
    │       ├─► Divide en chunks
    │       │
    │       ├─► Genera embeddings (OpenAI)
    │       │
    │       ├─► Guarda en document_chunks table
    │       │
    │       └─► Actualiza documento: processingStatus = "completed"
    │
    └─► 4. Usuario Envía Mensaje en Chat
        │
        ├─► Frontend: POST /api/chat/messages
        │
        ├─► API (en tiempo real):
        │   ├─► Busca chunks similares (vector search con pgvector)
        │   ├─► Construye contexto (top 5 chunks más similares)
        │   ├─► Envía prompt a OpenAI con contexto
        │   └─► Devuelve respuesta al usuario
        │
        └─► Frontend muestra respuesta con streaming
```

## Estructura de Migraciones

```
migrations/
│
├─ 20251003171753_init/
│  └─ migration.sql
│     ├─► Crear tabla: tenants
│     ├─► Crear tabla: users
│     ├─► Crear tabla: sessions
│     └─► Crear tabla: chat_sessions
│
├─ 20251003171900_add_document_tables/
│  └─ migration.sql
│     ├─► Crear tabla: documents
│     ├─► Crear tabla: document_chunks (con vector embeddings)
│     └─► Crear índices para búsqueda
│
├─ 20251011165820_update_tenant_usage_fields/
│  └─ migration.sql
│     ├─► Crear tabla: tenant_usage
│     └─► Agregar campos de tracking
│
├─ 20251016170026_add_document_groups/
│  └─ migration.sql
│     ├─► Crear tabla: document_groups
│     └─► Crear tabla: document_group_memberships
│
├─ 20251105_add_company_context_to_tenant/
│  └─ migration.sql
│     └─► Agregar campos a tabla tenants
│
├─ 20251106_add_context_versions_and_message_context/
│  └─ migration.sql
│     ├─► Crear tabla: context_versions
│     └─► Agregar contexto a mensajes
│
├─ 20251107_add_audio_support/
│  └─ migration.sql
│     ├─► Crear tabla: audio_files
│     └─► Agregar campos de audio
│
└─ 001_convert_embedding_to_vector.sql
   └─► Conversión de embeddings a pgvector format
```

## Variables de Entorno

```
compose/.env
│
├─ Database
│  ├─ POSTGRES_DB=saas_ai_executive
│  ├─ POSTGRES_USER=postgres
│  └─ POSTGRES_PASSWORD=postgres
│
├─ API Configuration
│  ├─ JWT_SECRET=<REQUIRED>
│  ├─ NODE_ENV=development
│  ├─ DATABASE_URL=postgresql://...
│  └─ AI_WORKER_URL=http://worker:8000
│
├─ Web Configuration
│  ├─ NEXTAUTH_SECRET=<REQUIRED>
│  ├─ NEXTAUTH_URL=http://localhost:3000
│  ├─ NEXT_PUBLIC_API_URL=http://localhost:3001
│  └─ PORT=3000
│
├─ Worker Configuration
│  ├─ OPENAI_API_KEY=<OPTIONAL>
│  ├─ PYTHONPATH=/app
│  └─ DATABASE_URL=postgresql://...
│
└─ Redis (auto configurado en docker-compose)
   └─ REDIS_URL=redis://redis:6379
```

## Mapeo de Puertos

```
Host            Container       Servicio
────────────────────────────────────────────
localhost:3000  3000            Next.js (Web)
localhost:3001  3001            NestJS (API)
localhost:8000  8000            Python (Worker)
localhost:5435  5432            PostgreSQL (DB)
localhost:6389  6379            Redis
localhost:5050  5050            pgAdmin (dev only)
```

## Volúmenes Compartidos

```
Host Directory              Container Path      Uso
────────────────────────────────────────────────────────────
../apps/api/src     →       /app/apps/api/src           (Hot reload)
../apps/web/src     →       /app/apps/web/src           (Hot reload)
../apps/ai-worker   →       /app                        (Hot reload)
uploads_data        →       /app/uploads                (Archivos)
postgres_data       →       /var/lib/postgresql/data    (Persistencia BD)
```

## Ciclo de Vida de un Request

```
1. Usuario abre http://localhost:3000
   │
   ├─► Next.js sirve página HTML
   │
   └─► JavaScript carga y se conecta al API

2. Usuario hace login
   │
   ├─► POST /api/auth/login
   │   └─► API valida credenciales
   │   └─► Crea JWT token
   │   └─► Responde token
   │
   └─► Frontend almacena token en cookie/localStorage

3. Usuario sube documento
   │
   ├─► POST /api/documents (multipart/form-data)
   │   ├─► API valida autenticación (JWT)
   │   ├─► API valida tamaño y tipo de archivo
   │   ├─► API almacena en file system
   │   ├─► API crea registro en DB
   │   ├─► API crea job en Redis queue
   │   └─► API responde con documento ID
   │
   ├─► Worker lee del Redis queue
   │   ├─► Extrae texto del archivo
   │   ├─► Divide en chunks
   │   ├─► Genera embeddings via OpenAI
   │   ├─► Almacena chunks en DB con embeddings
   │   └─► Actualiza estado en DB
   │
   └─► Frontend muestra progreso

4. Usuario envía mensaje de chat
   │
   ├─► POST /api/chat/messages
   │   ├─► API busca embeddings similares (pgvector)
   │   ├─► API construye prompt con contexto
   │   ├─► API envía a OpenAI con RAG context
   │   ├─► API retorna respuesta en stream
   │   └─► API guarda en DB
   │
   └─► Frontend muestra respuesta en tiempo real
```

## Health Checks

```
Endpoint: GET /health

Web (Next.js):3000
├─► /health → 200 OK
└─► Verifica: Servidor está activo

API (NestJS):3001
├─► /health → JSON con status
│   {
│     "status": "ok",
│     "database": "connected",
│     "redis": "connected"
│   }
└─► Verifica: API, BD y Redis funcionando

Worker (Python):8000
├─► /health → JSON con status
│   {
│     "status": "healthy",
│     "uptime": 123.45
│   }
└─► Verifica: Worker activo
```

## Ciclo de Desarrollo

```
Local Code Changes
    │
    ├─► Editas archivo: apps/api/src/app.service.ts
    │
    ├─► Docker detecta cambio (volumen montado)
    │
    ├─► Contenedor API recompila (nest watch mode)
    │
    ├─► Servicio se reinicia automáticamente
    │
    └─► Puedes probar inmediatamente sin rebuild de imagen
```

## Troubleshooting Visual

```
¿El frontend no carga?
├─► ¿Docker running? docker ps
├─► ¿Port 3000 disponible? lsof -i :3000
├─► ¿Web container Up? docker-compose ps web
└─► Logs: docker-compose logs web

¿El API no responde?
├─► ¿Database conectada? docker-compose logs api
├─► ¿Migraciones OK? docker-compose exec api npm run prisma:migrate:status
├─► ¿Prisma client generado? npm run prisma:generate
└─► Prueba: curl http://localhost:3001/health

¿Los documentos no se procesan?
├─► ¿Worker corriendo? docker-compose ps worker
├─► ¿OpenAI API key? echo $OPENAI_API_KEY
├─► ¿Redis funciona? docker-compose logs redis
└─► Logs: docker-compose logs worker

¿No se conecta a la BD?
├─► ¿DB está Up? docker-compose ps db
├─► ¿Espera 30-40 segundos después de levantar?
├─► ¿DATABASE_URL correcta? docker-compose config | grep DATABASE_URL
└─► Test: docker-compose exec api npm run test:db
```

---

**Diagrama actualizado:** 2025-01-14
**Status:** Ready for Production Planning
