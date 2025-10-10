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

  const { register } = useAuth();
  const router = useRouter();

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
    if (password.length < 8) {
      setPasswordError(t('errors.passwordMinLength'));
      return false;
    }
    setPasswordError('');
    return true;
  };

  const validateName = (name: string): boolean => {
    if (!name) {
      setNameError(t('errors.nameRequired'));
      return false;
    }
    setNameError('');
    return true;
  };

  const validateCompanyName = (companyName: string): boolean => {
    if (!companyName) {
      setCompanyNameError(t('errors.companyRequired'));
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
      router.push(`/${locale}/dashboard`);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('errors.registerFailed');
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-8">
      <div className="absolute top-4 right-4">
        <LanguageSelector />
      </div>
      <Card className="w-full max-w-md">
        <CardHeader>
          <h1 className="text-2xl font-bold text-center">{t('title')}</h1>
          <p className="text-sm text-gray-600 text-center mt-2">
            {t('subtitle')}
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">{t('name')}</Label>
              <Input
                id="name"
                type="text"
                placeholder={t('namePlaceholder')}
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
              />
              {emailError && <p className="text-red-500 text-sm">{emailError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="company">{t('company')}</Label>
              <Input
                id="company"
                type="text"
                placeholder={t('companyPlaceholder')}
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
              />
              {passwordError && <p className="text-red-500 text-sm">{passwordError}</p>}
              <p className="text-xs text-gray-500">{t('passwordHint')}</p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                <p className="text-sm">{error}</p>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t('submitting') : t('submit')}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center">
          <p className="text-sm text-gray-600">
            {t('hasAccount')}{' '}
            <Link href={`/${locale}/login`} className="text-blue-600 hover:underline">
              {t('login')}
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
