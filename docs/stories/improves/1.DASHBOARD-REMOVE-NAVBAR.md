# USER STORY: Remover Navbar del Dashboard Panel

**Story ID:** DASHBOARD-REMOVE-NAVBAR
**Prioridad:** Medium
**Story Points:** 3
**Tipo:** Enhancement / Refactoring
**Status:** Pending
**Created:** 2025-11-02

---

## Descripción

Como usuario del panel administrativo, quiero que se elimine el navbar superior (DashboardNavbar) ya que toda la funcionalidad necesaria está disponible en el sidebar. Esto simplificará la interfaz y hará mejor uso del espacio disponible.

## Alcance

🔒 **IMPORTANTE:** Este cambio SOLO afecta al dashboard panel. El navbar de la landing page (`MarketingNavbar`) permanece intacto.

## Aceptación Criteria

- [ ] El `DashboardNavbar` component se remueve completamente del layout del dashboard
- [ ] El `MarketingNavbar` de la landing page sigue funcionando correctamente (sin cambios)
- [ ] El sidebar contiene todas las opciones necesarias:
  - Perfil y logout accesibles desde el menú del usuario
  - Navigation a Documents y Usage & Limits
  - Toggle/collapse functionality del sidebar
- [ ] El padding superior (`pt-16`) se remueve de la sección main content del dashboard
- [ ] El dashboard utiliza el espacio completo sin navbar superior
- [ ] Responsive design sigue funcionando correctamente (mobile y desktop)
- [ ] No hay broken links o funcionalidad perdida en el dashboard
- [ ] Logout funciona correctamente desde el sidebar
- [ ] Landing page navbar permanece visible y funcional

## Tareas de Implementación

### 1. Actualizar Dashboard Layout (SOLO DASHBOARD)
**Archivo:** `apps/web/src/app/[locale]/(dashboard)/layout.tsx`

- [ ] Remover import de `DashboardNavbar`
- [ ] Remover el `<DashboardNavbar />` component del JSX
- [ ] Ajustar estructura del flex layout
- [ ] Remover `pt-16` del main content (era para espaciado del navbar fijo)

### 2. Revisar Sidebar Completeness
**Archivo:** `apps/web/src/components/layout/DashboardSidebar.tsx`

- [ ] Verificar que el user dropdown contiene:
  - Profile link ✓
  - Settings link ✓
  - Logout button ✓

### 3. Actualizar Estilos CSS

- [ ] Remover `z-40` del navbar si aplica
- [ ] Ajustar max-width del contenido principal si es necesario
- [ ] Asegurar que el sidebar tiene suficiente altura (`h-screen`)

### 4. Testing - Dashboard ONLY

- [ ] Verificar responsive design en mobile
- [ ] Verificar responsive design en desktop
- [ ] Verificar que profile page se ve correctamente
- [ ] Verificar logout desde sidebar en todas las páginas del dashboard
- [ ] ✅ Verificar que landing page navbar NO se afectó
- [ ] ✅ Verificar que no hay broken links

## Archivos NO Modificados

- ✅ `MarketingNavbar.tsx` (landing page) - NO TOUCH
- ✅ `apps/web/src/app/[locale]/layout.tsx` (root layout) - NO TOUCH
- ✅ Cualquier archivo fuera de la carpeta `(dashboard)` - NO TOUCH

## Archivos Afectados

| Archivo | Acción |
|---------|--------|
| `apps/web/src/app/[locale]/(dashboard)/layout.tsx` | MODIFICAR |
| `apps/web/src/components/layout/DashboardNavbar.tsx` | ELIMINAR/REMOVER IMPORT |
| `apps/web/src/components/layout/DashboardSidebar.tsx` | VERIFICAR |

## Notas Técnicas

### Separación de Navbars
- **Landing:** `MarketingNavbar` - completamente independiente
- **Dashboard:** `DashboardNavbar` - SOLO en el dashboard layout
- **Root:** Ninguno - layout global no tiene navbar

### Layout Structure

**Antes:**
```
flex h-screen
└── [Sidebar | [DashboardNavbar | Main Content]]
```

**Después:**
```
flex h-screen
└── [Sidebar | Main Content]
```

### Cambios Visuales
- El navbar de 64px (`h-16`) desaparece
- El main content expande vertically
- El sidebar permanece igual (toggle/collapse funcionan igual)

## Información Técnica

### DashboardNavbar (a remover)
- **Ubicación:** `apps/web/src/components/layout/DashboardNavbar.tsx`
- **Altura:** h-16 (64px)
- **Z-index:** z-40
- **Estado:** Fixed, top navbar con glassmorphism
- **Funcionalidad:**
  - Hamburger menu (toggle sidebar en mobile)
  - Logo que enlaza a `/chat`
  - Page title dinámico
  - Language selector
  - User avatar dropdown
  - Logout button

### DashboardSidebar (verificar completeness)
- **Ubicación:** `apps/web/src/components/layout/DashboardSidebar.tsx`
- **Ancho:** w-[260px] (expandido) o w-16 (colapsado)
- **Funcionalidad existente:**
  - Header collapsible con toggle
  - New Chat button
  - Recent Chat Sessions
  - Navigation Links (Documents, Usage & Limits)
  - User Info Section con dropdown
    - Profile
    - Settings
    - Logout
  - Responsive mobile/desktop

### Dashboard Layout Actual
- **Ubicación:** `apps/web/src/app/[locale]/(dashboard)/layout.tsx`
- **Main content padding:** pt-16 (para hacer space al navbar fijo)
- **Estructura:** flex h-screen con Sidebar y Main area

## Notas Importantes

- El sidebar ya contiene el user dropdown con profile y logout
- No habrá page title dinámico visible después del cambio (se mostraba en navbar)
- El language selector está en el navbar actual - si es necesario, mantenerlo en sidebar
- Mobile responsive sigue siendo soportado por el hamburger menu del sidebar
- El logout debe funcionar correctamente desde el sidebar en todas las rutas

## Criterios de Aceptación Expandidos

### Visual
- ✓ Navbar desaparece completamente
- ✓ Sidebar ocupa todo el lado izquierdo (mobile overlay o fixed desktop)
- ✓ Main content expande y utiliza espacio completo

### Funcional
- ✓ Logout funciona desde sidebar en todas las rutas del dashboard
- ✓ Profile navegación funciona
- ✓ Sidebar toggle/collapse sigue funcionando
- ✓ Mobile hamburger menu sigue funcionando
- ✓ Landing page no se afecta

### Performance
- ✓ No hay componentes innecesarios renderizándose
- ✓ No hay aumento en bundle size

## Estimaciones

- **Tiempo estimado:** 30-45 minutos
- **Story Points:** 3
- **Bloqueadores:** Ninguno
- **Dependencias:** Ninguna
- **Risk Level:** Muy bajo (cambio aislado al dashboard)

---

**Última actualización:** 2025-11-02
