# ✅ Redis Agregado a Docker Compose

## 🔄 Cambios Realizados

Se ha agregado **Redis 7** al archivo `compose/docker-compose.yml` que estaba faltando.

### 1. ✅ Volumen Redis Agregado
```yaml
volumes:
  postgres_data:
    driver: local
  uploads_data:
    driver: local
  redis_data:        # ← AGREGADO
    driver: local
```

### 2. ✅ Servicio Redis Agregado
```yaml
  # Redis Cache & Queue
  redis:
    image: redis:7-alpine
    container_name: saas-redis
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    networks:
      saas-network:
        ipv4_address: 172.28.1.1
    ports:
      - "6389:6379"
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 20s
```

### 3. ✅ Configuración del API Actualizada
Se agregó:
- `REDIS_URL: redis://redis:6379` en variables de entorno
- `redis:` en `depends_on` con condition `service_healthy`

### 4. ✅ Configuración del Worker Actualizada
Se agregó:
- `REDIS_URL: redis://redis:6379` en variables de entorno
- `redis:` en `depends_on` con condition `service_healthy`

---

## 📊 Servicios Actualizados

| Servicio | Redis URL | Dependencia |
|----------|-----------|------------|
| **API** | `redis://redis:6379` | ✅ redis:service_healthy |
| **Worker** | `redis://redis:6379` | ✅ redis:service_healthy |
| **Web** | - | (no usa Redis directamente) |

---

## 🔍 Verificación

```bash
$ docker compose -f compose/docker-compose.yml config --services

db
redis       # ← AGREGADO
web
api
worker
```

✅ **Validado exitosamente**

---

## 📝 Notas

- **IP Redis:** `172.28.1.1` en la red `saas-network`
- **Puerto:** `6389:6379` (externo:interno)
- **Persistencia:** Enabled (`--appendonly yes`)
- **Health Check:** Activo (redis-cli ping cada 10 segundos)
- **Almacenamiento:** Volumen `redis_data` persistente

---

## 🚀 Próximos Pasos

El proyecto ahora está completo con:
- ✅ PostgreSQL 15 + pgvector
- ✅ Redis 7 (cache y queue)
- ✅ API (NestJS)
- ✅ Web (Next.js)
- ✅ Worker (Python)

Listo para desplegar con `./scripts/deploy.sh`

