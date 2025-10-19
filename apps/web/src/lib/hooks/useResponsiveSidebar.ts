import { useEffect } from 'react';
import { useNavigationStore } from '@/lib/stores/navigationStore';

/**
 * Hook to handle responsive sidebar behavior based on screen size
 * - Mobile (<768px): Sidebar as overlay drawer (existing behavior)
 * - Tablet (768-1024px): Sidebar collapsed by default
 * - Desktop (>1024px): User preference restored from localStorage
 */
export function useResponsiveSidebar() {
  const { isCollapsed, toggleCollapse } = useNavigationStore();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkScreenSize = () => {
      const width = window.innerWidth;

      // Tablet range (768px - 1024px): Force collapsed state
      if (width >= 768 && width <= 1024) {
        if (!isCollapsed) {
          toggleCollapse();
        }
      }
      // Desktop (>1024px): Restore user preference
      else if (width > 1024) {
        const savedCollapsed = localStorage.getItem('sidebar-collapsed') === 'true';
        if (savedCollapsed !== isCollapsed) {
          toggleCollapse();
        }
      }
      // Mobile (<768px): No changes needed for collapse state
    };

    // Check on mount and resize
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);

    return () => {
      window.removeEventListener('resize', checkScreenSize);
    };
  }, [isCollapsed, toggleCollapse]);
}