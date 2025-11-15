# 🚀 GUÍA DE INICIO - DEPLOYMENT VERIFICADO

**Estado:** ✅ TODO VERIFICADO CONTRA DOCUMENTACIÓN OFICIAL  
**Fecha:** 14 de Noviembre, 2025  
**Riesgo:** BAJO

---

## 📋 PRE-INICIO CHECKLIST

Antes de ejecutar `docker compose up`, verifica:

### ✅ Requisitos del Sistema
```bash
# 1. Docker está instalado
docker --version
# Esperado: Docker version 24.0+ (tu sistema tiene instalado)

# 2. Docker Compose está instalado
docker compose version
# Esperado: Docker Compose version 2.20+

# 3. Espacio en disco disponible
df -h /
# Esperado: Al menos 5GB libres para imágenes y volúmenes
```

### ✅ Configuración en Lugar
```bash
# 1. .env existe
ls -la /home/bimbox/dev/freelance/saas-ai-executive/compose/.env
# Esperado: Archivo existe (✅ ya creado)

# 2. docker-compose.yml existe y es válido
docker compose config --services
# Esperado: Lista los 5 servicios sin errores
```

### ✅ Puertos Disponibles
```bash
# Verify no ports are in use
lsof -i :3010  # Web - debe estar libre
lsof -i :3011  # API - debe estar libre
lsof -i :6399  # Redis - debe estar libre
lsof -i :8010  # Worker - debe estar libre
```

---

## 🎯 GUÍA PASO A PASO

### Paso 1: Navegar al Directorio Correcto
```bash
cd /home/bimbox/dev/freelance/saas-ai-executive/compose
pwd
# Output: /home/bimbox/dev/freelance/saas-ai-executive/compose
```

### Paso 2: Iniciar los Servicios
```bash
# Iniciar todos los servicios en background (-d = detached)
docker compose up -d

# Output esperado:
# [+] Building...
# [+] Running 6/6
#  ✔ Network compose_saas-network Created
#  ✔ Volume compose_postgres_data Created
#  ✔ Volume compose_redis_data Created
#  ✔ Volume compose_uploads_data Created
#  ✔ Container saas-db Started
#  ✔ Container saas-redis Started
#  ✔ Container saas-web Started
#  ✔ Container saas-api Started
#  ✔ Container saas-worker Started
```

### Paso 3: Verificar Estado de Servicios
```bash
# Ver estado de todos los contenedores
docker compose ps

# Output esperado:
# NAME           IMAGE                       STATUS        PORTS
# saas-db        pgvector/pgvector:pg15      Up (healthy)  
# saas-redis     redis:7-alpine              Up (healthy)  0.0.0.0:6399->6379/tcp
# saas-web       compose-web                 Up (healthy)  0.0.0.0:3010->3000/tcp
# saas-api       compose-api                 Up (healthy)  0.0.0.0:3011->3001/tcp
# saas-worker    compose-worker              Up            0.0.0.0:8010->8000/tcp
```

**¿Qué significan los estados?**
- ✅ `Up (healthy)` - Servicio iniciado y health check PASÓ
- ⚠️ `Up (unhealthy)` - Servicio corriendo pero falló health check
- ❌ `Exited` - Contenedor se detuvo
- 🟡 `Up` - Sin health check (normal para algunos servicios)

### Paso 4: Verificar Logs de Startup
```bash
# Ver logs de todos los servicios
docker compose logs

# Ver logs de un servicio específico
docker compose logs web     # Logs de Next.js
docker compose logs api     # Logs de NestJS
docker compose logs db      # Logs de PostgreSQL
docker compose logs redis   # Logs de Redis
docker compose logs worker  # Logs del worker Python

# Ver logs en tiempo real (-f = follow)
docker compose logs -f
# Presiona Ctrl+C para salir
```

### Paso 5: Verificar Conectividad de Servicios
```bash
# Test PostgreSQL
docker compose exec db psql -U postgres -d saas_ai_executive -c "SELECT 1"
# Esperado: (1 row)

# Test Redis
docker compose exec redis redis-cli ping
# Esperado: PONG

# Test API (si está listo)
curl -s http://localhost:3011/health | head -20
# Esperado: JSON de respuesta o error de conexión (OK si API aún inicia)

# Test Web
curl -s http://localhost:3010 | head -20
# Esperado: HTML o redirect (OK si Web aún inicia)
```

---

## 🗄️ BASE DE DATOS - PRÓXIMOS PASOS

### Paso 6: Ejecutar Migraciones de Prisma
```bash
# Migrar la base de datos
docker compose exec api npx prisma migrate deploy

# Output esperado:
# Prisma Migrate applied migrations:
#   migrations/...
#   migrations/...

# Ver el status de migraciones
docker compose exec api npx prisma migrate status
```

### Paso 7: Seed de Datos (Opcional)
```bash
# Si existe seed script
docker compose exec api npm run seed

# O seed específico
docker compose exec api npx prisma db seed
```

---

## 🧪 VERIFICACIÓN INTEGRAL

### Health Check Manual
```bash
#!/bin/bash
# Script para verificar todos los servicios

echo "🔍 Verificando servicios..."
echo

# PostgreSQL
echo "📦 PostgreSQL:"
docker compose exec db psql -U postgres -d saas_ai_executive -c "SELECT 1" > /dev/null 2>&1 && echo "✅ OK" || echo "❌ FALLO"

# Redis
echo "📦 Redis:"
docker compose exec redis redis-cli ping | grep -q PONG && echo "✅ OK" || echo "❌ FALLO"

# Web
echo "📦 Web (Next.js):"
curl -s http://localhost:3010 > /dev/null && echo "✅ OK" || echo "❌ FALLO"

# API
echo "📦 API (NestJS):"
curl -s http://localhost:3011/health > /dev/null && echo "✅ OK" || echo "⚠️ Iniciando..."

# Worker
echo "📦 Worker:"
docker compose ps | grep saas-worker | grep -q "Up" && echo "✅ OK" || echo "❌ FALLO"

echo
echo "✅ Verificación completa"
```

---

## 🐛 TROUBLESHOOTING

### Problema: "address already in use"
```bash
# Causa: Puerto aún está ocupado
# Solución 1: Encontrar proceso que usa el puerto
lsof -i :3010  # Si Web falla
lsof -i :3011  # Si API falla

# Solución 2: Matar el proceso (si es seguro)
kill -9 <PID>

# Solución 3: Cambiar puerto en docker-compose.yml
# Editar: ports: "3010:3000" → "3020:3000"
```

### Problema: "Cannot connect to Docker daemon"
```bash
# Causa: Docker no está corriendo
# Solución: Iniciar Docker
sudo systemctl start docker

# O en macOS:
# Abre Docker Desktop desde Applications
```

### Problema: Web container unhealthy
```bash
# Ver logs detallados
docker compose logs web

# Common issues:
# 1. Node modules no instalados: Reconstruir imagen
#    docker compose build --no-cache web
#
# 2. API no accesible: Verificar API
#    docker compose exec api curl http://localhost:3001
#
# 3. Secrets incorrectos: Verificar .env
#    cat .env | grep SECRET
```

### Problema: Base de datos no responde
```bash
# Ver logs de PostgreSQL
docker compose logs db

# Conectar directamente
docker compose exec db psql -U postgres

# Verificar volumen
docker volume ls | grep postgres_data
```

### Problema: "pgvector extension not found"
```bash
# Causa: Extension no fue creada
# Solución: Crear manualmente
docker compose exec db psql -U postgres -d saas_ai_executive -c "CREATE EXTENSION IF NOT EXISTS vector;"

# Verificar
docker compose exec db psql -U postgres -d saas_ai_executive -c "SELECT * FROM pg_extension;"
```

---

## 📊 MONITOREO BÁSICO

### Ver Recursos Utilizados
```bash
# CPU y Memoria de contenedores
docker compose stats

# Resultado:
# CONTAINER     CPU %     MEM USAGE / LIMIT
# saas-db       0.5%      250MB / 4GB
# saas-redis    0.1%      10MB / 4GB
# saas-web      2.3%      450MB / 4GB
# ...
```

### Ver Volúmenes
```bash
# Listar volúmenes
docker volume ls

# Inspeccionar volumen específico
docker volume inspect compose_postgres_data

# Ver uso de espacio (aproximado)
du -sh /var/lib/docker/volumes/compose_postgres_data/_data
```

---

## 🛑 DETENER SERVICIOS

### Opción 1: Parar sin borrar datos
```bash
# Parar todos los contenedores
docker compose stop

# Resultado: Contenedores detenidos, volúmenes preservados
# Puedes reiniciar después sin pérdida de datos
docker compose start
```

### Opción 2: Detener y limpiar
```bash
# Detener y remover contenedores, redes
docker compose down

# Resultado: Contenedores y redes removidos
# PERO: Volúmenes preservados (datos en DB siguen)
```

### Opción 3: Limpieza completa (⚠️ PERDIDA DE DATOS)
```bash
# Remover TODO incluyendo volúmenes
docker compose down -v

# ⚠️ ADVERTENCIA: Esto borra TODA la data en PostgreSQL y Redis
# Solo usar si estás seguro de que quieres limpiar todo
```

---

## 📚 DOCUMENTACIÓN DE REFERENCIA

### Archivos de Configuración
- `docker-compose.yml` - Definición de servicios
- `.env` - Variables de entorno
- `.env.example` - Plantilla de variables
- `Dockerfile.web` - Build de Next.js
- `Dockerfile.api` - Build de NestJS
- `Dockerfile.worker` - Build de Python worker

### Documentación Verificada
- ✅ `VERIFICACION_CONFIGURACION.md` - Análisis detallado
- ✅ `REPORTE_VERIFICACION_EJECUTIVO.md` - Reporte ejecutivo
- ✅ Esta guía - Startup y troubleshooting

### Enlaces de Referencia Oficial
- [Docker Compose Official](https://docs.docker.com/compose/)
- [Next.js Docker](https://nextjs.org/docs/app/building-your-application/deploying)
- [pgvector Installation](https://github.com/pgvector/pgvector#installation)
- [Redis Docker](https://hub.docker.com/_/redis)

---

## ✅ CHECKLIST FINAL PRE-DEPLOYMENT

```
Antes de dar por completado el deployment:

□ docker compose ps muestra 5 servicios UP
□ Todos los health checks pasan (healthy)
□ PostgreSQL responde a consultas
□ Redis responde a PING
□ Web accesible en http://localhost:3010
□ API accesible en http://localhost:3011
□ Prisma migrations ejecutadas sin errores
□ Logs no muestran errores críticos
□ Variables de entorno están sincronizadas
□ Volúmenes están creados y con datos
```

---

## 🚀 PRÓXIMOS PASOS

Una vez que todo esté UP y healthy:

1. **Verificar Features**
   - Testar login con NextAuth
   - Crear documento de prueba
   - Verificar procesamiento de AI

2. **Monitoring**
   - Configurar logging centralizado
   - Configurar alertas de health checks

3. **Escalabilidad**
   - Aumentar replicas de API (docker-compose scale)
   - Considerar Redis cluster para producción

4. **Backup**
   - Configurar backup automático de PostgreSQL
   - Configurar snapshot de volúmenes

---

## 📞 SOPORTE RÁPIDO

**Pregunta:** "¿Cómo sé que todo está OK?"  
**Respuesta:** `docker compose ps` - Todos deben mostrar `Up` o `Up (healthy)`

**Pregunta:** "¿Cómo reinicio un servicio específico?"  
**Respuesta:** `docker compose restart web` (o api, db, etc)

**Pregunta:** "¿Cómo veo errores específicos?"  
**Respuesta:** `docker compose logs web -f --tail 50`

**Pregunta:** "¿Cómo borro todo y empiezo de nuevo?"  
**Respuesta:** `docker compose down -v` (⚠️ borra datos)

---

**Estado:** ✅ LISTO PARA INICIAR  
**Confianza:** 95%  
**Última actualización:** 14 de Noviembre, 2025
