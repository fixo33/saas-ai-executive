import { useTranslations } from 'next-intl';
import { ContactForm } from '@/components/forms/ContactForm';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Suspense } from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact Us | Asistente Ejecutivo IA',
  description: 'Get in touch with our team for support, upgrade requests, or general inquiries.',
  robots: { index: true, follow: true },
};

export default function ContactPage() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-4">
          Contact Us
        </h1>
        <p className="text-muted-foreground text-lg">
          Have questions or need help? Fill out the form and we'll respond within 24 hours.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Get in Touch</CardTitle>
          <CardDescription>
            We're here to help with any questions, support requests, or feedback you may have.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<div className="animate-pulse">Loading contact form...</div>}>
            <ContactForm />
          </Suspense>
        </CardContent>
      </Card>

      <div className="mt-8 text-center text-sm text-muted-foreground">
        <p>Alternatively, you can reach us directly at:</p>
        <p className="font-medium">support@asistente-ejecutivo.com</p>
      </div>
    </div>
  );
}