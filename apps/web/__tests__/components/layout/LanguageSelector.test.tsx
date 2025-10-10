import { render, screen } from '@testing-library/react';
import { LanguageSelector } from '@/components/layout/LanguageSelector';

// Mock the next-intl hooks
jest.mock('next-intl', () => ({
  useLocale: jest.fn(),
}));

// Mock the Next.js navigation hooks
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  usePathname: jest.fn(),
}));

// Mock the i18n config
jest.mock('@/i18n/config', () => ({
  locales: ['es', 'en'],
  localeNames: {
    es: 'Español',
    en: 'English',
  },
  localeFlags: {
    es: '🇪🇸',
    en: '🇬🇧',
  },
}));

import { useLocale } from 'next-intl';
import { useRouter, usePathname } from 'next/navigation';

// Mock implementations
const mockUseLocale = useLocale as jest.MockedFunction<typeof useLocale>;
const mockUseRouter = useRouter as jest.MockedFunction<typeof useRouter>;
const mockUsePathname = usePathname as jest.MockedFunction<typeof usePathname>;

describe('LanguageSelector', () => {
  const mockPush = jest.fn();
  const mockRouter = {
    push: mockPush,
  };

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Default mock implementations
    mockUseLocale.mockReturnValue('es');
    mockUseRouter.mockReturnValue(mockRouter);
    mockUsePathname.mockReturnValue('/es/dashboard');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Component Rendering', () => {
    it('should render language selector with Spanish locale', () => {
      mockUseLocale.mockReturnValue('es');

      render(<LanguageSelector />);

      // Check that the selector renders with Spanish language
      expect(screen.getByRole('combobox')).toBeInTheDocument();
      expect(screen.getByText('🇪🇸')).toBeInTheDocument();
      expect(screen.getByText('Español')).toBeInTheDocument();
    });

    it('should render language selector with English locale', () => {
      mockUseLocale.mockReturnValue('en');

      render(<LanguageSelector />);

      // Check that the selector renders with English language
      expect(screen.getByRole('combobox')).toBeInTheDocument();
      expect(screen.getByText('🇬🇧')).toBeInTheDocument();
      expect(screen.getByText('English')).toBeInTheDocument();
    });

    it('should show compact language code for mobile view', () => {
      mockUseLocale.mockReturnValue('es');

      render(<LanguageSelector />);

      // Should show flag and language elements (CSS handles responsive visibility)
      expect(screen.getByText('🇪🇸')).toBeInTheDocument();
      expect(screen.getByText('Español')).toBeInTheDocument();
      expect(screen.getByText('ES')).toBeInTheDocument();
    });

    it('should have proper trigger button styling', () => {
      render(<LanguageSelector />);

      const trigger = screen.getByRole('combobox');
      expect(trigger).toHaveClass('w-[140px]');
    });
  });

  describe('Component Integration', () => {
    it('should use next-intl and Next.js hooks correctly', () => {
      mockUseLocale.mockReturnValue('en');

      render(<LanguageSelector />);

      // Verify hooks were called
      expect(mockUseLocale).toHaveBeenCalled();
      expect(mockUseRouter).toHaveBeenCalled();
      expect(mockUsePathname).toHaveBeenCalled();
    });

    it('should render with current locale from useLocale hook', () => {
      mockUseLocale.mockReturnValue('en');

      render(<LanguageSelector />);

      // Should display English content when locale is 'en'
      expect(screen.getByText('🇬🇧')).toBeInTheDocument();
      expect(screen.getByText('English')).toBeInTheDocument();
    });

    it('should update when locale changes', () => {
      mockUseLocale.mockReturnValue('es');

      const { rerender } = render(<LanguageSelector />);

      // Should render with Spanish initially
      expect(screen.getByText('🇪🇸')).toBeInTheDocument();
      expect(screen.getByText('Español')).toBeInTheDocument();

      // Change locale and rerender
      mockUseLocale.mockReturnValue('en');
      rerender(<LanguageSelector />);

      // Should now render with English
      expect(screen.getByText('🇬🇧')).toBeInTheDocument();
      expect(screen.getByText('English')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper combobox role for accessibility', () => {
      render(<LanguageSelector />);

      const trigger = screen.getByRole('combobox');
      expect(trigger).toBeInTheDocument();
    });

    it('should display current language information for screen readers', () => {
      mockUseLocale.mockReturnValue('es');

      render(<LanguageSelector />);

      // Screen readers should be able to identify the current language
      expect(screen.getByText('🇪🇸')).toBeInTheDocument();
      expect(screen.getByText('Español')).toBeInTheDocument();
    });

    it('should include language flags for visual identification', () => {
      mockUseLocale.mockReturnValue('es');
      render(<LanguageSelector />);

      // Should contain the current locale flag
      expect(screen.getByText('🇪🇸')).toBeInTheDocument();
    });
  });

  describe('Responsive Design Elements', () => {
    it('should include both full name and short code versions', () => {
      mockUseLocale.mockReturnValue('es');

      render(<LanguageSelector />);

      // Should have both display versions (CSS handles visibility)
      expect(screen.getByText('Español')).toBeInTheDocument();
      expect(screen.getByText('ES')).toBeInTheDocument();
    });

    it('should show appropriate content for English locale', () => {
      mockUseLocale.mockReturnValue('en');

      render(<LanguageSelector />);

      // Should have both display versions for English
      expect(screen.getByText('English')).toBeInTheDocument();
      expect(screen.getByText('EN')).toBeInTheDocument();
    });
  });
});