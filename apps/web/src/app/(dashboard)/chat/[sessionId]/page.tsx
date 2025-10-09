import { Suspense } from 'react';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { Skeleton } from '@/components/ui/skeleton';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Chat - Asistente Ejecutivo',
  description: 'Chatea con tu asistente de IA para obtener recomendaciones estratégicas',
};

interface ChatPageProps {
  params: Promise<{
    sessionId: string;
  }>;
}

async function ChatPageContent({ params }: ChatPageProps) {
  const { sessionId } = await params;

  if (!sessionId) {
    return (
      <div className="container mx-auto p-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-destructive mb-2">
            ID de sesión no válido
          </h1>
          <p className="text-muted-foreground">
            Por favor, verifica el enlace e intenta de nuevo.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto h-[calc(100vh-8rem)] p-4">
      <ChatInterface sessionId={sessionId} />
    </div>
  );
}

export default async function ChatPage({ params }: ChatPageProps) {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto h-[calc(100vh-8rem)] p-4">
          <div className="h-full flex flex-col space-y-4">
            <Skeleton className="h-16 w-full rounded-lg" />
            <div className="flex-1 space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="w-8 h-8 rounded-full" />
                  <Skeleton className="h-20 flex-1 rounded-lg" />
                </div>
              ))}
            </div>
            <Skeleton className="h-16 w-full rounded-lg" />
          </div>
        </div>
      }
    >
      <ChatPageContent params={params} />
    </Suspense>
  );
}