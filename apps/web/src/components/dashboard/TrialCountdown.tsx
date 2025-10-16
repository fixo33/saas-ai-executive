'use client';

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';

interface TrialCountdownProps {
  expiresAt: Date | string | null;
}

export function TrialCountdown({ expiresAt }: TrialCountdownProps) {
  const t = useTranslations('profile.subscription');

  const daysRemaining = useMemo(() => {
    if (!expiresAt) return null;

    // Convert string dates to Date objects, handle timezone properly
    const expirationDate = typeof expiresAt === 'string' ? new Date(expiresAt) : expiresAt;
    const now = new Date();

    // Use UTC dates to avoid timezone inconsistencies
    const nowUtc = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      now.getUTCHours(),
      now.getUTCMinutes(),
      now.getUTCSeconds()
    );

    const expirationUtc = Date.UTC(
      expirationDate.getUTCFullYear(),
      expirationDate.getUTCMonth(),
      expirationDate.getUTCDate(),
      expirationDate.getUTCHours(),
      expirationDate.getUTCMinutes(),
      expirationDate.getUTCSeconds()
    );

    const msPerDay = 24 * 60 * 60 * 1000;
    const difference = expirationUtc - nowUtc;

    return Math.ceil(difference / msPerDay);
  }, [expiresAt]);

  if (daysRemaining === null) return null;

  if (daysRemaining <= 0) {
    return <p className="text-sm text-red-500">{t('trialExpired')}</p>;
  }

  if (daysRemaining <= 3) {
    return (
      <p className="text-sm text-orange-500">
        {daysRemaining === 1 ? t('trialExpiresInOneDay') : t('trialExpiresIn', { days: daysRemaining })}
      </p>
    );
  }

  return (
    <p className="text-sm text-muted-foreground">
      {t('trialExpiresIn', { days: daysRemaining })}
    </p>
  );
}