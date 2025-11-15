# 🎯 Guía Rápida de Referencias

## 🚀 Empezar Ahora

### Opción Más Rápida (Recomendado)

```bash
cd /home/bimbox/dev/freelance/saas-ai-executive

# 1. Editar variables de entorno
cd compose && nano .env

# 2. Ejecutar despliegue automático
cd .. && chmod +x scripts/deploy.sh && ./scripts/deploy.sh

# 3. Acceder a http://localhost:3000
```

**Tiempo:** 15 minutos

---

## 📍 URLs de Servicios (Después del Despliegue)

| Servicio | URL | Puerto | Descripción |
|----------|-----|--------|-------------|
| **Frontend** | http://localhost:3000 | 3000 | Interfaz de usuario |
| **API** | http://localhost:3001 | 3001 | REST API |
| **API Docs** | http://localhost:3001/api | 3001 | Swagger/OpenAPI |
| **API Health** | http://localhost:3001/health | 3001 | Estado del API |
| **Web Health** | http://localhost:3000/health | 3000 | Estado del Web |
| **Worker** | http://localhost:8000 | 8000 | Servicio IA |
| **Database** | localhost:5435 | 5435 | PostgreSQL |
| **Redis** | localhost:6389 | 6389 | Cache/Queue |

---

## 📂 Documentos de Referencia

### Documentos que Creé para Ti

| Documento | Ubicación | Uso |
|-----------|-----------|-----|
| **INICIO_RAPIDO.md** | `/root` | ⭐ Comienza aquí (3 pasos) |
| **CHECKLIST_DESPLIEGUE.md** | `/root` | ✅ Checklist paso a paso |
| **GUIA_DESPLIEGUE.md** | `/root` | 📖 Guía completa (detallada) |
| **VALIDACION_BD.md** | `/root` | 🗃️ Validar base de datos |
| **ARQUITECTURA_DESPLIEGUE.md** | `/root` | 🏗️ Diagramas y flujos |

### Documentos del Proyecto

| Documento | Ubicación | Uso |
|-----------|-----------|-----|
| DOCKER-SETUP.md | `docs/` | Configuración Docker |
| DOCKER-DEV.md | `docs/` | Desarrollo con Docker |
| DOCKER-TROUBLESHOOTING.md | `docs/` | Solucionar problemas |
| architecture.md | `docs/` | Arquitectura general |
| README.md | `/root` | Overview del proyecto |

---

## 🛠️ Scripts Útiles

| Script | Uso |
|--------|-----|
| `./scripts/deploy.sh` | 🚀 Desplegar todo automáticamente |
| `./scripts/migrate.sh deploy` | 🗃️ Ejecutar migraciones |
| `./scripts/migrate.sh status` | 📊 Ver estado de migraciones |
| `./scripts/health-check.sh` | 💚 Verificar salud de servicios |
| `./scripts/logs.sh --follow` | 📝 Ver logs en tiempo real |

---

## 💻 Comandos Docker Essentials

```bash
# Estado
docker-compose ps                          # Ver todos los servicios
docker-compose logs -f api                 # Ver logs del API
docker-compose logs -f web                 # Ver logs del Web
docker-compose logs db                     # Ver logs de BD

# Control
docker-compose up -d                       # Levantar todo
docker-compose down                        # Parar todo
docker-compose restart api                 # Reiniciar API
docker-compose stop                        # Pausar sin eliminar

# Ejecución
docker-compose exec api bash                # Entrar a API
docker-compose exec db psql -U postgres    # Entrar a BD
docker-compose exec web sh                 # Entrar a Web
docker-compose exec worker bash            # Entrar a Worker

# Migraciones
docker-compose exec api npm run prisma:migrate:deploy    # Ejecutar migraciones
docker-compose exec api npm run prisma:generate          # Generar cliente
docker-compose exec api npm run prisma:migrate:status    # Ver estado
```

---

## 🗃️ Conexión a Base de Datos

### Desde Docker (Recomendado)

```bash
cd compose
docker-compose exec db psql -U postgres -d saas_ai_executive

# Ver tablas
\dt

# Ver usuario
\du

# Salir
\q
```

### Desde tu Host

```bash
psql postgresql://postgres:postgres@localhost:5435/saas_ai_executive

# Alternativamente
PGPASSWORD=postgres psql -h localhost -p 5435 -U postgres -d saas_ai_executive
```

---

## 📊 Estructura de Carpetas Clave

```
saas-ai-executive/
│
├── compose/              # Docker Compose configuration
│   ├── docker-compose.yml
│   ├── docker-compose.dev.yml
│   ├── .env             # ⭐ Editar aquí (crear desde .env.example)
│   └── postgres/
│
├── apps/
│   ├── api/             # NestJS Backend (Puerto 3001)
│   │   ├── src/
│   │   ├── prisma/      # Migraciones y schema
│   │   └── package.json
│   │
│   ├── web/             # Next.js Frontend (Puerto 3000)
│   │   ├── src/
│   │   └── package.json
│   │
│   └── ai-worker/       # Python Worker (Puerto 8000)
│       ├── app/
│       └── requirements.txt
│
├── docs/                # Documentación
│   ├── architecture/    # Docs de arquitectura
│   ├── prd/            # Product Requirements
│   └── stories/        # User stories
│
├── scripts/             # Scripts útiles
│   ├── deploy.sh       # 🚀 Despliegue automático
│   ├── migrate.sh      # Migraciones
│   ├── health-check.sh # Health checks
│   └── logs.sh         # Ver logs
│
├── docker/              # Dockerfiles
│   ├── Dockerfile.api
│   ├── Dockerfile.web
│   └── Dockerfile.worker
│
└── 📄 INICIO_RAPIDO.md         # ⭐ Empieza aquí
   📄 CHECKLIST_DESPLIEGUE.md
   📄 GUIA_DESPLIEGUE.md
   📄 VALIDACION_BD.md
   📄 ARQUITECTURA_DESPLIEGUE.md
```

---

## 🔑 Variables de Entorno Clave

```bash
# 📁 Ubicación: compose/.env

# Base de Datos
POSTGRES_DB=saas_ai_executive
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
DATABASE_URL=postgresql://postgres:postgres@db:5432/saas_ai_executive

# API
JWT_SECRET=cambiar-esto-por-algo-seguro
NODE_ENV=development
PORT=3001

# Web
NEXTAUTH_SECRET=cambiar-esto-por-algo-seguro
NEXTAUTH_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3001

# Worker
OPENAI_API_KEY=opcional-pero-recomendado
PYTHONPATH=/app

# URLs
FRONTEND_URL=http://localhost:3000
AI_WORKER_URL=http://worker:8000
```

---

## 🔍 Troubleshooting Rápido

| Problema | Solución |
|----------|----------|
| "Port already in use" | `lsof -i :3000` → `kill -9 [PID]` |
| "Cannot connect to database" | `sleep 60` → `docker-compose ps db` (debe estar healthy) |
| "Prisma client not found" | `docker-compose exec api npm run prisma:generate` |
| "Migration failed" | `docker-compose logs api` → revisar error → `docker-compose exec api npm run prisma:migrate:status` |
| "Web not loading" | `curl http://localhost:3000` → revisar logs: `docker-compose logs web` |
| "API not responding" | `curl http://localhost:3001/health` → revisar logs: `docker-compose logs api` |
| "Worker not processing docs" | `docker-compose logs worker` → revisar OPENAI_API_KEY |

---

## ✅ Checklist Pre-Despliegue

- [ ] Docker instalado: `docker --version`
- [ ] Docker Compose instalado: `docker compose version`
- [ ] Estoy en el directorio correcto: `/home/bimbox/dev/freelance/saas-ai-executive`
- [ ] PostgreSQL y Redis ya están corriendo
- [ ] He creado `compose/.env` desde `compose/.env.example`
- [ ] He editado JWT_SECRET y NEXTAUTH_SECRET en `compose/.env`
- [ ] Tengo ~3-4 GB libres en disco
- [ ] Tengo ~4 GB RAM disponible

---

## 📈 Después del Despliegue

1. **Crear usuario de prueba**
   ```bash
   cd compose
   docker-compose exec api npm run test:setup-users
   ```

2. **Subir documento de prueba**
   - Ir a http://localhost:3000
   - Login o crear cuenta
   - Subir PDF o DOCX

3. **Probar chat RAG**
   - El documento debería procesarse automáticamente
   - Hacer preguntas sobre el contenido del documento

4. **Verificar integración con OpenAI**
   - Si tienes OPENAI_API_KEY configurada
   - El worker procesará embeddings automáticamente

---

## 🎓 Aprender Más

- **NestJS**: https://nestjs.com/
- **Next.js**: https://nextjs.org/
- **Prisma**: https://www.prisma.io/
- **Docker**: https://docs.docker.com/
- **PostgreSQL**: https://www.postgresql.org/docs/
- **pgvector**: https://github.com/pgvector/pgvector

---

## 🆘 Contacto y Soporte

Si tienes problemas:

1. **Revisar documentación**:
   - `INICIO_RAPIDO.md` - Pasos rápidos
   - `CHECKLIST_DESPLIEGUE.md` - Verificación paso a paso
   - `VALIDACION_BD.md` - Problemas de BD

2. **Ver logs**:
   ```bash
   docker-compose logs -f api
   docker-compose logs -f web
   docker-compose logs -f worker
   docker-compose logs db
   ```

3. **Ejecutar health check**:
   ```bash
   ./scripts/health-check.sh
   curl http://localhost:3001/health
   curl http://localhost:3000/health
   ```

4. **Validar BD**:
   ```bash
   docker-compose exec api npm run test:db
   ```

---

## 📝 Notas Importantes

- **No editares** `docker-compose.yml` para cambiar variables - usa `compose/.env`
- **Siempre ejecutar** `prisma:generate` después de migraciones
- **Las migraciones son irreversibles** - tenlo en cuenta en producción
- **Los secretos DEBEN cambiar** en producción (JWT_SECRET, NEXTAUTH_SECRET)
- **OPENAI_API_KEY** es opcional para desarrollo, necesaria para producción

---

## 🚀 Próximos Pasos

1. ✅ Ejecutar `./scripts/deploy.sh`
2. ✅ Acceder a http://localhost:3000
3. ✅ Crear usuario y probar funcionalidad
4. ✅ Subir documento y probar RAG
5. ✅ Revisar logs si hay problemas

---

**Última actualización:** 14 de enero de 2025  
**Estado:** ✅ Listo para desplegar  
**Tiempo estimado:** 15-20 minutos

