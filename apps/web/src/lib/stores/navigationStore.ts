import { create } from 'zustand';

interface NavigationState {
  /** Whether the sidebar is open on mobile devices */
  isSidebarOpen: boolean;

  /** Toggle the sidebar open/closed state */
  toggleSidebar: () => void;

  /** Close the sidebar */
  closeSidebar: () => void;

  /** Open the sidebar */
  openSidebar: () => void;
}

export const useNavigationStore = create<NavigationState>((set) => ({
  isSidebarOpen: false,

  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  closeSidebar: () => set({ isSidebarOpen: false }),
  openSidebar: () => set({ isSidebarOpen: true }),
}));