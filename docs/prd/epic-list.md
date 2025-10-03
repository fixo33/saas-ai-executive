# Epic List

## Epic 1: Infraestructura Base y Autenticación (9 stories)

**Objetivo:** Establecer la configuración inicial del proyecto, la estructura del repositorio, el sistema de autenticación y la gestión básica de usuarios para habilitar acceso seguro multi-tenant para todas las funcionalidades posteriores. Incluye configuración de environment variables/secrets y testing exhaustivo de aislamiento de tenants.

## Epic 2: Pipeline de Subida y Procesamiento de Documentos (9 stories)

**Objetivo:** Permitir a los usuarios subir documentos empresariales (PDF, XLSX, DOCX), procesarlos en embeddings mediante el worker de IA en Python y almacenarlos de forma segura en PostgreSQL con pgvector, manteniendo un aislamiento estricto por tenant. Incluye capacidad de eliminación de documentos para gestionar límites de uso.

**Simplificación del MVP:** Todos los documentos subidos se incluyen automáticamente en el scope de recuperación RAG. Las funcionalidades de organización de documentos (tags, categorías, colecciones, recuperación selectiva) se posponen a la Fase 2 Post-MVP. El schema incluye campo `metadata: JSONB` para facilitar estas mejoras futuras sin migraciones complejas.

## Epic 3: Interfaz de Chat Estratégico Potenciada por RAG (10 stories)

**Objetivo:** Entregar la experiencia central de chat estratégico donde los usuarios formulan preguntas de negocio y reciben respuestas estructuradas de IA (Opciones + Recomendación + Plan de Acción) fundamentadas en sus documentos subidos y con citas verificables. Incluye gestión de múltiples sesiones de chat (tipo ChatGPT) y manejo robusto de errores/fallbacks.

## Epic 4: Soporte Multilenguaje y Landing Page (9 stories)

**Objetivo:** Implementar soporte de idioma español/inglés en toda la aplicación y crear una landing page profesional que comunique la propuesta de valor y fomente el registro de usuarios. Incluye formulario de contacto para solicitudes de upgrade y soporte.

## Epic 5: Gestión de Suscripciones y Control de Acceso (12 stories)

**Objetivo:** Implementar un sistema manual de gestión de suscripciones con controles de administrador para activar/desactivar cuentas de usuario, aplicar restricciones de acceso al chat según el estado de la suscripción, y establecer límites de uso (documentos y mensajes) con tracking automático y enforcement por plan (Trial: 15 docs/50 msgs, Premium: 100 docs/1000 msgs/mes).

---
