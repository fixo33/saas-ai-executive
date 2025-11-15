# ✅ Checklist: Validación del Fix Dockerfile.web

## Pre-Implementación

- [ ] **Verificar cambios**
  ```bash
  # Revisar qué cambió en el archivo
  git diff docker/Dockerfile.web
  ```
  Expected: 3 cambios identificados (orden, permisos, health check)

- [ ] **Backup** (Opcional, pero recomendado)
  ```bash
  cp docker/Dockerfile.web docker/Dockerfile.web.backup
  ```

---

## Aplicación del Fix

### Opción A: Script Automático (Recomendado ⭐)

- [ ] **Ejecutar script**
  ```bash
  ./scripts/fix-docker-web.sh
  ```

- [ ] **Esperar a que termine**
  - Debería tomar 2-5 minutos
  - No interrumpir durante el build

### Opción B: Reconstrucción Manual

- [ ] **Ir al directorio correcto**
  ```bash
  cd /home/bimbox/dev/freelance/saas-ai-executive/compose
  ```

- [ ] **Detener servicios**
  ```bash
  docker compose down
  ```

- [ ] **Limpiar imagen vieja**
  ```bash
  docker image rm saas-web 2>/dev/null || true
  ```

- [ ] **Reconstruir imagen**
  ```bash
  docker compose build web
  ```

- [ ] **Iniciar servicios**
  ```bash
  docker compose up -d
  ```

- [ ] **Esperar a que inicie**
  ```bash
  sleep 10
  ```

---

## Validación Inmediata

### 1. Estado del Contenedor

- [ ] **Verificar que está running**
  ```bash
  docker compose ps web
  ```
  Expected output:
  ```
  NAME      STATUS
  saas-web  Up (healthy)
  ```
  ✅ = HEALTHY | ❌ = Unhealthy/Exited

- [ ] **No debe haber "Exit" en STATUS**

### 2. Verificar que server.js Existe

- [ ] **Ver archivo en la imagen**
  ```bash
  docker run --rm saas-web ls -la /app/ | grep server.js
  ```
  Expected: `-rw-r--r-- 1 nextjs nodejs ... server.js`

### 3. Revisar Logs

- [ ] **Ver logs recientes**
  ```bash
  docker compose logs --tail=50 web
  ```

- [ ] **Verificar que NO contiene errores como:**
  - ❌ "Cannot find module '/app/server.js'"
  - ❌ "MODULE_NOT_FOUND"
  - ❌ "EACCES" (permission denied)

- [ ] **Verificar que SÍ contiene mensajes como:**
  - ✅ "▲ Next.js 15.5.4"
  - ✅ "ready - started server on 0.0.0.0:3000"
  - ✅ "Listening on 0.0.0.0:3000"

### 4. Health Check Funcional

- [ ] **Probar health check manualmente**
  ```bash
  docker compose exec web node -e "require('http').get('http://localhost:3000', r => console.log('Status:', r.statusCode)); setTimeout(() => {}, 1000)"
  ```
  Expected: `Status: 200`

- [ ] **Verificar que NO intenta usar curl**
  ```bash
  docker compose logs web | grep -i curl
  ```
  Expected: (vacío, sin resultados)

---

## Validación Funcional

### 5. Conectividad

- [ ] **Probar que responde en puerto 3010**
  ```bash
  curl -s http://localhost:3010/ | head -20
  ```
  Expected: Contenido HTML sin errores

- [ ] **Probar con verbose para ver headers**
  ```bash
  curl -v http://localhost:3010/ 2>&1 | head -20
  ```
  Expected: `< HTTP/1.1 200` ✅

- [ ] **Probar endpoints comunes**
  ```bash
  curl -s http://localhost:3010/api/health
  ```
  Expected: JSON response o 200 OK

### 6. Integración con Otros Servicios

- [ ] **Verificar que API también está healthy**
  ```bash
  docker compose ps api
  ```
  Expected: `healthy`

- [ ] **Revisar logs de API**
  ```bash
  docker compose logs api | tail -20
  ```
  Expected: Sin errores de conexión a web

### 7. Estrés Básico

- [ ] **Hacer varias requests**
  ```bash
  for i in {1..10}; do curl -s http://localhost:3010/ | head -1; done
  ```
  Expected: Todas responden sin errores

- [ ] **Con pequeña concurrencia**
  ```bash
  ab -n 10 -c 5 http://localhost:3010/
  ```
  Expected: 0 errores (si tienes Apache Bench instalado)

---

## Validación Avanzada

### 8. Permisos y Seguridad

- [ ] **Verificar que usuario nextjs es propietario**
  ```bash
  docker run --rm saas-web ls -la /app | head -5
  ```
  Expected: `nextjs nextjs` en la columna propietario

- [ ] **Verificar que no hay root**
  ```bash
  docker run --rm saas-web whoami
  ```
  Expected: `nextjs` (no root)

### 9. Volúmenes y Montar

- [ ] **Verificar permisos en volúmenes montados**
  ```bash
  docker compose exec web ls -la /app/public
  ```
  Expected: Archivos accesibles por nextjs

### 10. Recursos

- [ ] **Revisar uso de memoria**
  ```bash
  docker stats saas-web --no-stream
  ```
  Expected: < 500MB (normal para Next.js)

- [ ] **Revisar uso de CPU**
  ```bash
  docker stats saas-web --no-stream
  ```
  Expected: CPU usage bajo después de startup

---

## Validación Post-Fix Extensiva

### 11. Prueba de Reinicio

- [ ] **Reiniciar el contenedor**
  ```bash
  docker compose restart web
  ```

- [ ] **Esperar a que sea healthy nuevamente**
  ```bash
  sleep 10
  docker compose ps web
  ```
  Expected: `healthy` ✅

- [ ] **Verificar sin errores**
  ```bash
  docker compose logs web | tail -10
  ```
  Expected: Sin mensajes de error

### 12. Dockerfile Syntax

- [ ] **Linter de Docker (si lo tienes)**
  ```bash
  docker run --rm -i hadolint/hadolint < docker/Dockerfile.web
  ```
  Expected: Sin warnings críticos

### 13. Comparación con Ejemplo Oficial

- [ ] **Verificar que sigue estándares**
  - Copia orden: standalone → static → public ✅
  - Usa `--chown` en copias ✅
  - Health check sin curl ✅

---

## Rollback (Si algo falla)

Si necesitas volver atrás:

- [ ] **Restaurar archivo original**
  ```bash
  git checkout docker/Dockerfile.web
  ```

- [ ] **Reconstruir con versión anterior**
  ```bash
  docker compose down
  docker image rm saas-web
  docker compose build web
  docker compose up -d
  ```

- [ ] **Verificar que funciona**
  ```bash
  docker compose ps
  ```

---

## Documentación Verificada

- [ ] ✅ Revisé `DOCKER_WEB_FIX.md` - Análisis técnico
- [ ] ✅ Revisé `DOCKERFILE_CAMBIOS_DETALLADOS.md` - Comparativa antes/después
- [ ] ✅ Revisé `APLICAR_FIX_DOCKERFILE.md` - Guía de aplicación
- [ ] ✅ Revisé `DOCKER_WEB_FIX_SUMMARY.md` - Resumen ejecutivo

---

## Problemas Comunes y Soluciones

### Problema: "container saas-web is unhealthy"

**Causa:** Health check falla
**Solución:**
```bash
# Revisar logs
docker compose logs web | tail -20

# Si ve "curl: command not found", es que no se aplicó el fix
# Si ve "server.js" error, es que standalone no se copió

# Limpiar y reintentar
docker compose down
docker image rm saas-web
docker compose build web --no-cache
docker compose up -d
```

### Problema: "Cannot find module '/app/server.js'"

**Causa:** El dockerfile original está siendo usado
**Solución:**
```bash
# Verificar que el fix está en el archivo
grep -n "standalone" docker/Dockerfile.web

# Debería mostrar línea ~40 con: COPY --from=builder ... standalone

# Si no está, aplicar fix nuevamente
git status docker/Dockerfile.web
```

### Problema: "Permission denied" errors

**Causa:** `--chown` no se aplicó
**Solución:**
```bash
# Revisar que tiene --chown
grep "chown" docker/Dockerfile.web

# Debería tener 3 líneas con --chown

# Reconstruir sin caché
docker compose build web --no-cache
```

### Problema: Toma mucho tiempo construir

**Causa:** Normal la primera vez
**Solución:**
- Toma 2-5 minutos normalmente
- Si toma más de 10 minutos, algo puede estar mal
- Verificar que npm install completa: `docker compose build web --progress=plain`

---

## Confirmación Final

### Pre-despliegue

- [ ] ✅ Todos los checks anteriores pasaron
- [ ] ✅ El contenedor está healthy
- [ ] ✅ Responde en http://localhost:3010/
- [ ] ✅ Los logs no tienen errores
- [ ] ✅ El health check funciona

### Listo para Producción

- [ ] ✅ Documentación actualizada
- [ ] ✅ Cambios confirmados en git
- [ ] ✅ Team informado del cambio
- [ ] ✅ Backup de configuración anterior
- [ ] ✅ Plan de rollback documentado

---

## Resumen Rápido

```bash
# TODO lo que necesitas en una secuencia:

# 1. Aplicar fix
./scripts/fix-docker-web.sh

# 2. Esperar
sleep 10

# 3. Verificar estado
docker compose ps web

# 4. Ver que está healthy en STATUS

# 5. Prueba rápida
curl http://localhost:3010/

# ✅ LISTO!
```

---

**Última actualización:** 2025-11-14  
**Status:** ✅ LISTO PARA APLICAR  
**Versión:** 1.0
