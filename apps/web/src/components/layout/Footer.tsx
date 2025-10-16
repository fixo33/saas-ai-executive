'use client';

import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import { Mail, Github, Twitter, Linkedin } from 'lucide-react';

export function Footer() {
  const t = useTranslations('landing.footer');
  const locale = useLocale();
  const currentYear = new Date().getFullYear();

  const supportEmail = locale === 'es'
    ? 'soporte@asistente-ejecutivo.com'
    : 'support@asistente-ejecutivo.com';

  return (
    <footer className="border-t border-border-glassmorphism bg-card">
      <div className="container mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          {/* Copyright */}
          <div className="text-sm text-muted-foreground">
            {t('copyright', { year: currentYear })}
          </div>

          {/* Footer Links */}
          <nav className="flex flex-col md:flex-row items-center space-y-2 md:space-y-0 md:space-x-6">
            <Link
              href={`/${locale}/contact`}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
            >
              {locale === 'es' ? 'Contacto' : 'Contact'}
            </Link>
            <a
              href={`mailto:${supportEmail}`}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200 flex items-center gap-1"
            >
              <Mail className="w-3 h-3" />
              {locale === 'es' ? 'Soporte' : 'Support'}
            </a>
            <Link
              href={`/${locale}/privacy`}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
            >
              {locale === 'es' ? 'Privacidad' : 'Privacy'}
            </Link>
            <Link
              href={`/${locale}/terms`}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
            >
              {locale === 'es' ? 'Términos' : 'Terms'}
            </Link>
          </nav>

          {/* Social Icons */}
          <div className="flex items-center space-x-4">
            <a
              href="https://twitter.com/asistente_ejec"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-primary transition-colors duration-200"
              aria-label="Twitter"
            >
              <Twitter className="w-5 h-5" />
            </a>
            <a
              href="https://linkedin.com/company/asistente-ejecutivo-ia"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-primary transition-colors duration-200"
              aria-label="LinkedIn"
            >
              <Linkedin className="w-5 h-5" />
            </a>
            <a
              href="https://github.com/asistente-ejecutivo"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-primary transition-colors duration-200"
              aria-label="GitHub"
            >
              <Github className="w-5 h-5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
