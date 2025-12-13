'use client';

import { useState, FormEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';
import { useAuth } from '@/lib/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardContent, CardFooter } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { LanguageSelector } from '@/components/layout/LanguageSelector';

export default function LoginPage() {
  const t = useTranslations('auth.login');
  const locale = useLocale();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const { login } = useAuth();
  const router = useRouter();

  // Set page title for accessibility
  useEffect(() => {
    document.title = `${t('title')} - SaaS AI Executive`;
  }, [t]);

  const validateEmail = (email: string): boolean => {
    if (!email) {
      setEmailError(t('errors.emailRequired'));
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setEmailError(t('errors.emailInvalid'));
      return false;
    }
    setEmailError('');
    return true;
  };

  const validatePassword = (password: string): boolean => {
    if (!password) {
      setPasswordError(t('errors.passwordRequired'));
      return false;
    }
    setPasswordError('');
    return true;
  };

  const clearStaleTokens = () => {
    // Clear any stale tokens from previous sessions
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    document.cookie = 'auth_token=; path=/; max-age=0';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    // Clear stale tokens before attempting new login
    clearStaleTokens();

    // Validate fields
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);

    if (!isEmailValid || !isPasswordValid) {
      return;
    }

    setLoading(true);

    try {
      await login(email, password);
      router.push(`/${locale}/chat`);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('errors.loginFailed');
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4" role="main">
      <div className="absolute top-4 right-4">
        <LanguageSelector />
      </div>
      <Card variant="glass" className="w-full max-w-md p-8 shadow-2xl shadow-black/30" role="region" aria-labelledby="login-title">
        <CardHeader className="px-0">
          <h1 id="login-title" className="text-3xl font-bold text-foreground text-center mb-2">{t('title')}</h1>
          <p className="text-muted-foreground text-center">
            {t('subtitle')}
          </p>
        </CardHeader>
        <CardContent className="px-0">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">{t('email')}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t('emailPlaceholder')}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailError('');
                  setError('');
                }}
                onBlur={() => validateEmail(email)}
                disabled={loading}
                className={emailError ? 'border-red-500' : ''}
                aria-describedby={emailError ? 'email-error' : undefined}
                aria-invalid={emailError ? 'true' : 'false'}
                autoComplete="email"
                required
              />
              {emailError && (
                <p id="email-error" className="text-red-500 text-sm" role="alert">
                  {emailError}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t('password')}</Label>
              <Input
                id="password"
                type="password"
                placeholder={t('passwordPlaceholder')}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setPasswordError('');
                  setError('');
                }}
                onBlur={() => validatePassword(password)}
                disabled={loading}
                className={passwordError ? 'border-red-500' : ''}
                aria-describedby={passwordError ? 'password-error' : undefined}
                aria-invalid={passwordError ? 'true' : 'false'}
                autoComplete="current-password"
                required
              />
              {passwordError && (
                <p id="password-error" className="text-red-500 text-sm" role="alert">
                  {passwordError}
                </p>
              )}
            </div>

            {error && (
              <Alert variant="destructive" role="alert" aria-live="polite">
                <p className="text-sm">{error}</p>
              </Alert>
            )}

            <Button
              variant="default"
              type="submit"
              className="w-full"
              disabled={loading}
              aria-describedby={loading ? 'submitting-status' : undefined}
            >
              {loading ? t('submitting') : t('submit')}
            </Button>
            {loading && (
              <span id="submitting-status" className="sr-only">
                {t('submitting')}
              </span>
            )}
          </form>
        </CardContent>
        <CardFooter className="flex justify-center px-0">
          <p className="text-sm text-muted-foreground">
            {t('noAccount')}{' '}
            <Link
              href={`/${locale}/register`}
              className="text-primary hover:underline"
              aria-label={`${t('register')} ${t('noAccount')}`}
            >
              {t('register')}
            </Link>
          </p>
        </CardFooter>
      </Card>
    </main>
  );
}
