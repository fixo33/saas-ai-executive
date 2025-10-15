# Epic 6: Design System Update - Brownfield Enhancement

**Status:** Draft
**Priority:** High
**Created:** 2025-10-14
**Author:** John (PM Agent)

---

## Epic Goal

Renovar completamente el sistema de diseño visual de la plataforma Executive AI Advisor, migrando del diseño actual (tonos grises/azul simple) a un diseño moderno con gradientes oscuros azul/púrpura, inspirado en el prototipo de Lovable, manteniendo la coherencia con shadcn/ui y estableciendo las bases visuales para futuras funcionalidades de navegación y gestión documental.

---

## Existing System Context

**Current State:**
- **Frontend**: Next.js 15.5.4 con App Router
- **Styling**: Tailwind CSS v4 con configuración básica
- **Components**: shadcn/ui basados en Radix UI
- **Design**: Esquema de colores simple (gray-50/gray-900, blue-600/blue-700)
- **Pages**: Landing page (Hero, Features, Demo, SocialProof), Dashboard, Documents, Chat, Profile

**Integration Points:**
- Todos los componentes de shadcn/ui existentes (`/components/ui/*`)
- Marketing components (`/components/marketing/*`)
- Dashboard components (`/components/dashboard/*`)
- Layout components (`/components/layout/*`)
- Configuración de Tailwind CSS (inline en v4)

---

## Enhancement Details

**What's Being Added/Changed:**

1. **New Design Tokens** (inspirados en Lovable):
   - **Backgrounds**: Gradiente oscuro (azul profundo → púrpura oscuro)
   - **Primary Color**: Azul brillante (#3B82F6 → versión más vibrante)
   - **Cards**: Fondos semi-transparentes con efecto glassmorphism
   - **Text**: Blanco/gris claro sobre fondos oscuros
   - **Iconos**: Sistema de colores distintivos (naranja, azul, magenta, verde)
   - **Spacing**: Diseño más espacioso y moderno

2. **Component Updates**:
   - Actualizar componentes shadcn/ui con nuevas variantes de tema oscuro
   - Crear nuevas variantes de Button, Card, Badge con estilos glassmorphism
   - Actualizar tipografías y jerarquías visuales

3. **Page Redesigns**:
   - Landing page completa (Hero, Features, Demo, SocialProof)
   - Dashboard y páginas internas
   - Componentes de autenticación (Login/Register)

**How It Integrates:**
- Uso de CSS custom properties para fácil tema switching
- Compatibilidad completa con sistema de componentes shadcn/ui existente
- No breaking changes en estructura de componentes
- Mantiene accesibilidad WCAG AA

**Success Criteria:**
1. ✅ Todos los colores extraídos y documentados en design tokens
2. ✅ Landing page rediseñada con nuevo look
3. ✅ Dashboard y páginas internas con diseño coherente
4. ✅ Componentes UI actualizados y reutilizables
5. ✅ Performance sin degradación (Lighthouse score ≥90)
6. ✅ Contraste de colores cumple WCAG AA

---

## Stories

### Story 6.1: Extract and Define Design Tokens from Lovable Prototype

**As a** designer/developer,
**I want** to extraer y documentar todos los tokens de diseño del prototipo Lovable,
**so that** tenemos una guía clara y consistente para implementar el nuevo diseño.

#### Acceptance Criteria

1. Paleta de colores completa documentada:
   - Background gradients (dark blue → purple)
   - Primary, secondary, accent colors
   - Text colors (light on dark)
   - Icon colors scheme
2. Tipografía definida: font families, sizes, weights, line-heights
3. Spacing scale extraído y documentado
4. Border radius, shadows, blur effects documentados
5. Archivo `design-tokens.json` o similar creado en `/docs`
6. Comparación visual lado-a-lado: Lovable vs Diseño Actual
7. Design tokens aprobados por stakeholder

#### Integration Verification

- IV1: Tokens son compatibles con sistema Tailwind CSS v4
- IV2: Colores cumplen ratios de contraste WCAG AA (verificado con herramienta)
- IV3: Tokens cubren todos los casos de uso actuales del sistema

---

### Story 6.2: Configure Tailwind CSS Theme with New Design Tokens

**As a** developer,
**I want** configurar Tailwind CSS v4 con los nuevos design tokens,
**so that** todos los componentes pueden usar el nuevo sistema de diseño.

#### Acceptance Criteria

1. Tailwind config actualizado con nuevos colores en theme
2. Custom properties CSS creadas para gradientes y efectos glassmorphism
3. Dark theme como default, light theme como opción futura
4. Spacing, typography, border-radius actualizados según tokens
5. Plugin tw-animate-css configurado para nuevas animaciones
6. Build exitoso sin errores
7. Documentación de uso del nuevo tema en README

#### Integration Verification

- IV1: Compilación CSS no aumenta bundle size más de 15%
- IV2: Componentes existentes siguen funcionando (no breaking changes)
- IV3: Hot reload funciona correctamente con nuevos estilos

---

### Story 6.3: Create Updated shadcn/ui Component Variants

**As a** developer,
**I want** crear variantes actualizadas de componentes shadcn/ui con el nuevo diseño,
**so that** tenemos componentes reutilizables que siguen el nuevo look.

#### Acceptance Criteria

1. Button variants actualizados:
   - Primary (azul brillante con glow effect)
   - Secondary (outline con fondo semi-transparente)
   - Ghost (transparente con hover state)
2. Card variants:
   - Glass card (semi-transparente con backdrop-blur)
   - Gradient card (con borde gradiente)
3. Badge variants con nuevos colores de íconos
4. Input/Textarea con estilos dark theme
5. Alert/Toast con nuevos colores de estado
6. Storybook o página de showcase de componentes creada
7. Componentes documentados con ejemplos de uso

#### Integration Verification

- IV1: Componentes antiguos aún funcionan (backward compatible)
- IV2: Tests de componentes UI pasan sin cambios
- IV3: Accesibilidad mantiene estándares (keyboard navigation, ARIA labels)

---

### Story 6.4: Redesign Landing Page (Hero, Features, Demo, SocialProof)

**As a** visitor,
**I want** ver una landing page moderna y atractiva,
**so that** me siento motivado a registrarme en la plataforma.

#### Acceptance Criteria

1. **Hero Section**:
   - Fondo con gradiente oscuro azul → púrpura
   - Headline con tipografía destacada (blanco, tamaño grande)
   - CTA button con efecto glow
   - Visual mejorado (reemplazar placeholder con diseño atractivo)
2. **Features Section**:
   - Cards con efecto glassmorphism
   - Iconos con colores distintivos (naranja, azul, magenta)
   - Layout en grid responsivo
3. **Demo Section**:
   - Video/screenshots con marco elegante
   - Fondo oscuro con contraste
4. **Social Proof**:
   - Testimonials con cards semi-transparentes
   - Logo grid si aplica
5. Animaciones sutiles (fade-in, slide-up) al scrollear
6. Mobile responsive mantenido
7. Lighthouse performance score ≥90

#### Integration Verification

- IV1: Links de navegación (register, login) funcionan correctamente
- IV2: Internacionalización (es/en) sigue funcionando
- IV3: SEO metadata no afectado negativamente

---

### Story 6.5: Apply New Design to Dashboard and Internal Pages

**As a** authenticated user,
**I want** ver una interfaz coherente en todas las páginas internas,
**so that** tengo una experiencia visual consistente en toda la plataforma.

#### Acceptance Criteria

1. **Dashboard Page**:
   - Fondo oscuro coherente con landing
   - Cards de uso con glassmorphism
   - Progress bars con nuevos colores
2. **Documents Page**:
   - Lista de documentos con cards actualizados
   - Upload area con diseño moderno
   - Status badges con nuevos colores
3. **Chat Page**:
   - Mensajes con burbujas estilizadas
   - Input area con glassmorphism
   - Sidebar (si existe) con fondo coherente
4. **Profile Page**:
   - Formularios con inputs dark theme
   - Badges de suscripción actualizados
5. Transiciones suaves entre páginas
6. Loading states con nuevos spinners/skeletons
7. Todas las páginas mobile responsive

#### Integration Verification

- IV1: Funcionalidad existente (upload, chat, profile edit) no afectada
- IV2: API calls y data fetching funcionan igual
- IV3: Tests E2E de flujos críticos pasan

---

### Story 6.6: Update Authentication Pages (Login/Register)

**As a** new user,
**I want** ver páginas de autenticación modernas y confiables,
**so that** tengo buena primera impresión de la plataforma.

#### Acceptance Criteria

1. Login page:
   - Fondo oscuro con gradiente sutil
   - Form con inputs glassmorphism
   - CTA button destacado
   - Link a register visible
2. Register page:
   - Diseño coherente con login
   - Form multi-step si aplica (opcional)
   - Validación visual mejorada
3. Password reset (si existe):
   - Diseño coherente
4. Error messages con nuevos colores de alerta
5. Success states visuales
6. Mobile optimizado
7. Accesibilidad mantenida (form labels, ARIA)

#### Integration Verification

- IV1: Flujos de autenticación funcionan correctamente
- IV2: JWT token storage y sesión no afectados
- IV3: Redirecciones post-login funcionan

---

### Story 6.7: Update Layout Components (Navbar, Footer, Sidebar)

**As a** user,
**I want** componentes de layout coherentes con el nuevo diseño,
**so that** la navegación es intuitiva y visualmente atractiva.

#### Acceptance Criteria

1. **MarketingNavbar**:
   - Fondo semi-transparente con backdrop-blur
   - Logo actualizado (si aplica)
   - Links con hover states modernos
   - Language selector estilizado
2. **Footer**:
   - Fondo oscuro coherente
   - Links organizados y estilizados
   - Social icons si aplica
3. **Dashboard Layout** (preparación para Story 7.x):
   - Container básico actualizado
   - Espacios para futura navegación
4. Mobile menu hamburger (si existe):
   - Animación suave
   - Fondo con glassmorphism
5. Sticky navbar funcionando correctamente
6. Transitions entre estados (scroll, mobile menu)

#### Integration Verification

- IV1: Links de navegación funcionan correctamente
- IV2: Language switching no afectado
- IV3: Layout responsive no roto

---

### Story 6.8: Implement Accessibility and Color Contrast Validation

**As a** user with accessibility needs,
**I want** que la plataforma sea accesible con el nuevo diseño,
**so that** puedo usar todas las funcionalidades sin barreras.

#### Acceptance Criteria

1. Contraste de colores validado con herramientas (WAVE, axe DevTools):
   - Todos los textos cumplen WCAG AA (4.5:1 normal, 3:1 large text)
   - Estados de focus visibles y con suficiente contraste
2. Keyboard navigation funcional:
   - Tab order lógico
   - Focus indicators visibles en todos los elementos interactivos
3. Screen reader testing:
   - ARIA labels correctos
   - Landmarks apropiados
   - Imágenes con alt text
4. Motion y animaciones:
   - Respetan prefers-reduced-motion
   - No causan mareos (animaciones sutiles)
5. Form validation accesible:
   - Errores anunciados a screen readers
   - Campos requeridos marcados
6. Report de accesibilidad generado y aprobado
7. Documentación de standards de accesibilidad actualizada

#### Integration Verification

- IV1: Tests automatizados de accesibilidad pasan (jest-axe)
- IV2: Usuarios existentes pueden completar flujos críticos sin problemas
- IV3: Lighthouse accessibility score ≥95

---

### Story 6.9: Performance Optimization and Bundle Size Verification

**As a** developer/user,
**I want** que el nuevo diseño no degrade el performance,
**so that** la plataforma sigue siendo rápida y eficiente.

#### Acceptance Criteria

1. Lighthouse performance audit:
   - Performance score ≥90 (desktop y mobile)
   - FCP (First Contentful Paint) ≤2s
   - LCP (Largest Contentful Paint) ≤2.5s
2. Bundle size analysis:
   - CSS bundle incremento ≤15%
   - JS bundle no afectado (o reducido si se optimiza)
3. Imágenes optimizadas:
   - Formatos modernos (WebP, AVIF)
   - Lazy loading implementado
   - Tamaños apropiados con srcset
4. Critical CSS inlined para landing page
5. Fonts optimizados:
   - Subset si es custom font
   - font-display: swap
6. Build time no aumentado >20%
7. Performance budget documentado

#### Integration Verification

- IV1: Tiempo de carga inicial no degradado
- IV2: Interactividad (TTI) mantenida o mejorada
- IV3: Streaming de chat no afectado por nuevos estilos

---

### Story 6.10: Create Design System Documentation

**As a** developer (presente o futuro),
**I want** documentación clara del nuevo sistema de diseño,
**so that** puedo mantener coherencia al crear nuevos componentes.

#### Acceptance Criteria

1. Documento `design-system.md` en `/docs` con:
   - Paleta de colores completa con códigos hex/rgb
   - Tipografía (families, sizes, weights)
   - Spacing scale
   - Component guidelines
   - Do's and Don'ts visuales
2. Storybook o página `/design-system` showcasing:
   - Todos los componentes UI
   - Variantes y estados
   - Código de ejemplo
3. Figma file o similar (opcional pero recomendado):
   - Design tokens exportados
   - Component library
4. Contributing guidelines actualizadas:
   - Cómo usar design tokens
   - Cómo crear nuevos componentes
   - Checklist de accesibilidad
5. Comparación before/after documentada con screenshots
6. Design system versionado (v2.0)

#### Integration Verification

- IV1: Documentación es fácil de encontrar y entender
- IV2: Ejemplos de código funcionan copy-paste
- IV3: Nuevos desarrolladores pueden crear componentes coherentes siguiendo la doc

---

## Compatibility Requirements

- ✅ **CR1**: Todos los componentes existentes deben seguir funcionando sin breaking changes (o con migración clara documentada)
- ✅ **CR2**: Sistema de internacionalización (next-intl) no debe ser afectado
- ✅ **CR3**: Tests existentes deben pasar sin modificaciones (o con updates mínimos documentados)
- ✅ **CR4**: Build process y deployment no deben cambiar significativamente

---

## Risk Assessment and Mitigation

### Technical Risks

**Risk 1**: Romper componentes existentes al cambiar estilos
**Mitigation**:
- Usar feature flags para activar nuevo diseño gradualmente
- Tests visuales de regresión (Percy, Chromatic)
- Mantener clases antiguas temporalmente con deprecation warnings

**Risk 2**: Performance degradation por CSS adicional
**Mitigation**:
- Purge CSS agresivo con Tailwind
- Code splitting por página
- Critical CSS inlining
- Performance budgets en CI/CD

**Risk 3**: Accesibilidad comprometida con tema oscuro
**Mitigation**:
- Validación automática en CI (jest-axe, lighthouse)
- Manual testing con screen readers
- Contraste validation tools

### Integration Risks

**Risk 4**: Conflictos con shadcn/ui updates futuros
**Mitigation**:
- Usar custom variants en lugar de override
- Documentar modificaciones claramente
- Mantener compatibilidad con shadcn CLI

### Rollback Plan

1. **Preparación**: Crear branch `design-v1-backup` antes de merge
2. **Feature Flag**: Implementar `ENABLE_NEW_DESIGN` env variable
3. **Rollback Steps** (si es necesario):
   - Revert commits específicos
   - Toggle feature flag a `false`
   - Deploy versión anterior desde backup branch
4. **Data**: No hay cambios de DB, rollback es solo frontend
5. **Estimación**: Rollback completo en <2 horas

---

## Definition of Done

- ✅ Todas las 10 stories completadas con criterios de aceptación cumplidos
- ✅ Landing page y páginas internas con nuevo diseño aplicado
- ✅ Lighthouse scores: Performance ≥90, Accessibility ≥95
- ✅ Contraste de colores WCAG AA validado en todas las páginas
- ✅ Tests de regresión pasan
- ✅ Documentación de design system completa
- ✅ Performance budgets cumplidos
- ✅ Stakeholders aprueban el diseño final
- ✅ No regresiones en funcionalidad existente

---

## Dependencies and Sequencing

**Prerequisites:**
- Ninguno (esta es una épica foundational para Epic 7)

**Blocks:**
- **Epic 7**: Navigation & Document Management (debe usar el nuevo diseño)

**Recommended Story Order:**
1. **6.1** → 6.2 → 6.3 (Foundation: tokens, config, components)
2. **6.4** → 6.6 (Landing y auth - primera impresión)
3. **6.5** → 6.7 (Internal pages y layouts)
4. **6.8** → 6.9 → 6.10 (Quality assurance y documentación)

---

## Success Metrics

**Quantitative:**
- Lighthouse Performance: ≥90
- Lighthouse Accessibility: ≥95
- Color Contrast Ratio: 100% compliance WCAG AA
- Bundle Size Increase: ≤15%
- Build Time Increase: ≤20%

**Qualitative:**
- Stakeholder approval del diseño visual
- Positive user feedback (piloto si disponible)
- Coherencia visual en todas las páginas (QA review)

---

## Handoff Notes for Development Team

**Key Technical Considerations:**

1. **Tailwind v4**: Esta versión tiene cambios en configuración vs v3, verificar docs actualizadas
2. **Gradientes**: Usar `bg-gradient-to-*` de Tailwind + custom properties para gradientes complejos
3. **Glassmorphism**: Combinar `backdrop-blur` + `bg-opacity` para efecto cristal
4. **Animaciones**: `tw-animate-css` ya está en dependencies, usar para transiciones
5. **Testing**: Agregar visual regression tests para evitar romper diseño en futuras PRs

**Integration Points to Watch:**
- `apps/web/src/components/ui/*` - Componentes base shadcn/ui
- `apps/web/src/app/globals.css` - Estilos globales y custom properties
- Next.js App Router layouts - Cascada de estilos entre layouts
- i18n - Asegurar textos visibles con nuevo contraste de colores

**Questions for PM/Designer:**
1. ¿Hay logo actualizado disponible para el nuevo diseño?
2. ¿Preferencia de tipografía custom o system fonts?
3. ¿Animaciones deben ser sutiles o más prominentes?
4. ¿Tema claro será implementado en futuro? (si sí, preparar arquitectura)

---

**End of Epic 6 Documentation**
