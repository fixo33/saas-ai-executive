# 🔍 Análisis Comparativo de Variables de Entorno

## 📊 Comparación: .env Actuales vs .env.example

### ✅ Variables en apps/api/.env
```
DATABASE_URL
JWT_SECRET
OPENAI_API_KEY
AI_WORKER_URL
PORT
FRONTEND_URL
TRIAL_DURATION_DAYS
SUPPORT_EMAIL
SENDER_EMAIL
AWS_SES_REGION
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
STRIPE_SECRET_KEY
STRIPE_PUBLISHABLE_KEY
STRIPE_WEBHOOK_SECRET
STRIPE_PREMIUM_PRICE_ID
CACHE_ENABLED
CACHE_TTL_SECONDS
REDIS_URL ⚠️ IMPORTANTE
```

### ✅ Variables en apps/ai-worker/.env
```
DATABASE_URL
OPENAI_API_KEY
PORT
FRONTEND_URL
LOG_LEVEL
LLM_MODEL ⚠️ IMPORTANTE
LLM_TEMPERATURE ⚠️ IMPORTANTE
LLM_MAX_TOKENS ⚠️ IMPORTANTE
LLM_TIMEOUT ⚠️ IMPORTANTE
LLM_MAX_RETRIES ⚠️ IMPORTANTE
SIMILARITY_THRESHOLD ⚠️ IMPORTANTE
REDIS_URL ⚠️ FALTA EN .env.example
```

### ✅ Variables en apps/web/.env.local
```
NEXT_PUBLIC_API_URL ⚠️ Diferente puerto (3010 vs 3001)
```

### ✅ Variables en compose/.env.example
```
POSTGRES_DB
POSTGRES_USER
POSTGRES_PASSWORD
JWT_SECRET
NEXTAUTH_SECRET
OPENAI_API_KEY
FRONTEND_URL
PGADMIN_EMAIL
PGADMIN_PASSWORD
NODE_ENV
DATABASE_URL
NEXT_PUBLIC_API_URL
WEB_INTERNAL_URL
API_INTERNAL_URL
WORKER_INTERNAL_URL
```

---

## 🚨 PROBLEMAS IDENTIFICADOS

### ❌ 1. REDIS_URL Falta en .env.example
- **Ubicación actual:** `apps/api/.env` y `apps/ai-worker/.env`
- **Valor:** `redis://localhost:6389` (local) o `redis://redis:6379` (docker)
- **Criticidad:** ALTA (Redis es esencial para cache y queue)
- **Acción:** AGREGAR

### ❌ 2. Variables de LLM (AI Worker) Faltan en .env.example
- **Ubicación actual:** `apps/ai-worker/.env`
- **Variables:**
  - `LLM_MODEL=gpt-5-nano` (antes era gpt-4o o gpt-3.5)
  - `LLM_TEMPERATURE=1` (0-2, controla creatividad)
  - `LLM_MAX_TOKENS=2000` (tamaño máximo respuesta)
  - `LLM_TIMEOUT=30` (segundos)
  - `LLM_MAX_RETRIES=3` (reintentos)
- **Criticidad:** ALTA (Core del RAG)
- **Acción:** AGREGAR

### ❌ 3. SIMILARITY_THRESHOLD Falta en .env.example
- **Ubicación actual:** `apps/ai-worker/.env`
- **Valor:** `0.7` (relevancia de embeddings)
- **Criticidad:** ALTA (Afecta calidad de RAG)
- **Acción:** AGREGAR

### ❌ 4. CACHE_ENABLED y CACHE_TTL_SECONDS Faltan
- **Ubicación actual:** `apps/api/.env`
- **Valores:**
  - `CACHE_ENABLED=true`
  - `CACHE_TTL_SECONDS=3600` (1 hora)
- **Criticidad:** MEDIA (Optimización)
- **Acción:** AGREGAR

### ⚠️ 5. LOG_LEVEL Falta
- **Ubicación actual:** `apps/ai-worker/.env`
- **Valor:** `INFO`
- **Criticidad:** BAJA (Logging)
- **Acción:** AGREGAR

### ⚠️ 6. Puerto API Inconsistente
- **En .env de api:** `PORT=3010`
- **En .env.example:** Implícitamente `3001`
- **En .env.local de web:** `NEXT_PUBLIC_API_URL=http://localhost:3010/v1`
- **Crítico:** ¿Cuál es el puerto correcto?
  - **Si local:** 3010
  - **Si docker:** 3001
- **Acción:** REVISAR Y ACLARAR

### ⚠️ 7. Email/AWS/Stripe Faltan
- **Ubicación actual:** `apps/api/.env`
- **Variables:** SUPPORT_EMAIL, SENDER_EMAIL, AWS_*, STRIPE_*
- **Criticidad:** MEDIA (Features opcionales)
- **Acción:** AGREGAR con valores de ejemplo

### ❌ 8. NEXTAUTH_SECRET no está en api/.env
- **Ubicación:** `compose/.env.example`
- **Uso:** Next.js para autenticación
- **Acción:** Verificar si se usa en Web

### ⚠️ 9. AI_WORKER_URL Falta en .env.example
- **Ubicación actual:** `apps/api/.env`
- **Valor:** `http://localhost:8009` (local) o `http://worker:8000` (docker)
- **Criticidad:** ALTA (Comunicación API ↔ Worker)
- **Acción:** AGREGAR

---

## 📋 Resumen de Cambios Necesarios

### Variables CRÍTICAS que Faltan en .env.example:

| Variable | Origen | Valor Local | Valor Docker | Tipo | Prioridad |
|----------|--------|------------|--------------|------|-----------|
| `REDIS_URL` | api, worker | `redis://localhost:6389` | `redis://redis:6379` | Connection | 🔴 CRÍTICA |
| `AI_WORKER_URL` | api | `http://localhost:8009` | `http://worker:8000` | Connection | 🔴 CRÍTICA |
| `LLM_MODEL` | worker | `gpt-5-nano` | `gpt-5-nano` | Config | 🔴 CRÍTICA |
| `LLM_TEMPERATURE` | worker | `1` | `1` | Config | 🔴 CRÍTICA |
| `LLM_MAX_TOKENS` | worker | `2000` | `2000` | Config | 🔴 CRÍTICA |
| `SIMILARITY_THRESHOLD` | worker | `0.7` | `0.7` | Config | 🔴 CRÍTICA |
| `CACHE_ENABLED` | api | `true` | `true` | Config | 🟡 IMPORTANTE |
| `CACHE_TTL_SECONDS` | api | `3600` | `3600` | Config | 🟡 IMPORTANTE |
| `LOG_LEVEL` | worker | `INFO` | `INFO` | Config | 🟢 Baja |
| `PORT` (api) | api | `3010` | `3001` | Network | 🟡 IMPORTANTE |
| `PORT` (worker) | worker | `8009` | `8000` | Network | 🟡 IMPORTANTE |

### Variables Opcionales (Email/Stripe):

| Variable | Origen | Crítica | Acción |
|----------|--------|---------|--------|
| `SUPPORT_EMAIL` | api | No | Agregar con ejemplo |
| `SENDER_EMAIL` | api | No | Agregar con ejemplo |
| `AWS_SES_REGION` | api | No | Agregar con ejemplo |
| `AWS_ACCESS_KEY_ID` | api | No | Agregar con ejemplo |
| `AWS_SECRET_ACCESS_KEY` | api | No | Agregar con ejemplo |
| `STRIPE_SECRET_KEY` | api | No | Agregar con ejemplo |
| `STRIPE_PUBLISHABLE_KEY` | api | No | Agregar con ejemplo |
| `STRIPE_WEBHOOK_SECRET` | api | No | Agregar con ejemplo |
| `STRIPE_PREMIUM_PRICE_ID` | api | No | Agregar con ejemplo |
| `TRIAL_DURATION_DAYS` | api | No | Agregar con ejemplo |

---

## 🎯 Plan de Acción

### Fase 1: Actualizar .env.example (CRÍTICA)
Agregar variables faltantes al `compose/.env.example`:
1. ✅ REDIS_URL
2. ✅ AI_WORKER_URL
3. ✅ LLM_MODEL
4. ✅ LLM_TEMPERATURE
5. ✅ LLM_MAX_TOKENS
6. ✅ LLM_TIMEOUT
7. ✅ LLM_MAX_RETRIES
8. ✅ SIMILARITY_THRESHOLD
9. ✅ CACHE_ENABLED
10. ✅ CACHE_TTL_SECONDS
11. ✅ LOG_LEVEL
12. ✅ Email/AWS/Stripe variables

### Fase 2: Clarificar Puertos
Decidir puertos correctos para Docker:
- API: ¿3001 o 3010?
- Worker: ¿8000 o 8009?

### Fase 3: Documentación
Crear documento con:
- Todas las variables explicadas
- Valores por defecto
- Cuándo cambiarlas
- Impacto de cada variable

---

## 💡 Recomendaciones

### Para .env.example:
```bash
# El archivo debe ser agnóstico (funcione tanto local como docker)
# Usar variables con comentarios explicativos
# Incluir todos los servicios (api, worker, web, db)
# Aclarar cuáles son críticas y cuáles opcionales
```

### Para Documentación:
```bash
# Crear VARIABLES_ENTORNO.md con:
# 1. Tabla de todas las variables
# 2. Descripción de cada una
# 3. Valores por defecto
# 4. Cuándo cambiarlas
# 5. Cómo afectan al sistema
# 6. Diferencias local vs docker
```

