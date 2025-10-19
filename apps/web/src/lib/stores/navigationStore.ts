import { create } from 'zustand';
import { useEffect } from 'react';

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

export const useNavigationStore = create<NavigationState>((set) => ({
  isSidebarOpen: false,
  isCollapsed: typeof window !== 'undefined'
    ? localStorage.getItem('sidebar-collapsed') === 'true'
    : false,

  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  closeSidebar: () => set({ isSidebarOpen: false }),
  openSidebar: () => set({ isSidebarOpen: true }),

  toggleCollapse: () => set((state) => {
    const next = !state.isCollapsed;
    if (typeof window !== 'undefined') {
      localStorage.setItem('sidebar-collapsed', String(next));
    }
    return { isCollapsed: next };
  }),
}));