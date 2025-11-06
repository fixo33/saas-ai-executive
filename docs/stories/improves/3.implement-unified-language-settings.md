# User Story: Implementar Configuración Unificada de Idioma

## 📋 Resumen Ejecutivo

Actualmente, el cambio de idioma está disponible en **múltiples ubicaciones** del panel (navbar, settings, usage, documentos, etc.), lo que crea confusión y comportamientos inconsistentes. El objetivo es centralizar la configuración de idioma **SOLO en la página de Settings** para usuarios dentro del panel, mientras que la landing page mantiene su selector independiente.

**Requisitos principales**:
1. Settings page será el **único lugar** para cambiar idioma dentro del panel
2. Cambiar idioma en Settings debe persistir en `language_preference` del usuario
3. El asistente debe priorizar el idioma guardado del usuario (no solo el de la URL)
4. Toda la UI debe estar internacionalizada (incluyendo la página de Settings)
5. Landing page mantiene su selector de idioma independiente

---

## 🔍 Estado Actual (Investigación Completada)

### A. Ubicaciones ACTUALES donde se puede cambiar idioma

| Ubicación | Archivo | Componente | Status |
|-----------|---------|-----------|--------|
| **Landing Page** | `apps/web/src/components/layout/LanguageSelectorCompact.tsx` | LanguageSelectorCompact | ✅ Funcional |
| **Login Page** | `apps/web/src/app/[locale]/(auth)/login/page.tsx` | LanguageSelector | ✅ Funcional |
| **Register Page** | `apps/web/src/app/[locale]/(auth)/register/page.tsx` | LanguageSelector | ✅ Funcional |
| **Dashboard Navbar** | `apps/web/src/components/layout/DashboardNavbar.tsx` | LanguageSelectorCompact | ✅ Funcional (DEBE REMOVERSE) |
| **Usage Page** | `apps/web/src/app/[locale]/(dashboard)/usage/page.tsx` | LanguageSelector | ✅ Funcional (DEBE REMOVERSE) |
| **Documents Page** | `apps/web/src/app/[locale]/(dashboard)/documents/DocumentsPageClient.tsx` | LanguageSelector | ✅ Funcional (DEBE REMOVERSE) |
| **Settings Page** | `apps/web/src/app/[locale]/(dashboard)/settings/SettingsPageClient.tsx` | State local no funcional | ❌ INCOMPLETO |

### B. Estructura I18N Actual

```
✅ Framework: next-intl (configurado correctamente)
✅ Locales: ['es', 'en']
✅ Default locale: 'es'
✅ Archivos de traducción:
   - apps/web/messages/es.json (382 líneas)
   - apps/web/messages/en.json (382 líneas)
✅ Configuración:
   - apps/web/src/i18n/config.ts
   - apps/web/src/i18n/routing.ts
   - apps/web/src/i18n/request.ts
   - middleware.ts (maneja routing de locales)
```

### C. Backend - Soporte de Idioma

```python
# apps/api/routers/generation.py

class GenerateRequest(BaseModel):
    query_text: str
    language: str = Field(default='es', pattern="^(es|en)$")
    session_id: str
    # ... otros campos

# El lenguaje se pasa a:
- StrategicResponsePrompt.render(language='es'|'en')
- GeneralKnowledgePrompt.render(language='es'|'en')
```

**Estado**: ✅ El backend ya acepta y respeta el parámetro `language`

### D. Base de Datos

```sql
-- Tabla: users
-- Campo: language_preference (VARCHAR)
-- Status: ❌ Campo existe pero NO se usa
-- Problema: Nunca se actualiza ni se usa para determinar el idioma de respuestas
```

### E. Textos No Internacionalizados (Hardcoded)

**SettingsPageClient.tsx** - 28+ strings en inglés:
- "Settings", "Manage your account settings and preferences"
- "Profile Settings", "Update your personal information..."
- "Full Name", "Email Address", "Company"
- "Save Profile Changes"
- "Appearance", "Customize the look and feel..."
- "Language", "English", "Español"
- "Security", "Manage your account security..."
- "Change Password", "Update your account password"
- "Two-Factor Authentication", "Add an extra layer of security..."
- "Coming Soon"
- "Data & Privacy", "Manage your data and privacy settings"
- "Export Data", "Download all your documents..."
- "Delete Account", "Permanently delete your account..."
- Y más...

**Error Pages** - `apps/web/src/app/[locale]/(dashboard)/chat/error.tsx`:
- Textos hardcoded con condicional `locale === 'es'`

### F. Flujo Actual de Idioma

```
URL: /es/chat
  ↓
useLocale() → 'es'
  ↓
ChatInterface envía: { language: 'es', ... }
  ↓
Backend: StrategicResponsePrompt.render(language='es')
  ↓
Respuesta en español
```

**Problema**: Ignora `user.language_preference` completamente.

---

## ✅ Cambios Necesarios

### Cambio 1: Internacionalizar SettingsPageClient.tsx

**Archivo**: `apps/web/src/app/[locale]/(dashboard)/settings/SettingsPageClient.tsx`

**Acciones**:
- [ ] Importar `useTranslations` de `next-intl`
- [ ] Reemplazar todos los 28+ strings hardcoded con claves i18n
- [ ] Seguir la estructura existente en `apps/web/messages/es.json` y `en.json`

**Ejemplo de lo que debe cambiar**:
```tsx
// ANTES (línea 25):
<h1 className="text-3xl font-bold">Settings</h1>

// DESPUÉS:
const t = useTranslations('settings');
<h1 className="text-3xl font-bold">{t('title')}</h1>
```

**Claves i18n requeridas en messages/es.json y en.json**:
```json
{
  "settings": {
    "title": "Configuración",
    "description": "Gestiona la configuración de tu cuenta y preferencias",
    "profile": {
      "title": "Configuración de Perfil",
      "description": "Actualiza tu información personal y detalles de la cuenta",
      "fullName": "Nombre Completo",
      "email": "Correo Electrónico",
      "company": "Empresa",
      "saveChanges": "Guardar Cambios"
    },
    "appearance": {
      "title": "Apariencia",
      "description": "Personaliza el aspecto de tu panel",
      "language": "Idioma",
      "english": "English",
      "spanish": "Español"
    },
    "security": {
      "title": "Seguridad",
      "description": "Gestiona la seguridad de tu cuenta",
      "changePassword": "Cambiar Contraseña",
      "changePasswordDesc": "Actualiza la contraseña de tu cuenta",
      "changeButton": "Cambiar",
      "twoFactor": "Autenticación de Dos Factores",
      "twoFactorDesc": "Añade una capa extra de seguridad...",
      "comingSoon": "Próximamente"
    },
    "dataPrivacy": {
      "title": "Datos y Privacidad",
      "description": "Gestiona tu información y configuración de privacidad",
      "exportData": "Exportar Datos",
      "exportDataDesc": "Descarga todos tus documentos...",
      "exportButton": "Exportar",
      "deleteAccount": "Eliminar Cuenta",
      "deleteAccountDesc": "Elimina permanentemente tu cuenta...",
      "deleteButton": "Eliminar"
    }
  }
}
```

### Cambio 2: Crear/Actualizar Endpoint API para Guardar Preferencia de Idioma

**Nuevo endpoint**: `POST /api/users/{user_id}/language-preference`

**Backend**: `apps/api/routers/users.py` (crear si no existe)

```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

router = APIRouter(prefix="/users", tags=["users"])

@router.post("/{user_id}/language-preference")
async def set_language_preference(
    user_id: str,
    language: str,  # 'es' o 'en'
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Actualiza la preferencia de idioma del usuario.

    Validaciones:
    - Solo el usuario autenticado puede actualizar su propia preferencia
    - Language debe ser 'es' o 'en'
    - Debe guardarse en user.language_preference
    """
    # Validar que el usuario autenticado sea dueño de la preferencia
    if current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden")

    # Validar idioma
    if language not in ['es', 'en']:
        raise HTTPException(status_code=400, detail="Invalid language")

    # Actualizar en BD
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.language_preference = language
    db.commit()

    return {"status": "success", "language_preference": language}
```

**Incluir en**: `apps/api/main.py` o estructura de routers actual

### Cambio 3: Actualizar SettingsPageClient para Guardar Preferencia

**Archivo**: `apps/web/src/app/[locale]/(dashboard)/settings/SettingsPageClient.tsx`

**Acciones**:
- [ ] Obtener el usuario autenticado (probablemente ya lo hace)
- [ ] Reemplazar `useState('en')` con la preferencia actual del usuario
- [ ] Crear función `handleLanguageChange()` que:
  1. Actualice el estado local
  2. Haga POST a `/api/users/{userId}/language-preference`
  3. Actualice `language_preference` en el contexto del usuario (si existe)
  4. **NO cambie la URL de navegación** (la landing page lo hace, settings NO debe hacerlo)

**Pseudocódigo**:
```tsx
const [language, setLanguage] = useState(user?.language_preference || 'es');

const handleLanguageChange = async (newLanguage: 'es' | 'en') => {
  try {
    const response = await fetch(
      `/api/users/${user.id}/language-preference`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: newLanguage })
      }
    );

    if (response.ok) {
      setLanguage(newLanguage);
      // Opcionalmente: invalidar cache de usuario si existe
      // queryClient.invalidateQueries(['user']);
    }
  } catch (error) {
    // Mostrar error al usuario
    console.error('Error updating language preference:', error);
  }
};
```

### Cambio 4: Remover Selectores de Idioma de Otras Ubicaciones

**Archivos a modificar**:

1. **DashboardNavbar.tsx**
   - Remover importación y renderización de `<LanguageSelectorCompact />`
   - Remover cualquier lógica relacionada con cambio de idioma

2. **Usage Page** (`apps/web/src/app/[locale]/(dashboard)/usage/page.tsx`)
   - Remover importación y renderización de `<LanguageSelector />`
   - Remover cualquier lógica relacionada con cambio de idioma

3. **DocumentsPageClient.tsx** (`apps/web/src/app/[locale]/(dashboard)/documents/DocumentsPageClient.tsx`)
   - Remover importación y renderización de `<LanguageSelector />`
   - Remover cualquier lógica relacionada con cambio de idioma

**Nota**: Mantener selectores en:
- ✅ Landing page (LanguageSelectorCompact)
- ✅ Login page (LanguageSelector)
- ✅ Register page (LanguageSelector)

### Cambio 5: Actualizar Frontend ChatInterface para Usar language_preference

**Archivo**: `apps/web/src/components/chat/ChatInterface.tsx` (o equivalente)

**Acciones**:
- [ ] Obtener `user.language_preference` del usuario autenticado
- [ ] Usar `language_preference` si existe, sino fallback a `useLocale()`
- [ ] Enviar en cada request al backend:

```tsx
const language = user?.language_preference || locale;

const response = await fetch(`${API_URL}/chat/stream`, {
  method: 'POST',
  body: JSON.stringify({
    content: messageContent,
    language: language,  // Ahora usa preference, no locale de URL
    // ... otros campos
  }),
});
```

### Cambio 6: Internacionalizar Error Pages

**Archivos**:
- `apps/web/src/app/[locale]/(dashboard)/chat/error.tsx`
- `apps/web/src/app/[locale]/(dashboard)/chat/[sessionId]/error.tsx`

**Acciones**:
- [ ] Remover condicionales `locale === 'es' ? ... : ...`
- [ ] Importar `useTranslations()` de `next-intl`
- [ ] Usar claves i18n para textos de error

**Ejemplo**:
```tsx
// ANTES:
const message = locale === 'es'
  ? 'Error al cargar la conversación'
  : 'Error loading conversation';

// DESPUÉS:
const t = useTranslations('errors');
const message = t('loadingConversation');
```

**Claves requeridas en messages/es.json**:
```json
{
  "errors": {
    "loadingConversation": "Error al cargar la conversación",
    "tryAgain": "Intentar de nuevo",
    "returnToChat": "Volver al chat",
    // ... otros errores
  }
}
```

### Cambio 7: Agregar Claves i18n Faltantes

**Actualizar**: `apps/web/messages/es.json` y `apps/web/messages/en.json`

Agregar estructura completa de `settings` (ver Cambio 1) y `errors` (ver Cambio 6).

---

## 🛠️ Instrucciones Detalladas para el Developer

### Paso 1: Internacionalizar SettingsPageClient.tsx

```bash
# Archivo: apps/web/src/app/[locale]/(dashboard)/settings/SettingsPageClient.tsx

1. En la parte superior, agregar:
   import { useTranslations } from 'next-intl';

2. En el componente, agregar al inicio:
   const t = useTranslations('settings');

3. Reemplazar TODOS los strings hardcoded:
   - Línea 25: "Settings" → {t('title')}
   - Línea 26: "Manage..." → {t('description')}
   - Línea 37: "Profile Settings" → {t('profile.title')}
   - ... etc (ver lista completa abajo)

4. Reemplazar el selector de idioma local:
   // ANTES (línea 75-82):
   const [language, setLanguage] = useState('en');
   <select value={language} onChange={(e) => setLanguage(e.target.value)}>
     <option value="en">English</option>
     <option value="es">Español</option>
   </select>

   // DESPUÉS:
   const [language, setLanguage] = useState(user?.language_preference || 'es');

   const handleLanguageChange = async (newLanguage: string) => {
     try {
       const response = await fetch(
         `/api/users/${user.id}/language-preference`,
         {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ language: newLanguage })
         }
       );

       if (response.ok) {
         setLanguage(newLanguage);
         // Opcional: Toast de éxito
         // Opcional: Invalidar cache del usuario
       } else {
         console.error('Error updating language preference');
         // Mostrar error al usuario
       }
     } catch (error) {
       console.error('Error:', error);
     }
   };

   <select
     value={language}
     onChange={(e) => handleLanguageChange(e.target.value)}
   >
     <option value="en">{t('appearance.english')}</option>
     <option value="es">{t('appearance.spanish')}</option>
   </select>
```

### Paso 2: Agregar Claves i18n

```bash
# Archivo: apps/web/messages/es.json

Agregar después de la última clave existente (verificar estructura JSON):

"settings": {
  "title": "Configuración",
  "description": "Gestiona la configuración de tu cuenta y preferencias",
  "profile": {
    "title": "Configuración de Perfil",
    "description": "Actualiza tu información personal y detalles de la cuenta",
    "fullName": "Nombre Completo",
    "email": "Correo Electrónico",
    "company": "Empresa",
    "saveChanges": "Guardar Cambios"
  },
  "appearance": {
    "title": "Apariencia",
    "description": "Personaliza el aspecto de tu panel",
    "language": "Idioma",
    "english": "English",
    "spanish": "Español"
  },
  "security": {
    "title": "Seguridad",
    "description": "Gestiona la seguridad de tu cuenta y autenticación",
    "changePassword": "Cambiar Contraseña",
    "changePasswordDesc": "Actualiza la contraseña de tu cuenta",
    "changeButton": "Cambiar",
    "twoFactor": "Autenticación de Dos Factores",
    "twoFactorDesc": "Añade una capa extra de seguridad...",
    "comingSoon": "Próximamente"
  },
  "dataPrivacy": {
    "title": "Datos y Privacidad",
    "description": "Gestiona tu información y configuración de privacidad",
    "exportData": "Exportar Datos",
    "exportDataDesc": "Descarga todos tus documentos...",
    "exportButton": "Exportar",
    "deleteAccount": "Eliminar Cuenta",
    "deleteAccountDesc": "Elimina permanentemente tu cuenta...",
    "deleteButton": "Eliminar"
  }
}

# Archivo: apps/web/messages/en.json

"settings": {
  "title": "Settings",
  "description": "Manage your account settings and preferences",
  "profile": {
    "title": "Profile Settings",
    "description": "Update your personal information and account details",
    "fullName": "Full Name",
    "email": "Email Address",
    "company": "Company",
    "saveChanges": "Save Profile Changes"
  },
  "appearance": {
    "title": "Appearance",
    "description": "Customize the look and feel of your dashboard",
    "language": "Language",
    "english": "English",
    "spanish": "Español"
  },
  "security": {
    "title": "Security",
    "description": "Manage your account security and authentication",
    "changePassword": "Change Password",
    "changePasswordDesc": "Update your account password",
    "changeButton": "Change",
    "twoFactor": "Two-Factor Authentication",
    "twoFactorDesc": "Add an extra layer of security...",
    "comingSoon": "Coming Soon"
  },
  "dataPrivacy": {
    "title": "Data & Privacy",
    "description": "Manage your data and privacy settings",
    "exportData": "Export Data",
    "exportDataDesc": "Download all your documents...",
    "exportButton": "Export",
    "deleteAccount": "Delete Account",
    "deleteAccountDesc": "Permanently delete your account...",
    "deleteButton": "Delete"
  }
}
```

### Paso 3: Crear Endpoint Backend

```bash
# Archivo: apps/api/routers/users.py (crear si no existe)

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/api/users", tags=["users"])

class LanguagePreferenceRequest(BaseModel):
    language: str  # 'es' o 'en'

@router.post("/{user_id}/language-preference", status_code=200)
async def update_language_preference(
    user_id: str,
    request: LanguagePreferenceRequest,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    """
    Actualiza la preferencia de idioma del usuario.

    Solo el usuario autenticado puede actualizar su propia preferencia.
    Language debe ser 'es' o 'en'.
    """
    # Validar autenticación
    if str(current_user.id) != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot update another user's language preference"
        )

    # Validar idioma
    if request.language not in ['es', 'en']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Language must be 'es' or 'en'"
        )

    # Obtener y actualizar usuario
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    user.language_preference = request.language
    db.commit()
    db.refresh(user)

    return {
        "status": "success",
        "language_preference": user.language_preference
    }

# Agregar en main.py:
# app.include_router(users.router)
```

### Paso 4: Actualizar ChatInterface.tsx

```bash
# Archivo: apps/web/src/components/chat/ChatInterface.tsx (o similar)

# En el hook que envía mensajes, cambiar:

// ANTES:
const language = locale;

// DESPUÉS:
const language = user?.language_preference || locale;

# Y luego usar esta variable en el request:
const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/chat/stream`, {
  method: 'POST',
  body: JSON.stringify({
    content: messageContent,
    language: language,  // Usar la variable correcta
    // ... resto del body
  }),
});
```

### Paso 5: Remover Selectores de Otras Ubicaciones

```bash
# Archivo: apps/web/src/components/layout/DashboardNavbar.tsx

1. Buscar: <LanguageSelectorCompact />
2. Remover el componente y su importación
3. Remover lógica relacionada (si existe)

# Archivo: apps/web/src/app/[locale]/(dashboard)/usage/page.tsx

1. Buscar: <LanguageSelector />
2. Remover el componente y su importación
3. Remover lógica relacionada (si existe)

# Archivo: apps/web/src/app/[locale]/(dashboard)/documents/DocumentsPageClient.tsx

1. Buscar: <LanguageSelector />
2. Remover el componente y su importación
3. Remover lógica relacionada (si existe)
```

### Paso 6: Internacionalizar Error Pages

```bash
# Archivo: apps/web/src/app/[locale]/(dashboard)/chat/error.tsx

# ANTES:
'use client';
import { useLocale } from 'next-intl';

export default function ChatError() {
  const locale = useLocale();
  return (
    <div>
      <h1>
        {locale === 'es' ? 'Error al cargar la conversación' : 'Error loading conversation'}
      </h1>
    </div>
  );
}

# DESPUÉS:
'use client';
import { useTranslations } from 'next-intl';

export default function ChatError() {
  const t = useTranslations('errors');
  return (
    <div>
      <h1>{t('loadingConversation')}</h1>
    </div>
  );
}

# Lo mismo para: apps/web/src/app/[locale]/(dashboard)/chat/[sessionId]/error.tsx
```

### Paso 7: Verificar que el Campo de BD Existe

```bash
# En la migración de Prisma o en tu estructura de BD:

# Verificar que el modelo User tenga:
model User {
  id String @id
  // ... otros campos
  language_preference String? @default("es")
  // ...
}

# Si falta, crear migración:
# prisma migrate dev --name add_language_preference
```

---

## 📊 Checklist de Implementación

- [ ] **Cambio 1**: Internacionalizar SettingsPageClient.tsx
- [ ] **Cambio 2**: Crear endpoint `POST /api/users/{user_id}/language-preference`
- [ ] **Cambio 3**: Actualizar SettingsPageClient para guardar preferencia
- [ ] **Cambio 4**: Remover selectores de DashboardNavbar, Usage, DocumentsPageClient
- [ ] **Cambio 5**: Actualizar ChatInterface para usar `language_preference`
- [ ] **Cambio 6**: Internacionalizar error pages
- [ ] **Cambio 7**: Agregar claves i18n a messages/es.json y messages/en.json
- [ ] **Verificación**: Campo `language_preference` existe en BD
- [ ] **Testing**: Cambiar idioma en Settings y verificar que:
  - [ ] Se guarda en BD
  - [ ] El asistente responde en el idioma guardado (sin importar la URL)
  - [ ] La UI cambia inmediatamente (si es un SPA) o en el siguiente refresh
- [ ] **Testing**: Landing page sigue siendo independiente
- [ ] **Testing**: Login y Register siguen permitiendo elegir idioma
- [ ] **Testing**: Error pages muestren textos en el idioma correcto

---

## 🔗 Referencias

### Archivos Clave Involucrados

**Frontend**:
- `apps/web/src/app/[locale]/(dashboard)/settings/SettingsPageClient.tsx` - Página a internacionalizar
- `apps/web/messages/es.json` - Traducciones español
- `apps/web/messages/en.json` - Traducciones inglés
- `apps/web/src/components/layout/DashboardNavbar.tsx` - Remover selector
- `apps/web/src/components/chat/ChatInterface.tsx` - Actualizar uso de idioma
- `apps/web/src/app/[locale]/(dashboard)/chat/error.tsx` - Internacionalizar
- `apps/web/src/app/[locale]/(dashboard)/chat/[sessionId]/error.tsx` - Internacionalizar

**Backend**:
- `apps/api/main.py` - Incluir nuevo router
- `apps/api/routers/users.py` - Crear con nuevo endpoint
- `apps/api/routers/generation.py` - Ya soporta `language` parameter
- `apps/api/services/chat_service.py` - Ya usa parámetro language

**Base de Datos**:
- Schema User - Verificar campo `language_preference`

### Variables de Entorno Requeridas

Ninguna nueva requerida. El sistema usa:
- `NEXT_PUBLIC_API_URL` (ya existe)

### Dependencias Externas

Ninguna nueva. Sistema ya tiene:
- `next-intl` (para i18n)
- `next` (para routing)

---

## ⚠️ Notas Importantes

1. **URL no cambia**: A diferencia de la landing page, cambiar idioma en Settings NO debe cambiar la URL. El idioma se persiste en BD y se usa en el backend.

2. **Fallback a URL**: Si un usuario no tiene `language_preference` guardado, el sistema debe usar el locale de la URL como fallback.

3. **Scope de Cambio**: Este cambio solo afecta el panel (dashboard). La landing page, login y registro mantienen su comportamiento actual.

4. **Sincronización**: Cuando el usuario cambia idioma en Settings, ese cambio se refleja inmediatamente en:
   - La UI (si se usa un context/state global)
   - Las respuestas del asistente (en el siguiente mensaje)

5. **Testing de Backend**: Verify que el endpoint de generate en el backend reciba correctamente el idioma preferido del usuario.

---

## 📝 Resumen del Problema y Solución

| Aspecto | Problema Actual | Solución |
|--------|-----------------|----------|
| **Ubicaciones de cambio** | Múltiples (navbar, settings, usage, docs) | Solo Settings |
| **Persistencia** | Campo existe pero no se usa | Guardar y usar `language_preference` |
| **UI Sin i18n** | Settings en inglés | Usar claves i18n |
| **Idioma del Asistente** | Basado en URL | Basado en preferencia guardada |
| **Error Pages** | Hardcoded | Usar i18n |
| **Landing Page** | Selector independiente | Se mantiene igual |

---

**Fecha de creación**: 2025-11-02
**Estado**: 📋 En revisión antes de implementación
**Requisitos previos**: Acceso a BD, endpoints de autenticación funcionando
