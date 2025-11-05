'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { FileText, MessageSquare, Check } from 'lucide-react';
import { useTranslations } from 'next-intl';

export interface PricingCardProps {
  plan: 'trial' | 'premium' | 'enterprise';
  title: string;
  price: string;
  description?: string;
  features: string[];
  cta: {
    text: string;
    href: string;
  };
  popular?: boolean;
  documentsLimit?: number | string;
  messagesLimit?: number | string;
  note?: string;
}

export function PricingCard({
  plan,
  title,
  price,
  description,
  features,
  cta,
  popular = false,
  documentsLimit,
  messagesLimit,
  note,
}: PricingCardProps) {
  const t = useTranslations('pricing');

  const getProgressValue = (limit: number | string | undefined, total: number | string | undefined) => {
    if (limit === 'unlimited' || total === 'unlimited') return 100;
    if (typeof limit === 'number' && typeof total === 'number') {
      return Math.min((limit / total) * 100, 100);
    }
    return 0;
  };

  const formatLimit = (limit: number | string | undefined) => {
    if (limit === 'unlimited') return t('unlimited');
    if (typeof limit === 'number') return limit.toLocaleString();
    return limit;
  };

  return (
    <Card
      variant="glass"
      className={`relative hover:scale-105 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${
        popular ? 'border-primary/50 ring-2 ring-primary/20' : ''
      }`}
    >
      {popular && (
        <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-primary text-primary-foreground">
          {t('trial.popular')}
        </Badge>
      )}

      <CardHeader className="text-center pb-4">
        <CardTitle className="text-2xl font-bold text-foreground mb-2">
          {title}
        </CardTitle>
        <div className="text-3xl font-bold text-primary mb-2">
          {price}
        </div>
        {description && (
          <CardDescription className="text-muted-foreground">
            {description}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Usage Indicators */}
        {(documentsLimit !== undefined || messagesLimit !== undefined) && (
          <div className="space-y-4">
            {documentsLimit !== undefined && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">{t('documents')}</span>
                  </div>
                  <span className="font-medium text-foreground">
                    {formatLimit(documentsLimit)}
                  </span>
                </div>
                {typeof documentsLimit === 'number' && (
                  <Progress
                    value={getProgressValue(documentsLimit, 100)}
                    className="h-2"
                  />
                )}
              </div>
            )}

            {messagesLimit !== undefined && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">{t('messages')}</span>
                  </div>
                  <span className="font-medium text-foreground">
                    {formatLimit(messagesLimit)}
                  </span>
                </div>
                {typeof messagesLimit === 'number' && (
                  <Progress
                    value={getProgressValue(messagesLimit, 1000)}
                    className="h-2"
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* Features List */}
        <div className="space-y-3">
          {features.map((feature, index) => (
            <div key={index} className="flex items-start gap-3">
              <Check className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <span className="text-sm text-foreground leading-relaxed">
                {feature}
              </span>
            </div>
          ))}
        </div>

        {/* Note */}
        {note && (
          <p className="text-xs text-muted-foreground text-center italic">
            {note}
          </p>
        )}

        {/* CTA Button */}
        <Button
          asChild
          className={`w-full ${popular ? 'bg-primary hover:bg-primary/90' : 'variant-outline'}`}
          variant={popular ? 'default' : 'outline'}
        >
          <a href={cta.href} className="no-underline">
            {cta.text}
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}