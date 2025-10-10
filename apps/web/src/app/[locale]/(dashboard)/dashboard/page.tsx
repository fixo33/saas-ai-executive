'use client';

import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useAuth } from '@/lib/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { LanguageSelector } from '@/components/layout/LanguageSelector';

export default function DashboardPage() {
  const t = useTranslations();
  const locale = useLocale();
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push(`/${locale}/login`);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <h1 className="text-3xl font-bold">{t('dashboard.title')}</h1>
              <div className="flex items-center gap-4">
                <LanguageSelector />
                <Button onClick={handleLogout} variant="outline">
                  {t('nav.logout')}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p
                className="text-xl"
                dangerouslySetInnerHTML={{
                  __html: t('dashboard.welcome', { name: user?.name || 'User' })
                }}
              />
              <div className="bg-blue-50 border border-blue-200 rounded p-4">
                <p className="text-sm text-blue-800">
                  {t('dashboard.successMessage')}
                </p>
              </div>
              <div className="mt-6 space-y-2 text-sm text-gray-600">
                <p><strong>{t('dashboard.userInfo.email')}:</strong> {user?.email}</p>
                <p><strong>{t('dashboard.userInfo.company')}:</strong> {user?.tenant_id}</p>
                <p><strong>{t('dashboard.userInfo.subscription')}:</strong> {user?.subscription_status}</p>
                <p><strong>{t('dashboard.userInfo.language')}:</strong> {user?.language_preference}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
