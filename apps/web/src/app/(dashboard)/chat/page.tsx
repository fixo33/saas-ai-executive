'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageCircle, Plus } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SessionSidebar } from '@/components/chat/SessionSidebar';
import { ChatInterface } from '@/components/chat/ChatInterface';
import { useCreateSession } from '@/lib/api/chat';

export default function ChatLandingPage() {
  const router = useRouter();
  const createSessionMutation = useCreateSession();
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  const handleCreateSession = async () => {
    try {
      const result = await createSessionMutation.mutateAsync({});
      setCurrentSessionId(result.id);
      router.push(`/chat/${result.id}`);
    } catch (error) {
      console.error('Failed to create session:', error);
    }
  };

  const handleSessionSelect = (sessionId: string) => {
    setCurrentSessionId(sessionId);
  };

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <SessionSidebar
        currentSessionId={currentSessionId}
        onSessionSelect={handleSessionSelect}
        className="hidden md:block"
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {currentSessionId ? (
          <div className="flex-1 p-4">
            <ChatInterface sessionId={currentSessionId} />
          </div>
        ) : (
          <div className="flex-1 container mx-auto p-6">
            <div className="max-w-4xl mx-auto">
              {/* Header */}
              <div className="mb-8">
                <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
                  <MessageCircle className="w-8 h-8" />
                  Chat
                </h1>
                <p className="text-muted-foreground">
                  Conversa con tu asistente de IA para obtener recomendaciones estratégicas basadas en tus documentos.
                </p>
              </div>

              {/* Empty State */}
              <Card className="p-12 text-center">
                <div className="max-w-md mx-auto space-y-4">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                    <MessageCircle className="w-8 h-8 text-muted-foreground" />
                  </div>

                  <div>
                    <h2 className="text-xl font-semibold mb-2">
                      Selecciona o inicia una conversación
                    </h2>
                    <p className="text-muted-foreground mb-6">
                      Elige una sesión existente de la barra lateral o inicia una nueva conversación para obtener recomendaciones estratégicas sobre tu negocio.
                    </p>
                  </div>

                  <Button
                    onClick={handleCreateSession}
                    className="w-full sm:w-auto"
                    disabled={createSessionMutation.isPending}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    {createSessionMutation.isPending ? 'Creando...' : 'Nuevo Chat'}
                  </Button>
                </div>
              </Card>

              {/* Features Preview */}
              <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="p-6 text-center">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <MessageCircle className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">Conversación Natural</h3>
                  <p className="text-sm text-muted-foreground">
                    Chatea en español sobre tus preocupaciones estratégicas y obtén respuestas contextualizadas.
                  </p>
                </Card>

                <Card className="p-6 text-center">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Plus className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">Múltiples Sesiones</h3>
                  <p className="text-sm text-muted-foreground">
                    Organiza tus conversaciones por temas o proyectos para un mejor seguimiento.
                  </p>
                </Card>

                <Card className="p-6 text-center">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <MessageCircle className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">Basado en tus Documentos</h3>
                  <p className="text-sm text-muted-foreground">
                    Las respuestas se basan en la información específica de tus documentos empresariales.
                  </p>
                </Card>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}