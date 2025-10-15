'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent } from '@/components/ui/card';
import Image from 'next/image';
import { useInView } from '@/hooks/useInView';

const screenshots = [
  {
    key: 'upload',
    width: 800,
    height: 600,
  },
  {
    key: 'chat',
    width: 800,
    height: 600,
  },
  {
    key: 'citations',
    width: 800,
    height: 600,
  },
];

export function Demo() {
  const t = useTranslations('landing.demo');
  const { ref, isInView } = useInView({ threshold: 0.2 });

  return (
    <section ref={ref} className="container mx-auto px-4 py-16 bg-gray-950">
      <div className={`text-center mb-12 transition-all duration-1000 ${isInView ? 'opacity-100 motion-safe:animate-fade-in' : 'opacity-0'}`}>
        <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl mb-4">
          {t('title')}
        </h2>
        <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
          {t('subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {screenshots.map((screenshot, index) => (
          <Card key={screenshot.key} variant="gradient-border" className="overflow-hidden">
            <CardContent className="p-0">
              <div className="relative border border-border-glassmorphism">
                <Image
                  src={`/demo/screenshot-${screenshot.key}.svg`}
                  alt={t(`screenshots.${screenshot.key}`)}
                  width={screenshot.width}
                  height={screenshot.height}
                  className="w-full h-auto object-cover shadow-xl shadow-black/30"
                  priority={index === 0} // Priority for first image (above fold)
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}