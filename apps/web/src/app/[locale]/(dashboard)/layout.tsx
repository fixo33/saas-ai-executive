'use client';

import { DashboardSidebar } from '@/components/layout/DashboardSidebar';
// import { DashboardNavbar } from '@/components/layout/DashboardNavbar'; // TODO: Will be integrated in Story 7.3

/**
 * Dashboard Layout - Main layout for authenticated dashboard pages
 *
 * Current status (Story 7.2):
 * - DashboardSidebar: Integrated with shared navigation store
 * - DashboardNavbar: Component created but integration deferred to Story 7.3
 *
 * Integration notes for Story 7.3:
 * - Uncomment DashboardNavbar import
 * - Add DashboardNavbar component with proper z-index coordination
 * - Add pt-16 to main content to account for fixed navbar height
 * - Ensure mobile/desktop responsive behavior works correctly
 */
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      {/* DashboardNavbar will be integrated here in Story 7.3 */}
      {/* <DashboardNavbar /> */}

      <div className="flex">
        <DashboardSidebar />
        <main className="flex-1 pt-16"> {/* pt-16预留给navbar */}
          {children}
        </main>
      </div>
    </div>
  );
}
