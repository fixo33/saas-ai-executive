import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface NavigationState {
  /** Whether the sidebar is open on mobile devices */
  isSidebarOpen: boolean;

  /** Whether the sidebar is collapsed on desktop */
  isCollapsed: boolean;

  /** Toggle the sidebar open/closed state */
  toggleSidebar: () => void;

  /** Close the sidebar */
  closeSidebar: () => void;

  /** Open the sidebar */
  openSidebar: () => void;

  /** Toggle the sidebar collapse/expand state */
  toggleCollapse: () => void;
}

export const useNavigationStore = create<NavigationState>()(
  persist(
    (set) => ({
      isSidebarOpen: false,
      isCollapsed: false,

      toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
      closeSidebar: () => set({ isSidebarOpen: false }),
      openSidebar: () => set({ isSidebarOpen: true }),

      toggleCollapse: () => set((state) => {
        const next = !state.isCollapsed;
        return { isCollapsed: next };
      }),
    }),
    {
      name: 'navigation-storage',
      storage: createJSONStorage(() => {
        // Only use localStorage on client side
        if (typeof window === 'undefined') {
          return {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
          };
        }
        return localStorage;
      }),
      partialize: (state) => ({
        isCollapsed: state.isCollapsed,
      }),
    }
  )
);