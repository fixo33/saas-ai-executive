'use client';

import { DashboardSidebar } from '@/components/layout/DashboardSidebar';
import { DashboardNavbar } from '@/components/layout/DashboardNavbar';
import { useNavigation } from '@/lib/hooks/useNavigation';

/**
 * Dashboard Layout - Main layout for authenticated dashboard pages
 *
 * Story 7.3 Implementation:
 * - Integrated DashboardSidebar with shared navigation store
 * - Integrated DashboardNavbar with chat-first navigation
 * - Responsive layout with mobile sidebar toggle
 * - Proper spacing for fixed navbar (pt-16) and sidebar (pl-0 mobile / pl-260px desktop)
 * - Mobile backdrop overlay for sidebar
 */
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isSidebarOpen, closeSidebar } = useNavigation();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar (Stories 7.1 + 7.2 integration) */}
      <DashboardSidebar />

      {/* Main content area */}
      <div className="flex flex-1 flex-col">
        {/* Top navbar (Story 7.2) */}
        <DashboardNavbar />

        {/* Content area with proper spacing */}
        <main className="flex-1 overflow-y-auto pt-16 lg:pl-[260px]">
          {children}
        </main>
      </div>

      {/* Backdrop overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
