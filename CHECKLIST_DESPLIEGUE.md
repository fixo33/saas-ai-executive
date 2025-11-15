# ✅ Checklist de Despliegue - SaaS AI Executive

## Pre-Requisitos

- [ ] Docker instalado y corriendo
  ```bash
  docker --version  # v24.0+
  docker compose version  # v2.20+
  ```

- [ ] PostgreSQL y Redis levantados
  ```bash
  docker compose ps
  # Deben mostrar "postgres" y "redis" en estado "Up"
  ```

- [ ] Estar en la raíz del proyecto
  ```bash
  pwd  # /home/bimbox/dev/freelance/saas-ai-executive
  ```

---

## FASE 1: Configuración (5 minutos)

### Paso 1: Copiar archivo de configuración

```bash
cd compose
cp .env.example .env
```

- [ ] Archivo `compose/.env` creado

### Paso 2: Editar variables de entorno

```bash
nano compose/.env
```

**Cambiar estos valores:**

```env
# Antes (no funcionará):
JWT_SECRET=dev-jwt-secret
NEXTAUTH_SECRET=dev-nextauth-secret

# Después (cambiar a valores seguros):
JWT_SECRET=cambiar-esto-$(openssl rand -base64 32)
NEXTAUTH_SECRET=cambiar-esto-$(openssl rand -base64 32)
```

- [ ] JWT_SECRET configurado
- [ ] NEXTAUTH_SECRET configurado
- [ ] OPENAI_API_KEY (opcional, pero mejor si lo tienes)
- [ ] DATABASE_URL correcta
- [ ] NEXT_PUBLIC_API_URL = http://localhost:3001

---

## FASE 2: Despliegue (15-20 minutos)

### Opción A: Despliegue Automático ⭐ RECOMENDADO

```bash
cd /home/bimbox/dev/freelance/saas-ai-executive
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

El script hará:
- [ ] ✅ Verifica Docker
- [ ] ✅ Verifica docker-compose
- [ ] ✅ Valida `compose/.env` existe
- [ ] ✅ Levanta PostgreSQL
- [ ] ✅ Levanta Redis
- [ ] ✅ Levanta API (3001)
- [ ] ✅ Levanta Web (3000)
- [ ] ✅ Levanta Worker (8000)
- [ ] ✅ Espera 40 segundos
- [ ] ✅ Ejecuta migraciones Prisma
- [ ] ✅ Genera cliente Prisma
- [ ] ✅ Verifica health checks
- [ ] ✅ Muestra URLs de acceso

**Si el script termina exitosamente, ve a FASE 3**

---

### Opción B: Despliegue Manual

#### Paso 1: Levantar BD y Redis

```bash
cd compose
docker-compose up -d db redis
```

**Verificar:**
```bash
docker-compose ps db    # Debe estar "Up"
docker-compose ps redis # Debe estar "Up"
```

- [ ] PostgreSQL levantado (estado: Up)
- [ ] Redis levantado (estado: Up)

#### Paso 2: Esperar a que BD esté lista

```bash
sleep 30
docker-compose ps db
# Debe mostrar "Up" con estado "healthy"
```

- [ ] PostgreSQL en estado "healthy"

#### Paso 3: Levantar servicios de aplicación

```bash
docker-compose up -d api web worker
```

**Verificar:**
```bash
docker-compose ps
# Todos deben estar "Up"
```

- [ ] API levantado (puerto 3001)
- [ ] Web levantado (puerto 3000)
- [ ] Worker levantado (puerto 8000)

#### Paso 4: Esperar a que servicios estén listos

```bash
sleep 40
docker-compose logs api | head -20
# Buscar: "NestApplication has been successfully started"
```

- [ ] API está listo (verificar en logs)
- [ ] Web está listo (verificar en logs)
- [ ] Worker está listo (verificar en logs)

#### Paso 5: Ejecutar migraciones de BD

```bash
docker-compose exec api npm run prisma:migrate:deploy
```

**Salida esperada:**
```
0 pending migrations to apply.
All migrations have been successfully applied.
✓ Generated Prisma Client successfully.
```

- [ ] Migraciones ejecutadas sin errores

#### Paso 6: Generar cliente de Prisma

```bash
docker-compose exec api npm run prisma:generate
```

**Salida esperada:**
```
✓ Generated Prisma Client successfully.
```

- [ ] Cliente Prisma generado
- [ ] Sin errores en la salida

---

## FASE 3: Verificación (5 minutos)

### Paso 1: Ver estado de todos los servicios

```bash
cd compose
docker-compose ps
```

**Debe verse así:**
```
NAME         SERVICE    STATUS
saas-db      db         Up 2 minutes (healthy)
saas-redis   redis      Up 2 minutes (healthy)
saas-api     api        Up 1 minute
saas-web     web        Up 1 minute
saas-worker  worker     Up 1 minute
```

- [ ] Todos los servicios en estado "Up"
- [ ] BD y Redis en estado "healthy"

### Paso 2: Verificar conectividad

```bash
# API Health
curl http://localhost:3001/health
# Esperado: JSON response con status OK

# Web Health
curl http://localhost:3000/health
# Esperado: HTML response o 200 OK

# Worker Health
curl http://localhost:8000/health
# Esperado: JSON response con status healthy
```

- [ ] API responde en puerto 3001
- [ ] Web responde en puerto 3000
- [ ] Worker responde en puerto 8000

### Paso 3: Verificar BD

```bash
cd compose
docker-compose exec db psql -U postgres -d saas_ai_executive -c "\dt"
```

**Debe mostrar tablas como:**
```
           List of relations
 Schema |       Name        | Type  | Owner
--------+-------------------+-------+----------
 public | audit_logs        | table | postgres
 public | chat_messages     | table | postgres
 public | chat_sessions     | table | postgres
 public | document_chunks   | table | postgres
 public | document_groups   | table | postgres
 public | documents         | table | postgres
 public | tenants           | table | postgres
 public | users             | table | postgres
 ... (más tablas)
```

- [ ] Al menos 8 tablas principales existen
- [ ] No hay errores en la consulta

### Paso 4: Validar que Prisma funciona

```bash
cd compose
docker-compose exec api npm run test:db
```

**Salida esperada:**
```
✓ Database connection successful
✓ All tables are accessible
✓ Prisma Client is working correctly
```

- [ ] Conexión a BD exitosa
- [ ] Todas las tablas accesibles

---

## FASE 4: Acceso a la Aplicación

Una vez todo está verificado, puedes acceder:

### URLs de Acceso

- [ ] **Frontend (UI)**: http://localhost:3000
  - Debería cargar la página de login/registro
  
- [ ] **API Docs**: http://localhost:3001/api
  - OpenAPI/Swagger documentation
  
- [ ] **API Health**: http://localhost:3001/health
  - JSON con estado de servicios

- [ ] **Database**: localhost:5435
  - Usuario: postgres
  - Contraseña: postgres
  - DB: saas_ai_executive

### Acciones de Prueba

- [ ] Abre http://localhost:3000 en navegador
- [ ] Intenta crear una cuenta
- [ ] Intenta hacer login
- [ ] Sube un documento de prueba (PDF o DOCX)
- [ ] Espera a que se procese
- [ ] Prueba el chat con RAG

---

## FASE 5: Troubleshooting (si algo falla)

### Si el script automático falla:

```bash
# Ver logs completos
docker-compose logs api

# Ver error específico
docker-compose logs api | grep -i error

# Reintentar
docker-compose restart api
sleep 20
docker-compose exec api npm run prisma:migrate:deploy
```

- [ ] Revisar logs para encontrar el error
- [ ] Usar Opción B (despliegue manual) como fallback

### Si no se puede conectar a la BD:

```bash
# Verificar BD está running
docker-compose ps db

# Ver logs de BD
docker-compose logs db

# Verificar puerto
lsof -i :5435

# Esperar más tiempo
sleep 60
docker-compose exec api npm run test:db
```

- [ ] BD está en estado "Up" y "healthy"
- [ ] Puedes conectar desde host

### Si el API no inicia:

```bash
# Ver logs detallados
docker-compose logs -f api

# Reiniciar
docker-compose restart api

# Esperar
sleep 30

# Verificar health
curl http://localhost:3001/health
```

- [ ] API inicia sin errores
- [ ] Health check responde

### Si falta el cliente Prisma:

```bash
cd compose
docker-compose exec api npm run prisma:generate
docker-compose restart api
```

- [ ] Cliente generado exitosamente
- [ ] API reiniciado

---

## FASE 6: Cleanup y Mantenimiento

### Ver logs en tiempo real

```bash
cd compose
docker-compose logs -f api    # Logs del API
docker-compose logs -f web    # Logs del Web
docker-compose logs -f worker # Logs del Worker
```

### Pausar servicios (sin eliminar datos)

```bash
cd compose
docker-compose stop
# Los contenedores se pausan, los volúmenes se mantienen
```

### Reanudar servicios

```bash
cd compose
docker-compose start
```

### Limpiar todo (⚠️ Elimina datos)

```bash
cd compose
docker-compose down -v
# Elimina contenedores, redes y volúmenes
```

---

## Resumen de Comandos Clave

| Acción | Comando |
|--------|---------|
| Ver estado | `docker-compose ps` |
| Ver logs | `docker-compose logs -f api` |
| Ejecutar migraciones | `docker-compose exec api npm run prisma:migrate:deploy` |
| Generar Prisma | `docker-compose exec api npm run prisma:generate` |
| Conectar a BD | `docker-compose exec db psql -U postgres -d saas_ai_executive` |
| Entrar a contenedor | `docker-compose exec api bash` |
| Reiniciar servicio | `docker-compose restart api` |
| Parar servicios | `docker-compose stop` |
| Reanudar servicios | `docker-compose start` |
| Eliminar todo | `docker-compose down -v` |

---

## ⏱️ Tiempo Estimado

| Fase | Tiempo |
|------|--------|
| Configuración de `.env` | 2 min |
| Despliegue automático | 10-15 min |
| Verificación | 3-5 min |
| **Total** | **15-22 min** |

---

## 📞 Soporte

Si algo falla:

1. **Revisar logs**: `docker-compose logs api`
2. **Ver documentación**: `GUIA_DESPLIEGUE.md`
3. **Validar BD**: `VALIDACION_BD.md`
4. **Troubleshooting**: `docs/DOCKER-TROUBLESHOOTING.md`

---

**Fecha**: 2025-01-14  
**Status**: ✅ Ready for Deployment  
**Estimated Success Rate**: 95% (con script automático)

