import { getRequestConfig } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { defaultLocale, locales } from './config';

export default getRequestConfig(async ({ locale }) => {
  let normalizedLocale: (typeof locales)[number] | null = null;

  if (locale && locales.includes(locale as (typeof locales)[number])) {
    normalizedLocale = locale as (typeof locales)[number];
  } else if (!locale) {
    normalizedLocale = defaultLocale;
  } else {
    notFound();
  }

  return {
    locale: normalizedLocale,
    messages: (await import(`../../messages/${normalizedLocale}.json`)).default,
  };
});