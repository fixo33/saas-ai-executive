'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useInView } from '@/hooks/useInView';

export function Hero() {
  const t = useTranslations('landing.hero');
  const { ref, isInView } = useInView({ threshold: 0.1 });

  return (
    <section ref={ref} className="min-h-[600px] md:min-h-screen bg-gradient-to-br from-gray-900 via-blue-950 to-purple-950">
      <div className="container mx-auto px-4 py-16 md:py-24 lg:py-32">
        <div className={`grid gap-8 lg:grid-cols-2 lg:gap-12 transition-opacity duration-1000 ${isInView ? 'opacity-100 motion-safe:animate-fade-in' : 'opacity-0'}`}>
          {/* Text Content */}
          <div className="flex flex-col justify-center space-y-6">
            <div className="space-y-4">
              <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                {t('headline')}
              </h1>
              <p className="text-xl text-muted-foreground sm:text-2xl">
                {t('subheadline')}
              </p>
            </div>

            <p className="text-lg text-text-muted">
              {t('description')}
            </p>

            {/* CTA Button */}
            <div className="flex flex-col gap-4 sm:flex-row">
              <Button variant="primary-glow" size="lg" asChild>
                <Link href="/register">
                  {t('cta')}
                </Link>
              </Button>
            </div>
          </div>

          {/* Visual Element Placeholder */}
          <div className="flex items-center justify-center">
            <Card variant="glass" className="max-w-lg">
              <div className="aspect-video rounded-md bg-card-glassmorphism backdrop-blur-[12px] flex items-center justify-center border border-border-glassmorphism p-8">
                <div className="text-center space-y-2">
                  <div className="text-6xl">🤖</div>
                  <p className="text-sm text-muted-foreground font-medium">{t('visualPlaceholder')}</p>
                  <p className="text-xs text-text-muted">{t('visualSubtext')}</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
