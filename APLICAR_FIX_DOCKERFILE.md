# 🚀 Guía: Aplicar Fix del Dockerfile.web

## Estado Actual

✅ El archivo `docker/Dockerfile.web` ha sido corregido  
✅ Los cambios están listos para aplicar

## ¿Qué Cambió?

### Antes (❌ Incorrecto)
```dockerfile
# Copia pública primero (puede ser sobrescrita)
COPY --from=builder /app/apps/web/public ./public
# Luego standalone (sin permisos)
COPY --from=builder /app/apps/web/.next/standalone ./
# Estáticos al final
COPY --from=builder /app/apps/web/.next/static ./.next/static

# Health check con curl (no disponible en Alpine)
HEALTHCHECK ... CMD curl -f http://localhost:3000/api/health
```

### Después (✅ Correcto)
```dockerfile
# Primero standalone (contiene server.js necesario)
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
# Luego estáticos
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./.next/static
# Finalmente public
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/public ./public

# Health check con node (siempre disponible)
HEALTHCHECK ... CMD node -e "require('http').get('http://localhost:3000', ...)"
```

## Opción 1: Reconstruir Manualmente ⚙️

Si prefieres hacerlo paso a paso:

```bash
# 1. Ir al directorio de compose
cd /home/bimbox/dev/freelance/saas-ai-executive/compose

# 2. Detener servicios actuales
docker compose down

# 3. Eliminar imagen vieja de web
docker image rm saas-web 2>/dev/null || true

# 4. Reconstruir imagen (esto tomará 2-5 minutos)
docker compose build web

# 5. Iniciar servicios
docker compose up -d

# 6. Esperar unos segundos y verificar
sleep 5
docker compose ps

# 7. Ver logs en tiempo real
docker compose logs -f web
```

## Opción 2: Usar Script Automático 🤖 (Recomendado)

```bash
cd /home/bimbox/dev/freelance/saas-ai-executive

# Ejecutar script automático
./scripts/fix-docker-web.sh
```

El script hará todo automáticamente:
- ✅ Detener servicios
- ✅ Eliminar imagen vieja
- ✅ Reconstruir imagen
- ✅ Iniciar servicios
- ✅ Verificar salud
- ✅ Mostrar logs

## Verificación Post-Fix

### 1. Revisar Estado del Contenedor
```bash
cd /home/bimbox/dev/freelance/saas-ai-executive/compose
docker compose ps web
```

**Esperado:**
```
NAME      COMMAND              STATUS           PORTS
saas-web  "docker-entrypoint…  Up (healthy)     0.0.0.0:3010->3000/3000/tcp
```

### 2. Verificar Logs (sin errores)
```bash
docker compose logs web
```

**Esperado:**
```
saas-web  | ▲ Next.js 15.5.4
saas-web  | - Local:        http://localhost:3000
saas-web  | - Environments: .env.local
saas-web  | ready - started server on 0.0.0.0:3000, url: http://localhost:3000
```

### 3. Prueba de Conectividad
```bash
# Probar que el servidor responde
curl -s http://localhost:3010/ | head -20
```

**Esperado:** Contenido HTML de la página, sin errores

### 4. Revisar Health Check
```bash
docker compose exec web node -e "require('http').get('http://localhost:3000', r => console.log(r.statusCode))"
```

**Esperado:** 
```
200
```

## Troubleshooting

### Si sigue sin funcionar...

#### Opción 1: Limpiar TODO y empezar de cero
```bash
# Detener todos los servicios
docker compose down

# Eliminar TODOS los volúmenes y imágenes relacionadas
docker volume rm saas_postgres_data saas_redis_data 2>/dev/null || true
docker image rm saas-db saas-web saas-api saas-worker 2>/dev/null || true

# Reconstruir desde cero
docker compose up -d --build

# Esperar y ver logs
sleep 10
docker compose logs web
```

#### Opción 2: Revisar que next.config.ts tenga output: 'standalone'
```bash
grep -n "output:" /home/bimbox/dev/freelance/saas-ai-executive/apps/web/next.config.ts
```

**Esperado:**
```
21:  output: 'standalone',
```

#### Opción 3: Verificar que el build contiene server.js
```bash
# Después de que termine el build, revisar la imagen
docker image inspect saas-web --format='{{.Size}} bytes'

# O examinar lo que se copió
docker run --rm saas-web ls -la /app/.next/standalone/
```

Debería mostrar `server.js` en la lista.

### Si hay errores de permisos

```bash
# Limpiar y reconstruir con output verboso
docker compose build web --no-cache --progress=plain 2>&1 | tail -50
```

## Monitoreo Continuo

Después de aplicar el fix, puedes monitorear:

```bash
# Ver logs en tiempo real de todos los servicios
docker compose logs -f

# O solo el web
docker compose logs -f web

# Monitorear recursos
docker stats saas-web

# Health check continuo
watch -n 2 'docker compose ps web'
```

## Rollback (si necesitas volver atrás)

```bash
# El archivo original se mantiene en git
git checkout docker/Dockerfile.web

# Reconstruir con la versión anterior
docker compose build web --no-cache

# Reiniciar
docker compose restart web
```

## Documentación Adicional

Se han creado dos archivos con más información:

1. **`DOCKER_WEB_FIX.md`** - Análisis técnico detallado
2. **`DOCKER_WEB_FIX_SUMMARY.md`** - Resumen ejecutivo

## ✅ Checklist Final

- [ ] Ejecutado el fix (manual o script)
- [ ] Contenedor `saas-web` dice "healthy" en `docker compose ps`
- [ ] Logs no muestran errores de módulos
- [ ] `curl http://localhost:3010/` responde
- [ ] Health check pasa
- [ ] Verificaste que `server.js` existe en la imagen

---

**Próximos pasos:** Una vez confirmado que funciona, procede con:
1. Tests de la aplicación
2. Verificación de APIs
3. Pruebas de integración

**¿Preguntas?** Revisa `DOCKER_WEB_FIX.md` para detalles técnicos.
