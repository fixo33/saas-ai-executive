# Requirements

## Functional

- FR1: El sistema deberá aceptar la carga de documentos en formatos PDF, XLSX y DOCX a través de la interfaz web.
- FR2: El sistema deberá procesar los documentos cargados en embeddings de texto utilizando el modelo text-embedding-3-large de OpenAI en menos de 2 minutos por documento.
- FR3: El sistema deberá almacenar los embeddings de documentos en PostgreSQL con la extensión pgvector, aislados por tenant_id.
- FR4: El sistema deberá mostrar el progreso de carga y el estado de procesamiento a los usuarios en tiempo real.
- FR5: El sistema deberá proporcionar una interfaz de chat conversacional utilizando AI SDK Elements para consultas estratégicas basadas en RAG.
- FR6: El sistema deberá recuperar el contexto relevante de los documentos mediante búsqueda semántica antes de generar respuestas de IA.
- FR7: El sistema deberá generar respuestas estructuradas que contengan: Opciones (múltiples alternativas estratégicas), Recomendación (con justificación) y Plan de Acción (próximos pasos).
- FR8: El sistema deberá mostrar citas verificables con referencias clicables a los documentos fuente en cada respuesta de IA.
- FR9: El sistema deberá transmitir las respuestas de IA en tiempo real utilizando las capacidades de streaming de AI SDK.
- FR10: El sistema deberá persistir el historial de chat por sesión de usuario con aislamiento por tenant.
- FR11: El sistema deberá soportar los idiomas de interfaz español e inglés, con selector de idioma configurable por el usuario.
- FR12: El sistema deberá generar respuestas del LLM en el idioma seleccionado por el usuario.
- FR13: El sistema deberá permitir el registro de usuarios con autenticación por correo electrónico y contraseña.
- FR14: El sistema deberá proporcionar gestión básica de perfil de usuario (nombre, correo electrónico, información de la empresa).
- FR15: El sistema deberá implementar gestión de sesión basada en JWT con manejo seguro de tokens.
- FR16: El sistema deberá asignar un ID de tenant/empresa durante el registro para garantizar el aislamiento multi-tenant.
- FR17: El sistema deberá aplicar el campo subscription_status (activo/inactivo) para controlar el acceso al chat.
- FR18: El sistema deberá proporcionar endpoints de API para administradores que permitan activar/desactivar manualmente las suscripciones de usuarios.
- FR19: El sistema deberá bloquear el acceso al chat para usuarios con estado de suscripción inactivo.
- FR20: El sistema deberá mostrar una landing page profesional con propuesta de valor clara en español e inglés.
- FR21: El sistema deberá incluir un video demo o capturas de pantalla en la landing page.
- FR22: El sistema deberá proporcionar un llamado a la acción claro para el registro de usuarios en la landing page.
- FR23: El sistema deberá rastrear el número de documentos subidos por tenant y compararlo con el límite del plan
- FR24: El sistema deberá rastrear el número de mensajes de chat enviados (total para trial, mensual para premium) por tenant
- FR25: El sistema deberá bloquear la subida de documentos cuando se alcance el límite máximo del plan (15 trial, 100 premium)
- FR26: El sistema deberá bloquear el envío de mensajes de chat cuando se alcance el límite del plan (50 trial, 1000/mes premium)
- FR27: El sistema deberá incrementar contadores de uso automáticamente al subir documentos o enviar mensajes
- FR28: El sistema deberá ejecutar un reset mensual automático de contadores de mensajes para usuarios premium cada día 1 del mes
- FR29: El sistema deberá mostrar un dashboard de uso en la interfaz con documentos usados, mensajes restantes y fecha de reset
- FR30: El sistema deberá mostrar advertencias proactivas al alcanzar el 80% de cualquier límite de uso
- FR31: El sistema deberá asignar límites de trial (15 docs, 50 msgs) automáticamente al crear nuevos usuarios con subscription_status='trial'

## Non Functional

- NFR1: El sistema deberá mostrar el primer renderizado de contenido (First Contentful Paint) en menos de 2 segundos en navegadores modernos.
- NFR2: El sistema deberá generar respuestas de chat en menos de 8 segundos en el percentil 95 de latencia.
- NFR3: El sistema deberá completar el procesamiento de documentos en menos de 2 minutos por archivo PDF/DOCX.
- NFR4: El sistema deberá soportar más de 50 sesiones de chat concurrentes sin degradación del rendimiento.
- NFR5: El sistema deberá mantener una disponibilidad superior al 99% durante el horario laboral (9:00 a 18:00 CET).
- NFR6: El sistema deberá aplicar un aislamiento estricto por tenant: todas las consultas a la base de datos deben filtrar por tenant_id a nivel de ORM.
- NFR7: El sistema deberá implementar hash de contraseñas con bcrypt y expiración segura de tokens JWT.
- NFR8: El sistema deberá servir todo el tráfico de producción únicamente a través de HTTPS.
- NFR9: El sistema deberá validar las cargas de archivos con comprobación estricta de tipo y límite de tamaño (máximo 10MB por archivo).
- NFR10: El sistema deberá implementar limitación de tasa (rate limiting) en los endpoints de chat y carga de archivos para prevenir abusos.
- NFR11: El sistema deberá cumplir con GDPR, incluyendo la capacidad de eliminación de datos de usuario.
- NFR12: El sistema deberá ser compatible con las 2 últimas versiones de los navegadores Chrome, Firefox, Safari y Edge.
- NFR13: El sistema deberá ser responsivo en dispositivos de escritorio y tablet, y amigable para móviles.
- NFR14: El sistema deberá lograr una precisión de recuperación RAG superior al 70% (fragmentos relevantes en el top 5 de resultados).
- NFR15: El sistema deberá mantener los costes de hosting por debajo de $100/mes durante la fase MVP.
- NFR16: El sistema deberá utilizar únicamente servicios AWS en free-tier siempre que sea posible.

---
