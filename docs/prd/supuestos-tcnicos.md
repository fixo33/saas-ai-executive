# Supuestos Técnicos

## Estructura del Repositorio: Monorepo

El proyecto utiliza una estructura monorepo con paquetes separados para el frontend web (`/apps/web`), backend API (`/apps/api`), worker de IA en Python (`/apps/ai-worker`) y tipos/utilidades compartidas (`/packages/shared`). Esto permite compartir código, versionado unificado y despliegue coordinado, manteniendo límites claros entre servicios.

**Racional:** El monorepo se ajusta al plazo de 5-6 semanas del MVP al reducir la sobrecarga de gestionar múltiples repositorios, permite compartir tipos TypeScript entre Next.js y NestJS, y simplifica el contexto de Claude Code al trabajar entre servicios. La estructura facilita la futura extracción de servicios si es necesario, manteniendo la configuración inicial sencilla.

## Arquitectura de Servicios

**Arquitectura Híbrida de Microservicios:**

- **API Gateway NestJS:** Gestiona peticiones HTTP, autenticación, gestión de sesiones, operaciones CRUD de usuarios y suscripciones.
- **Worker de IA en Python:** Microservicio dedicado al procesamiento de documentos (fragmentación, embeddings) y ejecución de consultas RAG (recuperación + generación LLM).
- **Comunicación:** APIs REST entre NestJS y Python (MVP), con camino futuro hacia cola de mensajes (RabbitMQ/BullMQ) para procesamiento asíncrono.

**Racional:** La arquitectura híbrida aprovecha las fortalezas de cada stack—el ecosistema de IA/ML de Python (LangChain, embeddings) y la robustez web de TypeScript (NestJS). Separar la carga de IA en un servicio dedicado permite escalar de forma independiente y no bloquea el gateway API durante el procesamiento intensivo de documentos. La arquitectura está diseñada pensando en la futura orquestación multi-agente (LangGraph en Fase 2).

## Requisitos de Testing

**Estrategia de Testing para el MVP:**

- **Tests Unitarios:** Obligatorios para lógica de negocio crítica—filtros de aislamiento por tenant, flujos de autenticación, pipeline de procesamiento de documentos.
- **Tests de Integración:** Obligatorios para interacciones entre servicios—contratos API NestJS ↔ Python, pipeline RAG de extremo a extremo (subida → embedding → recuperación → respuesta).
- **Testing Manual:** Esencial para validar la UX—interfaz de chat, visualización de citas, comportamiento multilingüe, enforcement de suscripciones.
- **Herramientas de Test:** Jest para TypeScript (NestJS, Next.js), pytest para Python, scripts manuales para calidad RAG.

**Racional:** El plazo de 5-6 semanas permite un enfoque equilibrado entre velocidad y calidad. Los tests automatizados cubren rutas críticas (seguridad, aislamiento de datos, flujo RAG), mientras que el testing manual valida la UX y la calidad de IA donde automatizar es costoso. El testing E2E de navegador (Playwright/Cypress) se pospone a Fase 2—QA manual es más rápido para iterar el MVP.

## Supuestos Técnicos y Peticiones Adicionales

- **Base de Datos:** Instancia única de PostgreSQL 15+ con extensión pgvector para datos relacionales y almacenamiento vectorial (evita la complejidad de un vector DB separado).
- **ORM:** Prisma para NestJS (TypeScript), SQLAlchemy para el worker de IA en Python (ambos configurados para filtrado por tenant_id).
- **Proveedor LLM:** OpenAI con modelo GPT-5 (lanzado septiembre 2025) para razonamiento estratégico, text-embedding-3-large (3072 dimensiones) para embeddings.
- **Framework de IA:** LangChain (Python) para la implementación RAG—cargadores de documentos, splitters de texto, retrievers, integración con vector store.
- **Framework Frontend:** Next.js 15+ con App Router, shadcn/ui para componentes, AI SDK Elements para patrones de UI de chat, Tailwind CSS para estilos.
- **Internacionalización:** next-intl o next-i18next para soporte español/inglés.
- **Autenticación:** Passport.js con estrategia JWT, bcrypt para hash de contraseñas.
- **Streaming en Tiempo Real:** Server-Sent Events (SSE) o WebSockets para respuestas de chat en streaming desde AI SDK.
- **Despliegue:** Contenedores Docker, orquestados con Docker Compose (MVP) y camino a Kubernetes, CI/CD vía GitHub Actions.
- **Hosting:** DigitalOcean/Railway para servicios backend, Vercel para frontend Next.js (aprovechando optimizaciones de la plataforma).
- **Monitorización:** Logging básico (Winston/Pino), Sentry para tracking de errores.
- **Almacenamiento de Archivos:** Sistema de archivos local para el MVP (subida de documentos), camino a almacenamiento compatible S3 en Fase 2.
- **Email:** SendGrid o AWS SES para emails transaccionales (registro, recuperación de contraseña).
- **Seguridad:** Seguridad a nivel de fila mediante filtrado por tenant_id en el ORM, enforcement de HTTPS, validación de inputs en subidas de archivos, rate limiting en endpoints API.

---
