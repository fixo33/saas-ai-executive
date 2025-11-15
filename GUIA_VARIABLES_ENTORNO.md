# 📋 Guía Completa de Variables de Entorno

## 🎯 Resumen Ejecutivo

Este documento explica todas las variables de entorno usadas en el proyecto SaaS AI Executive y cómo configurarlas.

---

## 📊 Variables por Servicio

### 🗄️ Base de Datos (PostgreSQL)

| Variable | Valor Local | Valor Docker | Tipo | Descrición |
|----------|-------------|--------------|------|-----------|
| `POSTGRES_DB` | `saas_ai_executive` | `saas_ai_executive` | String | Nombre de la base de datos |
| `POSTGRES_USER` | `postgres` | `postgres` | String | Usuario de PostgreSQL |
| `POSTGRES_PASSWORD` | `postgres` | `postgres` | String | Contraseña de PostgreSQL |
| `DATABASE_URL` | `postgresql://...@localhost:5435/...` | `postgresql://...@db:5432/...` | URL | Conexión completa a BD |

**Cambiar en producción:**
- ✅ POSTGRES_USER: usuario específico
- ✅ POSTGRES_PASSWORD: contraseña fuerte (32+ caracteres)

**⚠️ IMPORTANTE:** Puerto local es **5435**, puerto docker es **5432**

---

### 🔐 Autenticación & JWT

| Variable | Valor Por Defecto | Tipo | Descripción |
|----------|------------------|------|-----------|
| `JWT_SECRET` | `your-super-secret-jwt-key-here` | String (32+ chars) | Secreto para firmar JWT tokens |
| `NEXTAUTH_SECRET` | `your-super-secret-nextauth-key-here` | String (32+ chars) | Secreto para NextAuth (sesiones) |

**Requisitos:**
- Mínimo 32 caracteres
- Aleatorio y único
- No compartir en git

**Generar:**
```bash
# En Linux/Mac
openssl rand -base64 32

# O usar en Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

### 🤖 AI / OpenAI

| Variable | Valor Por Defecto | Tipo | Descripción |
|----------|------------------|------|-----------|
| `OPENAI_API_KEY` | `your-openai-api-key-here` | String | Clave API de OpenAI |

**Dónde conseguir:**
- https://platform.openai.com/api-keys
- Crear nueva secret key
- Copiar y guardar en .env

**⚠️ CRÍTICO:** No compartir en git, revisar en .gitignore

---

### 🔴 Redis (Cache & Queue)

| Variable | Valor Local | Valor Docker | Tipo | Descripción |
|----------|-------------|--------------|------|-----------|
| `REDIS_URL` | `redis://localhost:6389` | `redis://redis:6379` | URL | Conexión a Redis |
| `CACHE_ENABLED` | `true` | `true` | Boolean | Habilitar cache |
| `CACHE_TTL_SECONDS` | `3600` | `3600` | Número | Tiempo de vida cache (1 hora) |

**Puerto:** 6389 (local) / 6379 (docker)

**Función:**
- Cache de datos (usuarios, documentos)
- Queue para procesos async
- Sessions

**TTL (Time To Live):**
- 3600 = 1 hora
- 7200 = 2 horas
- 86400 = 1 día

---

### 🧠 AI Worker (Núcleo Chat + RAG)

| Variable | Valor Por Defecto | Rango/Opciones | Descripción |
|----------|------------------|-----------------|-----------|
| `LLM_MODEL` | `gpt-5-nano` | gpt-5-nano, gpt-4o, gpt-4-turbo | Modelo de IA a usar |
| `LLM_TEMPERATURE` | `1` | 0-2 | Creatividad (0=determinista, 2=muy creativo) |
| `LLM_MAX_TOKENS` | `2000` | 100-4000 | Máximo palabras en respuesta |
| `LLM_TIMEOUT` | `30` | 5-120 | Segundos antes de timeout |
| `LLM_MAX_RETRIES` | `3` | 1-5 | Reintentos en caso de error |
| `SIMILARITY_THRESHOLD` | `0.7` | 0.0-1.0 | Mínimo relevancia para RAG |

**Explicaciones:**

**LLM_MODEL:**
- `gpt-5-nano`: Modelo más rápido y barato
- `gpt-4o`: Mejor calidad, más caro
- `gpt-4-turbo`: Balance calidad/precio

**LLM_TEMPERATURE:**
- 0 = Respuestas determinísticas
- 0.7 = Balance (recomendado)
- 1.0-2.0 = Más creativo/aleatorio

**SIMILARITY_THRESHOLD:**
- 0.7 = Buena relevancia (default)
- 0.8+ = Muy estricto
- 0.5 = Más flexible
- Afecta si usa RAG o fallback

**LOG_LEVEL:**
- DEBUG: Todo (mucho output)
- INFO: Información importante
- WARNING: Solo advertencias
- ERROR: Solo errores

---

### 🌐 Frontend (Next.js)

| Variable | Valor Local | Valor Docker | Descripción |
|----------|-------------|--------------|-----------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:3010/v1` | `http://localhost:3001` | URL del API desde el navegador |
| `NEXTAUTH_URL` | `http://localhost:3000` | `http://localhost:3000` | URL de autenticación |
| `PORT` | `3000` | `3000` | Puerto donde corre Next.js |

**NEXT_PUBLIC_** = Visible en el navegador (no incluir secrets)

---

### 📧 Email (Opcional - AWS SES)

| Variable | Valor Por Defecto | Tipo | Descripción |
|----------|------------------|------|-----------|
| `SUPPORT_EMAIL` | `support@example.com` | Email | Donde envían soporte |
| `SENDER_EMAIL` | `noreply@example.com` | Email | Email de origen |
| `AWS_SES_REGION` | `us-east-1` | String | Región AWS |
| `AWS_ACCESS_KEY_ID` | `your-aws-access-key` | String | Clave de acceso AWS |
| `AWS_SECRET_ACCESS_KEY` | `your-aws-secret-key` | String | Secreto de acceso AWS |

**Usar cuando:** Necesites enviar emails (recuperar contraseña, notificaciones)

---

### 💳 Stripe (Opcional - Pagos)

| Variable | Valor Por Defecto | Tipo | Descripción |
|----------|------------------|------|-----------|
| `STRIPE_SECRET_KEY` | `sk_test_...` | String | Clave secreta de Stripe |
| `STRIPE_PUBLISHABLE_KEY` | `pk_test_...` | String | Clave pública de Stripe |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` | String | Webhook para eventos Stripe |
| `STRIPE_PREMIUM_PRICE_ID` | `price_...` | String | ID del plan premium |

**Dónde conseguir:** https://dashboard.stripe.com
**Valores de prueba:** Usan `sk_test_` y `pk_test_`
**Valores producción:** Usan `sk_live_` y `pk_live_`

---

### 🏢 Configuración General

| Variable | Valor Por Defecto | Opciones | Descripción |
|----------|------------------|----------|-----------|
| `NODE_ENV` | `development` | development, staging, production | Ambiente de ejecución |
| `FRONTEND_URL` | `http://localhost:3000` | URL | Donde está el frontend |
| `TRIAL_DURATION_DAYS` | `7` | Número | Días de prueba gratis |

---

## 🔄 Diferencias Local vs Docker

### Local (desarrollo)
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5435/saas_ai_executive
REDIS_URL=redis://localhost:6389
AI_WORKER_URL=http://localhost:8009
NEXT_PUBLIC_API_URL=http://localhost:3010/v1
```

### Docker (con compose)
```env
DATABASE_URL=postgresql://postgres:postgres@db:5432/saas_ai_executive
REDIS_URL=redis://redis:6379
AI_WORKER_URL=http://worker:8000
NEXT_PUBLIC_API_URL=http://localhost:3001
```

**Diferencias clave:**
- localhost → nombre del servicio (db, redis, worker)
- 5435 → 5432 (puerto dentro del container)
- 6389 → 6379 (puerto estándar Redis)
- 8009 → 8000 (puerto worker en docker)

---

## 🚨 Variables CRÍTICAS

Estas DEBEN estar configuradas para que el sistema funcione:

### 🔴 CRÍTICAS (Sin estas no funciona)

1. **DATABASE_URL** - Conexión a BD
2. **JWT_SECRET** - Autenticación API
3. **NEXTAUTH_SECRET** - Autenticación web
4. **OPENAI_API_KEY** - AI/Embeddings
5. **REDIS_URL** - Cache y queue
6. **AI_WORKER_URL** - Comunicación API↔Worker

### 🟡 MUY IMPORTANTES

7. **LLM_MODEL** - Modelo de IA
8. **SIMILARITY_THRESHOLD** - Calidad RAG
9. **NEXT_PUBLIC_API_URL** - Frontend→API

### 🟢 OPCIONALES (Pueden estar vacías/default)

- Email (SUPPORT_EMAIL, AWS_*)
- Stripe (STRIPE_*)
- Logging (LOG_LEVEL)

---

## 🛠️ Cómo Cambiar Variables

### En Desarrollo (Local)

**Opción 1: Archivo `.env.local`**
```bash
cd apps/api
nano .env
# O
code .env
```

**Opción 2: En la shell**
```bash
export DATABASE_URL=postgresql://...
export JWT_SECRET=new-secret-here
```

### En Docker Compose

**Opción 1: Archivo `compose/.env`**
```bash
cd compose
cp .env.example .env
nano .env
# Editar valores
docker compose up -d
```

**Opción 2: Variables en línea de comandos**
```bash
docker compose -e JWT_SECRET=new-secret-here up -d
```

### En Producción

**Opción 1: Secret Manager**
```bash
aws secretsmanager get-secret-value --secret-id saas-ai-executive
```

**Opción 2: Environment en deploy**
```bash
kubectl set env deployment/api JWT_SECRET=new-secret
```

---

## ✅ Checklist de Configuración

### Antes de Desplegar

- [ ] `JWT_SECRET` = valor único y fuerte (32+ chars)
- [ ] `NEXTAUTH_SECRET` = valor único y fuerte (32+ chars)
- [ ] `OPENAI_API_KEY` = clave válida de OpenAI
- [ ] `DATABASE_URL` = apunta a BD correcta
- [ ] `REDIS_URL` = apunta a Redis correcto
- [ ] `AI_WORKER_URL` = URL válida del worker
- [ ] `NEXT_PUBLIC_API_URL` = URL correcta del API
- [ ] Email variables = configuradas (si usas email)
- [ ] Stripe variables = configuradas (si usas pagos)

### En Producción Adicional

- [ ] `NODE_ENV=production`
- [ ] `OPENAI_API_KEY` = clave de producción
- [ ] `STRIPE_*_KEY` = claves de producción (sk_live_, pk_live_)
- [ ] Secrets en secure vault (AWS Secrets Manager, Vault, etc)
- [ ] NO en git (revisar .gitignore)
- [ ] Rotación de secrets programada

---

## 📝 Archivo .env.example Actualizado

Ubicación: `compose/.env.example`

Contiene todas las variables con valores de ejemplo y comentarios explicativos.

```bash
# Ver archivo: compose/.env.example
cat compose/.env.example
```

---

## 🚀 Ejemplo Completo de .env para Docker

```env
# Database
POSTGRES_DB=saas_ai_executive
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres-secure-password-here

# Auth
JWT_SECRET=your-unique-jwt-secret-min-32-chars-here
NEXTAUTH_SECRET=your-unique-nextauth-secret-32-chars

# AI
OPENAI_API_KEY=sk-proj-YourActualKeyHere

# Redis
REDIS_URL=redis://redis:6379
CACHE_ENABLED=true
CACHE_TTL_SECONDS=3600

# LLM Configuration
LLM_MODEL=gpt-5-nano
LLM_TEMPERATURE=1
LLM_MAX_TOKENS=2000
SIMILARITY_THRESHOLD=0.7

# Service URLs
FRONTEND_URL=http://localhost:3000
AI_WORKER_URL=http://worker:8000
NEXT_PUBLIC_API_URL=http://localhost:3001

# Optional
NODE_ENV=development
TRIAL_DURATION_DAYS=7
LOG_LEVEL=INFO
```

---

## 🔗 Referencias Rápidas

| Necesito | Acción |
|----------|--------|
| Cambiar modelo IA | Editar `LLM_MODEL` en `.env` |
| Hacer RAG más estricto | Aumentar `SIMILARITY_THRESHOLD` a 0.8+ |
| Respuestas más creativas | Aumentar `LLM_TEMPERATURE` a 1.5+ |
| Caché más largo | Aumentar `CACHE_TTL_SECONDS` a 86400 |
| Cambiar secreto JWT | Regenerar con `openssl` y actualizar |
| Usar otro modelo OpenAI | Cambiar `LLM_MODEL=gpt-4o` |
| Desactivar caché | Cambiar `CACHE_ENABLED=false` |

---

**Última actualización:** 14 de enero de 2025  
**Versión:** 2.0 (con Redis y variables LLM)  
**Estado:** ✅ Completo y validado

