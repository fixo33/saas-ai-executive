# Propuestas de Rediseño - Group Selector para Chat

## Problema Actual

El componente `GroupSelector` actual presenta varios issues de UX/UI:
- Ocupa demasiado espacio vertical (2 líneas: indicador + botón + badges)
- El fondo del contenedor puede ser visualmente molesto
- El diseño no es optimizado para el flujo de chat
- Falta de compacidad visual

## Propuestas de Rediseño

---

## Propuesta 1: Selector Compacto tipo Slack

### Concepto
Un enfoque minimalista inspirado en el selector de canales de Slack, con un solo botón que muestra el estado actual y expande en popover.

### Características
- **Botón único**: "🔍 All docs" o "🔍 3 groups"
- **Popover limpio** con checkboxes y búsqueda
- **Badges pequeños** solo para grupos seleccionados
- **Sin fondo visible** en estado colapsado
- **Animación suave** al abrir/cerrar

### Ventajas
- Mínimo espacio vertical (1 línea)
- Estado claro y conciso
- Fácil de entender
- Accesible con teclado

### Descripción Visual
```
┌─────────────────────────────────────┐
│ 🔍 All docs ▼                       │
│ ┌─ Popover (64x256px) ─────────┐    │
│ │ ☑ All documents             │    │
│ │ ☐ 📁 Marketing (12 docs)    │    │
│ │ ☐ 📊 Analytics (8 docs)     │    │
│ │ ☐ 🎨 Design (15 docs)       │    │
│ └─────────────────────────────┘    │
└─────────────────────────────────────┘
```

### Código Key
```tsx
// Botón principal
<Button variant="ghost" size="sm" className="h-8 px-2">
  <Search className="h-4 w-4 mr-1" />
  {selectedGroupIds.length === 0 ? "All docs" : `${selectedGroupIds.length} groups`}
  <ChevronDown className="h-3 w-3 ml-1" />
</Button>

// Popover optimizado
<PopoverContent className="w-64 p-0" align="start">
  <ScrollArea className="h-64">
    <div className="p-2">
      {/* Lista de grupos */}
    </div>
  </ScrollArea>
</PopoverContent>
```

---

## Propuesta 2: Toggle Pills tipo Figma

### Concepto
Botones de toggle horizontales inspirados en los layers de Figma, muy visual y compacto.

### Características
- **Píldoras horizontales**: "All docs" | "Marketing" | "Analytics"
- **Selección múltiple** con visual claro
- **Muy poco espacio** vertical (32px)
- **Estilo moderno** con bordes redondeados
- **Responsive** - colapsa en móvil

### Ventajas
- Muy compacto
- Estado visual inmediato
- Fácil selección/deselección
- Moderno y atractivo

### Descripción Visual
```
┌─────────────────────────────────────────────────────────┐
│ [All docs] [📁 Marketing] [📊 Analytics] [🎨 Design]    │
│  (selected)     (selected)        (selected)           │
└─────────────────────────────────────────────────────────┘
```

### Código Key
```tsx
// Container horizontal
<div className="flex items-center gap-1 p-2 border-b">
  <Button
    variant={selectedGroupIds.length === 0 ? "default" : "outline"}
    size="sm"
    onClick={() => setSelectedGroupIds([])}
    className="h-7"
  >
    All docs
  </Button>

  {groups.map(group => (
    <Button
      key={group.id}
      variant={selectedGroupIds.includes(group.id) ? "default" : "outline"}
      size="sm"
      onClick={() => handleGroupToggle(group.id)}
      className="h-7"
    >
      {group.icon} {group.name}
    </Button>
  ))}
</div>
```

---

## Propuesta 3: Inline Selector tipo Notion

### Concepto
Selector en línea que se integra con el input de mensaje, similar al sistema @mentions de Notion.

### Características
- **Prefijo "@docs"** o "@marketing" antes del input
- **Autocompletado** al escribir "@"
- **Cero espacio extra** - se integra con el input
- **Muy fluido** para usuarios avanzados
- **Sugerencia inteligente** de grupos

### Ventajas
- Cero impacto en el espacio
- Flujo natural de escritura
- Rápido para usuarios frecuentes
- Integración perfecta con chat

### Descripción Visual
```
┌─────────────────────────────────────────────────────────┐
│ @docs What are our Q3 marketing strategies?             │
│ ^^^^^                                               │
│ ┌─ Suggestions ──────────────────────────────────┐     │
│ │ @docs - All documents                        │     │
│ │ @marketing - Marketing materials (12 docs)    │     │
│ │ @analytics - Reports & data (8 docs)         │     │
│ └───────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────┘
```

### Código Key
```tsx
// Input con autocompletado
<div className="relative">
  <Input
    value={message}
    onChange={handleInputChange}
    placeholder="Type @ to select groups..."
    className="pr-10"
  />

  {showSuggestions && (
    <div className="absolute bottom-full left-0 mb-2 bg-background border rounded-lg shadow-lg p-2 z-50">
      {filteredGroups.map(group => (
        <div
          key={group.id}
          className="p-2 hover:bg-accent rounded cursor-pointer"
          onClick={() => selectGroup(group)}
        >
          @{group.name} - {group.document_count} docs
        </div>
      ))}
    </div>
  )}
</div>
```

---

## Propuesta 4: Collapsible Section

### Concepto
Sección plegable con icono animado, similar a los collapsible panels de VS Code.

### Características
- **Header compacto** con icono ▼ que se expande/colapsa
- **Estado conciso**: "🔍 Search scope: All docs"
- **Expande para mostrar** selección completa
- **Animación suave** al abrir/cerrar
- **Ahorro máximo** de espacio

### Ventajas
- Máximo ahorro de espacio
- Estado siempre visible pero minimalista
- Expande solo cuando es necesario
- Satisfactorio visualmente (micro-interactions)

### Descripción Visual
```
┌─────────────────────────────────────────────────────────┐
│ 🔍 Search scope: All docs ▼                             │
│ ┌─ Expanded View ─────────────────────────────────┐    │
│ │ ☑ All documents                               │    │
│ │ ☑ 📁 Marketing (12 docs)                      │    │
│ │ ☐ 📊 Analytics (8 docs)                       │    │
│ │ ☐ 🎨 Design (15 docs)                         │    │
│ └─────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────┘
```

### Código Key
```tsx
// Collapsible header
<div className="flex items-center justify-between p-2 border-b">
  <div className="flex items-center gap-2">
    <Search className="h-4 w-4" />
    <span className="text-sm">
      Search scope: {selectedGroupIds.length === 0 ? "All docs" : `${selectedGroupIds.length} groups`}
    </span>
  </div>

  <Button
    variant="ghost"
    size="sm"
    onClick={() => setIsExpanded(!isExpanded)}
    className="h-6 w-6 p-0"
  >
    <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
  </Button>
</div>

// Expandable content
{isExpanded && (
  <div className="p-2 border-b">
    {/* Checkboxes de grupos */}
  </div>
)}
```

---

## Comparación de Propuestas

| Propuesta | Espacio Vertical | Usabilidad | Complejidad | Accesibilidad | Estilo |
|-----------|------------------|------------|-------------|---------------|---------|
| 1. Slack | 1 línea | Alta | Baja | Excelente | Minimalista |
| 2. Figma | 1 línea | Muy Alta | Media | Buena | Moderno |
| 3. Notion | 0 líneas | Media | Alta | Media | Integrado |
| 4. Collapsible | 1-4 líneas | Alta | Baja | Excelente | Funcional |

## Recomendaciones

### Para implementación inmediata:
- **Propuesta 1 (Slack)** - Mejor balance de simplicidad y funcionalidad
- **Propuesta 4 (Collapsible)** - Si prefieres máximo control de espacio

### Para experiencia premium:
- **Propuesta 2 (Figma)** - Más visual y moderna
- **Propuesta 3 (Notion)** - Para usuarios avanzados

---

## Próximos Pasos

1. **Seleccionar propuesta** preferida
2. **Crear componente** con la nueva interfaz
3. **Mantener estado** actual del chat store
4. **Testear accesibilidad** y responsive behavior
5. **Actualizar documentación** del design system

## Consideraciones Técnicas

- Todas las propuestas mantienen **compatibilidad** con `useChatStore`
- Se preservan **todas las funciones** actuales (selección múltiple, búsqueda, etc.)
- **Glassmorphism style** se mantiene en todas las variantes
- **Responsive design** considerado para todas las propuestas
- **Performance** optimizada con React.memo y useMemo