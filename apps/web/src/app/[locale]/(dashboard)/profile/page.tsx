'use client';

import { useState, useEffect } from 'react';
import { useTranslations, useFormatter } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { getProfile, updateProfile, type ProfileResponse } from '@/lib/api/user';

export default function ProfilePage() {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const format = useFormatter();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await getProfile();
      setProfile(data);
      setName(data.name);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : t('errors.updateFailed');
      setError(errorMessage);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const updatedProfile = await updateProfile(name);
      setProfile(updatedProfile);
      setSuccessMessage(t('success.updated'));
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : t('errors.updateFailed');
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!profile && !error) {
    return <div>{tCommon('loading')}</div>;
  }

  if (error && !profile) {
    return <div className="container mx-auto py-8">
      <Card className="max-w-2xl mx-auto">
        <CardContent className="py-8">
          <p className="text-red-500">{error}</p>
        </CardContent>
      </Card>
    </div>;
  }

  if (!profile) {
    return <div>{tCommon('loading')}</div>;
  }

  return (
    <div className="container mx-auto py-8">
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Read-only fields */}
            <div>
              <Label>{t('form.email')}</Label>
              <Input value={profile.email} disabled />
            </div>

            <div>
              <Label>{t('form.company')}</Label>
              <Input value={profile.company_name} disabled />
            </div>

            <div>
              <Label htmlFor="accountCreated">{t('form.accountCreated')}</Label>
              <Input
                id="accountCreated"
                value={format.dateTime(new Date(profile.created_at), {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
                disabled
              />
            </div>

            {/* Editable field */}
            <div>
              <Label htmlFor="name">{t('form.name')}</Label>
              <Input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            {/* Error/Success messages */}
            {error && <p className="text-red-500 text-sm">{error}</p>}
            {successMessage && (
              <p className="text-green-500 text-sm">{successMessage}</p>
            )}

            {/* Submit button */}
            <Button type="submit" disabled={loading}>
              {loading ? t('actions.saving') : t('actions.save')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
