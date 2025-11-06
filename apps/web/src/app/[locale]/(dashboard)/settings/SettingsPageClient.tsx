'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/contexts/auth-context';
import { apiClient } from '@/lib/api/api-client';
import { ContextForm } from '@/components/settings/organization/context-form';
import {
  User,
  Bell,
  Shield,
  Palette,
  Globe,
  Database,
  HelpCircle,
  Building2
} from 'lucide-react';

export function SettingsPageClient() {
  const { user } = useAuth();
  const t = useTranslations('settings');
  const [language, setLanguage] = useState(user?.language_preference || 'es');

  const handleLanguageChange = async (newLanguage: 'es' | 'en') => {
    if (!user) return;

    try {
      const response = await apiClient(`/users/${user.id}/language-preference`, {
        method: 'POST',
        body: JSON.stringify({ language: newLanguage })
      });

      if (response) {
        setLanguage(newLanguage);
        // Update user in localStorage to reflect the change immediately
        const updatedUser = { ...user, language_preference: newLanguage };
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
    } catch (error) {
      console.error('Error updating language preference:', error);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">{t('title')}</h1>
        <p className="text-muted-foreground">
          {t('description')}
        </p>
      </div>

      <div className="space-y-6">
        {/* Profile Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              {t('profile.title')}
            </CardTitle>
            <CardDescription>
              {t('profile.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">{t('profile.fullName')}</Label>
                <Input id="name" defaultValue={user?.name || ''} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">{t('profile.email')}</Label>
                <Input id="email" defaultValue={user?.email || ''} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="company">{t('profile.company')}</Label>
              <Input id="company" placeholder="Your company name" />
            </div>
            <Button>{t('profile.saveChanges')}</Button>
          </CardContent>
        </Card>

        {/* Organization Context Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              {t('organizationContext.title', 'Organization Context')}
            </CardTitle>
            <CardDescription>
              {t('organizationContext.description', 'Configure your company context for AI assistance')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ContextForm />
          </CardContent>
        </Card>

        {/* Appearance Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" />
              {t('appearance.title')}
            </CardTitle>
            <CardDescription>
              {t('appearance.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>{t('appearance.language')}</Label>
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value as 'es' | 'en')}
                className="w-full p-2 border rounded-md"
              >
                <option value="en">{t('appearance.english')}</option>
                <option value="es">{t('appearance.spanish')}</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Security Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              {t('security.title')}
            </CardTitle>
            <CardDescription>
              {t('security.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-medium">{t('security.changePassword')}</h4>
                  <p className="text-sm text-muted-foreground">
                    {t('security.changePasswordDesc')}
                  </p>
                </div>
                <Button variant="outline">{t('security.changeButton')}</Button>
              </div>
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-medium">{t('security.twoFactor')}</h4>
                  <p className="text-sm text-muted-foreground">
                    {t('security.twoFactorDesc')}
                  </p>
                </div>
                <Badge variant="secondary">{t('security.comingSoon')}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Data & Privacy */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              {t('dataPrivacy.title')}
            </CardTitle>
            <CardDescription>
              {t('dataPrivacy.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-medium">{t('dataPrivacy.exportData')}</h4>
                  <p className="text-sm text-muted-foreground">
                    {t('dataPrivacy.exportDataDesc')}
                  </p>
                </div>
                <Button variant="outline">{t('dataPrivacy.exportButton')}</Button>
              </div>
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-medium">{t('dataPrivacy.deleteAccount')}</h4>
                  <p className="text-sm text-muted-foreground">
                    {t('dataPrivacy.deleteAccountDesc')}
                  </p>
                </div>
                <Button variant="destructive">{t('dataPrivacy.deleteButton')}</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}