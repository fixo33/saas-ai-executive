'use client';

import { useTranslations } from 'next-intl';
import { Quote } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useInView } from '@/hooks/useInView';

export function SocialProof() {
  const t = useTranslations('landing.socialProof');
  const { ref, isInView } = useInView({ threshold: 0.2 });

  return (
    <section ref={ref} className="bg-gray-900 py-16">
      <div className="container mx-auto px-4">
        <div className={`text-center transition-all duration-1000 ${isInView ? 'opacity-100 motion-safe:animate-fade-in' : 'opacity-0'}`}>
          <div className="flex justify-center mb-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-card-glassmorphism backdrop-blur-[12px] border border-border-glassmorphism">
              <Quote className="h-8 w-8 text-primary" />
            </div>
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl mb-4">
            {t('title')}
          </h2>

          <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
            {t('message')}
          </p>

          <div className="flex flex-wrap justify-center items-center gap-8 mt-12">
            <Card variant="glass" className="p-6 text-center">
              <div className="text-4xl font-bold text-primary mb-2">500+</div>
              <div className="text-muted-foreground">{t('stats.companies')}</div>
            </Card>
            <Card variant="glass" className="p-6 text-center">
              <div className="text-4xl font-bold text-primary mb-2">10K+</div>
              <div className="text-muted-foreground">{t('stats.documents')}</div>
            </Card>
            <Card variant="glass" className="p-6 text-center">
              <div className="text-4xl font-bold text-primary mb-2">98%</div>
              <div className="text-muted-foreground">{t('stats.satisfaction')}</div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}