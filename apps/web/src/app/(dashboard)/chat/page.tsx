import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MessageCircle, Plus } from 'lucide-react';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Chats - Asistente Ejecutivo',
  description: 'Tus conversaciones con el asistente de IA',
};

export default function ChatLandingPage() {
  return (
    <div className="container mx-auto p-6">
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
                No hay sesiones de chat aún
              </h2>
              <p className="text-muted-foreground mb-6">
                Inicia una nueva conversación para obtener recomendaciones estratégicas sobre tu negocio.
              </p>
            </div>

            {/* New Chat Button - Placeholder for Story 3.3 */}
            <Button
              asChild
              className="w-full sm:w-auto"
              disabled // Will be enabled in Story 3.3
            >
              <Link href="/chat/new">
                <Plus className="w-4 h-4 mr-2" />
                Nuevo Chat
              </Link>
            </Button>

            <p className="text-xs text-muted-foreground">
              Próximamente: Podrás crear y gestionar múltiples sesiones de chat
            </p>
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
  );
}