'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardContent, CardFooter } from '@/components/ui/card';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [nameError, setNameError] = useState('');
  const [companyNameError, setCompanyNameError] = useState('');

  const { register } = useAuth();
  const router = useRouter();

  const validateEmail = (email: string): boolean => {
    if (!email) {
      setEmailError('El correo electrónico es requerido');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setEmailError('Formato de correo electrónico inválido');
      return false;
    }
    setEmailError('');
    return true;
  };

  const validatePassword = (password: string): boolean => {
    if (!password) {
      setPasswordError('La contraseña es requerida');
      return false;
    }
    if (password.length < 8) {
      setPasswordError('La contraseña debe tener al menos 8 caracteres');
      return false;
    }
    setPasswordError('');
    return true;
  };

  const validateName = (name: string): boolean => {
    if (!name) {
      setNameError('El nombre es requerido');
      return false;
    }
    setNameError('');
    return true;
  };

  const validateCompanyName = (companyName: string): boolean => {
    if (!companyName) {
      setCompanyNameError('El nombre de la empresa es requerido');
      return false;
    }
    setCompanyNameError('');
    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate all fields
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);
    const isNameValid = validateName(name);
    const isCompanyNameValid = validateCompanyName(companyName);

    if (!isEmailValid || !isPasswordValid || !isNameValid || !isCompanyNameValid) {
      return;
    }

    setLoading(true);

    try {
      await register({
        email,
        password,
        name,
        company_name: companyName,
      });
      router.push('/dashboard');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al registrar la cuenta';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <h1 className="text-2xl font-bold text-center">Crear Cuenta</h1>
          <p className="text-sm text-gray-600 text-center mt-2">
            Regístrate en Asistente Ejecutivo IA
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nombre Completo</Label>
              <Input
                id="name"
                type="text"
                placeholder="Juan Pérez"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameError('');
                  setError('');
                }}
                onBlur={() => validateName(name)}
                disabled={loading}
                className={nameError ? 'border-red-500' : ''}
              />
              {nameError && <p className="text-red-500 text-sm">{nameError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Correo Electrónico</Label>
              <Input
                id="email"
                type="email"
                placeholder="tu@ejemplo.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailError('');
                  setError('');
                }}
                onBlur={() => validateEmail(email)}
                disabled={loading}
                className={emailError ? 'border-red-500' : ''}
              />
              {emailError && <p className="text-red-500 text-sm">{emailError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="company">Nombre de la Empresa</Label>
              <Input
                id="company"
                type="text"
                placeholder="Mi Empresa S.A."
                value={companyName}
                onChange={(e) => {
                  setCompanyName(e.target.value);
                  setCompanyNameError('');
                  setError('');
                }}
                onBlur={() => validateCompanyName(companyName)}
                disabled={loading}
                className={companyNameError ? 'border-red-500' : ''}
              />
              {companyNameError && <p className="text-red-500 text-sm">{companyNameError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setPasswordError('');
                  setError('');
                }}
                onBlur={() => validatePassword(password)}
                disabled={loading}
                className={passwordError ? 'border-red-500' : ''}
              />
              {passwordError && <p className="text-red-500 text-sm">{passwordError}</p>}
              <p className="text-xs text-gray-500">Mínimo 8 caracteres</p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                <p className="text-sm">{error}</p>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Creando cuenta...' : 'Registrarse'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center">
          <p className="text-sm text-gray-600">
            ¿Ya tienes cuenta?{' '}
            <Link href="/login" className="text-blue-600 hover:underline">
              Inicia sesión aquí
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
