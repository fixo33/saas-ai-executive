import { useNavigationStore } from '@/lib/stores/navigationStore';

/**
 * Hook to access navigation state and actions.
 * Provides access to sidebar state management.
 *
 * @returns Object with navigation state and actions
 */
export function useNavigation() {
  const isSidebarOpen = useNavigationStore((state) => state.isSidebarOpen);
  const isCollapsed = useNavigationStore((state) => state.isCollapsed);
  const toggleSidebar = useNavigationStore((state) => state.toggleSidebar);
  const closeSidebar = useNavigationStore((state) => state.closeSidebar);
  const openSidebar = useNavigationStore((state) => state.openSidebar);
  const toggleCollapse = useNavigationStore((state) => state.toggleCollapse);

  return {
    isSidebarOpen,
    isCollapsed,
    toggleSidebar,
    closeSidebar,
    openSidebar,
    toggleCollapse,
  };
}