'use client';

import React, { useState } from 'react';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';
import ResponsiveAdminTables from './ResponsiveAdminTables';

interface AdminLayoutProps {
  children: React.ReactNode;
  currentPath?: string;
}

export default function AdminLayout({ children, currentPath = '/' }: AdminLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-dvh min-h-0 bg-background overflow-hidden">
      <AdminSidebar
        currentPath={currentPath}
        mobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AdminTopbar
          mobileMenuOpen={mobileMenuOpen}
          onMenuClick={() => setMobileMenuOpen(open => !open)}
        />
        <main className="flex-1 min-w-0 overflow-y-auto scrollbar-thin">
          <ResponsiveAdminTables />
          <div className="w-full max-w-screen-2xl mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 2xl:px-10 py-4 sm:py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}