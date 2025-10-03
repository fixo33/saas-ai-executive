'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent } from '@/components/ui/card';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <h1 className="text-3xl font-bold">Dashboard</h1>
              <Button onClick={handleLogout} variant="outline">
                Cerrar Sesión
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-xl">
                ¡Bienvenido, <span className="font-semibold">{user?.name}</span>!
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded p-4">
                <p className="text-sm text-blue-800">
                  Has iniciado sesión exitosamente en Asistente Ejecutivo IA.
                </p>
              </div>
              <div className="mt-6 space-y-2 text-sm text-gray-600">
                <p><strong>Correo:</strong> {user?.email}</p>
                <p><strong>Empresa:</strong> {user?.tenant_id}</p>
                <p><strong>Estado de suscripción:</strong> {user?.subscription_status}</p>
                <p><strong>Idioma preferido:</strong> {user?.language_preference}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
