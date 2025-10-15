'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Lightbulb, CheckCircle, Languages } from 'lucide-react';
import { useInView } from '@/hooks/useInView';

const features = [
  {
    icon: FileText,
    key: 'documentIntelligence',
  },
  {
    icon: Lightbulb,
    key: 'strategicRecommendations',
  },
  {
    icon: CheckCircle,
    key: 'verifiableCitations',
  },
  {
    icon: Languages,
    key: 'multiLanguage',
  },
];

export function Features() {
  const t = useTranslations('landing.features');
  const { ref, isInView } = useInView({ threshold: 0.2 });

  return (
    <section ref={ref} className="container mx-auto px-4 py-16">
      <div className={`text-center mb-12 transition-all duration-1000 ${isInView ? 'opacity-100 motion-safe:animate-slide-up' : 'opacity-0 -translate-y-8'}`}>
        <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl mb-4">
          {t('title')}
        </h2>
        <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
          {t('subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {features.map((feature, index) => {
          const Icon = feature.icon;
          // Define icon colors based on index
          const iconColors = [
            "text-orange-500",      // FileText - Document Intelligence
            "text-primary",         // Lightbulb - Strategic Recommendations
            "text-fuchsia-500",     // CheckCircle - Verifiable Citations
            "text-emerald-500"      // Languages - Multi-Language
          ];

          return (
            <Card
              key={feature.key}
              variant="glass"
              className="hover:scale-105 transition-transform duration-300"
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-card-glassmorphism">
                    <Icon className={`h-6 w-6 ${iconColors[index]}`} />
                  </div>
                  <CardTitle className="text-xl text-foreground">
                    {t(`items.${feature.key}.title`)}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base leading-relaxed text-muted-foreground">
                  {t(`items.${feature.key}.description`)}
                </CardDescription>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}