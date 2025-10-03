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
│   │   ├── layout.tsx            # Dashboard layout with sidebar
│   │   ├── dashboard/
│   │   │   └── page.tsx          # Usage dashboard (SSR)
│   │   ├── documents/
│   │   │   ├── page.tsx          # Document list
│   │   │   └── upload/
│   │   │       └── page.tsx      # Upload form
│   │   ├── chat/
│   │   │   ├── page.tsx          # Chat session list
│   │   │   └── [sessionId]/
│   │   │       └── page.tsx      # Chat interface (streaming)
│   │   └── settings/
│   │       └── page.tsx          # User settings
│   ├── api/                      # API routes
│   │   └── chat/
│   │       └── [sessionId]/
│   │           └── route.ts      # Streaming chat API route
│   ├── sitemap.ts                # 🆕 Dynamic sitemap generation
│   ├── robots.ts                 # 🆕 Robots.txt configuration
│   ├── layout.tsx                # Root layout
│   └── globals.css               # Tailwind imports
├── components/                   # React components
│   ├── ui/                       # shadcn/ui components
│   │   ├── button.tsx
│   │   ├── card.tsx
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
│   │   └── CitationBadge.tsx
│   ├── documents/
│   │   ├── DocumentList.tsx
│   │   ├── DocumentUpload.tsx
│   │   └── ProcessingStatus.tsx
│   ├── layout/
│   │   ├── MarketingNavbar.tsx  # 🆕 Landing navbar
│   │   ├── DashboardNavbar.tsx  # Dashboard navbar
│   │   ├── Sidebar.tsx
│   │   └── Footer.tsx
│   └── dashboard/
│       ├── UsageCard.tsx
│       └── LimitWarning.tsx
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

### Zustand Store for Chat State

```typescript
// lib/stores/chatStore.ts
import { create } from 'zustand';
import type { ChatSession, ChatMessage } from '@/types/models';

interface ChatState {
  sessions: ChatSession[];
  currentSessionId: string | null;
  messages: ChatMessage[];
  isStreaming: boolean;

  setSessions: (sessions: ChatSession[]) => void;
  setCurrentSession: (sessionId: string) => void;
  addMessage: (message: ChatMessage) => void;
  updateStreamingMessage: (delta: string) => void;
  setStreaming: (isStreaming: boolean) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  sessions: [],
  currentSessionId: null,
  messages: [],
  isStreaming: false,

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
}));
```

---

## Routing Architecture

### Protected Route Middleware

```typescript
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value;
  const isAuthPage = request.nextUrl.pathname.startsWith('/login') ||
                     request.nextUrl.pathname.startsWith('/register');
  const isProtectedPage = request.nextUrl.pathname.startsWith('/dashboard') ||
                          request.nextUrl.pathname.startsWith('/documents') ||
                          request.nextUrl.pathname.startsWith('/chat');

  // Redirect to login if accessing protected page without token
  if (isProtectedPage && !token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Redirect to dashboard if accessing auth page with valid token
  if (isAuthPage && token) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
```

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

## Chat Interface with AI SDK

```typescript
// components/chat/ChatInterface.tsx
'use client';

import { useChat } from 'ai/react';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';

export function ChatInterface({ sessionId }: { sessionId: string }) {
  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: `/api/chat/${sessionId}`,
    initialMessages: [], // Load from API
  });

  return (
    <div className="flex flex-col h-full">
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

---
