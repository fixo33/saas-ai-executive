# Guía de Administración de Suscripciones

**Última Actualización:** 2025-10-11

## Tabla de Contenidos

1. [Introducción](#introducción)
2. [Prerrequisitos](#prerrequisitos)
3. [Configuración de la Clave API de Administrador](#configuración-de-la-clave-api-de-administrador)
4. [Referencia de Endpoints API](#referencia-de-endpoints-api)
   - [Activar Suscripción de Usuario](#activar-suscripción-de-usuario)
   - [Desactivar Suscripción de Usuario](#desactivar-suscripción-de-usuario)
   - [Establecer Período de Prueba de Usuario](#establecer-período-de-prueba-de-usuario)
5. [Flujos de Trabajo](#flujos-de-trabajo)
   - [Incorporación de Usuario Piloto](#incorporación-de-usuario-piloto)
   - [Extender Prueba Expirada](#extender-prueba-expirada)
   - [Desactivar Usuario](#desactivar-usuario)
6. [Solución de Problemas](#solución-de-problemas)
7. [Consideraciones de Seguridad](#consideraciones-de-seguridad)
8. [Ejemplos Completos](#ejemplos-completos)

## Introducción

Esta guía explica cómo gestionar manualmente las suscripciones de usuarios durante la fase MVP del Asistente Ejecutivo IA SaaS. Estas herramientas son esenciales para:

- Incorporar usuarios piloto y clientes tempranos
- Gestionar el estado de las suscripciones antes de la integración de pasarelas de pago
- Proporcionar extensiones de prueba y soporte al cliente
- Control administrativo sobre el acceso de usuarios

Los endpoints de administrador proporcionan tres operaciones principales:
- **Activar**: Conceder acceso premium ilimitado
- **Desactivar**: Bloquear el acceso a funciones de chat
- **Establecer Prueba**: Conceder o extender períodos de prueba de 7 días

## Prerrequisitos

Antes de usar las herramientas de administración de suscripciones, asegúrate de tener:

- Node.js 18+ y npm instalados
- Base de datos PostgreSQL en ejecución con extensión pgvector
- Servidor API NestJS en ejecución: `cd apps/api && npm run start:dev`
- ADMIN_API_KEY configurado en `apps/api/.env` (ver configuración abajo)
- Familiaridad básica con comandos curl y respuestas JSON

## Configuración de la Clave API de Administrador

La clave API de administrador autentica tus solicitudes a los endpoints de gestión de suscripciones.

### Generar una Clave API Segura

Usa este comando para generar una clave segura de 64 caracteres criptográfica:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Salida de ejemplo:
```
8ca8245e483b3b035e2376a46ed3cf7e70ee190a3059057959f9490293c7128a
```

### Configurar la Clave API

1. Agrega la clave generada a tu archivo `apps/api/.env`:
   ```bash
   ADMIN_API_KEY=8ca8245e483b3b035e2376a46ed3cf7e70ee190a3059057959f9490293c7128a
   ```

2. Reinicia el servidor API NestJS para cargar la nueva variable de entorno:
   ```bash
   cd apps/api
   npm run start:dev
   ```

### 🔒 Advertencia de Seguridad

- **NUNCA** comprometas archivos `.env` en Git (ya están ignorados por git)
- Almacena las claves API de forma segura en un gestor de contraseñas o bóveda de secretos
- **NO** compartas claves API por email, chat, o canales inseguros
- Rota las claves API periódicamente (recomendado: cada 30-60 días)
- En producción, usa HTTPS y gestión segura de variables de entorno

## Referencia de Endpoints API

Todos los endpoints de administrador requieren autenticación vía el header `X-Admin-API-Key`:

```bash
-H "X-Admin-API-Key: {ADMIN_API_KEY}"
```

### Activar Suscripción de Usuario

**Endpoint:** `POST /admin/users/{userId}/activate`

**Propósito:** Conceder acceso premium ilimitado a usuarios de pago

**Solicitud:**
```bash
curl -X POST http://localhost:3001/admin/users/{USER_ID}/activate \
  -H "X-Admin-API-Key: {ADMIN_API_KEY}"
```

**Respuesta (200 OK):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "name": "John Doe",
    "tenant_id": "550e8400-e29b-41d4-a716-446655440001",
    "subscription_status": "active",
    "subscription_expires_at": null,
    "language_preference": "en",
    "created_at": "2025-10-11T00:00:00Z",
    "updated_at": "2025-10-11T00:00:00Z"
  },
  "message": "User subscription activated successfully"
}
```

**Efecto:**
- Establece `subscription_status` en `"active"`
- Establece `subscription_expires_at` en `null` (acceso ilimitado)
- El usuario puede acceder a todas las funciones de chat sin restricciones

### Desactivar Suscripción de Usuario

**Endpoint:** `POST /admin/users/{userId}/deactivate`

**Propósito:** Bloquear el acceso para usuarios (pruebas expiradas, problemas de pago, etc.)

**Solicitud:**
```bash
curl -X POST http://localhost:3001/admin/users/{USER_ID}/deactivate \
  -H "X-Admin-API-Key: {ADMIN_API_KEY}"
```

**Respuesta (200 OK):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "name": "John Doe",
    "subscription_status": "inactive",
    "subscription_expires_at": null,
    "..."
  },
  "message": "User subscription deactivated successfully"
}
```

**Efecto:**
- Establece `subscription_status` en `"inactive"`
- El usuario es bloqueado inmediatamente del acceso al chat (403 Forbidden)
- SubscriptionGuard impone esta restricción automáticamente

### Establecer Período de Prueba de Usuario

**Endpoint:** `POST /admin/users/{userId}/set-trial`

**Propósito:** Conceder o extender un período de prueba de 7 días

**Solicitud:**
```bash
curl -X POST http://localhost:3001/admin/users/{USER_ID}/set-trial \
  -H "X-Admin-API-Key: {ADMIN_API_KEY}"
```

**Respuesta (200 OK):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "name": "John Doe",
    "subscription_status": "trial",
    "subscription_expires_at": "2025-10-18T00:00:00Z",
    "..."
  },
  "message": "User trial period set successfully"
}
```

**Efecto:**
- Establece `subscription_status` en `"trial"`
- Establece `subscription_expires_at` en AHORA + 7 días
- Puede usarse para extender pruebas expiradas o conceder nuevas pruebas

## Flujos de Trabajo

### Incorporación de Usuario Piloto

Flujo de trabajo estándar para incorporar clientes de pago durante la fase MVP:

1. **Registro de Usuario**
   ```bash
   curl -X POST http://localhost:3001/auth/register \
     -H "Content-Type: application/json" \
     -d '{
       "company_name": "Acme Corp",
       "email": "pilot@acme.com",
       "password": "SecurePass123!",
       "name": "Jane Smith",
       "language_preference": "en"
     }'
   ```

2. **Usuario Obtiene Prueba Automática**
   - Los nuevos usuarios reciben automáticamente prueba de 7 días
   - `subscription_status: "trial"`
   - `subscription_expires_at: AHORA + 7 días`

3. **Administrador Verifica Pago**
   - Pago procesado externamente (email, transferencia bancaria, etc.)
   - El administrador recibe confirmación de pago

4. **Administrador Activa Usuario**
   ```bash
   curl -X POST http://localhost:3001/admin/users/{USER_ID}/activate \
     -H "X-Admin-API-Key: {ADMIN_API_KEY}"
   ```

5. **Usuario Tiene Acceso Premium**
   - El usuario puede acceder a todas las funciones de chat
   - Sin fecha de expiración de suscripción

### Extender Prueba Expirada

Flujo de trabajo para usuarios cuya prueba ha expirado:

1. **Usuario Reporta Problema**
   - El usuario no puede acceder al chat (403 Forbidden)
   - El período de prueba ha expirado

2. **Administrador Verifica Estado**
   ```sql
   SELECT id, email, subscription_status, subscription_expires_at
   FROM users
   WHERE email = 'user@example.com';
   ```

3. **Administrador Aprueba Extensión**
   - Revisa la solicitud y uso del usuario
   - Decide conceder extensión

4. **Administrador Extiende Prueba**
   ```bash
   curl -X POST http://localhost:3001/admin/users/{USER_ID}/set-trial \
     -H "X-Admin-API-Key: {ADMIN_API_KEY}"
   ```

5. **Usuario Recupera Acceso**
   - Nuevo período de prueba de 7 días comienza inmediatamente
   - El usuario puede acceder al chat nuevamente

### Desactivar Usuario

Flujo de trabajo para eliminar el acceso de usuario:

1. **Motivo de Desactivación**
   - Pago fallido/reembolsado
   - Violación de términos de servicio
   - Solicitud del usuario

2. **Administrador Desactiva**
   ```bash
   curl -X POST http://localhost:3001/admin/users/{USER_ID}/deactivate \
     -H "X-Admin-API-Key: {ADMIN_API_KEY}"
   ```

3. **Usuario Pierde Acceso**
   - Bloqueado inmediatamente del chat
   - Recibe 403 Forbidden en todas las solicitudes de chat

## Solución de Problemas

### Cómo Encontrar el ID de Usuario

**Opción 1: Consulta a Base de Datos**
```sql
SELECT id, email, name, subscription_status, subscription_expires_at
FROM users
WHERE email = 'user@example.com';
```

**Opción 2: Endpoint de Perfil de Usuario** (requiere JWT de usuario)
```bash
curl -X GET http://localhost:3001/api/user/profile \
  -H "Authorization: Bearer {USER_JWT_TOKEN}"
```

### Cómo Verificar el Estado de Suscripción

**Consulta a Base de Datos:**
```sql
SELECT
  id,
  email,
  subscription_status,
  subscription_expires_at,
  CASE
    WHEN subscription_status = 'active' THEN 'Acceso Completo'
    WHEN subscription_status = 'trial' AND subscription_expires_at > NOW() THEN 'Prueba Activa'
    WHEN subscription_status = 'trial' AND subscription_expires_at <= NOW() THEN 'Prueba Expirada'
    WHEN subscription_status = 'inactive' THEN 'Sin Acceso'
    ELSE 'Desconocido'
  END as access_level
FROM users
WHERE email = 'user@example.com';
```

### Errores Comunes

**403 Forbidden - Clave API Inválida/Faltante**
```json
{
  "error": {
    "code": "ADMIN_ACCESS_REQUIRED",
    "message": "Administrative access required for this operation",
    "timestamp": "2025-10-11T12:00:00Z"
  }
}
```
**Solución:**
- Verifica la clave API en `apps/api/.env`
- Reinicia el servidor API después de cambiar variables de entorno
- Asegúrate de que el header `X-Admin-API-Key` esté incluido en las solicitudes

**404 Not Found - Usuario No Existe**
```json
{
  "error": {
    "code": "USER_NOT_FOUND",
    "message": "User with ID 'invalid-uuid' not found",
    "timestamp": "2025-10-11T12:00:00Z"
  }
}
```
**Solución:**
- Verifica el formato del ID de usuario (debe ser UUID)
- Revisa la base de datos para el ID de usuario correcto usando búsqueda por email
- Asegúrate de que el usuario no haya sido eliminado

**500 Internal Server Error - Problemas de Base de Datos**
```json
{
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "An unexpected error occurred",
    "timestamp": "2025-10-11T12:00:00Z",
    "request_id": "550e8400-e29b-41d4-a716-446655440000"
  }
}
```
**Solución:**
- Verifica que el servidor PostgreSQL esté en ejecución
- Verifica la conexión a la base de datos en `apps/api/.env`
- Revisa los logs del servidor API para información detallada del error

### Verificar que la Clave API Funciona

Prueba con una clave API inválida para confirmar que la autenticación está funcionando:
```bash
curl -X POST http://localhost:3001/admin/users/{USER_ID}/activate \
  -H "X-Admin-API-Key: invalid-key"
```

Respuesta esperada: 403 Forbidden

Si obtienes 403, el sistema de autenticación está funcionando correctamente.

## Consideraciones de Seguridad

### Proteger la Clave API de Administrador

- **Almacenamiento:** Usa un gestor de contraseñas o bóveda de secretos (1Password, Bitwarden, AWS Secrets Manager)
- **Compartir:** Nunca compartas por email, Slack, u otros canales inseguros
- **Acceso:** Limita solo a administradores autorizados
- **Rotación:** Cambia cada 30-60 días o si se sospecha de compromiso

### Seguridad en Producción

- **Solo HTTPS:** Usa siempre HTTPS en producción (no HTTP)
- **Variables de Entorno:** Almacena las claves API en sistemas seguros de variables de entorno
- **Seguridad de Red:** Considera limitar el acceso a los endpoints de administrador a redes internas o VPN
- **Monitoreo:** Monitorea los logs de auditoría para actividad administrativa sospechosa

### Logs de Auditoría

Todas las acciones de administrador se registran automáticamente con:
- Timestamp
- Identificador del administrador (API_KEY o ID de admin)
- ID de usuario afectado
- Tipo de acción (ACTIVATE_SUBSCRIPTION, DEACTIVATE_SUBSCRIPTION, SET_TRIAL)

Revisa los logs en la consola del servidor API o en archivos de log.

## Ejemplos Completos

### Ejemplo 1: Activar Cliente de Pago

**Escenario:** La nueva cliente Jane Smith quiere acceso premium después de probar la versión de prueba.

**Paso 1: Registro de Usuario**
```bash
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "company_name": "Tech Solutions Inc",
    "email": "jane@techsolutions.com",
    "password": "SecurePass123!",
    "name": "Jane Smith",
    "language_preference": "en"
  }'
```

**Respuesta:**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "jane@techsolutions.com",
    "subscription_status": "trial",
    "subscription_expires_at": "2025-10-18T00:00:00Z"
  }
}
```

**Paso 2: Administrador Activa Usuario**
```bash
curl -X POST http://localhost:3001/admin/users/550e8400-e29b-41d4-a716-446655440000/activate \
  -H "X-Admin-API-Key: 8ca8245e483b3b035e2376a46ed3cf7e70ee190a3059057959f9490293c7128a"
```

**Paso 3: Verificación**
- El usuario inicia sesión y tiene acceso ilimitado al chat
- Sin fecha de expiración de suscripción
- Acción de administrador registrada en el sistema

### Ejemplo 2: Extender Prueba Expirada

**Escenario:** La prueba del usuario John Doe expiró y solicita una extensión.

**Paso 1: Verificar Estado de Usuario**
```sql
SELECT id, email, subscription_status, subscription_expires_at
FROM users
WHERE email = 'john@example.com';
```

**Resultado:**
```
id | email | subscription_status | subscription_expires_at
550e8400-e29b-41d4-a716-446655440001 | john@example.com | inactive | 2025-10-10T00:00:00Z
```

**Paso 2: Administrador Extiende Prueba**
```bash
curl -X POST http://localhost:3001/admin/users/550e8400-e29b-41d4-a716-446655440001/set-trial \
  -H "X-Admin-API-Key: 8ca8245e483b3b035e2376a46ed3cf7e70ee190a3059057959f9490293c7128a"
```

**Respuesta:**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "email": "john@example.com",
    "subscription_status": "trial",
    "subscription_expires_at": "2025-10-18T00:00:00Z"
  },
  "message": "User trial period set successfully"
}
```

**Paso 3: Usuario Recupera Acceso**
- John ahora puede acceder al chat nuevamente
- La nueva prueba expira en 7 días

### Ejemplo 3: Desactivar Usuario No Pagador

**Escenario:** La usuaria Sarah Johnson deja de pagar y necesita ser desactivada.

**Paso 1: Encontrar ID de Usuario**
```sql
SELECT id, email FROM users WHERE email = 'sarah@company.com';
```

**Paso 2: Administrador Desactiva Usuario**
```bash
curl -X POST http://localhost:3001/admin/users/550e8400-e29b-41d4-a716-446655440002/deactivate \
  -H "X-Admin-API-Key: 8ca8245e483b3b035e2376a46ed3cf7e70ee190a3059057959f9490293c7128a"
```

**Paso 3: Verificación**
- Sarah recibe 403 Forbidden cuando intenta acceder al chat
- El estado de suscripción cambió a "inactive"
- Acción de administrador registrada para propósitos de auditoría

---

## Soporte

Para problemas con las herramientas de administración de suscripciones:

1. Revisa la sección de solución de problemas arriba
2. Revisa los logs del servidor API para mensajes de error detallados
3. Verifica la conexión a la base de datos y la configuración de la clave API
4. Contacta al equipo de desarrollo para soporte técnico

**Nota:** Esta guía es para la gestión manual de suscripciones en la fase MVP. Las versiones futuras incluirán procesamiento de pagos automatizado y gestión de suscripciones autoservicio.