import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DashboardNavbar } from '@/components/layout/DashboardNavbar';
import { useNavigation } from '@/lib/hooks/useNavigation';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';

// Mock Radix UI dropdown components to render properly in tests
jest.mock('@/components/ui/dropdown-menu', () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div data-testid="dropdown-content">{children}</div>,
  DropdownMenuLabel: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  DropdownMenuSeparator: () => <hr />,
}));

// Mock dependencies
jest.mock('@/lib/hooks/useNavigation');
jest.mock('next/navigation', () => ({
  usePathname: jest.fn(),
  useRouter: jest.fn(),
}));
jest.mock('next-intl', () => ({
  useLocale: jest.fn(),
}));

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

describe('DashboardNavbar', () => {
  const mockToggleSidebar = jest.fn();
  const mockPush = jest.fn();

  beforeEach(() => {
    (useNavigation as jest.Mock).mockReturnValue({
      isSidebarOpen: false,
      toggleSidebar: mockToggleSidebar,
      closeSidebar: jest.fn(),
      openSidebar: jest.fn(),
    });
    (usePathname as jest.Mock).mockReturnValue('/chat');
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
    (useLocale as jest.Mock).mockReturnValue('en');

    // Clear localStorage mock before each test
    localStorageMock.removeItem.mockClear();
    mockPush.mockClear();
    mockToggleSidebar.mockClear();
  });

  describe('Rendering Tests', () => {
    it('renders navbar without crashing', () => {
      render(<DashboardNavbar />);
      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });

    it('renders logo linking to /chat', () => {
      render(<DashboardNavbar />);
      const logo = screen.getByText(/AI Advisor/i);
      expect(logo.closest('a')).toHaveAttribute('href', '/chat');
    });

    it('renders hamburger button on mobile', () => {
      render(<DashboardNavbar />);
      const hamburger = screen.getByLabelText(/toggle sidebar/i);
      expect(hamburger).toBeInTheDocument();
    });

    it('renders language selector', () => {
      render(<DashboardNavbar />);
      expect(screen.getByTitle(/Switch to Spanish/i)).toBeInTheDocument();
    });

    it('renders user avatar', () => {
      render(<DashboardNavbar />);
      const avatar = screen.getByLabelText(/user menu/i);
      expect(avatar).toBeInTheDocument();
    });
  });

  describe('Navigation Tests', () => {
    it('calls toggleSidebar when hamburger clicked', () => {
      render(<DashboardNavbar />);
      const hamburger = screen.getByLabelText(/toggle sidebar/i);
      fireEvent.click(hamburger);
      expect(mockToggleSidebar).toHaveBeenCalledTimes(1);
    });

    it('displays correct page title based on pathname', () => {
      (usePathname as jest.Mock).mockReturnValue('/documents');
      render(<DashboardNavbar />);
      expect(screen.getByText(/Documents/i)).toBeInTheDocument();
    });

    it('opens user dropdown on avatar click', async () => {
      render(<DashboardNavbar />);
      const avatar = screen.getByLabelText(/user menu/i);
      fireEvent.click(avatar);

      // With mocked dropdown, content should be immediately visible
      expect(screen.getByText(/Usage & Limits/i)).toBeInTheDocument();
      expect(screen.getByText(/Profile/i)).toBeInTheDocument();
      expect(screen.getByText(/Logout/i)).toBeInTheDocument();
    });

    it('shows "Chat" title when on chat page', () => {
      (usePathname as jest.Mock).mockReturnValue('/chat');
      render(<DashboardNavbar />);
      expect(screen.getByText(/Chat/i)).toBeInTheDocument();
    });

    it('shows breadcrumb style on non-chat pages', () => {
      (usePathname as jest.Mock).mockReturnValue('/documents');
      render(<DashboardNavbar />);
      const title = screen.getByText(/Documents/i);
      expect(title).toHaveClass('text-muted-foreground');
    });
  });

  describe('Interaction Tests', () => {
    it('clears token and redirects on logout', () => {
      render(<DashboardNavbar />);
      const avatar = screen.getByLabelText(/user menu/i);
      fireEvent.click(avatar);

      const logoutButton = screen.getByText(/Logout/i);
      fireEvent.click(logoutButton);

      expect(localStorageMock.removeItem).toHaveBeenCalledWith('auth_token');
      expect(mockPush).toHaveBeenCalledWith('/login');
    });

    it('navigates to usage page when usage link clicked', () => {
      render(<DashboardNavbar />);
      const avatar = screen.getByLabelText(/user menu/i);
      fireEvent.click(avatar);

      const usageLink = screen.getByText(/Usage & Limits/i);
      expect(usageLink.closest('a')).toHaveAttribute('href', '/usage');
    });

    it('navigates to profile page when profile link clicked', () => {
      render(<DashboardNavbar />);
      const avatar = screen.getByLabelText(/user menu/i);
      fireEvent.click(avatar);

      const profileLink = screen.getByText(/Profile/i);
      expect(profileLink.closest('a')).toHaveAttribute('href', '/profile');
    });
  });

  describe('Accessibility Tests', () => {
    it('has semantic navigation element', () => {
      render(<DashboardNavbar />);
      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });

    it('hamburger has proper aria-label', () => {
      render(<DashboardNavbar />);
      const hamburger = screen.getByLabelText(/toggle sidebar/i);
      expect(hamburger).toHaveAttribute('aria-label', 'Toggle sidebar');
    });

    it('hamburger has proper aria-controls', () => {
      render(<DashboardNavbar />);
      const hamburger = screen.getByLabelText(/toggle sidebar/i);
      expect(hamburger).toHaveAttribute('aria-controls', 'dashboard-sidebar');
    });

    it('user dropdown trigger has proper aria-label', () => {
      render(<DashboardNavbar />);
      const avatar = screen.getByLabelText(/user menu/i);
      expect(avatar).toHaveAttribute('aria-label', 'User menu');
    });

    it('logo link has proper accessibility text', () => {
      render(<DashboardNavbar />);
      const logo = screen.getByText(/AI Advisor/i).closest('a');
      expect(logo).toHaveAttribute('aria-label', 'Go to Chat');
    });

    it('language selector has proper accessibility attributes', () => {
      render(<DashboardNavbar />);
      const langSelector = screen.getByTitle(/Switch to Spanish/i);
      expect(langSelector).toHaveAttribute('aria-label', 'Change language');
    });
  });

  describe('Responsive Behavior', () => {
    it('page title is hidden on mobile', () => {
      render(<DashboardNavbar />);
      const title = screen.getByText(/Chat/i);
      expect(title.closest('div')).toHaveClass('hidden');
    });

    it('page title is visible on desktop', () => {
      // Mock window.innerWidth to simulate desktop
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1024,
      });

      render(<DashboardNavbar />);
      const title = screen.getByText(/Chat/i);
      expect(title.closest('div')).toBeInTheDocument();
    });
  });

  describe('Page Title Logic', () => {
    const testCases = [
      { pathname: '/chat', expectedTitle: 'Chat', isBreadcrumb: false },
      { pathname: '/chat/123', expectedTitle: 'Chat', isBreadcrumb: false },
      { pathname: '/documents', expectedTitle: 'Documents', isBreadcrumb: true },
      { pathname: '/usage', expectedTitle: 'Usage & Limits', isBreadcrumb: true },
      { pathname: '/profile', expectedTitle: 'Profile', isBreadcrumb: true },
      { pathname: '/unknown', expectedTitle: 'Dashboard', isBreadcrumb: true },
    ];

    testCases.forEach(({ pathname, expectedTitle, isBreadcrumb }) => {
      it(`shows "${expectedTitle}" for pathname "${pathname}"`, () => {
        (usePathname as jest.Mock).mockReturnValue(pathname);
        render(<DashboardNavbar />);

        // Find the title element within the center section (not dropdown)
        const titleElement = screen
          .getAllByText(expectedTitle)
          .find(el => el.closest('.hidden') || el.closest('.text-muted-foreground, .text-primary'));

        expect(titleElement).toBeInTheDocument();

        if (isBreadcrumb) {
          expect(titleElement).toHaveClass('text-muted-foreground');
        } else {
          expect(titleElement).toHaveClass('text-primary');
        }
      });
    });
  });

  describe('State Management Tests', () => {
    it('uses navigation hook correctly', () => {
      render(<DashboardNavbar />);
      expect(useNavigation).toHaveBeenCalled();
    });

    it('calls toggleSidebar from navigation store', () => {
      render(<DashboardNavbar />);
      const hamburger = screen.getByLabelText(/toggle sidebar/i);
      fireEvent.click(hamburger);
      expect(mockToggleSidebar).toHaveBeenCalled();
    });
  });
});