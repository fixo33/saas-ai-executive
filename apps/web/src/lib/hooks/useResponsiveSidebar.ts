import { useEffect, useState } from 'react';
import { useNavigationStore } from '@/lib/stores/navigationStore';

/**
 * Hook to handle responsive sidebar behavior based on screen size
 * - Mobile (<768px): Sidebar as overlay drawer (existing behavior)
 * - Tablet (768-1024px): Sidebar collapsed by default
 * - Desktop (>1024px): User preference restored from localStorage
 */
export function useResponsiveSidebar() {
  const { isCollapsed, toggleCollapse } = useNavigationStore();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient) return;

    const checkScreenSize = () => {
      const width = window.innerWidth;

      // Tablet range (768px - 1024px): Force collapsed state
      if (width >= 768 && width <= 1024) {
        if (!isCollapsed) {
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
  }, [isClient, isCollapsed, toggleCollapse]);
}