import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { locales } from '@/i18n/config';
import { Hero } from '@/components/marketing/Hero';
import { Demo } from '@/components/marketing/Demo';
import { Features } from '@/components/marketing/Features';
import { SocialProof } from '@/components/marketing/SocialProof';
import { MarketingNavbar } from '@/components/layout/MarketingNavbar';
import { Footer } from '@/components/layout/Footer';

// Generate static params for all locales
export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'landing.metadata' });

  return {
    title: t('title'),
    description: t('description'),
    keywords: ['AI', 'executive assistant', 'business intelligence', 'SME', 'strategic recommendations', 'document analysis'],
    alternates: {
      canonical: `https://asistente-ejecutivo.com/${locale}`,
      languages: {
        'es-ES': 'https://asistente-ejecutivo.com/es',
        'en-US': 'https://asistente-ejecutivo.com/en',
      },
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      type: 'website',
      locale: locale === 'es' ? 'es_ES' : 'en_US',
    },
  };
}

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNavbar />
      <main className="flex-1 pt-16">
        <Hero />
        <Demo />
        <Features />
        <SocialProof />
      </main>
      <Footer />
    </div>
  );
}
