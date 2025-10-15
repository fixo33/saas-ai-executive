# Epic 7: Navigation & Advanced Document Management - Brownfield Enhancement

**Status:** Draft
**Priority:** High
**Created:** 2025-10-14
**Author:** John (PM Agent)
**Depends On:** Epic 6 (Design System Update)

---

## Epic Goal

Implementar un sistema de navegación **chat-first** (inspirado en ChatGPT/Claude), agregar funcionalidad de clasificación y agrupación de documentos con RAG selectivo, e integrar pagos con Stripe para gestionar suscripciones. El usuario accederá directamente al chat al hacer login, con onboarding inline y sugerencias contextuales para subir documentos, transformando la plataforma en una aplicación SaaS completa, intuitiva y alineada con las expectativas modernas de productos de IA conversacional.

---

## Existing System Context

**Current State:**
- **Navigation**: Actualmente el dashboard no tiene navegación apropiada entre secciones (chat, documentos, perfil)
- **Documents**: Sistema básico de upload y lista sin clasificación ni organización
- **RAG**: Todos los documentos del tenant se incluyen automáticamente en retrieval (no hay selección)
- **Payments**: Sistema de suscripción manual vía admin API (no hay integración de pagos)
- **Tech Stack**:
  - Frontend: Next.js 15.5.4 + shadcn/ui
  - Backend: NestJS API (supuesto del PRD)
  - Database: PostgreSQL con pgvector
  - Auth: JWT-based

**Integration Points:**
- Document upload API (`/api/documents/upload`)
- Document list API (`/api/documents`)
- Chat RAG retrieval (Python AI worker `/ai/retrieve`)
- Subscription management (`/api/admin/users/:id/activate`)
- Database: Document, DocumentChunk, User, Tenant, TenantUsage tables

---

## Enhancement Details

**What's Being Added:**

### R1: Sistema de Navegación Completo (Chat-First UX)

**Filosofía de Diseño:** Alineado con ChatGPT, Claude, Gemini - el chat es la página principal.

1. **Post-Login Routing**:
   - Login exitoso → **`/chat`** (no `/dashboard`)
   - Chat es el home de la aplicación
   - Primera vez: sugerencia inline de subir documentos si tenant sin docs

2. **Sidebar Navigation** (Chat-First):
   - **Top**: [+ New Chat] button prominente
   - **Recent Chats**: Lista de conversaciones recientes
   - **Secciones**: Documents, Usage & Limits (ex-Dashboard), Profile, Settings
   - Indicador de sección activa
   - Collapsible en mobile (hamburger menu)

3. **Top Navbar** (Dashboard Header):
   - Logo clickeable → `/chat` (no dashboard)
   - User avatar + dropdown menu
   - Language selector
   - Dismissible toast notifications para límites de uso

4. **Onboarding**: Tutorial inline en chat (no modal blocking), sugerencia de upload docs si vacío

### R2: Clasificación de Documentos y RAG Selectivo

1. **Document Groups/Folders**:
   - Crear grupos personalizados (ej: "Marketing", "Finanzas", "Legal")
   - Asignar documentos a uno o más grupos
   - UI: Sidebar con grupos, filtrado por grupo
   - Color coding o iconos por grupo

2. **Selective RAG**:
   - Selector de grupos en chat interface
   - Por defecto: todos los documentos (comportamiento actual)
   - Usuario puede seleccionar uno o múltiples grupos
   - Chat RAG filtra chunks solo de grupos seleccionados
   - Indicador visual de grupos activos en chat

3. **Database Schema**:
   - Nueva tabla `DocumentGroup`
   - Tabla join `DocumentGroupMembership`
   - Modificar retrieval query para filtrar por grupos

### R4: Integración con Stripe

1. **Stripe Checkout**:
   - Botón "Upgrade to Premium" redirige a Stripe Checkout
   - Planes configurados: Trial → Premium ($X/mes)
   - Webhooks para activación automática post-pago

2. **Subscription Management**:
   - Ver plan actual y próximo billing date
   - Cancelar suscripción (via Stripe portal)
   - Actualizar método de pago

3. **Backend Integration**:
   - Stripe SDK configurado
   - Webhooks endpoint (`/api/stripe/webhooks`)
   - Auto-activación de `subscription_status='active'` al confirmar pago

**How It Integrates:**
- Navegación usa diseño de Epic 6
- Document groups se integran con sistema de documents existente
- RAG selectivo extiende pipeline existente sin romperlo
- Stripe reemplaza gestión manual de suscripciones gradualmente

**Success Criteria:**
1. ✅ Login redirige directamente a `/chat` (chat-first confirmado)
2. ✅ Navegación sidebar tipo ChatGPT con recent chats y secciones secundarias
3. ✅ Usuarios sin documentos ven sugerencia inline (no blocking)
4. ✅ Usuarios pueden crear grupos y asignar documentos
5. ✅ Chat puede filtrar RAG por grupos seleccionados
6. ✅ Stripe checkout funcional con activación automática
7. ✅ Dashboard renombrado a "Usage & Limits" accesible desde sidebar
8. ✅ Cero downtime en funcionalidad existente durante rollout

---

## Stories

### Story 7.1: Design and Implement Chat-First Sidebar Navigation

**As a** authenticated user,
**I want** una navegación tipo ChatGPT con chat como sección principal,
**so that** puedo empezar conversaciones inmediatamente y acceder a otras secciones fácilmente.

#### Acceptance Criteria

1. **Sidebar Component** (`/components/layout/DashboardSidebar.tsx`):
   - **Top Section** (Chat-focused):
     - [+ New Chat] button prominente (primario, full width)
     - Recent Chat Sessions (últimas 10, scrollable)
     - Cada chat muestra: título truncado, timestamp relativo
     - Active chat highlighted
   - **Divider** visual
   - **Navigation Links** (secundario):
     - 📄 Documents (`/documents`)
     - 📊 Usage & Limits (`/usage`) - renombrado de Dashboard
     - 👤 Profile (`/profile`)
     - ⚙️ Settings (`/settings` - futuro)
   - Iconos con lucide-react
   - Indicador de sección activa (no aplica a chat sessions)
   - Next.js Link para client-side navigation
2. **Responsive Behavior**:
   - Desktop: Sidebar siempre visible (width: 260px para acomodar chat titles)
   - Tablet/Mobile: Collapsible, hamburger button en navbar
   - Overlay dark semi-transparente al abrir en mobile
   - Gesture: swipe para cerrar en mobile
3. **User Info Section** (bottom de sidebar, sticky):
   - Avatar del usuario (small)
   - Nombre (truncado a 20 chars)
   - Plan badge (Trial/Premium) pequeño
   - Dropdown menu en hover/click: Logout
4. **Empty States**:
   - Si no hay chats: "No conversations yet. Start your first chat!"
   - CTA: [+ New Chat] button visible y atractivo
5. **Styling** con Epic 6 design system:
   - Fondo semi-transparente glassmorphism
   - Chat items con hover state sutil
   - Active chat con background highlight
   - Smooth transitions
6. **Keyboard accessible**: Tab, Enter, Escape para mobile menu
7. **Unit tests**: Render, navigation, chat list display

#### Integration Verification

- IV1: Navegación funciona en todas las rutas existentes
- IV2: Layout no rompe en mobile/tablet/desktop
- IV3: Performance: no lag al abrir/cerrar sidebar en mobile

---

### Story 7.2: Implement Top Navbar with Chat-First Navigation

**As a** user,
**I want** un navbar superior minimalista que no interrumpa mi flujo de chat,
**so that** tengo acceso rápido a funciones esenciales sin distracciones.

#### Acceptance Criteria

1. **Top Navbar Component** (`/components/layout/DashboardNavbar.tsx`):
   - **Left**:
     - Hamburger button (mobile only) para toggle sidebar
     - Logo/Brand clickeable → **`/chat`** (no dashboard)
   - **Center**:
     - Current page title o chat session title
     - Breadcrumbs SOLO en páginas no-chat (Documents, Usage, Profile)
   - **Right**:
     - Language selector (compact, flags o ES/EN)
     - User avatar (clickeable → dropdown menu)
2. **User Dropdown Menu**:
   - Avatar con nombre pequeño
   - Items:
     - "Usage & Limits" (link rápido)
     - "Profile"
     - "Logout"
   - Dropdown usa shadcn/ui DropdownMenu
3. **Language Selector**:
   - Reutiliza LanguageSelector existente
   - Posición: inline en navbar (no dentro de dropdown)
   - Compact design: solo flags o códigos
4. **Usage Notifications** (dismissible toast):
   - NO en navbar (evitar cluttering)
   - Usar shadcn/ui Toast component
   - Triggers: Al 80% de límites, trial expiring
   - Dismissible, reaparece después de 1 día si no resuelto
5. **Sticky navbar**: Fixed top, backdrop-blur background
6. **Styling**: Epic 6 design system, glassmorphism sutil
7. **Mobile Behavior**:
   - Hamburger visible, abre sidebar overlay
   - Oculta breadcrumbs
   - User avatar + language selector compactos
   - Logo se mantiene pero más pequeño

#### Integration Verification

- IV1: Logout funciona correctamente (limpia JWT, redirige a login)
- IV2: Language switching sigue funcionando
- IV3: Navbar no overlaps con sidebar en desktop

---

### Story 7.3: Implement Chat-First Routing and Smart Onboarding

**As a** user,
**I want** empezar en el chat automáticamente después de login y recibir guidance contextual,
**so that** puedo usar la aplicación inmediatamente sin fricción.

#### Acceptance Criteria

1. **Post-Login Redirect Logic**:
   - **Success login** → redirige a **`/chat`** (NO `/dashboard`)
   - Si tenant no tiene chat sessions → crea nueva session automáticamente
   - Si tenant tiene sessions → muestra la más reciente o nueva
   - Lógica en: `apps/web/src/app/[locale]/(auth)/login/page.tsx` callback

2. **Update Dashboard Layout** (`apps/web/src/app/[locale]/(dashboard)/layout.tsx`):
   - Incluir `<DashboardSidebar />` y `<DashboardNavbar />`
   - Layout grid: sidebar (260px fixed) + content area (flex-1)
   - Mobile: sidebar overlay con backdrop, navbar fixed top
   - Content area padding: pt-16 (navbar height), pl-0 mobile / pl-260px desktop

3. **Smart Document Suggestion** (First-Time UX):
   - **Detección**: Si tenant tiene 0 documentos subidos
   - **UI**: Banner inline en chat (NO modal blocking)
   - **Mensaje**:
     ```
     💡 Get started: Upload your company documents to get AI-powered strategic recommendations
     [📄 Upload Documents]
     ```
   - **Posición**: Top del chat area, arriba del input
   - **Dismissible**: X button, guarda en localStorage `documentSuggestionDismissed`
   - **Reaparece**: Solo si sigue sin documentos después de 1 día

4. **Inline Tutorial** (Optional, subtle):
   - Si es primera sesión del usuario: mostrar 3 tips como chat messages del "system"
   - Tips:
     1. "Upload documents to teach me about your business"
     2. "Ask strategic questions and I'll provide options with action plans"
     3. "Use document groups to focus my analysis"
   - Estilo: Mensajes con background diferente (system messages)
   - Dismissible: Usuario puede enviar mensaje y tips desaparecen

5. **Mobile Menu State Management**:
   - React Context: `NavigationContext` con `isSidebarOpen` state
   - Provider en layout, consumer en Sidebar y Navbar
   - Hamburger button toggles state
   - Click en overlay cierra sidebar

6. **Route Highlighting**:
   - `usePathname()` hook en sidebar
   - Active page/chat session highlighted
   - Smooth transition de highlight

7. **Rename Dashboard Route**:
   - **Old**: `apps/web/src/app/[locale]/(dashboard)/dashboard/page.tsx`
   - **New**: `apps/web/src/app/[locale]/(dashboard)/usage/page.tsx`
   - Update links en toda la app
   - Redirect `/dashboard` → `/usage` (backward compat)

8. **Loading States**:
   - Skeleton para sidebar chat list mientras carga sessions
   - Skeleton para navbar user info mientras carga profile

9. **Tests**:
   - Login → redirects to `/chat` ✓
   - No documents → shows upload suggestion ✓
   - Has documents → no suggestion shown ✓
   - Mobile sidebar toggle works ✓
   - Dismiss suggestion persists ✓

#### Integration Verification

- IV1: Existing pages (documents, chat, profile) funcionan sin breaking changes
- IV2: No content shift al cargar layout (CLS score maintained)
- IV3: Navigation state persiste en client-side routing
- IV4: Usuarios con flujo antiguo pueden acceder a `/usage` (ex-dashboard)
- IV5: Document upload desde suggestion funciona correctamente

---

### Story 7.4: Database Schema for Document Groups

**As a** developer,
**I want** schema de base de datos para grupos de documentos,
**so that** podemos almacenar y relacionar documentos con grupos.

#### Acceptance Criteria

1. **Nueva tabla `DocumentGroup`**:
   ```sql
   - id (uuid, PK)
   - tenant_id (uuid, FK to Tenant)
   - name (varchar 100)
   - description (text, nullable)
   - color (varchar 7, hex color, nullable)
   - icon (varchar 50, nullable)
   - created_at (timestamp)
   - updated_at (timestamp)
   ```
2. **Nueva tabla `DocumentGroupMembership`**:
   ```sql
   - id (uuid, PK)
   - document_id (uuid, FK to Document)
   - group_id (uuid, FK to DocumentGroup)
   - added_at (timestamp)
   - UNIQUE constraint (document_id, group_id)
   ```
3. **Indices**:
   - Index en `DocumentGroup.tenant_id`
   - Index en `DocumentGroupMembership.document_id`
   - Index en `DocumentGroupMembership.group_id`
4. **Prisma migration** creada y aplicada
5. **SQLAlchemy models** actualizados (Python AI worker)
6. **Seed data** (opcional): 3 grupos de ejemplo para testing
7. **Rollback script** disponible

#### Integration Verification

- IV1: Migración aplica sin errores en dev y staging
- IV2: Tablas existentes no afectadas (no breaking changes)
- IV3: Performance de queries existentes no degradado

---

### Story 7.5: API Endpoints for Document Group Management

**As a** backend developer,
**I want** endpoints para CRUD de document groups,
**so that** el frontend puede gestionar grupos.

#### Acceptance Criteria

1. **POST `/api/document-groups`**:
   - Crea nuevo grupo para tenant autenticado
   - Body: `{name, description?, color?, icon?}`
   - Valida: name requerido, color formato hex, tenant_id del JWT
   - Response: grupo creado con ID
2. **GET `/api/document-groups`**:
   - Lista todos los grupos del tenant
   - Incluye conteo de documentos por grupo
   - Ordenado por `created_at DESC`
3. **PUT `/api/document-groups/:groupId`**:
   - Actualiza grupo (name, description, color, icon)
   - Verifica ownership (tenant_id match)
   - Response: grupo actualizado
4. **DELETE `/api/document-groups/:groupId`**:
   - Elimina grupo (soft delete o hard delete)
   - Elimina memberships asociados
   - Verifica ownership
5. **POST `/api/documents/:documentId/groups`**:
   - Asigna documento a uno o más grupos
   - Body: `{group_ids: [uuid, uuid]}`
   - Previene duplicados (UNIQUE constraint)
6. **DELETE `/api/documents/:documentId/groups/:groupId`**:
   - Remueve documento de grupo
7. **Error handling**: 400, 403, 404 apropiados
8. **Integration tests** para todos los endpoints

#### Integration Verification

- IV1: Tenant isolation estricto (un tenant no puede ver/editar grupos de otro)
- IV2: Document APIs existentes no afectados
- IV3: Performance: queries optimizados con joins

---

### Story 7.6: Frontend UI for Creating and Managing Document Groups

**As a** user,
**I want** una interfaz para crear y gestionar grupos de documentos,
**so that** puedo organizar mis documentos por categorías.

#### Acceptance Criteria

1. **Grupos Sidebar** en Documents Page:
   - Lista de grupos en sidebar izquierdo
   - "All Documents" option (default)
   - Cada grupo muestra: nombre, icono, color, count de docs
   - "+ New Group" button
2. **Create Group Modal**:
   - Formulario: name (required), description, color picker, icon selector
   - Validación client-side
   - Submit → POST `/api/document-groups`
   - Success: cierra modal, refresca lista, muestra toast
3. **Edit Group**:
   - Click en grupo → edit button
   - Modal similar a create con datos pre-filled
   - PUT request
4. **Delete Group**:
   - Confirmation modal: "Delete {name}? Documents won't be deleted, only group."
   - DELETE request
5. **Filter by Group**:
   - Click en grupo → filtra documentos mostrados
   - URL updates: `/documents?group={groupId}`
   - Active group highlighted
6. **Assign Documents to Groups**:
   - Multi-select checkboxes en document list
   - "Add to Group" button → dropdown con grupos
   - POST membership
7. **Responsive**: Grupos sidebar collapsa en mobile
8. **Empty states**: "No groups yet" con CTA

#### Integration Verification

- IV1: Existing document list functionality no afectada
- IV2: Document upload sigue funcionando
- IV3: Refresh preserva filtro de grupo activo

---

### Story 7.7: Implement Selective RAG with Group Filtering

**As a** user,
**I want** seleccionar qué grupos de documentos usar en chat,
**so that** el AI solo responde basándose en información relevante del contexto que elijo.

#### Acceptance Criteria

1. **Group Selector en Chat Interface**:
   - Dropdown multi-select encima del chat input
   - Label: "Search in: All documents ▼"
   - Opciones: "All documents" + lista de grupos
   - Permite seleccionar múltiples grupos
   - Muestra badges de grupos seleccionados
2. **Frontend State**:
   - `selectedGroupIds: string[]` en chat state
   - Por defecto: `[]` (all documents)
   - Persiste en localStorage por sesión
3. **API Integration**:
   - POST `/api/chat/stream` acepta nuevo campo `group_ids?: string[]`
   - Pass a Python AI worker: `POST /ai/generate` con `group_ids`
4. **Python AI Worker Update**:
   - `/ai/retrieve` endpoint acepta `group_ids?: list[str]`
   - Si `group_ids` vacío o null → comportamiento actual (all docs)
   - Si `group_ids` presente → filter chunks:
     ```python
     JOIN DocumentGroupMembership
     WHERE group_id IN (group_ids)
     ```
5. **Visual Feedback**:
   - Indicador en chat: "🔍 Searching in: Marketing, Finanzas"
   - Si all docs: "🔍 Searching in: All documents"
6. **Citations**:
   - Muestran a qué grupo pertenece el documento citado
7. **Tests**:
   - Integration test: grupo seleccionado → solo retrieves chunks de ese grupo
   - Edge case: grupo sin documentos → mensaje apropiado

#### Integration Verification

- IV1: RAG sin grupos seleccionados funciona igual que antes (backward compatible)
- IV2: Performance de retrieval no degradado significativamente
- IV3: Multiple sessions pueden tener diferentes grupos seleccionados

---

### Story 7.8: Stripe Integration - Setup and Configuration

**As a** developer,
**I want** configurar Stripe SDK y crear productos/planes,
**so that** podemos aceptar pagos de suscripciones.

#### Acceptance Criteria

1. **Stripe Account Setup**:
   - Cuenta Stripe creada (test mode inicial)
   - API keys obtenidas (publishable, secret)
   - Webhooks secret configurado
2. **Environment Variables**:
   - `STRIPE_SECRET_KEY`
   - `STRIPE_PUBLISHABLE_KEY`
   - `STRIPE_WEBHOOK_SECRET`
   - `STRIPE_PREMIUM_PRICE_ID`
3. **Stripe Product & Price Creation**:
   - Product: "Executive AI Advisor Premium"
   - Price: Recurring monthly (ej: $29/mes)
   - Test mode price ID documentado
4. **Install Dependencies**:
   - `stripe` SDK en backend (NestJS)
   - `@stripe/stripe-js` en frontend
5. **Stripe Service** (NestJS):
   - `StripeService` con métodos: `createCheckoutSession`, `handleWebhook`
   - Configuración singleton de Stripe client
6. **Documentation**:
   - README con instrucciones de setup de Stripe
   - Cómo obtener test cards
   - Cómo configurar webhooks locally (Stripe CLI)
7. **Tests**:
   - Mock Stripe client en tests
   - Unit test: createCheckoutSession returns valid session

#### Integration Verification

- IV1: Stripe SDK no rompe build
- IV2: Environment variables requeridas fallan gracefully con error claro
- IV3: Configuración funciona en local dev y staging

---

### Story 7.9: Stripe Checkout Flow for Premium Subscription

**As a** trial user,
**I want** poder pagar por suscripción Premium via Stripe,
**so that** puedo acceder a límites mayores y features premium.

#### Acceptance Criteria

1. **"Upgrade to Premium" Button**:
   - Visible en: Profile page, Limit reached modals, Trial expiry banner
   - Button destacado con diseño de Epic 6
2. **POST `/api/stripe/create-checkout-session`** (NestJS):
   - Crea Stripe Checkout Session
   - Line item: Premium plan price ID
   - `customer_email`: user email del JWT
   - `metadata`: `{user_id, tenant_id}`
   - `success_url`: `/payment-success?session_id={CHECKOUT_SESSION_ID}`
   - `cancel_url`: `/profile`
   - Response: `{checkout_url}`
3. **Frontend Flow**:
   - Click "Upgrade" → call API → redirige a Stripe Checkout
   - Stripe hosted page maneja payment
   - Success → redirige a `/payment-success`
   - Cancel → redirige a `/profile`
4. **Payment Success Page** (`/payment-success`):
   - Muestra mensaje: "Payment successful! Your Premium plan is being activated..."
   - Poll API para verificar `subscription_status='active'`
   - Redirige a `/chat` cuando activo
5. **Error Handling**:
   - Stripe API errors → user-friendly message
   - Payment failure → redirige con error message
6. **Test Mode**:
   - Usar test cards de Stripe (4242 4242 4242 4242)
   - Success flow verificado manualmente
7. **Logging**:
   - Log checkout sessions creados (user_id, timestamp)

#### Integration Verification

- IV1: No breaking changes en existing subscription logic
- IV2: Manual admin activation sigue funcionando para pilots
- IV3: Payment flow no expone datos sensibles en logs

---

### Story 7.10: Stripe Webhooks for Automatic Subscription Activation

**As a** system,
**I want** procesar webhooks de Stripe automáticamente,
**so that** las suscripciones se activan sin intervención manual.

#### Acceptance Criteria

1. **POST `/api/stripe/webhooks`** (NestJS):
   - Verifica signature con `STRIPE_WEBHOOK_SECRET`
   - Maneja eventos: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
2. **Event: `checkout.session.completed`**:
   - Extrae `metadata.user_id`
   - Actualiza User: `subscription_status='active'`, `subscription_expires_at=null`
   - Actualiza TenantLimits: max_documents=100, max_messages_per_month=1000
   - Crea Stripe customer ID association (nueva tabla o campo en User)
   - Log activación
3. **Event: `customer.subscription.updated`**:
   - Si subscription cancelada → `subscription_status='inactive'`
   - Si reactivada → `subscription_status='active'`
4. **Event: `customer.subscription.deleted`**:
   - `subscription_status='inactive'`
   - Notificar usuario via email (opcional)
5. **Idempotency**:
   - Webhooks pueden llegar duplicados → usar `event.id` para deduplicación
6. **Error Handling**:
   - Retry logic para fallos temporales
   - Log errors detallados
   - Alert a admin si falla crítico
7. **Local Testing**:
   - Stripe CLI para forward webhooks a localhost
   - Test manual: completar checkout → webhook activates subscription
8. **Integration Test**:
   - Mock webhook event → verify user activated

#### Integration Verification

- IV1: Existing admin activation API no conflicta
- IV2: Database transactions son atómicas (no partial updates)
- IV3: Webhooks no exponen información sensible en logs

---

### Story 7.11: Subscription Management UI (View Plan, Cancel)

**As a** premium user,
**I want** ver mi plan actual y gestionar mi suscripción,
**so that** puedo cancelar o actualizar método de pago si necesito.

#### Acceptance Criteria

1. **Profile Page - Subscription Section**:
   - Card con título "Subscription Plan"
   - Muestra: Plan name (Trial/Premium), Status (Active/Inactive), Billing cycle (Monthly)
   - Si Premium: Próxima fecha de billing, Monto
2. **"Manage Subscription" Button**:
   - Redirige a Stripe Customer Portal
   - API endpoint: `POST /api/stripe/create-portal-session`
   - Customer portal permite: actualizar payment method, cancelar suscripción, ver facturas
3. **POST `/api/stripe/create-portal-session`**:
   - Usa Stripe customer ID del usuario
   - `return_url`: `/profile`
   - Response: `{portal_url}`
   - Frontend redirige a portal
4. **Cancelación Flow**:
   - Usuario cancela en Stripe portal
   - Webhook `customer.subscription.deleted` → `subscription_status='inactive'`
   - Próximo login: usuario ve mensaje "Subscription cancelled. Reactivate to continue."
5. **Upgrade CTA** para trial users:
   - Botón destacado "Upgrade to Premium"
   - Shows benefits: 100 docs, 1000 msgs/month
6. **Styling**: Coherente con Epic 6
7. **Mobile responsive**

#### Integration Verification

- IV1: Cancelar suscripción no elimina datos de usuario
- IV2: Usuario puede reactivar después de cancelar
- IV3: Stripe portal redirige correctamente de vuelta a app

---

### Story 7.12: End-to-End Testing and Documentation

**As a** QA engineer / future developer,
**I want** tests E2E y documentación completa de las nuevas features,
**so that** podemos asegurar calidad y mantener el sistema.

#### Acceptance Criteria

1. **E2E Tests** (Playwright o Cypress):
   - **Navigation**: Click sidebar links → verifica navegación correcta
   - **Document Groups**: Create group → assign documents → filter by group → verify list
   - **Selective RAG**: Select group en chat → send message → verify retrieval (mock o staging)
   - **Stripe Flow** (test mode): Click upgrade → complete payment → verify activation
2. **Integration Tests**:
   - API endpoints de grupos: CRUD completo
   - Stripe webhooks: mock events → verify side effects
   - Selective RAG: retrieval con group_ids → verify correct chunks
3. **Documentation Updates**:
   - **User Guide**: Cómo usar grupos de documentos, cómo hacer upgrade
   - **Developer Guide**: Arquitectura de navegación, schema de grupos, Stripe integration
   - **API Documentation**: Nuevos endpoints documentados (OpenAPI/Swagger)
4. **README Updates**:
   - Instrucciones de setup con Stripe (local dev)
   - Environment variables requeridas
5. **Changelog**:
   - Epic 7 features listadas
   - Breaking changes (si aplica)
6. **Performance Baseline**:
   - Document con métricas de performance pre/post Epic 7
   - Lighthouse scores actualizados

#### Integration Verification

- IV1: Tests E2E pasan en CI/CD
- IV2: Documentación está actualizada y accesible
- IV3: No hay regresiones detectadas en tests existentes

---

## Compatibility Requirements

- ✅ **CR1**: APIs existentes de documents y chat deben seguir funcionando sin breaking changes
- ✅ **CR2**: Usuarios sin grupos creados deben tener experiencia igual a la actual (all docs in RAG)
- ✅ **CR3**: Manual admin subscription activation debe seguir funcionando (para pilots sin Stripe)
- ✅ **CR4**: Database migrations deben ser reversibles

---

## Risk Assessment and Mitigation

### Technical Risks

**Risk 1**: Complejidad de Stripe webhooks puede causar bugs de activación
**Mitigation**:
- Extensive testing en Stripe test mode
- Idempotency guards para prevent duplicate activations
- Alerting para webhook failures
- Fallback: admin puede activar manualmente

**Risk 2**: RAG selectivo puede degradar performance con muchos grupos
**Mitigation**:
- Database indexes optimizados
- Benchmark queries antes/después
- Limit número de grupos por tenant (ej: max 50)

**Risk 3**: Navegación nueva puede romper mobile UX
**Mitigation**:
- Mobile-first design
- Extensive testing en dispositivos reales
- Collapsible sidebar con gesture-friendly controls

### Integration Risks

**Risk 4**: Cambios de schema pueden romper Python AI worker
**Mitigation**:
- Coordinar deployment: API → DB migration → Python worker
- Backward compatible changes (nuevas tablas, no modificar existentes)
- Feature flags para rollout gradual

**Risk 5**: Stripe billing issues pueden causar soporte overhead
**Mitigation**:
- Clear documentation de troubleshooting
- Stripe Customer Portal para self-service
- Monitoring de webhook failures

### Rollback Plan

1. **Navegación**: Feature flag `ENABLE_NEW_NAV` → revert a layout anterior
2. **Document Groups**: No breaking changes, tablas nuevas no afectan flujo actual
3. **Stripe**: Desactivar webhooks, volver a admin manual
4. **Database**: Rollback migrations disponibles
5. **Estimación**: Rollback completo en <3 horas

---

## Definition of Done

- ✅ Todas las 12 stories completadas con criterios de aceptación cumplidos
- ✅ Navegación funcional en desktop, tablet, mobile
- ✅ Document groups: crear, editar, eliminar, asignar documentos
- ✅ Selective RAG funciona correctamente filtrando por grupos
- ✅ Stripe checkout y webhooks funcionan en test mode
- ✅ Subscription management UI completa
- ✅ Tests E2E pasan
- ✅ Documentación actualizada
- ✅ Zero regressions en funcionalidad existente
- ✅ Performance budgets cumplidos

---

## Dependencies and Sequencing

**Prerequisites:**
- **Epic 6** (Design System Update) DEBE estar completa antes de comenzar Epic 7
- Razón: Navegación y UIs nuevas usan componentes de Epic 6

**Recommended Story Order:**

**Phase 1: Navigation Foundation (Week 1)**
1. **7.1** → 7.2 → 7.3 (Sidebar, Navbar, Layout)

**Phase 2: Document Groups (Week 2)**
2. **7.4** → 7.5 → 7.6 (Schema, API, UI)

**Phase 3: Selective RAG (Week 3)**
3. **7.7** (Integrate RAG with groups)

**Phase 4: Stripe Integration (Week 4)**
4. **7.8** → 7.9 → 7.10 → 7.11 (Setup, Checkout, Webhooks, Management UI)

**Phase 5: Quality Assurance (Week 5)**
5. **7.12** (Testing and Documentation)

**Parallel Work Opportunities:**
- 7.4-7.6 pueden desarrollarse en paralelo con 7.1-7.3 si hay múltiples devs
- 7.8 (Stripe setup) puede hacerse en paralelo con 7.4-7.6

---

## Success Metrics

**Quantitative:**
- **Chat-First Adoption**: 100% de logins redirigen a `/chat` correctamente
- **First-Time UX**: 70% de usuarios sin docs ven y comprenden sugerencia de upload
- **Document Upload**: 50% de nuevos usuarios suben ≥1 documento en primeras 24h (mejora esperada vs dashboard-first)
- **Navigation**: 100% de páginas accesibles desde sidebar en ≤2 clicks
- **Document Groups**: 80% de usuarios crean al menos 1 grupo en primeras 2 semanas
- **Selective RAG**: 60% de chat sessions usan grupo selectivo
- **Stripe**: 30% conversion de trial a premium en first month (aspirational)
- **Performance**: Lighthouse scores mantienen ≥90

**Qualitative:**
- User feedback: "navegación se siente como ChatGPT" (positive sentiment)
- Document organization improves workflow (user interviews)
- Payment flow es smooth (low support tickets)
- Onboarding no es bloqueante ni frustrante (usability testing)

---

## Handoff Notes for Development Team

**Key Technical Considerations:**

1. **Navigation State**: Usar React Context o Zustand para sidebar open/close state compartido
2. **Document Groups**: Considerar usar React Query para caching de grupos (reduce API calls)
3. **Selective RAG**: Cuidado con N+1 queries, usar joins apropiados
4. **Stripe**: NUNCA commitear API keys, usar env variables siempre
5. **Testing Stripe Locally**: Instalar Stripe CLI para webhook forwarding

**Integration Points to Watch:**
- `apps/web/src/app/[locale]/(dashboard)/layout.tsx` - Point central de navegación chat-first
- `apps/web/src/app/[locale]/(auth)/login/page.tsx` - Post-login redirect a `/chat`
- `apps/web/src/app/[locale]/(dashboard)/dashboard/page.tsx` → rename to `usage/page.tsx`
- Chat page - Document suggestion banner logic
- Python AI worker `/ai/retrieve` - Modificar query de retrieval para grupos
- NestJS Stripe module - Webhooks deben ser públicos (no JWT auth)
- Database transactions - Group deletion debe ser atomic

**Questions for PM/Stakeholders:**
1. ✅ **RESOLVED**: Chat-first confirmado, dashboard renombrado "Usage & Limits"
2. ✅ **RESOLVED**: Notifications como dismissible toast (no banner fijo)
3. ✅ **RESOLVED**: Onboarding inline, sugerencia de docs si tenant vacío
4. ¿Pricing definitivo de Premium plan? (para Stripe product creation)
5. ¿Límite de grupos por tenant? (UX y performance)
6. ¿Iconos de grupos: preset list o custom upload?
7. ¿Qué hacer con documentos al eliminar grupo: mantener o prompt usuario?
8. ¿Trial users pueden crear grupos o es Premium-only feature?
9. ¿Texto exacto del inline tutorial en chat? (3 tips sugeridos, ajustar si necesario)

**Stripe Testing Resources:**
- Test cards: https://stripe.com/docs/testing
- Webhook testing: Stripe CLI `stripe listen --forward-to localhost:3000/api/stripe/webhooks`
- Dashboard: https://dashboard.stripe.com/test/

---

**End of Epic 7 Documentation**
