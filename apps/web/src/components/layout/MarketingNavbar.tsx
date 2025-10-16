'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Menu, X } from 'lucide-react';
import { LanguageSelector } from './LanguageSelector';
import { Button } from '@/components/ui/button';

export function MarketingNavbar() {
  const t = useTranslations('landing.navbar');
  const locale = useLocale();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleMenu = () => {
    setMenuOpen(!menuOpen);
  };

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <>
      {/* Main navigation with semantic <nav> element for screen readers */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 h-16 transition-all duration-300 border-b ${
          scrolled
            ? 'bg-card shadow-lg shadow-black/20'
            : 'bg-card-glassmorphism backdrop-blur-[12px]'
        } border-border-glassmorphism`}
      >
        <div className="container mx-auto flex h-16 items-center justify-between px-4 max-w-7xl">
          <Link
            href={`/${locale}`}
            className="text-xl font-bold text-foreground hover:text-primary transition-colors"
          >
            {t('brand')}
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            <Link
              href={`/${locale}/contact`}
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors duration-200"
            >
              {t('contact')}
            </Link>
            <LanguageSelector />
            <Link href={`/${locale}/login`}>
              <Button variant="ghost" size="sm">
                {t('login')}
              </Button>
            </Link>
            <Link href={`/${locale}/register`}>
              <Button variant="primary-glow" size="sm">
                {t('register')}
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={toggleMenu}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {/* Icon changes based on menu state for visual feedback */}
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </nav>

      {/* Mobile Menu Panel */}
      {menuOpen && (
        <div
          className="fixed inset-0 top-16 z-40 bg-card-glassmorphism backdrop-blur-[12px] transition-transform duration-300 ease-in-out md:hidden"
          style={{ transform: menuOpen ? 'translateX(0)' : 'translateX(100%)' }}
        >
          <div className="flex flex-col items-center justify-center h-full space-y-8 p-4">
            <Link
              href={`/${locale}/contact`}
              className="text-lg font-medium text-muted-foreground hover:text-foreground transition-colors duration-200"
              onClick={closeMenu}
            >
              {t('contact')}
            </Link>
            <div onClick={closeMenu}>
              <LanguageSelector />
            </div>
            <Link href={`/${locale}/login`} onClick={closeMenu}>
              <Button variant="ghost" size="lg" className="w-full">
                {t('login')}
              </Button>
            </Link>
            <Link href={`/${locale}/register`} onClick={closeMenu}>
              <Button variant="primary-glow" size="lg" className="w-full">
                {t('register')}
              </Button>
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
