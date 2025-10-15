# Frontend Architecture

Next.js 15+ App Router architecture with shadcn/ui and AI SDK Elements.

## Component Organization

```
apps/web/src/
├── app/                          # Next.js App Router
│   ├── (marketing)/              # 🆕 Landing pages route group (SEO optimized)
│   │   ├── layout.tsx            # Marketing layout (minimal, SEO-focused)
│   │   ├── page.tsx              # Home / (force-static, metadata completo)
│   │   ├── pricing/
│   │   │   └── page.tsx          # Pricing page (force-static)
│   │   ├── about/
│   │   │   └── page.tsx          # About page (force-static)
│   │   └── contact/
│   │       └── page.tsx          # Contact form (force-static)
│   ├── (auth)/                   # Auth route group
│   │   ├── login/
│   │   │   └── page.tsx          # Login page
│   │   └── register/
│   │       └── page.tsx          # Registration page
│   ├── (dashboard)/              # Protected routes group (dynamic)
│   │   ├── layout.tsx            # Dashboard layout with chat-first sidebar
│   │   ├── chat/                 # 🆕 PRINCIPAL - Default post-login route
│   │   │   ├── page.tsx          # Chat session list OR auto-redirect to latest
│   │   │   └── [sessionId]/
│   │   │       └── page.tsx      # Chat interface (streaming) with group selector
│   │   ├── usage/                # 🔄 RENOMBRADO (ex-dashboard)
│   │   │   └── page.tsx          # Usage dashboard (SSR)
│   │   ├── documents/
│   │   │   ├── page.tsx          # 🔄 Document list with group filtering
│   │   │   └── upload/
│   │   │       └── page.tsx      # Upload form
│   │   ├── payment-success/      # 🆕 NUEVO - Stripe payment confirmation
│   │   │   └── page.tsx
│   │   ├── profile/
│   │   │   └── page.tsx          # 🔄 User settings + Stripe subscription management
│   │   └── settings/
│   │       └── page.tsx          # User settings (deprecated - merge with profile)
│   ├── api/                      # API routes
│   │   └── chat/
│   │       └── [sessionId]/
│   │           └── route.ts      # Streaming chat API route
│   ├── sitemap.ts                # 🆕 Dynamic sitemap generation
│   ├── robots.ts                 # 🆕 Robots.txt configuration
│   ├── layout.tsx                # Root layout
│   └── globals.css               # Tailwind imports
├── components/                   # React components
│   ├── ui/                       # shadcn/ui components (Epic 6 updated)
│   │   ├── button.tsx            # 🔄 Updated variants (glassmorphism, glow)
│   │   ├── card.tsx              # 🔄 Glass card variant
│   │   ├── badge.tsx             # 🔄 New color variants
│   │   ├── dialog.tsx
│   │   └── ...
│   ├── marketing/                # 🆕 Landing page components
│   │   ├── Hero.tsx              # Hero section with CTA
│   │   ├── Features.tsx          # Features grid
│   │   ├── Pricing.tsx           # Pricing cards
│   │   ├── Testimonials.tsx      # Social proof
│   │   ├── FAQ.tsx               # FAQ accordion
│   │   └── CTA.tsx               # Call-to-action
│   ├── chat/                     # Chat components
│   │   ├── ChatInterface.tsx
│   │   ├── MessageList.tsx
│   │   ├── MessageInput.tsx
│   │   ├── CitationBadge.tsx
│   │   ├── GroupSelector.tsx     # 🆕 NUEVO - Select document groups for RAG
│   │   └── OnboardingBanner.tsx  # 🆕 NUEVO - Upload docs suggestion
│   ├── documents/
│   │   ├── DocumentList.tsx      # 🔄 UPDATED - with group badges
│   │   ├── DocumentUpload.tsx
│   │   ├── ProcessingStatus.tsx
│   │   ├── DocumentGroupManager.tsx  # 🆕 NUEVO - Create/edit groups
│   │   ├── GroupFilterSidebar.tsx    # 🆕 NUEVO - Filter by group
│   │   └── AssignToGroupModal.tsx    # 🆕 NUEVO - Multi-select assign
│   ├── layout/
│   │   ├── MarketingNavbar.tsx  # 🔄 Landing navbar (Epic 6 styling)
│   │   ├── DashboardNavbar.tsx  # 🔄 UPDATED - User dropdown, language selector
│   │   ├── DashboardSidebar.tsx # 🆕 NUEVO - Chat-first (ChatGPT-style)
│   │   ├── Sidebar.tsx           # (deprecated - use DashboardSidebar)
│   │   └── Footer.tsx
│   ├── dashboard/
│   │   ├── UsageCard.tsx
│   │   └── LimitWarningBanner.tsx  # 🔄 UPDATED - dismissible toast
│   └── payment/                  # 🆕 NUEVO - Stripe components
│       ├── StripeCheckoutButton.tsx
│       ├── SubscriptionCard.tsx
│       └── PaymentSuccessConfirmation.tsx
├── lib/
│   ├── api/
│   ├── stores/
│   ├── hooks/
│   └── utils/
├── public/                       # 🆕 Static assets (SEO)
│   ├── og-image.png              # Open Graph (1200x630)
│   ├── logo.svg
│   ├── favicon.ico
│   └── fonts/
│       └── inter-var.woff2
├── middleware.ts
└── types/
```

**Route Groups:**
- `(marketing)`: Landing pages, **force-static**, SEO optimizado
- `(auth)`: Login/Register
- `(dashboard)`: App protegida, **dynamic**

---

## SEO Optimization

### Landing Page Metadata

```typescript
// app/(marketing)/page.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Asistente Ejecutivo de IA para PYMEs | Análisis de Documentos',
  description: 'Analiza documentos empresariales con IA. Respuestas estratégicas en segundos. Prueba gratis 7 días.',
  keywords: ['asistente IA', 'análisis documentos', 'RAG', 'PYMEs'],

  openGraph: {
    type: 'website',
    locale: 'es_ES',
    url: 'https://asistente-ejecutivo.com',
    title: 'Asistente Ejecutivo de IA',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
  },

  twitter: {
    card: 'summary_large_image',
    images: ['/og-image.png'],
  },

  alternates: {
    canonical: 'https://asistente-ejecutivo.com',
    languages: {
      'es-ES': 'https://asistente-ejecutivo.com',
      'en-US': 'https://asistente-ejecutivo.com/en',
    },
  },

  robots: { index: true, follow: true },
};

export const dynamic = 'force-static'; // ⚡ CRITICAL
export const revalidate = 3600;

export default function HomePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Asistente Ejecutivo de IA',
    applicationCategory: 'BusinessApplication',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />
      <Features />
      <Pricing />
    </>
  );
}
```

### Sitemap & Robots

```typescript
// app/sitemap.ts
export default function sitemap() {
  return [
    {
      url: 'https://asistente-ejecutivo.com',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: 'https://asistente-ejecutivo.com/pricing',
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];
}

// app/robots.ts
export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard/', '/api/'],
    },
    sitemap: 'https://asistente-ejecutivo.com/sitemap.xml',
  };
}
```

### Performance Config

```typescript
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    typedRoutes: true, // Type-safe navigation
    ppr: true, // Partial Prerendering
  },
}

export default nextConfig
```

**SEO Targets:**
- Lighthouse SEO: 100
- FCP: < 0.8s
- LCP: < 2.5s
- CLS: < 0.1

---

---
├── middleware.ts
└── types/
```

**Route Groups:**
- `(marketing)`: Landing pages, **force-static**, SEO optimizado
- `(auth)`: Login/Register
- `(dashboard)`: App protegida, **dynamic**

---

## SEO Optimization

### Landing Page Metadata

```typescript
// app/(marketing)/page.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Asistente Ejecutivo de IA para PYMEs | Análisis de Documentos',
  description: 'Analiza documentos empresariales con IA. Respuestas estratégicas en segundos. Prueba gratis 7 días.',
  keywords: ['asistente IA', 'análisis documentos', 'RAG', 'PYMEs'],

  openGraph: {
    type: 'website',
    locale: 'es_ES',
    url: 'https://asistente-ejecutivo.com',
    title: 'Asistente Ejecutivo de IA',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
  },

  twitter: {
    card: 'summary_large_image',
    images: ['/og-image.png'],
  },

  alternates: {
    canonical: 'https://asistente-ejecutivo.com',
    languages: {
      'es-ES': 'https://asistente-ejecutivo.com',
      'en-US': 'https://asistente-ejecutivo.com/en',
    },
  },

  robots: { index: true, follow: true },
};

export const dynamic = 'force-static'; // ⚡ CRITICAL
export const revalidate = 3600;

export default function HomePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Asistente Ejecutivo de IA',
    applicationCategory: 'BusinessApplication',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />
      <Features />
      <Pricing />
    </>
  );
}
```

### Sitemap & Robots

```typescript
// app/sitemap.ts
export default function sitemap() {
  return [
    {
      url: 'https://asistente-ejecutivo.com',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: 'https://asistente-ejecutivo.com/pricing',
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];
}

// app/robots.ts
export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard/', '/api/'],
    },
    sitemap: 'https://asistente-ejecutivo.com/sitemap.xml',
  };
}
```

### Performance Config

```typescript
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    typedRoutes: true, // Type-safe navigation
    ppr: true, // Partial Prerendering
  },
}

export default nextConfig
```

**SEO Targets:**
- Lighthouse SEO: 100
- FCP: < 0.8s
- LCP: < 2.5s
- CLS: < 0.1

---

---

## State Management Architecture

### Zustand Store for Chat State (Epic 7: With Group Filtering)

```typescript
// lib/stores/chatStore.ts
import { create } from 'zustand';
import type { ChatSession, ChatMessage } from '@/types/models';

interface ChatState {
  sessions: ChatSession[];
  currentSessionId: string | null;
  messages: ChatMessage[];
  isStreaming: boolean;
  selectedGroupIds: string[];  // 🆕 Epic 7: Selected document groups for RAG

  setSessions: (sessions: ChatSession[]) => void;
  setCurrentSession: (sessionId: string) => void;
  addMessage: (message: ChatMessage) => void;
  updateStreamingMessage: (delta: string) => void;
  setStreaming: (isStreaming: boolean) => void;
  setSelectedGroupIds: (groupIds: string[]) => void;  // 🆕 Epic 7
}

export const useChatStore = create<ChatState>((set) => ({
  sessions: [],
  currentSessionId: null,
  messages: [],
  isStreaming: false,
  selectedGroupIds: [],  // 🆕 Default: all documents

  setSessions: (sessions) => set({ sessions }),
  setCurrentSession: (sessionId) => set({ currentSessionId: sessionId }),
  addMessage: (message) => set((state) => ({
    messages: [...state.messages, message]
  })),
  updateStreamingMessage: (delta) => set((state) => {
    const lastMessage = state.messages[state.messages.length - 1];
    if (lastMessage?.role === 'assistant') {
      return {
        messages: [
          ...state.messages.slice(0, -1),
          { ...lastMessage, content: lastMessage.content + delta }
        ]
      };
    }
    return state;
  }),
  setStreaming: (isStreaming) => set({ isStreaming }),
  setSelectedGroupIds: (groupIds) => set({ selectedGroupIds: groupIds }),  // 🆕
}));
```

### Zustand Store for Document Groups (Epic 7)

```typescript
// lib/stores/documentGroupsStore.ts
import { create } from 'zustand';
import type { DocumentGroup } from '@/types/models';

interface DocumentGroupsState {
  groups: DocumentGroup[];
  selectedGroupId: string | null;  // For filtering documents page

  setGroups: (groups: DocumentGroup[]) => void;
  addGroup: (group: DocumentGroup) => void;
  updateGroup: (groupId: string, updates: Partial<DocumentGroup>) => void;
  deleteGroup: (groupId: string) => void;
  setSelectedGroup: (groupId: string | null) => void;
}

export const useDocumentGroupsStore = create<DocumentGroupsState>((set) => ({
  groups: [],
  selectedGroupId: null,

  setGroups: (groups) => set({ groups }),
  addGroup: (group) => set((state) => ({
    groups: [...state.groups, group]
  })),
  updateGroup: (groupId, updates) => set((state) => ({
    groups: state.groups.map(g => g.id === groupId ? { ...g, ...updates } : g)
  })),
  deleteGroup: (groupId) => set((state) => ({
    groups: state.groups.filter(g => g.id !== groupId)
  })),
  setSelectedGroup: (groupId) => set({ selectedGroupId: groupId }),
}));
```

---

## Routing Architecture

### Protected Route Middleware (Epic 7: Chat-First)

```typescript
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value;
  const isAuthPage = request.nextUrl.pathname.startsWith('/login') ||
                     request.nextUrl.pathname.startsWith('/register');
  const isProtectedPage = request.nextUrl.pathname.startsWith('/chat') ||
                          request.nextUrl.pathname.startsWith('/usage') ||
                          request.nextUrl.pathname.startsWith('/documents') ||
                          request.nextUrl.pathname.startsWith('/profile');

  // Redirect to login if accessing protected page without token
  if (isProtectedPage && !token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 🔄 UPDATED: Redirect to /chat (not /dashboard) if accessing auth page with valid token
  if (isAuthPage && token) {
    return NextResponse.redirect(new URL('/chat', request.url));
  }

  // 🆕 NEW: Redirect /dashboard to /usage for backward compatibility
  if (request.nextUrl.pathname === '/dashboard') {
    return NextResponse.redirect(new URL('/usage', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
```

**Key Changes (Epic 7):**
- Post-login redirect: `/dashboard` → `/chat` (chat-first UX)
- Backward compat: `/dashboard` redirects to `/usage`
- Protected pages updated to include new routes

---

## Frontend Services Layer

### API Client Setup (with TanStack Query)

```typescript
// lib/api/api-client.ts
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/v1';

export async function apiClient<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const token = localStorage.getItem('auth_token');

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'API request failed');
  }

  return response.json();
}

// TanStack Query setup
// lib/api/documents.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function useDocuments() {
  return useQuery({
    queryKey: ['documents'],
    queryFn: () => apiClient<{ documents: Document[] }>('/documents'),
  });
}

export function useUploadDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_BASE_URL}/documents`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: formData,
      });

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
}
```

---

## Chat Interface with AI SDK (Epic 7: Group Filtering)

```typescript
// components/chat/ChatInterface.tsx
'use client';

import { useChat } from 'ai/react';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { GroupSelector } from './GroupSelector';  // 🆕 Epic 7
import { useChatStore } from '@/lib/stores/chatStore';

export function ChatInterface({ sessionId }: { sessionId: string }) {
  const { selectedGroupIds, setSelectedGroupIds } = useChatStore();  // 🆕 Epic 7

  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: `/api/chat/${sessionId}`,
    initialMessages: [], // Load from API
    body: {
      group_ids: selectedGroupIds,  // 🆕 Epic 7: Send selected groups to API
    },
  });

  return (
    <div className="flex flex-col h-full">
      {/* 🆕 Epic 7: Group selector above chat */}
      <GroupSelector
        selectedGroupIds={selectedGroupIds}
        onSelectionChange={setSelectedGroupIds}
      />

      <MessageList messages={messages} isLoading={isLoading} />

      <MessageInput
        value={input}
        onChange={handleInputChange}
        onSubmit={handleSubmit}
        disabled={isLoading}
      />
    </div>
  );
}
```

**Key Changes (Epic 7):**
- Added `GroupSelector` component for filtering RAG retrieval
- Integrated Zustand store for `selectedGroupIds` state
- Pass `group_ids` in request body to AI SDK

---
