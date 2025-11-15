# 🚀 Despliegue Rápido - Próximos Pasos

Tu proyecto está casi listo. Has levantado PostgreSQL y Redis. Aquí están los **3 pasos inmediatos**:

## Paso 1️⃣: Configurar Variables de Entorno (2 min)

```bash
cd compose
cp .env.example .env

# Editar el archivo
nano .env
```

**Variables mínimas que debes editar:**

```env
# JWT Secret (genera uno seguro)
JWT_SECRET=cambiar-esto-a-algo-seguro

# NextAuth Secret (genera uno seguro)
NEXTAUTH_SECRET=cambiar-esto-a-algo-seguro

# (Opcional si quieres que funcione el worker)
OPENAI_API_KEY=tu-api-key-si-lo-tienes
```

**Para generar secretos seguros:**
```bash
openssl rand -base64 32
```

---

## Paso 2️⃣: Desplegar Servicios (10 min)

**Opción A: Script Automático (Recomendado)**

```bash
cd /home/bimbox/dev/freelance/saas-ai-executive
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

El script hará todo automáticamente:
- ✅ Verifica Docker
- ✅ Levanta servicios (api, web, worker)
- ✅ Ejecuta migraciones
- ✅ Valida salud de servicios

**Opción B: Manual**

```bash
cd compose

# Levantar todos los servicios
docker-compose up -d

# Esperar 40 segundos
sleep 40

# Ejecutar migraciones
docker-compose exec api npm run prisma:migrate:deploy

# Generar cliente de Prisma (IMPORTANTE)
docker-compose exec api npm run prisma:generate

# Ver estado
docker-compose ps
```

---

## Paso 3️⃣: Verificar que funciona (2 min)

```bash
# Ver estado de servicios
cd compose && docker-compose ps

# Debería verse así:
# NAME         SERVICE   STATUS
# saas-db      db        Up 2 minutes
# saas-api     api       Up 40 seconds
# saas-web     web       Up 40 seconds
# saas-worker  worker    Up 40 seconds

# Probar endpoints
curl http://localhost:3001/health    # API
curl http://localhost:3000/health    # Web
curl http://localhost:8000/health    # Worker
```

---

## ✅ Listo - Acceder a la App

Una vez que ejecutes los pasos anteriores:

- **Frontend:** http://localhost:3000
- **API:** http://localhost:3001
- **API Docs:** http://localhost:3001/api
- **Database:** localhost:5435 (postgres/postgres)

---

## 🔧 Comandos Útiles

```bash
cd compose

# Ver logs en tiempo real
docker-compose logs -f api

# Entrar al contenedor
docker-compose exec api bash

# Conectar a la BD
docker-compose exec db psql -U postgres -d saas_ai_executive

# Detener servicios
docker-compose down

# Reiniciar un servicio
docker-compose restart api
```

---

## 📊 Estructura de la BD

Después de las migraciones, tienes estas tablas principales:

```
Multitenancy:
  ├── tenants
  ├── tenant_limits
  └── tenant_usage

Usuarios:
  ├── users
  └── sessions

Documentos (RAG):
  ├── documents
  ├── document_chunks (con embeddings pgvector)
  └── document_groups

Chat:
  ├── chat_sessions
  └── chat_messages

Audio:
  └── audio_files

Auditoría:
  └── audit_logs
```

---

## ⚠️ Troubleshooting Rápido

**Error: "Cannot connect to database"**
```bash
# La BD tarda en estar lista, espera más
sleep 60
docker-compose ps db  # Debe mostrar "Up"
```

**Error: "Prisma client not found"**
```bash
docker-compose exec api npm run prisma:generate
docker-compose restart api
```

**Error: "Port already in use"**
```bash
# Cambiar puertos en compose/docker-compose.yml o:
docker-compose down -v
# Luego volver a levantar
```

---

## 📚 Documentación

- **Guía Completa:** `GUIA_DESPLIEGUE.md`
- **Validación de BD:** `VALIDACION_BD.md`
- **Troubleshooting Detallado:** `docs/DOCKER-TROUBLESHOOTING.md`

---

## 🎯 Resumen

1. **Edita** `compose/.env` con secretos
2. **Ejecuta** `./scripts/deploy.sh` o levanta manualmente con docker-compose
3. **Accede** a http://localhost:3000

¡Listo! 🚀

---

**Tiempo total estimado:** 15-20 minutos

**Problemas?** Ver `VALIDACION_BD.md` para validar la BD o ejecutar:
```bash
cd compose
docker-compose exec api npm run test:db
```
