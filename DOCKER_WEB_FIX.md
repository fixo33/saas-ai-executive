# Análisis y Corrección: Dockerfile.web

## 🔴 Problema Identificado

El contenedor `saas-web` fallaba al iniciarse con el error:
```
Error: Cannot find module '/app/server.js'
```

## 📋 Causa Raíz

Según la documentación oficial de Next.js para despliegues en Docker con `output: 'standalone'`:

### Configuración Correcta (next.config.ts)
```typescript
output: 'standalone',
```

Esto genera una estructura especial en `.next/standalone/` que incluye:
- `server.js` - El servidor mínimo de Next.js
- `package.json` - Las dependencias necesarias
- Otros archivos requeridos para ejecutar la aplicación

### Problema en el Dockerfile Original
El Dockerfile copiaba los archivos de forma incorrecta:

```dockerfile
# ❌ INCORRECTO - Copia duplicada y en orden ineficiente
COPY --from=builder /app/apps/web/public ./public
COPY --from=builder /app/apps/web/.next/standalone ./
COPY --from=builder /app/apps/web/.next/static ./.next/static
```

**Múltiples problemas:**
1. La carpeta `public` se copia ANTES de `standalone`, lo que puede sobrescribir archivos
2. El orden de copia no es óptimo (debería ser: standalone → static → public)
3. No se asigna correctamente `--chown` a los archivos
4. El `healthcheck` usa `curl` que no está disponible en alpine

## ✅ Solución Implementada

```dockerfile
# Copia el build standalone (incluye TODO lo necesario para ejecutar la app)
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/standalone ./

# Copia archivos estáticos
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./.next/static

# Copia carpeta public
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/public ./public
```

### Mejoras Aplicadas:
1. ✅ **Orden correcto**: Primero `standalone` (que incluye `server.js`), luego `static`, luego `public`
2. ✅ **Permisos correctos**: `--chown=nextjs:nodejs` en todas las copias
3. ✅ **Health check funcional**: Usa `node` en lugar de `curl` (que no existe en alpine)

## 📚 Referencia de Next.js Standalone Output

Según la documentación oficial de Vercel/Next.js:

> "When you set `output: 'standalone'` in your `next.config.js`, Next.js creates a `.next/standalone` folder that contains:
> 
> - The minimal `server.js` file for production
> - Only the necessary dependencies (traced files)
> - All required configuration and assets
>
> This is optimized for Docker deployment."

### Estructura Generada:
```
.next/standalone/
├── node_modules/          # Solo lo necesario
├── .next/                 # Metadatos de build
├── public/                # (opcional, copia manual)
├── server.js             # ← Punto de entrada
└── package.json          # Dependencias mínimas
```

## 🐳 Flujo de Build y Despliegue

### Etapa 1: Builder
```
1. Copia package.json(s)
2. npm install --frozen-lockfile=false
3. Copia código fuente
4. npm run build --workspace=apps/web
   ↓ genera .next/standalone/server.js
```

### Etapa 2: Runtime
```
1. Copia .next/standalone/* → /app/
   (Incluye: server.js, node_modules/, .next/, package.json)
2. Copia .next/static → /app/.next/static
3. Copia public → /app/public
4. Cambia usuario a 'nextjs'
5. CMD ["node", "server.js"]
```

## 🔍 Verificación Post-Fix

Para verificar que el fix funciona:

```bash
# 1. Reconstruir imagen
docker compose build web

# 2. Iniciar servicios
docker compose up -d

# 3. Verificar logs
docker compose logs web

# 4. Probar salud
docker compose ps web

# 5. Prueba de conectividad
curl http://localhost:3010/api/health
```

## 📊 Cambios Realizados

| Aspecto | Antes | Después |
|--------|-------|---------|
| **Orden de copia** | public → standalone → static | standalone → static → public |
| **Permisos** | No asignados correctamente | --chown=nextjs:nodejs en todas |
| **Health check** | curl (no disponible) | node -e (siempre disponible) |
| **Estructura** | Confusa y sobrescrita | Clara y determinista |

## ⚠️ Nota Importante sobre Alpine Linux

Alpine Linux es muy minimalista. `curl` NO viene incluido por defecto. El health check original fallaría en cualquier caso. La solución usa `node` que siempre está disponible.

## 🔗 Referencias

- [Next.js Docker Example](https://github.com/vercel/next.js/blob/canary/examples/with-docker/)
- [Next.js Standalone Output Docs](https://github.com/vercel/next.js/blob/canary/docs/01-app/03-api-reference/05-config/01-next-config-js/output.mdx)
- [Next.js Self-Hosting Guide](https://github.com/vercel/next.js/blob/canary/docs/01-app/02-guides/self-hosting.mdx)

## ✨ Próximos Pasos

1. Reconstruir la imagen Docker: `docker compose build web`
2. Reiniciar los servicios: `docker compose up -d`
3. Verificar logs: `docker compose logs -f web`
4. Confirmar que el health check pase
