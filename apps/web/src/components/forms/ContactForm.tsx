'use client';

import { useTranslations } from 'next-intl';
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/contexts/auth-context';
import { useToast } from '@/lib/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

// Form validation schema using Zod - centralized with shared validation
const contactFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must be less than 100 characters'),
  email: z.string().email('Invalid email address'),
  subject: z.enum([
    'Upgrade to Premium',
    'Technical Support',
    'General Inquiry',
    'Trial Extension Request',
  ]),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000, 'Message must be less than 2000 characters'),
});

type ContactFormData = z.infer<typeof contactFormSchema>;

// Centralized subject options to ensure consistency between frontend and backend
const SUBJECT_OPTIONS = {
  upgrade: 'Upgrade to Premium',
  support: 'Technical Support',
  inquiry: 'General Inquiry',
  extension: 'Trial Extension Request',
} as const;

// Type-safe subject values
type SubjectValue = typeof SUBJECT_OPTIONS[keyof typeof SUBJECT_OPTIONS];

export function ContactForm() {
  const t = useTranslations('contact.form');
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();
  const searchParams = useSearchParams();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Map query param to subject dropdown value
  const preSelectedSubject = searchParams.get('subject');
  const defaultSubject = SUBJECT_OPTIONS[preSelectedSubject as keyof typeof SUBJECT_OPTIONS] || '';

  const form = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      subject: defaultSubject,
      message: '',
    },
  });

  // Update form when user data changes
  useEffect(() => {
    if (isAuthenticated && user) {
      form.setValue('name', user.name);
      form.setValue('email', user.email);
    }
  }, [isAuthenticated, user, form]);

  const onSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true);

    try {
      const requestBody = {
        ...data,
        tenant_id: user?.tenant_id || null,
      };

      // Import apiClient dynamically to avoid server-side issues
      const { apiClient } = await import('@/lib/api/api-client');

      const result = await apiClient<{ success: boolean; message: string }>('/contact', {
        method: 'POST',
        body: JSON.stringify(requestBody),
      });

      // TODO: Update toast API for new version
      // toast({
      //   title: t('success.title'),
      //   description: t('success.description'),
      // });

      form.reset();
      // Reset pre-filled fields for authenticated users
      if (isAuthenticated && user) {
        form.setValue('name', user.name);
        form.setValue('email', user.email);
      }
      if (preSelectedSubject) {
        form.setValue('subject', defaultSubject);
      }

    } catch (error: any) {
      console.error('Contact form submission error:', error);

      // Handle rate limit errors specifically
      if (error?.code === 'RATE_LIMIT_EXCEEDED') {
        // TODO: Update toast API for new version
        // toast({
        //   title: t('rateLimit.title'),
        //   description: t('rateLimit.description', { minutes: error.details?.retry_after_minutes || 60 }),
        //   variant: 'destructive',
        // });
      } else {
        // TODO: Update toast API for new version
        // toast({
        //   title: t('error.title'),
        //   description: t('error.description'),
        //   variant: 'destructive',
        // });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('name')}</FormLabel>
              <FormControl>
                <Input
                  placeholder={t('namePlaceholder')}
                  {...field}
                  disabled={!isAuthenticated || isSubmitting}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('email')}</FormLabel>
              <FormControl>
                <Input
                  placeholder={t('emailPlaceholder')}
                  type="email"
                  {...field}
                  disabled={!isAuthenticated || isSubmitting}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="subject"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('subject')}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger disabled={isSubmitting}>
                    <SelectValue placeholder={t('subjectPlaceholder')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value={SUBJECT_OPTIONS.upgrade}>
                    {t('subjects.upgrade')}
                  </SelectItem>
                  <SelectItem value={SUBJECT_OPTIONS.support}>
                    {t('subjects.support')}
                  </SelectItem>
                  <SelectItem value={SUBJECT_OPTIONS.inquiry}>
                    {t('subjects.inquiry')}
                  </SelectItem>
                  <SelectItem value={SUBJECT_OPTIONS.extension}>
                    {t('subjects.extension')}
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('message')}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder={t('messagePlaceholder')}
                  className="min-h-[120px]"
                  {...field}
                  disabled={isSubmitting}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting ? t('submitting') : t('submit')}
        </Button>
      </form>
    </Form>
  );
}