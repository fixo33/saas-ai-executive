'use client';

import { useState, FormEvent } from 'react';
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

export default function RegisterPage() {
  const t = useTranslations('auth.register');
  const locale = useLocale();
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

  // Visual validation states
  const [emailValid, setEmailValid] = useState(false);
  const [passwordValid, setPasswordValid] = useState(false);
  const [nameValid, setNameValid] = useState(false);
  const [companyNameValid, setCompanyNameValid] = useState(false);

  const { register } = useAuth();
  const router = useRouter();

  const validateEmail = (email: string): boolean => {
    if (!email) {
      setEmailError(t('errors.emailRequired'));
      setEmailValid(false);
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setEmailError(t('errors.emailInvalid'));
      setEmailValid(false);
      return false;
    }
    setEmailError('');
    setEmailValid(true);
    return true;
  };

  const validatePassword = (password: string): boolean => {
    if (!password) {
      setPasswordError(t('errors.passwordRequired'));
      setPasswordValid(false);
      return false;
    }
    if (password.length < 8) {
      setPasswordError(t('errors.passwordMinLength'));
      setPasswordValid(false);
      return false;
    }
    setPasswordError('');
    setPasswordValid(true);
    return true;
  };

  const validateName = (name: string): boolean => {
    if (!name) {
      setNameError(t('errors.nameRequired'));
      setNameValid(false);
      return false;
    }
    setNameError('');
    setNameValid(true);
    return true;
  };

  const validateCompanyName = (companyName: string): boolean => {
    if (!companyName) {
      setCompanyNameError(t('errors.companyRequired'));
      setCompanyNameValid(false);
      return false;
    }
    setCompanyNameError('');
    setCompanyNameValid(true);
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
      router.push(`/${locale}/chat`);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('errors.registerFailed');
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
      <div className="absolute top-4 right-4">
        <LanguageSelector />
      </div>
      <Card variant="glass" className="w-full max-w-md p-8 shadow-2xl shadow-black/30">
        <CardHeader className="px-0">
          <h1 className="text-3xl font-bold text-foreground text-center mb-2">{t('title')}</h1>
          <p className="text-muted-foreground text-center">
            {t('subtitle')}
          </p>
        </CardHeader>
        <CardContent className="px-0">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">{t('name')}</Label>
              <div className="relative">
                <Input
                  id="name"
                  type="text"
                  placeholder={t('namePlaceholder')}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setNameError('');
                    setError('');
                    if (nameError) setNameValid(false);
                  }}
                  onBlur={() => validateName(name)}
                  disabled={loading}
                  className={nameError ? 'border-red-500 pr-10' : nameValid ? 'border-green-500 pr-10' : 'pr-10'}
                />
                {name && (
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                    {nameValid ? (
                      <span className="text-green-500 text-lg">✓</span>
                    ) : (
                      <span className="text-red-500 text-lg">✗</span>
                    )}
                  </div>
                )}
              </div>
              {nameError && <p className="text-red-500 text-sm">{nameError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">{t('email')}</Label>
              <div className="relative">
                <Input
                  id="email"
                  type="email"
                  placeholder={t('emailPlaceholder')}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailError('');
                    setError('');
                    if (emailError) setEmailValid(false);
                  }}
                  onBlur={() => validateEmail(email)}
                  disabled={loading}
                  className={emailError ? 'border-red-500 pr-10' : emailValid ? 'border-green-500 pr-10' : 'pr-10'}
                />
                {email && (
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                    {emailValid ? (
                      <span className="text-green-500 text-lg">✓</span>
                    ) : (
                      <span className="text-red-500 text-lg">✗</span>
                    )}
                  </div>
                )}
              </div>
              {emailError && <p className="text-red-500 text-sm">{emailError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="company">{t('company')}</Label>
              <div className="relative">
                <Input
                  id="company"
                  type="text"
                  placeholder={t('companyPlaceholder')}
                  value={companyName}
                  onChange={(e) => {
                    setCompanyName(e.target.value);
                    setCompanyNameError('');
                    setError('');
                    if (companyNameError) setCompanyNameValid(false);
                  }}
                  onBlur={() => validateCompanyName(companyName)}
                  disabled={loading}
                  className={companyNameError ? 'border-red-500 pr-10' : companyNameValid ? 'border-green-500 pr-10' : 'pr-10'}
                />
                {companyName && (
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                    {companyNameValid ? (
                      <span className="text-green-500 text-lg">✓</span>
                    ) : (
                      <span className="text-red-500 text-lg">✗</span>
                    )}
                  </div>
                )}
              </div>
              {companyNameError && <p className="text-red-500 text-sm">{companyNameError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t('password')}</Label>
              <div className="relative">
                <Input
                  id="password"
                  type="password"
                  placeholder={t('passwordPlaceholder')}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError('');
                    setError('');
                    if (passwordError) setPasswordValid(false);
                  }}
                  onBlur={() => validatePassword(password)}
                  disabled={loading}
                  className={passwordError ? 'border-red-500 pr-10' : passwordValid ? 'border-green-500 pr-10' : 'pr-10'}
                />
                {password && (
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                    {passwordValid ? (
                      <span className="text-green-500 text-lg">✓</span>
                    ) : (
                      <span className="text-red-500 text-lg">✗</span>
                    )}
                  </div>
                )}
              </div>
              {password && (
                <div className="mt-2">
                  <div className="h-2 w-full bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        password.length < 8
                          ? 'bg-red-500 w-1/3'
                          : password.length < 12
                          ? 'bg-yellow-500 w-2/3'
                          : 'bg-green-500 w-full'
                      }`}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {password.length < 8
                      ? 'Débil - Mínimo 8 caracteres'
                      : password.length < 12
                      ? 'Media - Considera usar más caracteres'
                      : 'Fuerte - ¡Contraseña segura!'}
                  </p>
                </div>
              )}
              {passwordError && <p className="text-red-500 text-sm">{passwordError}</p>}
              <p className="text-xs text-muted-foreground">{t('passwordHint')}</p>
            </div>

            {error && (
              <Alert variant="destructive">
                <p className="text-sm">{error}</p>
              </Alert>
            )}

            <Button variant="primary-glow" type="submit" className="w-full" disabled={loading}>
              {loading ? t('submitting') : t('submit')}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center px-0">
          <p className="text-sm text-muted-foreground">
            {t('hasAccount')}{' '}
            <Link href={`/${locale}/login`} className="text-primary hover:underline">
              {t('login')}
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
