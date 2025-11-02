'use client';

import { DashboardSidebar } from '@/components/layout/DashboardSidebar';
import { useNavigation } from '@/lib/hooks/useNavigation';

/**
 * Dashboard Layout - Main layout for authenticated dashboard pages
 *
 * Implementation:
 * - Integrated DashboardSidebar with shared navigation store and all user actions
 * - Responsive layout with mobile sidebar toggle
 * - Sidebar now contains all navigation: Profile, Settings, Logout, Documents, Usage & Limits
 * - Mobile backdrop overlay for sidebar
 * - No navbar - sidebar is the primary navigation for dashboard
 */
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isSidebarOpen, closeSidebar } = useNavigation();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar - Main navigation for dashboard */}
      <DashboardSidebar />

      {/* Main content area */}
      <div className="flex flex-1 flex-col">
        {/* Content area - no navbar, full height usage */}
        <main className="flex-1 overflow-y-auto">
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
