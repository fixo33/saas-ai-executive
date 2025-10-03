# Límites de Uso y Planes de Suscripción

## Modelo de Limitación MVP

**TRIAL (7 días - asignado automáticamente al registro):**
- **Documentos:** 15 documentos máximo
- **Mensajes:** 50 mensajes de chat totales (no renovables)
- **Features:** Acceso completo a todas las funcionalidades
- **Duración:** 7 días desde el registro
- **Renovación:** No renovable (trial único por tenant)

**POST-TRIAL (estado inactivo):**
- Acceso al chat bloqueado hasta activación manual por administrador
- Documentos subidos se mantienen pero no se pueden procesar nuevos
- Usuario ve mensaje: "Trial finalizado. Contacta con nosotros para activar Premium"
- **Opción futura (Fase 2):** Plan Free con límites reducidos (5 docs, 20 msgs/mes)

**PREMIUM (activación manual en MVP):**
- **Documentos:** 100 documentos máximo
- **Mensajes:** 1,000 mensajes por mes (reset automático cada 1 del mes)
- **Features:** Acceso completo a todas las funcionalidades
- **Soporte:** Soporte prioritario (futuro)
- **Sin límite de duración**

**ENTERPRISE (futuro - fuera de MVP):**
- Documentos ilimitados
- Mensajes ilimitados
- Features avanzadas (multi-agente, integraciones)
- SLA garantizado

## Tracking y Enforcement

**Métricas rastreadas por tenant:**
- `documents_count`: Contador actual de documentos subidos
- `messages_this_month`: Contador de mensajes del mes actual
- `messages_total`: Contador histórico total (para trial)
- `usage_reset_date`: Fecha del próximo reset mensual

**Puntos de enforcement:**
- Upload de documentos: Verificar `documents_count < max_documents`
- Envío de mensaje chat: Verificar `messages_this_month < max_messages_per_month` (Premium) o `messages_total < 50` (Trial)
- Procesamiento de documentos: Bloquear si subscription_status = 'inactive'

**Comportamiento al alcanzar límites:**
- Error 403 Forbidden con mensaje específico del límite alcanzado
- UI muestra dashboard de uso con progreso visual
- Sugerencia clara de upgrade o contacto con admin

**Reset automático:**
- Cron job ejecuta cada 1 del mes a las 00:00 UTC
- Reset de `messages_this_month = 0` para todos los tenants Premium activos
- Trial no tiene reset (límite total absoluto)

## Visualización de Uso en UI

**Dashboard de uso (visible en `/profile` o `/usage`):**
```
📊 Mi Plan: Premium
📄 Documentos: 23 / 100 usados (23%)
💬 Mensajes este mes: 156 / 1,000 restantes (15.6%)
📅 Reset mensual: en 12 días (1 de noviembre)

[Barra de progreso visual para cada métrica]
```

**Para usuarios en Trial:**
```
🎁 Plan Trial
📄 Documentos: 8 / 15 usados
💬 Mensajes: 34 / 50 restantes
⏰ Trial expira en: 4 días

[Botón: Contactar para Premium]
```

**Advertencias proactivas:**
- Al 80% del límite: Banner amarillo "Te quedan X documentos/mensajes"
- Al 100%: Modal bloqueante con CTA para upgrade/contacto

---
