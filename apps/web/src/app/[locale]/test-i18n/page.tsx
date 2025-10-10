import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function TestI18nPage() {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">
          {t('common.loading')} {t('nav.home')}
        </h1>
        <p className="text-muted-foreground">
          Current locale: <strong>{locale}</strong>
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Common Translations */}
        <Card>
          <CardHeader>
            <CardTitle>{t('common.loading')} Common</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p><strong>Loading:</strong> {t('common.loading')}</p>
            <p><strong>Save:</strong> {t('common.save')}</p>
            <p><strong>Cancel:</strong> {t('common.cancel')}</p>
            <p><strong>Delete:</strong> {t('common.delete')}</p>
            <p><strong>Edit:</strong> {t('common.edit')}</p>
            <p><strong>Search:</strong> {t('common.search')}</p>
            <p><strong>Close:</strong> {t('common.close')}</p>
            <p><strong>Submit:</strong> {t('common.submit')}</p>
          </CardContent>
        </Card>

        {/* Auth Translations */}
        <Card>
          <CardHeader>
            <CardTitle>{t('auth.login.title')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p><strong>Login Title:</strong> {t('auth.login.title')}</p>
            <p><strong>Email:</strong> {t('auth.login.email')}</p>
            <p><strong>Password:</strong> {t('auth.login.password')}</p>
            <p><strong>Submit:</strong> {t('auth.login.submit')}</p>
            <p><strong>No Account:</strong> {t('auth.login.noAccount')}</p>
            <p><strong>Register:</strong> {t('auth.login.register')}</p>
            <p><strong>Forgot Password:</strong> {t('auth.login.forgotPassword')}</p>
          </CardContent>
        </Card>

        {/* Navigation Translations */}
        <Card>
          <CardHeader>
            <CardTitle>{t('nav.dashboard')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p><strong>Home:</strong> {t('nav.home')}</p>
            <p><strong>Dashboard:</strong> {t('nav.dashboard')}</p>
            <p><strong>Documents:</strong> {t('nav.documents')}</p>
            <p><strong>Chat:</strong> {t('nav.chat')}</p>
            <p><strong>Settings:</strong> {t('nav.settings')}</p>
            <p><strong>Logout:</strong> {t('nav.logout')}</p>
          </CardContent>
        </Card>

        {/* Error Translations */}
        <Card>
          <CardHeader>
            <CardTitle>{t('errors.generic')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p><strong>Generic Error:</strong> {t('errors.generic')}</p>
            <p><strong>Network Error:</strong> {t('errors.networkError')}</p>
            <p><strong>Unauthorized:</strong> {t('errors.unauthorized')}</p>
            <p><strong>Not Found:</strong> {t('errors.notFound')}</p>
          </CardContent>
        </Card>
      </div>

      {/* Locale Switching */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Locale Switching</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Link
              href="/es/test-i18n"
              className={`px-4 py-2 rounded ${
                locale === 'es'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-secondary-foreground'
              }`}
            >
              🇪🇸 Español
            </Link>
            <Link
              href="/en/test-i18n"
              className={`px-4 py-2 rounded ${
                locale === 'en'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-secondary-foreground'
              }`}
            >
              🇬🇧 English
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Test Navigation */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Test Navigation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 md:grid-cols-2">
            <Link href="/es/login" className="text-blue-600 hover:underline">
              → Spanish Login (/es/login)
            </Link>
            <Link href="/en/login" className="text-blue-600 hover:underline">
              → English Login (/en/login)
            </Link>
            <Link href="/es/dashboard" className="text-blue-600 hover:underline">
              → Spanish Dashboard (/es/dashboard)
            </Link>
            <Link href="/en/dashboard" className="text-blue-600 hover:underline">
              → English Dashboard (/en/dashboard)
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}