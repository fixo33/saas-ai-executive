# Asistente Ejecutivo de IA para PYMEs - Documento de Requisitos del Producto (PRD)

---

## Objetivos y Contexto General

### Objetivos

- Entregar un asistente estratégico de IA funcional basado en RAG que las PYMEs españolas puedan utilizar para obtener recomendaciones empresariales contextualizadas a partir de sus documentos internos.
- Permitir que las PYMEs suban y procesen documentos empresariales (PDF, XLSX, DOCX) para análisis con IA en menos de 30 minutos tras el registro.
- Proporcionar respuestas estratégicas estructuradas con citas verificables a los documentos fuente, generando confianza en las recomendaciones de la IA.
- Validar el encaje producto-mercado con 3-5 PYMEs piloto españolas logrando una satisfacción del 60% o más indicando que las recomendaciones son "útiles" o "muy útiles".
- Establecer una base técnica escalable que permita la futura expansión hacia una arquitectura multi-agente.
- Lanzar el MVP en 5-6 semanas para validar rápidamente las hipótesis de mercado y recopilar feedback de usuarios con un producto completo y robusto.

### Contexto General


Las pymes españolas carecen de servicios de asesoría estratégica asequibles y contextualizados. Aunque existen herramientas de IA genéricas como ChatGPT, estas no pueden consultar documentos internos de la empresa, lo que hace que sus recomendaciones sean demasiado genéricas para la toma de decisiones empresariales reales. Los consultores de gestión tradicionales resultan prohibitivamente caros para la mayoría de las pymes (10-250 empleados).

Este PRD define una plataforma SaaS de Asistente Ejecutivo de IA que cubre esta necesidad utilizando tecnología RAG (Retrieval Augmented Generation). La plataforma ingiere documentos de la empresa, los procesa en embeddings y genera recomendaciones estratégicas fundamentadas en el contexto real de la compañía, incluyendo citas verificables. La arquitectura híbrida de microservicios (motor de IA en Python + API NestJS + frontend Next.js) está diseñada para entregar un MVP rápidamente, manteniendo una vía clara hacia capacidades futuras de orquestación multi-agente.

### Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2025-10-02 | 1.0 | Initial PRD creation from project brief | John (PM Agent) |

---

## Requirements

### Functional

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

### Non Functional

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

## Límites de Uso y Planes de Suscripción

### Modelo de Limitación MVP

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

### Tracking y Enforcement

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

### Visualización de Uso en UI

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

## Objetivos de Diseño de la Interfaz de Usuario

### Visión General de la Experiencia de Usuario (UX)

La interfaz debe sentirse como una conversación con un asesor estratégico de confianza que ha estudiado a fondo el contexto interno de la empresa. La experiencia enfatiza la transparencia y la confianza: cada recomendación de IA está respaldada por citas visibles a documentos reales. El diseño equilibra sofisticación profesional (adecuada para ejecutivos) con simplicidad (accesible para propietarios de pymes no técnicos). La interfaz de chat aprovecha AI SDK Elements para patrones de interacción optimizados, con respuestas en streaming que transmiten una sensación de pensamiento en tiempo real y referencias documentales mostradas de forma destacada para generar confianza en las recomendaciones.

### Paradigmas Clave de Interacción

- **Flujo centrado en documentos:** Los usuarios comienzan subiendo documentos de la empresa antes de iniciar conversaciones estratégicas, estableciendo el contexto desde el principio.
- **Confianza basada en citas:** Cada respuesta de IA muestra de forma destacada las citas a los documentos fuente, con funcionalidad de clic para ver, haciendo transparente el razonamiento.
- **Formato estructurado de respuesta:** Las respuestas siguen un patrón consistente (Opciones → Recomendación → Plan de Acción) en lugar de texto libre, facilitando la lectura de los insights estratégicos.
- **Inteligencia en streaming:** Las respuestas de IA se transmiten token por token usando el streaming de AI SDK, generando engagement y mostrando que la IA está "pensando".
- **Flexibilidad de idioma:** Cambio de idioma fluido entre español e inglés sin recargar la página, respetando la preferencia del usuario durante toda la sesión.

### Pantallas y Vistas Principales

- **Página de inicio:** Propuesta de valor, video demo, contenido bilingüe, CTA claro para registro.
- **Registro/Inicio de sesión:** Autenticación por email/contraseña con asignación de empresa/tenant.
- **Panel de carga de documentos:** Subida de archivos con drag-and-drop, estado de procesamiento en tiempo real, lista de documentos subidos con metadatos.
- **Interfaz de chat estratégico:** Vista principal de conversación con chat potenciado por AI SDK Elements, respuestas en streaming, visualización de citas y historial de mensajes.
- **Visor de documentos/Panel de citas:** Ventana emergente o barra lateral que muestra las secciones referenciadas de los documentos al hacer clic en una cita.
- **Perfil de usuario/Ajustes:** Gestión básica de perfil, selector de idioma, visualización del estado de suscripción.

### Accesibilidad: WCAG AA

El MVP apunta a cumplir con WCAG 2.1 Nivel AA para garantizar accesibilidad a ejecutivos de pymes con diversas necesidades. Áreas clave: navegación por teclado en el chat, contraste de color suficiente en citas/enlaces, soporte para lectores de pantalla en respuestas en streaming e indicadores de foco claros en toda la interfaz.

### Branding

El diseño debe transmitir confianza, profesionalismo e inteligencia, adecuado para ejecutivos de negocios. Utilizar componentes shadcn/ui como base para lograr una estética moderna y pulida sin trabajo de diseño personalizado. La paleta de colores debe ser profesional (azules/grises que sugieren fiabilidad e inteligencia) con colores de acento para citas y CTAs. La tipografía debe ser limpia y legible (fuentes del sistema o fuentes web profesionales). Sensación general: "panel ejecutivo" combinado con "IA conversacional": sofisticado pero accesible.

### Dispositivos y Plataformas Objetivo: Web Responsive

El MVP prioriza navegadores web de escritorio y tablet (diseño responsivo), con un layout amigable para móviles. El caso de uso principal son ejecutivos trabajando desde ordenadores de oficina o tablets. La optimización móvil es secundaria, pero la interfaz debe seguir siendo funcional en dispositivos móviles para acceso rápido. No se incluyen apps móviles nativas en el alcance del MVP.

---

## Supuestos Técnicos

### Estructura del Repositorio: Monorepo

El proyecto utiliza una estructura monorepo con paquetes separados para el frontend web (`/apps/web`), backend API (`/apps/api`), worker de IA en Python (`/apps/ai-worker`) y tipos/utilidades compartidas (`/packages/shared`). Esto permite compartir código, versionado unificado y despliegue coordinado, manteniendo límites claros entre servicios.

**Racional:** El monorepo se ajusta al plazo de 5-6 semanas del MVP al reducir la sobrecarga de gestionar múltiples repositorios, permite compartir tipos TypeScript entre Next.js y NestJS, y simplifica el contexto de Claude Code al trabajar entre servicios. La estructura facilita la futura extracción de servicios si es necesario, manteniendo la configuración inicial sencilla.

### Arquitectura de Servicios

**Arquitectura Híbrida de Microservicios:**

- **API Gateway NestJS:** Gestiona peticiones HTTP, autenticación, gestión de sesiones, operaciones CRUD de usuarios y suscripciones.
- **Worker de IA en Python:** Microservicio dedicado al procesamiento de documentos (fragmentación, embeddings) y ejecución de consultas RAG (recuperación + generación LLM).
- **Comunicación:** APIs REST entre NestJS y Python (MVP), con camino futuro hacia cola de mensajes (RabbitMQ/BullMQ) para procesamiento asíncrono.

**Racional:** La arquitectura híbrida aprovecha las fortalezas de cada stack—el ecosistema de IA/ML de Python (LangChain, embeddings) y la robustez web de TypeScript (NestJS). Separar la carga de IA en un servicio dedicado permite escalar de forma independiente y no bloquea el gateway API durante el procesamiento intensivo de documentos. La arquitectura está diseñada pensando en la futura orquestación multi-agente (LangGraph en Fase 2).

### Requisitos de Testing

**Estrategia de Testing para el MVP:**

- **Tests Unitarios:** Obligatorios para lógica de negocio crítica—filtros de aislamiento por tenant, flujos de autenticación, pipeline de procesamiento de documentos.
- **Tests de Integración:** Obligatorios para interacciones entre servicios—contratos API NestJS ↔ Python, pipeline RAG de extremo a extremo (subida → embedding → recuperación → respuesta).
- **Testing Manual:** Esencial para validar la UX—interfaz de chat, visualización de citas, comportamiento multilingüe, enforcement de suscripciones.
- **Herramientas de Test:** Jest para TypeScript (NestJS, Next.js), pytest para Python, scripts manuales para calidad RAG.

**Racional:** El plazo de 5-6 semanas permite un enfoque equilibrado entre velocidad y calidad. Los tests automatizados cubren rutas críticas (seguridad, aislamiento de datos, flujo RAG), mientras que el testing manual valida la UX y la calidad de IA donde automatizar es costoso. El testing E2E de navegador (Playwright/Cypress) se pospone a Fase 2—QA manual es más rápido para iterar el MVP.

### Supuestos Técnicos y Peticiones Adicionales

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

## Epic List

### Epic 1: Infraestructura Base y Autenticación (9 stories)

**Objetivo:** Establecer la configuración inicial del proyecto, la estructura del repositorio, el sistema de autenticación y la gestión básica de usuarios para habilitar acceso seguro multi-tenant para todas las funcionalidades posteriores. Incluye configuración de environment variables/secrets y testing exhaustivo de aislamiento de tenants.

### Epic 2: Pipeline de Subida y Procesamiento de Documentos (9 stories)

**Objetivo:** Permitir a los usuarios subir documentos empresariales (PDF, XLSX, DOCX), procesarlos en embeddings mediante el worker de IA en Python y almacenarlos de forma segura en PostgreSQL con pgvector, manteniendo un aislamiento estricto por tenant. Incluye capacidad de eliminación de documentos para gestionar límites de uso.

**Simplificación del MVP:** Todos los documentos subidos se incluyen automáticamente en el scope de recuperación RAG. Las funcionalidades de organización de documentos (tags, categorías, colecciones, recuperación selectiva) se posponen a la Fase 2 Post-MVP. El schema incluye campo `metadata: JSONB` para facilitar estas mejoras futuras sin migraciones complejas.

### Epic 3: Interfaz de Chat Estratégico Potenciada por RAG (10 stories)

**Objetivo:** Entregar la experiencia central de chat estratégico donde los usuarios formulan preguntas de negocio y reciben respuestas estructuradas de IA (Opciones + Recomendación + Plan de Acción) fundamentadas en sus documentos subidos y con citas verificables. Incluye gestión de múltiples sesiones de chat (tipo ChatGPT) y manejo robusto de errores/fallbacks.

### Epic 4: Soporte Multilenguaje y Landing Page (9 stories)

**Objetivo:** Implementar soporte de idioma español/inglés en toda la aplicación y crear una landing page profesional que comunique la propuesta de valor y fomente el registro de usuarios. Incluye formulario de contacto para solicitudes de upgrade y soporte.

### Epic 5: Gestión de Suscripciones y Control de Acceso (12 stories)

**Objetivo:** Implementar un sistema manual de gestión de suscripciones con controles de administrador para activar/desactivar cuentas de usuario, aplicar restricciones de acceso al chat según el estado de la suscripción, y establecer límites de uso (documentos y mensajes) con tracking automático y enforcement por plan (Trial: 15 docs/50 msgs, Premium: 100 docs/1000 msgs/mes).

---

## Epic 1: Foundation & Authentication Infrastructure

**Goal:** Establish the foundational monorepo structure with Next.js frontend, NestJS API backend, and Python AI worker. Implement secure authentication (email/password with JWT), user registration/login flows, and basic user profile management with multi-tenant isolation (`tenant_id` assignment). This epic delivers a deployable skeleton app with a working health-check endpoint and authentication system, setting the stage for all subsequent features.

### Story 1.1: Initialize Monorepo Structure with Next.js, NestJS, and Python Services

As a developer,
I want to set up the monorepo project structure with all required services and configurations,
so that the team has a solid foundation to build features upon.

#### Acceptance Criteria

1. Monorepo is initialized with `/apps/web` (Next.js 15+), `/apps/api` (NestJS), `/apps/ai-worker` (Python), and `/packages/shared` structure
2. Next.js app is created using `npx create-next-app@latest` with App Router, TypeScript, Tailwind CSS
3. NestJS app is created using `nest new api` with TypeScript configuration
4. Python environment is set up with virtual env, LangChain, SQLAlchemy, and required dependencies
5. Git repository is initialized with `.gitignore` configured for Node.js, Python, and environment files
6. README.md documents the repo structure, setup instructions, and how to run each service locally
7. Docker Compose configuration exists for local development (PostgreSQL + pgvector container)
8. Each service has a basic health-check endpoint (`/health` or `/api/health`) that returns 200 OK

### Story 1.2: Configure PostgreSQL with pgvector and Database Schemas

As a developer,
I want to set up PostgreSQL with pgvector extension and define core database schemas,
so that we can store user data, documents, and embeddings with tenant isolation.

#### Acceptance Criteria

1. PostgreSQL 15+ is running locally via Docker Compose with pgvector extension installed
2. Prisma schema is defined for NestJS with models: User (id, email, password_hash, name, tenant_id, created_at), Tenant (id, company_name, created_at), Session (id, user_id, token, expires_at)
3. SQLAlchemy models are defined for Python with: Document (id, tenant_id, filename, file_type, upload_date, processing_status, metadata jsonb), DocumentChunk (id, document_id, tenant_id, content, embedding vector(3072), metadata)
4. Database migration is successfully applied using `prisma migrate dev`
5. All tables include `tenant_id` foreign key constraint for multi-tenant isolation
6. Vector index is created on DocumentChunk.embedding column for efficient similarity search
7. Database connection is verified from both NestJS (via Prisma) and Python (via SQLAlchemy)

### Story 1.3: Implement User Registration with Email/Password and Tenant Assignment

As a SME executive,
I want to register for an account with my email and password,
so that I can create a secure account to access the platform.

#### Acceptance Criteria

1. POST `/api/auth/register` endpoint accepts email, password, name, company_name in request body
2. Email validation ensures proper format and uniqueness (returns 400 if email already exists)
3. Password is hashed using bcrypt (salt rounds: 10) before storage
4. New Tenant record is created with company_name, new User record is created with tenant_id reference
5. Response returns sanitized user object (excludes password_hash) and JWT token with 7-day expiration
6. JWT payload includes user_id, tenant_id, email for downstream authorization
7. Error handling returns appropriate status codes: 400 for validation errors, 500 for server errors
8. Registration flow is manually tested: user can register and receive valid JWT token

### Story 1.4: Implement User Login with JWT Token Generation

As a registered user,
I want to log in with my email and password,
so that I can access my account and the platform features.

#### Acceptance Criteria

1. POST `/api/auth/login` endpoint accepts email and password in request body
2. User is retrieved from database by email, password is verified using bcrypt comparison
3. Login fails with 401 Unauthorized if email not found or password incorrect
4. On successful login, JWT token is generated with same payload structure as registration (user_id, tenant_id, email)
5. Response returns user object (without password_hash) and JWT token
6. JWT token is signed with environment variable `JWT_SECRET` and expires in 7 days
7. Session record is created in database with user_id, token hash, and expiration timestamp
8. Login flow is manually tested: existing user can log in and receive valid token

### Story 1.5: Implement JWT Authentication Middleware and Protected Routes

As a developer,
I want to secure API routes with JWT authentication middleware,
so that only authenticated users can access protected resources.

#### Acceptance Criteria

1. NestJS authentication guard is implemented using Passport.js JWT strategy
2. Guard validates JWT token from Authorization header (Bearer token format)
3. Guard decodes JWT and attaches user object (user_id, tenant_id, email) to request context
4. Protected routes return 401 Unauthorized if token is missing, invalid, or expired
5. Test endpoint GET `/api/user/profile` is protected and returns current user data when authenticated
6. Middleware verifies token signature and expiration using `JWT_SECRET`
7. Manual testing confirms: requests without token receive 401, requests with valid token receive 200 and user data
8. Unit tests verify authentication guard behavior with valid/invalid/expired tokens

### Story 1.6: Build Basic Next.js Frontend with Login/Registration Forms

As a user,
I want to access login and registration forms in the web interface,
so that I can authenticate and access the platform.

#### Acceptance Criteria

1. Next.js page `/login` renders login form with email and password inputs using shadcn/ui components
2. Next.js page `/register` renders registration form with email, password, name, company_name inputs
3. Login form submission calls POST `/api/auth/login`, stores JWT token in localStorage or httpOnly cookie
4. Registration form submission calls POST `/api/auth/register`, stores JWT token on success
5. Client-side validation displays errors for invalid email format, empty required fields
6. Successful authentication redirects user to `/dashboard` placeholder page
7. Authentication errors (401, 400) display user-friendly error messages in the form
8. Forms are styled with shadcn/ui (Button, Input, Form components) matching professional aesthetic
9. Manual testing: user can successfully register → login → reach authenticated dashboard page

### Story 1.7: Implement User Profile Management and Display

As an authenticated user,
I want to view and update my basic profile information,
so that I can keep my account details current.

#### Acceptance Criteria

1. GET `/api/user/profile` endpoint returns current user's profile (id, email, name, tenant_id, company_name from joined Tenant table)
2. PUT `/api/user/profile` endpoint accepts name updates (email and tenant_id are immutable)
3. Profile update validates input and returns 400 for invalid data
4. Next.js `/profile` page displays user profile data fetched from API
5. Profile page includes editable form for name field with Save button
6. Profile displays read-only fields: email, company name, account creation date
7. JWT token from localStorage/cookie is included in API request headers
8. Successful profile update shows success message, failed update shows error
9. Manual testing: authenticated user can view profile, update name, see changes reflected

### Story 1.8: Configure Environment Variables and Secrets Management

As a developer,
I want to properly configure environment variables and secrets across all services,
so that sensitive data is secure and deployment configuration is manageable.

#### Acceptance Criteria

1. `.env.example` files exist in each service directory (`/apps/web`, `/apps/api`, `/apps/ai-worker`) with all required variables documented
2. Actual `.env` files are git-ignored and never committed to repository
3. Environment variables include: `DATABASE_URL`, `JWT_SECRET`, `OPENAI_API_KEY`, `AI_WORKER_URL`, `NEXT_PUBLIC_API_URL`
4. JWT_SECRET is generated as cryptographically secure random string (minimum 32 characters)
5. Documentation explains how to set up environment variables for local development
6. NestJS uses `@nestjs/config` package to load and validate environment variables at startup
7. Next.js uses `NEXT_PUBLIC_` prefix for client-side environment variables
8. Python service loads variables from `.env` using `python-dotenv` or similar
9. Missing required environment variables cause application startup to fail with clear error message listing missing vars
10. Production deployment guide documents environment variable setup (without exposing actual values)
11. README includes security warning: "Never commit .env files or API keys to version control"
12. Manual test: run each service without .env file → verify fails with helpful error; add .env → verify starts successfully

### Story 1.9: Implement Tenant Isolation Security Testing

As a security-conscious developer,
I want comprehensive tests to verify tenant data isolation,
so that we ensure no data leaks between different companies.

#### Acceptance Criteria

1. Test suite includes dedicated "Tenant Isolation" test file with security-focused tests
2. Test: Create 2 tenants (A, B), upload documents to A, verify B cannot access A's documents via API
3. Test: Create users in tenant A and B, verify user A cannot access tenant B's chat sessions
4. Test: Attempt to access another tenant's data by manipulating JWT tenant_id → verify fails with 403
5. Test: Verify all database queries include tenant_id filter (check ORM query logs)
6. Test: Upload document with tenant A JWT, attempt DELETE with tenant B JWT → verify 403 Forbidden
7. Test: Create chat session with tenant A, attempt to send message with tenant B JWT → verify 403
8. Test: Semantic search queries from tenant A only return chunks from tenant A's documents
9. Test: Admin endpoints cannot be accessed without admin authorization (regular user JWT fails)
10. All isolation tests run as part of CI/CD pipeline (fail build if security breach detected)
11. Integration test: Full multi-tenant flow - 2 tenants register → upload docs → chat → verify complete isolation
12. Security test report generated documenting all isolation scenarios tested and results

---

## Epic 2: Document Upload & Processing Pipeline

**Goal:** Enable users to upload business documents (PDF, XLSX, DOCX) through a web interface, process them using the Python AI worker (text extraction, chunking, embedding generation with OpenAI text-embedding-3-large), and store embeddings in PostgreSQL with pgvector. Display upload progress and processing status in real-time. All documents are strictly isolated by tenant_id to ensure multi-tenant security.

### Story 2.1: Build Document Upload UI with File Selection and Validation

As a user,
I want to select and upload business documents from my computer,
so that the AI can analyze them for strategic recommendations.

#### Acceptance Criteria

1. Next.js `/documents` page displays document upload interface with drag-and-drop zone (using shadcn/ui components)
2. File input accepts PDF, XLSX, DOCX file types only (enforced in file picker and validation)
3. Client-side validation rejects files larger than 10MB, displays error message
4. Client-side validation rejects unsupported file types, displays error message
5. Selected files display in a list with filename, size, and type before upload
6. Upload button is disabled until at least one valid file is selected
7. Multiple files can be selected and uploaded in a single batch
8. UI displays professional styling consistent with shadcn/ui design system

### Story 2.2: Implement File Upload API Endpoint with Tenant Isolation

As a backend system,
I want to receive uploaded documents via API and store them with tenant isolation,
so that each company's documents are securely separated.

#### Acceptance Criteria

1. POST `/api/documents/upload` endpoint accepts multipart/form-data file uploads
2. Endpoint is protected by JWT authentication middleware (requires valid token)
3. File type validation confirms uploaded file is PDF, XLSX, or DOCX (checks MIME type and file extension)
4. File size validation rejects files over 10MB with 400 Bad Request
5. Files are stored in local filesystem at `/uploads/{tenant_id}/{filename}` with unique naming (UUID prefix)
6. Document metadata record is created in database with tenant_id from JWT, filename, file_type, upload_date, processing_status='pending'
7. API response returns document ID, filename, upload status, and timestamp
8. Error responses return appropriate codes: 400 for validation, 401 for auth, 500 for storage errors
9. Manual testing: authenticated user can upload valid PDF, XLSX, DOCX files successfully

### Story 2.3: Display Document Upload Progress and Status

As a user,
I want to see real-time upload progress and processing status,
so that I know when my documents are ready for use.

#### Acceptance Criteria

1. Upload progress bar displays percentage completion during file upload using browser upload progress events
2. After upload completes, UI displays processing status: 'pending', 'processing', 'completed', 'failed'
3. Document list on `/documents` page polls GET `/api/documents` endpoint every 3 seconds to refresh status
4. Each document in list displays: filename, upload date, processing status badge (colored by status)
5. Status badge uses shadcn/ui Badge component with distinct colors: gray (pending), blue (processing), green (completed), red (failed)
6. If processing fails, error message is displayed with document in list
7. Upload button is re-enabled after upload completes (success or failure)
8. Manual testing: user uploads document, sees progress bar, sees status update from pending → processing → completed

### Story 2.4: Build Python Service for PDF Text Extraction and Chunking

As a Python AI worker,
I want to extract text from uploaded PDFs and split them into chunks,
so that documents can be processed for semantic search.

#### Acceptance Criteria

1. Python service has endpoint POST `/ai/process-document` that accepts document_id, tenant_id, file_path
2. Service uses LangChain's PyPDFLoader to extract text from PDF files
3. Extracted text is split into chunks using RecursiveCharacterTextSplitter with chunk_size=1000, chunk_overlap=200
4. Each chunk is stored in DocumentChunk table with: document_id, tenant_id, content (text), chunk_index, metadata (page number if available)
5. Processing updates Document.processing_status to 'processing' at start, 'completed' on success, 'failed' on error
6. Errors during extraction or chunking are logged and return 500 with error details
7. Service verifies tenant_id matches Document.tenant_id before processing (security check)
8. Unit test: PDF file is successfully chunked into expected number of chunks with correct content

### Story 2.5: Implement DOCX and XLSX Text Extraction

As a Python AI worker,
I want to extract text from DOCX and XLSX files,
so that all supported document types can be processed.

#### Acceptance Criteria

1. Python service uses LangChain's Docx2txtLoader for DOCX text extraction
2. Python service uses LangChain's UnstructuredExcelLoader or pandas for XLSX text extraction (extracting cell values as text)
3. DOCX and XLSX documents are chunked using the same RecursiveCharacterTextSplitter parameters as PDFs (1000/200)
4. Extracted chunks from DOCX/XLSX are stored in DocumentChunk table with proper tenant_id isolation
5. Processing handles errors gracefully for corrupted or password-protected files (status='failed', error logged)
6. Metadata includes file type (DOCX/XLSX) and sheet name for XLSX files
7. Unit test: DOCX file extracts text correctly, XLSX file extracts cell content correctly
8. Manual test: user uploads DOCX and XLSX, both process to 'completed' status

### Story 2.6: Generate Embeddings for Document Chunks Using OpenAI

As a Python AI worker,
I want to generate vector embeddings for each document chunk,
so that semantic search can retrieve relevant content.

#### Acceptance Criteria

1. Python service calls OpenAI Embeddings API with model `text-embedding-3-large` for each chunk
2. Embedding vectors (3072 dimensions) are stored in DocumentChunk.embedding column (pgvector type)
3. Embeddings are generated in batches to optimize API usage (batch size: 10-20 chunks)
4. OpenAI API key is loaded from environment variable `OPENAI_API_KEY`
5. API errors (rate limits, authentication failures) are caught and logged, processing status set to 'failed'
6. Successful embedding generation updates Document.processing_status to 'completed'
7. Database query verifies embeddings are correctly stored as vector(3072) type
8. Integration test: end-to-end document upload → text extraction → chunking → embedding generation completes successfully

### Story 2.7: Integrate NestJS API with Python AI Worker for Document Processing

As the NestJS API,
I want to trigger Python AI worker to process uploaded documents,
so that embeddings are generated automatically after upload.

#### Acceptance Criteria

1. After file upload, NestJS sends HTTP POST request to Python service `/ai/process-document` with document_id, tenant_id, file_path
2. NestJS handles async processing—does not wait for Python service to complete (returns 202 Accepted to client immediately)
3. Python service URL is configured via environment variable `AI_WORKER_URL`
4. NestJS logs success/failure of Python service request initiation
5. If Python service is unreachable, document status remains 'pending' and error is logged (does not block upload response)
6. GET `/api/documents` endpoint returns updated processing status from database (populated by Python worker)
7. Integration test: upload document via NestJS → Python worker receives request → embeddings generated → status updates to 'completed'
8. Manual test: upload document, verify status progresses through pending → processing → completed within 2 minutes

### Story 2.8: Display Uploaded Documents List with Processing Status

As a user,
I want to see all my uploaded documents with their processing status,
so that I know which documents are ready for AI queries.

#### Acceptance Criteria

1. `/documents` page displays table/list of all documents for authenticated user's tenant
2. GET `/api/documents` endpoint returns documents filtered by tenant_id from JWT (strict isolation)
3. Each document row shows: filename, file type icon (PDF/DOCX/XLSX), upload date, processing status badge
4. Documents are sorted by upload date (most recent first)
5. Processing status updates automatically via polling (every 3 seconds) without page reload
6. Completed documents display checkmark icon, failed documents display error icon with tooltip
7. Empty state shows helpful message: "No documents uploaded yet. Upload your first document to get started."
8. Manual test: user sees their uploaded documents, cannot see documents from other tenants, status updates in real-time

### Story 2.9: Implement Document Deletion with Usage Counter Decrement

As a user,
I want to delete documents I no longer need,
so that I can free up space in my document limit and manage my uploaded files.

#### Acceptance Criteria

1. Each document in `/documents` list has a "Delete" icon/button (trash icon using shadcn/ui)
2. Clicking delete shows confirmation modal: "Delete {filename}? This cannot be undone. All associated data will be removed."
3. DELETE `/api/documents/:documentId` endpoint verifies document belongs to authenticated user's tenant
4. Endpoint returns 403 Forbidden if document belongs to different tenant
5. Document deletion cascades: removes Document record, all associated DocumentChunk records, and physical file from storage
6. TenantUsage.documents_count is decremented by 1 after successful deletion (atomic transaction)
7. If user is at document limit (15 trial, 100 premium), deletion allows them to upload new documents
8. Deletion removes all embeddings and chunks from pgvector to free vector storage
9. API returns 200 OK with message: "Document deleted successfully"
10. Frontend removes document from list immediately after successful deletion (optimistic UI update)
11. Integration test: upload document → delete it → verify database records removed → verify usage counter decremented
12. Manual test: reach document limit → delete one document → verify can upload new document

---

## Epic 3: RAG-Powered Strategic Chat Interface

**Goal:** Deliver the core strategic chat experience using AI SDK Elements for optimized UI patterns. Users can create and manage multiple chat sessions (similar to ChatGPT conversations), ask business questions in a conversational interface, and the system retrieves relevant document chunks via semantic search. GPT-5 generates structured responses (Options + Recommendation + Action Plan) with verifiable citations. Responses stream in real-time, and chat history is persisted with tenant isolation across multiple conversations.

### Story 3.1: Build Chat Interface UI with AI SDK Elements

As a user,
I want to access a chat interface to ask strategic business questions,
so that I can get AI-powered recommendations based on my documents.

#### Acceptance Criteria

1. Next.js `/chat` page implements chat UI using AI SDK's `useChat` hook from `ai/react`
2. Chat interface uses shadcn/ui components for layout (Card, ScrollArea for messages, Input for text entry)
3. AI SDK Elements `Message` component is used for rendering chat messages with proper formatting
4. Message list displays user messages and AI responses in conversation format (user right-aligned, AI left-aligned)
5. Text input field at bottom with Send button (disabled when no text entered)
6. Chat container auto-scrolls to latest message when new message arrives
7. Loading indicator displays while waiting for AI response
8. Empty state shows: "Ask a strategic question about your business" when no messages exist
9. UI is responsive and matches professional shadcn/ui design aesthetic

### Story 3.2: Implement Chat Message Persistence with Tenant Isolation

As the backend system,
I want to persist chat messages in the database with tenant isolation,
so that conversation history is saved and secure.

#### Acceptance Criteria

1. Database schema includes ChatSession (id, tenant_id, user_id, title, created_at, updated_at) and ChatMessage (id, session_id, role, content, created_at, citations jsonb)
2. POST `/api/chat/sessions` endpoint creates new chat session for authenticated user with tenant_id and auto-generated title "New Conversation"
3. POST `/api/chat/messages` endpoint accepts session_id, role ('user' or 'assistant'), content, optional citations array
4. Message creation validates session belongs to authenticated user's tenant (tenant_id match)
5. GET `/api/chat/sessions/:id/messages` returns all messages for session, filtered by tenant_id for security
6. Messages are ordered by created_at ascending (chronological conversation order)
7. Citations are stored as JSONB array: [{document_id, document_name, chunk_content, relevance_score}]
8. API returns 403 Forbidden if user attempts to access another tenant's chat session
9. Integration test: create session → add user message → add assistant message → retrieve messages successfully

### Story 3.3: Build Multiple Chat Sessions Management (ChatGPT-style)

As a user,
I want to create, view, and manage multiple chat conversations,
so that I can organize different strategic discussions separately (similar to ChatGPT).

#### Acceptance Criteria

1. Chat UI includes sidebar with list of all user's chat sessions (similar to ChatGPT left panel)
2. GET `/api/chat/sessions` endpoint returns all sessions for authenticated user's tenant, ordered by updated_at desc (most recent first)
3. Each session in list displays: title (auto-generated or custom), last message preview (truncated to 50 chars), updated timestamp
4. "New Chat" button creates new session via POST `/api/chat/sessions` and navigates to it
5. Clicking session in list loads that conversation (GET `/api/chat/sessions/:id/messages`)
6. Active session is visually highlighted in sidebar
7. Each session has "Delete" icon/button that calls DELETE `/api/chat/sessions/:id` (with confirmation modal)
8. Each session has "Rename" option that calls PATCH `/api/chat/sessions/:id` with new title
9. Auto-generated title updates to first user message (first 50 chars) when first message is sent
10. Empty state when no sessions: "Start a new conversation" with prominent New Chat button
11. Session list is responsive: collapses to hamburger menu on mobile, full sidebar on desktop
12. Manual test: create 3 sessions, rename one, delete one, switch between them → all data persists correctly

### Story 3.4: Implement Semantic Search for Document Retrieval

As the Python AI worker,
I want to perform semantic search on document embeddings,
so that relevant chunks are retrieved for user queries.

#### Acceptance Criteria

1. Python service endpoint POST `/ai/retrieve` accepts query_text, tenant_id, top_k (default 5)
2. Service generates query embedding using OpenAI text-embedding-3-large model
3. pgvector cosine similarity search finds top_k most similar chunks filtered by tenant_id
4. SQL query uses `<=>` operator for cosine distance with ORDER BY distance ASC LIMIT top_k
5. Response returns array of chunks: [{chunk_id, document_id, document_name, content, similarity_score}]
6. Retrieval precision is tested: for known query, relevant chunks appear in top 5 results >70% of test cases
7. Empty results return empty array (not error) if no documents exist for tenant
8. Integration test: upload document with known content → query for that content → verify chunk is retrieved in top results

### Story 3.5: Build Prompt Template for Structured Strategic Responses

As the Python AI worker,
I want to use a prompt template that generates structured strategic responses,
so that AI outputs follow consistent format with options, recommendation, and action plan.

#### Acceptance Criteria

1. Prompt template instructs LLM to respond in structured format with three sections: "Options", "Recommendation", "Action Plan"
2. Template includes retrieved document context (top 5 chunks) as part of system message
3. Template emphasizes grounding responses in provided document context with citations
4. Template specifies response language matches user's selected language (Spanish or English)
5. Template includes example output format to guide LLM structure
6. Prompt is stored in Python codebase as reusable template with variable placeholders: {context}, {query}, {language}
7. Unit test: template renders correctly with sample context, query, and language inputs
8. Manual validation: test prompt with GPT-5 generates responses in expected three-section structure

### Story 3.6: Implement LLM Response Generation with Citations

As the Python AI worker,
I want to generate strategic AI responses using GPT-5 with citations to source documents,
so that recommendations are grounded and verifiable.

#### Acceptance Criteria

1. Python service endpoint POST `/ai/generate` accepts query_text, tenant_id, language, session_id
2. Service retrieves top 5 relevant chunks using semantic search (calls internal retrieve function)
3. Service constructs prompt using template with retrieved context and user query
4. Service calls OpenAI Chat Completions API with model `gpt-5`, temperature 0.7
5. LLM response is parsed to extract structured sections: Options, Recommendation, Action Plan
6. Citations array is constructed from retrieved chunks: [{document_id, document_name, chunk_content}]
7. Response returns: {response_text, citations, session_id}
8. Response and citations are saved to database via ChatMessage record
9. Integration test: send query → retrieve chunks → generate response → verify response structure and citations present

### Story 3.7: Implement Streaming Responses with AI SDK

As a user,
I want to see AI responses stream in real-time as they're generated,
so that I get immediate feedback and engagement during chat.

#### Acceptance Criteria

1. NestJS endpoint POST `/api/chat/stream` uses AI SDK's `streamText` function for streaming LLM responses
2. Endpoint calls Python service to retrieve relevant chunks and construct prompt
3. Endpoint streams OpenAI GPT-5 response chunks to client using Server-Sent Events (SSE) or AI SDK's streaming protocol
4. Frontend `useChat` hook automatically handles streaming chunks and updates UI incrementally
5. AI SDK's `Message` component renders streaming text with proper markdown formatting
6. Citations are included in final streamed message metadata
7. Streaming completes with full message saved to database (content + citations)
8. Error during streaming displays error message in chat UI and stops stream
9. Manual test: send chat message → see response appear word-by-word in real-time → verify complete message saved with citations

### Story 3.8: Display Citations with Clickable Document References

As a user,
I want to see citations displayed with each AI response and click them to view source documents,
so that I can verify the reasoning behind recommendations.

#### Acceptance Criteria

1. AI SDK Elements or custom citation component displays citations below each assistant message
2. Each citation shows: document name, snippet of referenced chunk content (truncated to 100 chars)
3. Citations are clickable and open document viewer modal/panel showing full chunk context
4. Citation component uses shadcn/ui Card or Badge styling with distinct visual indicator (icon, color)
5. Citations are numbered [1], [2], [3] corresponding to references in response text (if LLM includes numbers)
6. Document viewer modal displays full chunk content with highlighting of relevant section
7. Multiple citations are displayed as a list below the message, not inline (for clarity)
8. Manual test: AI response includes citations → citations display correctly → clicking citation opens document viewer with correct content

### Story 3.9: Integrate Frontend Chat with Backend Streaming API

As the system,
I want the frontend chat to communicate with backend streaming API seamlessly,
so that users have a smooth conversational experience.

#### Acceptance Criteria

1. Frontend `useChat` hook is configured with API endpoint `/api/chat/stream`
2. User message submission triggers POST request with message text, session_id, language preference
3. JWT token is included in request headers for authentication
4. Backend validates tenant_id and session_id match before processing
5. Streaming response is received and displayed incrementally in chat UI
6. After response completes, both user message and assistant response are persisted in database
7. Chat history is loaded from GET `/api/chat/sessions/:id/messages` on page load
8. Error handling displays user-friendly message if API fails or streaming is interrupted
9. Integration test: full flow from user input → API call → streaming response → message persistence → UI update
10. Manual test: user sends message, sees streaming response, refreshes page, sees conversation history intact

### Story 3.10: Implement Error Handling and Fallback Mechanisms

As the system,
I want to handle errors gracefully when external services fail,
so that users receive clear feedback and the application remains stable.

#### Acceptance Criteria

1. OpenAI API errors (rate limits, timeouts, authentication failures) are caught and logged with error details
2. When OpenAI fails, user receives error message: "AI service temporarily unavailable. Please try again in a moment."
3. Python AI worker connection failures trigger retry logic (3 attempts with exponential backoff: 1s, 2s, 4s)
4. If Python worker is unreachable after retries, NestJS returns 503 Service Unavailable with message: "Document processing service unavailable"
5. Streaming interruptions (network errors, connection drops) display: "Connection lost. Please refresh and try again."
6. Document processing failures (corrupted files, unsupported formats) set status='failed' with error message stored in database
7. Failed document uploads show user-friendly error: "File processing failed: {reason}. Please try a different file."
8. All external API calls have timeout configured (OpenAI: 30s, Python worker: 60s for processing, 15s for queries)
9. Error responses include correlation ID for debugging: {error: "...", correlation_id: "uuid"}
10. Frontend displays errors in toast notifications or modals (using shadcn/ui Alert/Toast components)
11. Critical errors are sent to Sentry for monitoring (if configured)
12. Integration test: simulate OpenAI API failure → verify retry logic → verify user sees error message
13. Manual test: disconnect Python worker → attempt chat → verify graceful error message displayed

---

## Epic 4: Multi-language Support & Landing Page

**Goal:** Implement Spanish and English language support across the entire application using Next.js i18n, allowing users to switch languages seamlessly. Create a professional, bilingual landing page that communicates the value proposition, includes demo content, and drives user registration.

### Story 4.1: Configure Next.js Internationalization (i18n) for Spanish and English

As a developer,
I want to set up i18n infrastructure in Next.js,
so that the application supports Spanish and English languages.

#### Acceptance Criteria

1. next-intl or next-i18next package is installed and configured in Next.js app
2. Locale configuration defines 'es' (Spanish) and 'en' (English) as supported languages
3. Default locale is set to 'es' (Spanish as primary market)
4. Translation files are organized: `/locales/es.json` and `/locales/en.json`
5. App Router middleware is configured to detect and set locale from URL path or user preference
6. Locale switching updates URL path (e.g., `/es/chat` and `/en/chat`) or uses cookie/localStorage
7. Configuration is documented in README with instructions for adding new translations
8. Test pages confirm i18n is working: text changes when switching between `/es/` and `/en/` routes

### Story 4.2: Translate Core UI Components and Pages

As a user,
I want to see the interface in my preferred language (Spanish or English),
so that I can use the application comfortably.

#### Acceptance Criteria

1. All UI text in authentication pages (login, register) is translatable via i18n keys
2. Document upload page (`/documents`) labels, buttons, and messages are translated
3. Chat interface (`/chat`) input placeholders, buttons, and UI text are translated
4. Profile page (`/profile`) labels and form fields are translated
5. Navigation menu items are translated
6. Error messages and validation text are translated for both languages
7. Date formats are localized (Spanish: DD/MM/YYYY, English: MM/DD/YYYY or locale-specific)
8. Translation keys follow consistent naming convention: `page.section.element` (e.g., `chat.input.placeholder`)
9. Manual test: switch language using language selector → all UI text updates correctly

### Story 4.3: Implement Language Selector Component

As a user,
I want to switch between Spanish and English using a language selector,
so that I can use the app in my preferred language.

#### Acceptance Criteria

1. Language selector component is built using shadcn/ui Select or DropdownMenu
2. Selector displays current language with flag icon or language code (ES/EN)
3. Selector is placed in application header/navbar for easy access on all pages
4. Clicking selector shows dropdown with Spanish and English options
5. Selecting language updates locale in URL path, cookie, or localStorage
6. Page content updates to new language without full page reload (client-side transition)
7. Language preference persists across sessions (stored in cookie or localStorage)
8. Language selector is accessible via keyboard navigation
9. Manual test: select language → UI updates → refresh page → language preference persists

### Story 4.4: Configure LLM to Respond in User's Selected Language

As a user,
I want the AI to respond in my selected language (Spanish or English),
so that recommendations are in a language I understand.

#### Acceptance Criteria

1. Language preference is stored in user session or passed with each chat API request
2. POST `/api/chat/stream` endpoint accepts `language` parameter ('es' or 'en')
3. Python AI worker receives language parameter and includes it in LLM prompt template
4. Prompt template instructs GPT-5 to respond in specified language: "Respond in Spanish" or "Respond in English"
5. LLM responses are validated to be in requested language (manual testing)
6. If language not specified, defaults to Spanish (primary market)
7. Citations remain in original document language (not translated), but AI commentary is in user's language
8. Integration test: send query with language='es' → response is in Spanish; send with language='en' → response is in English

### Story 4.5: Build Professional Landing Page with Value Proposition

As a potential user,
I want to visit a landing page that clearly explains the product value,
so that I understand what the platform offers and can decide to sign up.

#### Acceptance Criteria

1. Landing page route `/` (or `/es` and `/en`) displays professional hero section with headline and subheadline
2. Hero section includes clear value proposition: "AI Executive Assistant for SMEs - Strategic recommendations grounded in your business documents"
3. Call-to-action (CTA) button prominently displayed: "Start Free Trial" or "Get Started" linking to `/register`
4. Page uses shadcn/ui components for consistent, polished design (Button, Card, Typography)
5. Hero section includes visual element: demo screenshot, product illustration, or placeholder for demo video
6. Page is responsive: looks professional on desktop, tablet, and mobile
7. Landing page uses Tailwind CSS with professional color scheme (blues/grays suggesting trust and intelligence)
8. Manual test: landing page loads quickly, CTA button links to registration, design matches shadcn/ui quality

### Story 4.6: Add Features Section and Social Proof to Landing Page

As a potential user,
I want to see key features and benefits explained on the landing page,
so that I understand how the platform will help my business.

#### Acceptance Criteria

1. Features section displays 3-4 key product benefits with icons and descriptions
2. Features include: "Document Intelligence" (upload and analyze docs), "Strategic Recommendations" (structured AI responses), "Verifiable Citations" (grounded in your data), "Multi-language" (Spanish/English)
3. Each feature uses shadcn/ui Card component with icon, title, and 2-3 sentence description
4. Social proof section includes placeholder testimonials or "Trusted by Spanish SMEs" messaging (real testimonials post-pilot)
5. Features section is responsive with grid layout (2 columns desktop, 1 column mobile)
6. Content is translated for both Spanish and English landing pages
7. Visual hierarchy guides user eye flow: Hero → Features → Social Proof → CTA
8. Manual test: features are clearly presented, content is persuasive and easy to scan

### Story 4.7: Add Demo Video or Screenshots to Landing Page

As a potential user,
I want to see a demo video or screenshots of the platform,
so that I can visualize how it works before signing up.

#### Acceptance Criteria

1. Demo section includes embedded video player (YouTube/Vimeo embed) or carousel of product screenshots
2. If screenshots: minimum 3 screens showing document upload, chat interface, and citations display
3. Screenshots use actual product UI (or high-fidelity mocks) to accurately represent features
4. Video (if used) is 60-90 seconds explaining core workflow: upload docs → ask question → get recommendations with citations
5. Demo section is placed between hero and features sections for optimal engagement
6. Video/screenshots are optimized for web (lazy loading, compressed images)
7. Demo section includes caption: "See how [Product Name] helps SMEs make strategic decisions"
8. Manual test: demo content loads correctly, video plays (if used), screenshots are clear and representative

### Story 4.8: Implement Bilingual Landing Page Content

As a potential user,
I want the landing page content to be available in Spanish and English,
so that I can read it in my preferred language.

#### Acceptance Criteria

1. Landing page content (hero, features, CTA) is fully translated using i18n
2. `/es` route displays Spanish landing page, `/en` route displays English landing page
3. Default route `/` redirects to `/es` (Spanish default for target market)
4. Language selector in header allows switching between Spanish and English landing pages
5. Meta tags (title, description) are translated for SEO in both languages
6. Translation quality is reviewed: Spanish is natural and culturally appropriate for Spanish SME audience
7. All CTAs, buttons, and links are translated consistently
8. Manual test: visit `/es` → content is in Spanish; visit `/en` → content is in English; language selector works correctly

### Story 4.9: Build Contact/Support Form for Upgrade Requests

As a user,
I want to contact the team to request premium activation or get support,
so that I can upgrade my account or get help when needed.

#### Acceptance Criteria

1. `/contact` page displays contact form with fields: name (pre-filled if authenticated), email (pre-filled), subject dropdown, message textarea
2. Subject dropdown options include: "Upgrade to Premium", "Technical Support", "General Inquiry", "Trial Extension Request"
3. Form uses shadcn/ui components (Input, Select, Textarea, Button) with proper validation
4. POST `/api/contact` endpoint receives form data and sends email to support address (configured via `SUPPORT_EMAIL` env var)
5. Email sent using SendGrid or AWS SES with template including: user details, subject, message, tenant_id if authenticated
6. Email subject line: "[Asistente IA] {subject} - {user_email}"
7. Form submission shows success message: "Message sent! We'll respond within 24 hours." (translated in both languages)
8. Failed email sends show error: "Failed to send message. Please email us directly at: support@example.com"
9. Contact form is accessible from: trial expiry modal, limit reached modals, landing page footer, main navigation
10. Unauthenticated users can also use contact form (all fields required)
11. Rate limiting: max 3 contact form submissions per email per hour (prevent spam)
12. Manual test: submit contact form → verify email received → verify success message displayed

---

## Epic 5: Subscription Management & Access Control

**Goal:** Implement a manual subscription management system where administrators can activate or deactivate user accounts via API endpoints. Enforce subscription-based access control: users with inactive subscriptions cannot access the chat interface. Implement usage limits tracking and enforcement for documents (Trial: 15 max, Premium: 100 max) and messages (Trial: 50 total, Premium: 1000/month with auto-reset). Display usage dashboards with proactive warnings at 80% limits. This MVP approach avoids payment gateway integration complexity while enabling controlled pilot user onboarding, cost control, and revenue validation.

### Story 5.1: Add Subscription Status Field to User Model

As a developer,
I want to add subscription_status to the User model,
so that we can track and enforce subscription state per user.

#### Acceptance Criteria

1. Prisma schema User model includes `subscription_status` enum field with values: 'active', 'inactive', 'trial'
2. Database migration adds `subscription_status` column with default value 'inactive'
3. User registration sets `subscription_status` to 'trial' by default (7-day trial period assumption)
4. User model includes `subscription_expires_at` timestamp field for trial/subscription expiration tracking
5. GET `/api/user/profile` endpoint returns subscription_status and subscription_expires_at in response
6. Database query confirms new users have subscription_status='trial' after registration
7. Migration is reversible (down migration removes column cleanly)
8. Manual test: register new user → verify subscription_status='trial' in database and API response

### Story 5.2: Create Admin API Endpoints for Subscription Management

As an administrator,
I want API endpoints to manually activate or deactivate user subscriptions,
so that I can control access for pilot users and paying customers.

#### Acceptance Criteria

1. POST `/api/admin/users/:userId/activate` endpoint sets subscription_status='active' and subscription_expires_at=null (unlimited)
2. POST `/api/admin/users/:userId/deactivate` endpoint sets subscription_status='inactive'
3. POST `/api/admin/users/:userId/set-trial` endpoint sets subscription_status='trial' and subscription_expires_at to 7 days from now
4. Admin endpoints are protected by admin authorization middleware (checks user role or admin API key)
5. Endpoints return updated user object with new subscription_status
6. Endpoints return 404 if userId not found, 403 if requester is not admin
7. Admin actions are logged (user_id, action, timestamp, admin_id) for audit trail
8. Integration test: call activate endpoint → user subscription_status updates to 'active' in database
9. Manual test: use curl or Postman to activate/deactivate test user accounts successfully

### Story 5.3: Implement Subscription-Based Access Control for Chat

As the system,
I want to block chat access for users with inactive subscriptions,
so that only active/trial users can use the strategic chat feature.

#### Acceptance Criteria

1. POST `/api/chat/sessions` endpoint checks user's subscription_status before creating session
2. Endpoint returns 403 Forbidden with message "Subscription required" if status is 'inactive'
3. Endpoint allows access if status is 'active' or 'trial'
4. For 'trial' users, endpoint checks if subscription_expires_at is in the past → returns 403 if expired
5. POST `/api/chat/stream` endpoint performs same subscription check before processing messages
6. Subscription check is implemented as reusable middleware or guard (DRY principle)
7. Frontend chat page displays subscription error message if API returns 403 subscription error
8. Integration test: inactive user attempts to create chat session → receives 403 error
9. Manual test: deactivate user → attempt to use chat → access denied; activate user → chat works

### Story 5.4: Display Subscription Status and Upgrade Prompt in UI

As a user,
I want to see my subscription status in the app,
so that I understand my access level and when I need to upgrade.

#### Acceptance Criteria

1. User profile page (`/profile`) displays subscription status badge: 'Active', 'Trial', or 'Inactive'
2. Badge uses shadcn/ui Badge component with color coding: green (active), blue (trial), red (inactive)
3. For trial users, display countdown: "Trial expires in X days" calculated from subscription_expires_at
4. If subscription is inactive, profile shows message: "Your subscription is inactive. Contact us to activate."
5. Chat page (`/chat`) displays banner if user is on trial: "You're on a trial. X days remaining."
6. If user attempts to access chat with inactive subscription, redirect to profile with error message
7. Subscription status updates are fetched from `/api/user/profile` on page load
8. Manual test: trial user sees trial countdown; inactive user sees inactive message and cannot access chat; active user has full access

### Story 5.5: Implement Trial Expiration Check and Auto-Deactivation

As the system,
I want to automatically check trial expiration and deactivate expired trials,
so that access control is enforced without manual intervention.

#### Acceptance Criteria

1. Scheduled job or middleware checks if trial users have passed subscription_expires_at timestamp
2. Expired trial users have subscription_status automatically updated to 'inactive'
3. Check runs on each authenticated request (middleware) or via scheduled cron job (every hour)
4. Expired users receive 403 error on next chat request with message "Trial expired"
5. Trial expiration is logged: user_id, expiration_date, timestamp of deactivation
6. GET `/api/user/profile` reflects updated subscription_status='inactive' for expired trials
7. Manual override: admin can extend trial by calling set-trial endpoint with new expiration date
8. Integration test: create user with trial_expires_at in past → next API request sets status to 'inactive'
9. Manual test: create trial user with 1-minute expiration → wait 1 minute → verify auto-deactivation and chat access denied

### Story 5.6: Create Admin Documentation for Manual Subscription Management

As an administrator,
I want documentation on how to manage user subscriptions manually,
so that I can onboard pilot users and manage accounts during MVP phase.

#### Acceptance Criteria

1. Documentation file (README or `/docs/admin-guide.md`) explains manual subscription management process
2. Document includes API endpoint descriptions: activate, deactivate, set-trial with example curl commands
3. Document explains how to obtain admin API key or authenticate as admin user
4. Document provides workflow for pilot user onboarding: register → admin activates → user has full access
5. Document includes troubleshooting: how to check subscription status, extend trials, handle errors
6. Example curl commands are tested and work correctly (copy-paste ready)
7. Document notes security: admin endpoints must be protected, API keys should not be committed to Git
8. Manual test: follow documentation to activate a test user → verify process works as documented

### Story 5.7: Create Usage Tracking Tables and Schema

As a developer,
I want to create database tables to track document and message usage per tenant,
so that we can enforce usage limits based on subscription plans.

#### Acceptance Criteria

1. Prisma schema includes `TenantLimits` model with fields: tenant_id, max_documents, max_messages_per_month, plan_type
2. Prisma schema includes `TenantUsage` model with fields: tenant_id, documents_count, messages_this_month, messages_total, usage_reset_date
3. Database migration creates both tables with proper foreign key constraints to Tenant table
4. Default limits are set on user registration: Trial gets max_documents=15, max_messages_per_month=50 (stored as messages_total for trial)
5. Premium activation sets max_documents=100, max_messages_per_month=1000
6. TenantUsage initializes with all counters at 0 on tenant creation
7. usage_reset_date is set to first day of next month for premium users
8. Manual test: new trial user registration creates TenantLimits and TenantUsage records with correct defaults

### Story 5.8: Implement Usage Counters with Automatic Increment

As the system,
I want to automatically increment usage counters when documents are uploaded or messages are sent,
so that current usage is always accurately tracked.

#### Acceptance Criteria

1. Document upload success triggers increment of TenantUsage.documents_count by 1
2. Chat message send (user role) triggers increment of TenantUsage.messages_this_month by 1 (premium) or messages_total by 1 (trial)
3. Counter increments are atomic (database transaction) to prevent race conditions
4. Failed uploads or messages do not increment counters
5. GET `/api/usage` endpoint returns current usage: {documents_count, messages_this_month, messages_total, limits: {max_documents, max_messages_per_month}}
6. Integration test: upload document → verify documents_count incremented; send message → verify message counter incremented
7. Manual test: perform uploads and messages → check database counters update correctly

### Story 5.9: Enforce Document Upload Limits

As the system,
I want to block document uploads when the tenant reaches their document limit,
so that users stay within their plan restrictions.

#### Acceptance Criteria

1. Before processing upload, POST `/api/documents/upload` checks if TenantUsage.documents_count >= TenantLimits.max_documents
2. If limit reached, endpoint returns 403 Forbidden with message: "Document limit reached. You have {count}/{max} documents. Upgrade to continue."
3. Check happens before file is stored on filesystem (prevent wasted storage)
4. Error response includes upgrade CTA: {error: "...", upgrade_url: "/contact" or "/upgrade"}
5. Frontend displays user-friendly error modal with upgrade prompt when 403 received
6. Trial users see: "Trial limit: 15 documents. Contact us for Premium (100 documents)"
7. Premium users see: "Premium limit: 100 documents. Contact us for Enterprise (unlimited)"
8. Integration test: upload documents until limit → next upload returns 403
9. Manual test: reach document limit → verify upload blocked with clear message

### Story 5.10: Enforce Chat Message Limits

As the system,
I want to block chat messages when the tenant reaches their message limit,
so that users stay within their plan restrictions.

#### Acceptance Criteria

1. Before processing message, POST `/api/chat/stream` checks usage against limits
2. Trial users: check if messages_total >= 50, return 403 if exceeded
3. Premium users: check if messages_this_month >= 1000, return 403 if exceeded
4. Error response 403 includes: "Message limit reached. Trial: {count}/50 messages used. Contact us for Premium (1,000/month)."
5. Premium error: "Monthly limit reached: {count}/1,000 messages. Resets on {reset_date}."
6. Frontend displays modal with upgrade CTA or reset date information
7. User can still view chat history but cannot send new messages when limit reached
8. Integration test: send messages until limit → next message returns 403
9. Manual test: reach message limit → verify sending blocked, clear error displayed

### Story 5.11: Implement Monthly Usage Reset for Premium Users

As the system,
I want to automatically reset monthly message counters for premium users each month,
so that their usage limits renew without manual intervention.

#### Acceptance Criteria

1. Cron job runs every day at 00:00 UTC checking if current date is 1st of month
2. Job resets messages_this_month = 0 for all tenants with subscription_status = 'active' (premium)
3. Job updates usage_reset_date to first day of next month
4. Trial users are NOT affected by monthly reset (messages_total never resets)
5. Reset is logged: tenant_id, previous_count, reset_timestamp
6. Manual reset endpoint POST `/api/admin/tenants/:tenantId/reset-usage` for admin override
7. Integration test: set date to end of month → run cron → verify premium counters reset, trial unchanged
8. Manual test: trigger cron job manually → verify premium message counters reset to 0

### Story 5.12: Build Usage Dashboard UI with Proactive Warnings

As a user,
I want to see my current usage and limits in a dashboard,
so that I can monitor my consumption and know when to upgrade.

#### Acceptance Criteria

1. `/profile` or `/usage` page displays usage dashboard with visual progress bars
2. Dashboard shows: Documents used (X/Y), Messages used (X/Y for premium, X/50 total for trial)
3. Progress bars use shadcn/ui Progress component with color coding: green (<80%), yellow (80-99%), red (100%)
4. Trial users see expiration countdown and total message count
5. Premium users see monthly reset date: "Resets in X days (Nov 1)"
6. At 80% of any limit, banner warning displays: "⚠️ You've used 80% of your {documents/messages}. {X} remaining."
7. At 100% limit, modal displays with upgrade CTA: "Limit Reached" with contact/upgrade button
8. Dashboard updates in real-time after uploads or messages (refetch usage data)
9. Manual test: upload documents to 80% → see yellow warning; reach 100% → see blocking modal

---

## Checklist Results Report

_This section will be populated after running the pm-checklist to validate PRD completeness, consistency, and quality._

---

## Next Steps

### UX Expert Prompt

Review this PRD and create detailed UI/UX specifications for the AI Executive Assistant platform. Focus on:
- Detailed wireframes for document upload, chat interface, and citation display patterns
- AI SDK Elements integration patterns for optimal chat streaming experience
- Accessibility compliance (WCAG AA) implementation guidance
- Spanish/English bilingual design considerations
- Professional shadcn/ui component usage and theming

Use this PRD as the requirements foundation and refer to the original project brief (`docs/brief.md`) for additional context.

### Architect Prompt

Review this PRD and create the technical architecture document for the AI Executive Assistant platform. Focus on:
- Detailed system architecture for hybrid microservices (NestJS + Python AI worker)
- Database schema design with tenant isolation strategy (PostgreSQL + pgvector)
- RAG pipeline architecture (LangChain integration, embedding strategy, retrieval optimization)
- API contract specifications between NestJS and Python services
- Security architecture for multi-tenant data isolation
- Deployment architecture (Docker Compose for MVP, Kubernetes path for scale)

Use this PRD as the requirements source and refer to the project brief (`docs/brief.md`) for technology stack preferences and Context7 documentation IDs.

---

## Document Information

**Version:** 1.0
**Created:** 2025-10-02
**Author:** John (PM Agent)
**Status:** Approved for Development

**MVP Scope:**
- **Timeline:** 5-6 semanas (realista con buffer de calidad)
- **Total Stories:** 49 user stories distribuidas en 5 epics
- **Epic 1:** 9 stories (Foundation & Auth)
- **Epic 2:** 9 stories (Document Upload & Processing)
- **Epic 3:** 10 stories (RAG Chat Interface)
- **Epic 4:** 9 stories (i18n & Landing Page)
- **Epic 5:** 12 stories (Subscriptions & Usage Limits)

**Critical Features Included:**
- ✅ Multi-tenant RAG con aislamiento estricto
- ✅ Múltiples sesiones de chat (tipo ChatGPT)
- ✅ Gestión de documentos con eliminación
- ✅ Límites de uso híbridos (Trial/Premium)
- ✅ Error handling robusto y fallbacks
- ✅ Security testing exhaustivo
- ✅ Contact/support form para conversión
- ✅ Configuración segura de environment/secrets