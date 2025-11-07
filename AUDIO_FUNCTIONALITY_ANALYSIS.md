# Análisis Exhaustivo: Funcionalidad de Audios (Whisper) - Estado Actual del Proyecto

## 1. ESTRUCTURA GENERAL DEL PROYECTO

### Monorepo con 3 aplicaciones:
```
saas-ai-executive/
├── apps/
│   ├── web/              # Frontend: Next.js 15 + React 19 + TypeScript
│   ├── api/              # Backend: NestJS 11 + Prisma + PostgreSQL
│   └── ai-worker/        # AI Engine: FastAPI + Python (OpenAI, pgvector)
├── packages/             # Shared code (types, utilities)
├── docs/                 # Documentación
└── compose/              # Docker configs
```

### Stack Tecnológico:
- **Frontend**: Next.js 15, React 19, TypeScript, Zustand, TanStack Query
- **Backend**: NestJS 11, Prisma ORM, PostgreSQL 14+ (pgvector)
- **AI**: FastAPI, OpenAI API (GPT-4/5, embeddings)
- **Auth**: JWT (Passport)
- **i18n**: next-intl (es, en)

---

## 2. UBICACIÓN DEL ICONO DE AUDIO (MIC)

### Componente: MessageInput

**Archivo**: `apps/web/src/components/chat/MessageInput.tsx` (líneas 262-270)

**Ubicación en UI**: Botón izquierdo junto a "Adjuntar archivo" (Paperclip)

```tsx
<Button
  type="button"
  size="sm"
  variant="ghost"
  className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground..."
  aria-label="Grabar audio"
>
  <Mic className="h-4 w-4" />
</Button>
```

### Estado Actual del Icono:
- **¿Qué hace?**: **NADA** - Es puramente visual
- **onClick handler**: No existe
- **Funcionalidad**: Ninguna
- **Icono**: `Mic` de lucide-react library

---

## 3. COMPONENTE DE CHAT PRINCIPAL

### Jerarquía:
```
/chat/[sessionId]/page.tsx
  → ChatInterface.tsx
    ├── MessageList.tsx
    ├── MessageInput.tsx (← icono de mic aquí)
    └── GroupSelector.tsx
```

### ChatInterface.tsx
- Gestiona estado del chat (input, messages, isStreaming)
- Orquesta llamadas SSE a API
- Integra stores y contexto de autenticación

---

## 4. BÚSQUEDA DE FUNCIONALIDAD DE AUDIO

### Resultados:
```bash
grep -r "whisper\|audio\|voice\|recording\|microphone" apps/
```

**Hallazgos**:
- **Frontend**: Solo `aria-label="Grabar audio"` (sin funcionalidad)
- **Backend**: CERO referencias
- **AI Worker**: CERO referencias
- **Config**: NINGUNA variable Whisper

### Conclusión:
**NO HAY CÓDIGO DE AUDIO/WHISPER IMPLEMENTADO**

---

## 5. ESTRUCTURA DE DATOS

### DTOs de Chat

**CreateMessageDto** (apps/api/src/modules/chat/dto/create-message.dto.ts):
```typescript
export class CreateMessageDto {
  session_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;  // ← SOLO TEXTO
  citations?: CitationDto[];
}
```

**StreamChatDto** (apps/api/src/modules/chat/dto/stream-chat.dto.ts):
```typescript
export class StreamChatDto {
  session_id: string;
  content: string;  // ← SOLO TEXTO
  group_ids?: string[];
  language?: 'es' | 'en';
}
```

### Prisma Schema (ChatMessage):
```prisma
model ChatMessage {
  id        String   @id @default(uuid())
  sessionId String   @map("session_id")
  role      String   @db.VarChar(20)
  content   String   @db.Text  // ← SOLO TEXTO
  citations Json?
  createdAt DateTime @default(now())
}
```

**Conclusión**: Base de datos diseñada SOLO para texto.

---

## 6. FLUJO ACTUAL DE CHAT (SOLO TEXTO)

```
Frontend (Next.js)
  └─→ POST /chat/stream { content: string }
       └─→ Backend (NestJS)
            ├─ Guarda CreateMessageDto en BD
            └─→ AIWorkerClient.streamGenerate()
                 └─→ AI Worker (FastAPI)
                      ├─ Embedding query con OpenAI
                      ├─ Busca en pgvector
                      └─→ Streams respuesta GPT
```

---

## 7. CONFIGURACIÓN DE APIs

### .env.example (Root):
```bash
OPENAI_API_KEY=sk-proj-your-openai-api-key-here
AI_WORKER_URL=http://localhost:8000
NEXT_PUBLIC_API_URL=http://localhost:3001/v1
DATABASE_URL=postgresql://...
```

### Estado de Whisper:
- OPENAI_API_KEY configurada para embeddings y GPT
- **Whisper NO está mencionado en ninguna parte**

---

## 8. SERVICIOS DE BACKEND

### ChatService (apps/api/src/modules/chat/chat.service.ts)

Métodos principales:
- `createSession()` - Crear conversación
- `createMessage()` - Guardar mensaje
- `streamChatResponse()` - **Streaming principal**
- `getMessages()` - Recuperar historial

**¿Audio?** NO - Todo con `content: string`

### ChatController Endpoints:
```
POST   /chat/sessions
GET    /chat/sessions
POST   /chat/messages
GET    /chat/sessions/:id/messages
DELETE /chat/sessions/:id
PATCH  /chat/sessions/:id
POST   /chat/stream                 ← Streaming principal
```

**¿Endpoint de audio?** NO

### AIWorkerClient:
```typescript
async *streamGenerate(
  request: GenerateRequest,
  correlationId?: string
): AsyncGenerator<StreamEvent>
```

Interface GenerateRequest:
```typescript
{
  query_text: string;  // ← SOLO TEXTO
  tenant_id: string;
  language: 'es' | 'en';
  session_id: string;
  group_ids?: string[];
  stream: boolean;
}
```

---

## 9. RESUMEN EJECUTIVO

### ¿Qué existe actualmente?

1. **UI**: Botón micrófono en MessageInput.tsx
   - Puramente visual
   - Sin funcionalidad
   - Sin event handlers

2. **Flujo de chat**: Completamente implementado para TEXTO
   - Frontend → Backend → AI Worker
   - SSE streaming real-time
   - Contexto de documentos (RAG)
   - Multi-tenant

3. **OpenAI API**: Configurada
   - Embeddings ✓
   - GPT-4/5 ✓
   - Whisper ✗

### ¿Qué NO existe?

- Componente de grabación
- Servicio de procesamiento de audio
- Endpoint de API para audio
- Integración Whisper
- Modelo de datos para audio
- Lógica audio → texto

### Para implementar audio, se necesitaría:

1. **Frontend**:
   - Componente de grabación (Web Audio API)
   - UI grabar/pausar/enviar
   - Compresión de audio

2. **Backend**:
   - Endpoint POST /chat/upload-audio
   - Validación MIME type
   - Almacenamiento temporal

3. **AI Worker**:
   - Integración Whisper API
   - Servicio de transcripción
   - Audio → texto conversion

4. **Base de Datos**:
   - Campo para audio reference
   - Campo para transcripción
   - Marcar mensaje como audio_input

5. **DTOs**:
   - CreateMessageDto con audio field
   - Actualizar Prisma schema
   - Actualizar response DTOs

---

## 10. ARCHIVOS CRÍTICOS

### Frontend:
- `apps/web/src/components/chat/MessageInput.tsx` ← BOTÓN MIC AQUÍ
- `apps/web/src/components/chat/ChatInterface.tsx`
- `apps/web/src/lib/api/chat.ts`

### Backend:
- `apps/api/src/modules/chat/chat.controller.ts`
- `apps/api/src/modules/chat/chat.service.ts`
- `apps/api/src/modules/chat/ai-worker.client.ts`
- `apps/api/src/modules/chat/dto/create-message.dto.ts`
- `apps/api/prisma/schema.prisma`

### AI Worker:
- `apps/ai-worker/app/services/chat_service.py`
- `apps/ai-worker/app/routers/generation.py`

---

## 11. DOCUMENTACIÓN DE STORIES

### Estado actual:
- Epic 8 (Company Context) es la más reciente (nov 2025)
- No hay story específica para Audio/Whisper
- Audio sería una nueva Epic (Epic 9+)

### Commits recientes:
```
319f642 feat(caching): Redis-based caching strategy
f50fa4b feat: Actualizar estado de historia 8.4 a "Done"
a928edd feat: Company context preview and chat UX
8ca55c4 feat: Conversation deletion from sidebar
```

No hay commits de audio.

---

## CONCLUSIÓN

El icono de micrófono es **un placeholder visual sin funcionalidad**. 

El proyecto tiene:
- ✓ Arquitectura sólida para chat en texto
- ✓ OpenAI API ya configurado
- ✓ Flujo SSE streaming implementado
- ✓ Multi-tenant bien separado

Pero NO tiene:
- ✗ Ningún código de audio/Whisper
- ✗ Componente de grabación
- ✗ Endpoint para procesar audio
- ✗ Soporte en BD para audio

Implementar audio requeriría trabajo en las 3 capas (frontend, backend, AI worker).

