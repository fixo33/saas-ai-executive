'use client';

import { useTranslations } from 'next-intl';
import { PricingCard } from './PricingCard';
import { useInView } from '@/hooks/useInView';

export function PricingSection() {
  const t = useTranslations('pricing');
  const { ref, isInView } = useInView({ threshold: 0.2 });

  const pricingPlans = [
    {
      plan: 'trial' as const,
      title: t('trial.name'),
      price: t('trial.price'),
      features: [
        t('trial.features.fullAccess'),
        `${t('trial.documents')} ${t('documents')}`,
        `${t('trial.messages')} ${t('messages')}`,
        t('trial.features.support'),
      ],
      cta: {
        text: t('trial.cta'),
        href: '/register',
      },
      popular: true,
      documentsLimit: 15,
      messagesLimit: 50,
    },
    {
      plan: 'premium' as const,
      title: t('premium.name'),
      price: t('premium.price'),
      features: [
        t('premium.features.fullAccess'),
        `${t('premium.documents')} ${t('documents')}`,
        `${t('premium.messages')} ${t('messages')}`,
        t('premium.features.support'),
      ],
      cta: {
        text: t('premium.cta'),
        href: '/contact?subject=upgrade',
      },
      popular: false,
      documentsLimit: 100,
      messagesLimit: 1000,
      note: t('premium.note'),
    },
    {
      plan: 'enterprise' as const,
      title: t('enterprise.name'),
      price: t('enterprise.price'),
      features: [
        t('enterprise.features.fullAccess'),
        t('enterprise.documents'),
        t('enterprise.messages'),
        t('enterprise.features.advanced'),
        t('enterprise.features.sla'),
      ],
      cta: {
        text: t('enterprise.cta'),
        href: '/contact?subject=enterprise',
      },
      popular: false,
      documentsLimit: 'unlimited',
      messagesLimit: 'unlimited',
      note: t('enterprise.note'),
    },
  ];

  return (
    <section
      ref={ref}
      id="pricing"
      className="container mx-auto px-4 py-16"
    >
      <div className={`text-center mb-12 transition-all duration-1000 ${
        isInView ? 'opacity-100 motion-safe:animate-slide-up' : 'opacity-0 -translate-y-8'
      }`}>
        <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl mb-4">
          {t('title')}
        </h2>
        <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
          {t('subtitle')}
        </p>
      </div>

      <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 transition-all duration-1000 delay-300 ${
        isInView ? 'opacity-100 motion-safe:animate-fade-in' : 'opacity-0 translate-y-8'
      }`}>
        {pricingPlans.map((plan, index) => (
          <div
            key={plan.plan}
            className={`transition-all duration-700 delay-${index * 100} ${
              isInView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
            }`}
          >
            <PricingCard {...plan} />
          </div>
        ))}
      </div>
    </section>
  );
}