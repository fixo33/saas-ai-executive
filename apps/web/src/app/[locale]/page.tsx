import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { locales } from '@/i18n/config';
import dynamic from 'next/dynamic';
import { Hero } from '@/components/marketing/Hero';
import { Demo } from '@/components/marketing/Demo';
import { Features } from '@/components/marketing/Features';
import { SocialProof } from '@/components/marketing/SocialProof';
import { MarketingNavbar } from '@/components/layout/MarketingNavbar';
import { Footer } from '@/components/layout/Footer';

// Dynamic import for PricingSection to optimize performance
const PricingSection = dynamic(() => import('@/components/marketing/PricingSection').then(mod => ({ default: mod.PricingSection })), {
  loading: () => (
    <section className="container mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <div className="h-8 bg-muted animate-pulse rounded mb-4 max-w-md mx-auto"></div>
        <div className="h-6 bg-muted animate-pulse rounded max-w-2xl mx-auto"></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-card/50 backdrop-blur-md border rounded-xl p-6 animate-pulse">
            <div className="h-6 bg-muted rounded mb-4"></div>
            <div className="h-8 bg-muted rounded mb-6"></div>
            <div className="space-y-3">
              {[1, 2, 3, 4].map((j) => (
                <div key={j} className="h-4 bg-muted rounded"></div>
              ))}
            </div>
            <div className="h-10 bg-muted rounded mt-6"></div>
          </div>
        ))}
      </div>
    </section>
  ),
  ssr: false
});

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
        <PricingSection />
        <SocialProof />
      </main>
      <Footer />
    </div>
  );
}
