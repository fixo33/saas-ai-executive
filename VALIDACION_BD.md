# Validación de Base de Datos y Migraciones

Este documento explica cómo validar que las migraciones se ejecutaron correctamente.

## 1. Verificar Estado de Migraciones

### Opción 1: Ver estado en Docker

```bash
cd compose
docker-compose exec api npm run prisma:migrate:status
```

**Salida esperada:**
```
Status of the last 10 migrations:

20251003171753_init                          ... applied
20251003171900_add_document_tables           ... applied
20251011165820_update_tenant_usage_fields    ... applied
20251016170026_add_document_groups           ... applied
20251105_add_company_context_to_tenant       ... applied
20251106_add_context_versions_and_message_context ... applied
20251107_add_audio_support                   ... applied
```

### Opción 2: Conectar directamente a PostgreSQL

```bash
cd compose
docker-compose exec db psql -U postgres -d saas_ai_executive

# Dentro de psql, ver todas las tablas
\dt

# Ver tabla específica
\d users
```

## 2. Tablas que deberían existir

Después de ejecutar todas las migraciones, deberías ver estas tablas:

```sql
-- Multitenancy
tenants
tenant_limits
tenant_usage
context_versions

-- Usuarios y Sesiones
users
sessions

-- Documentos
documents
document_chunks
document_groups
document_group_memberships

-- Chat
chat_sessions
chat_messages

-- Auditoría
audit_logs

-- Audio (nuevo)
audio_files
```

## 3. Verificar Extensiones

Prisma necesita extensiones específicas de PostgreSQL:

```bash
cd compose
docker-compose exec db psql -U postgres -d saas_ai_executive -c "SELECT * FROM pg_extension;"
```

**Extensiones esperadas:**
- `plpgsql` - Lenguaje procedural
- `uuid-ossp` - Generación de UUIDs
- `vector` - Soporte para pgvector (embeddings)

Si `vector` no existe:

```bash
docker-compose exec db psql -U postgres -d saas_ai_executive -c "CREATE EXTENSION IF NOT EXISTS vector;"
```

## 4. Validar Cliente de Prisma

El cliente de Prisma DEBE generarse después de cada migración:

```bash
cd compose
docker-compose exec api npm run prisma:generate
```

**Archivos que se deben crear:**
- `node_modules/@prisma/client/` - Cliente generado
- `apps/api/node_modules/@prisma/client/` - Copia en el contenedor

Sin este paso, el API no podrá conectar a la BD.

## 5. Probar Conexión a BD desde API

```bash
cd compose
docker-compose exec api npm run test:db
```

**Salida esperada:**
```
✓ Database connection test passed
✓ All tables exist
✓ Prisma client is working
```

## 6. Checks Rápidos

### Verificar que exista la tabla `users`

```bash
cd compose
docker-compose exec db psql -U postgres -d saas_ai_executive -c "SELECT COUNT(*) FROM users;"
```

**Resultado:** `count: 0` (tabla existe pero vacía)

### Verificar índices de BD

```bash
cd compose
docker-compose exec db psql -U postgres -d saas_ai_executive -c "SELECT * FROM pg_indexes WHERE schemaname = 'public';"
```

Deberías ver muchos índices para performance (documento_chunks, users, etc)

### Verificar secuencias (para auto-increment)

```bash
cd compose
docker-compose exec db psql -U postgres -d saas_ai_executive -c "SELECT * FROM pg_sequences;"
```

## 7. Troubleshooting

### Error: "relation \"users\" does not exist"

**Causa:** Las migraciones no se ejecutaron

**Solución:**
```bash
cd compose
docker-compose exec api npm run prisma:migrate:deploy
```

### Error: "Unknown index or constraint when dropping"

**Causa:** Migraciones parcialmente ejecutadas

**Solución:**
```bash
# Ver qué migraciones están incompletas
docker-compose exec api npm run prisma:migrate:status

# Ver logs de migraciones
docker-compose logs api | grep -i migrat
```

### Error: "Prisma Client is not installed"

**Causa:** No se ejecutó `prisma:generate`

**Solución:**
```bash
cd compose
docker-compose exec api npm run prisma:generate

# Reiniciar API
docker-compose restart api
```

### Error: "Could not determine the Prisma schema"

**Causa:** Problema con la ruta de schema.prisma

**Solución:**
```bash
cd compose

# Verificar que el archivo existe
docker-compose exec api ls -la /app/apps/api/prisma/schema.prisma

# Si no existe, copiar desde host
docker-compose cp ../apps/api/prisma/schema.prisma api:/app/apps/api/prisma/

# Intentar migraciones de nuevo
docker-compose exec api npm run prisma:migrate:deploy
```

### Error: "password authentication failed for user \"postgres\""

**Causa:** Credenciales de BD incorrectas

**Verificar:**
```bash
# Ver variables de entorno
cd compose
docker-compose exec api env | grep DATABASE_URL

# Debe ser similar a:
# DATABASE_URL=postgresql://postgres:postgres@db:5432/saas_ai_executive
```

## 8. Resetear Base de Datos (⚠️ Destructivo)

Si necesitas empezar de cero:

```bash
cd compose

# Opción 1: Eliminar volumen y recrear
docker-compose down -v
docker-compose up -d db redis
sleep 30
docker-compose exec api npm run prisma:migrate:deploy
docker-compose exec api npm run prisma:generate

# Opción 2: Reset desde Prisma
docker-compose exec api npm run prisma:migrate:reset

# Opción 3: Reset manual de base de datos
docker-compose exec db psql -U postgres -d saas_ai_executive -c "DROP SCHEMA public CASCADE;"
docker-compose exec db psql -U postgres -d saas_ai_executive -c "CREATE SCHEMA public;"
docker-compose exec api npm run prisma:migrate:deploy
```

## 9. Verificar Integridad de Datos

### Contar registros por tabla

```bash
cd compose
docker-compose exec db psql -U postgres -d saas_ai_executive << 'EOF'
SELECT 
  schemaname,
  tablename,
  (SELECT COUNT(*) FROM pg_class 
   WHERE relname = tablename) as row_count
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;
EOF
```

### Ver tamaño de tablas

```bash
docker-compose exec db psql -U postgres -d saas_ai_executive << 'EOF'
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
EOF
```

## 10. Script de Validación Automática

```bash
#!/bin/bash

echo "🔍 Validando integridad de BD..."

cd compose

# Verificar migraciones
echo "✓ Estado de migraciones:"
docker-compose exec api npm run prisma:migrate:status

# Verificar tablas
echo "✓ Tablas principales:"
docker-compose exec db psql -U postgres -d saas_ai_executive -c "\dt"

# Verificar cliente Prisma
echo "✓ Cliente Prisma:"
docker-compose exec api npm run test:db

echo "✅ Validación completada"
```

## 11. Monitoreo Continuo

### Ver logs de migraciones

```bash
cd compose
docker-compose logs -f api | grep -i migrat
```

### Ver errores de BD

```bash
docker-compose logs db
```

### Ver métricas de BD

```bash
docker-compose exec db psql -U postgres -d saas_ai_executive -c "SELECT version();"
```

---

**Nota:** Todas las operaciones de BD requieren que los contenedores estén corriendo. Usa `docker-compose up -d` para levantarlos.
