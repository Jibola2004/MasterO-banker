'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { logoutUserAction } from '@/app/(auth)/login/actions';

export interface SidebarNavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

interface ResponsiveSidebarShellProps {
  role: string;
  roleAccentClass?: string;
  sectionLabel: string;
  navItems: SidebarNavItem[];
  userEmail: string;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}

export function ResponsiveSidebarShell({
  role,
  roleAccentClass = 'text-blue-600',
  sectionLabel,
  navItems,
  userEmail,
  headerExtra,
  children,
}: ResponsiveSidebarShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  // Automatically close the mobile drawer whenever the route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-6">
      <div>
        <div className="mb-6 flex items-center justify-between">
          <span className="text-xl font-bold tracking-tight text-gray-900">
            MasterO banker
          </span>
          {/* Close button visible only on mobile */}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 md:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-3 text-xs font-semibold uppercase text-gray-500">
          Role: <span className={roleAccentClass}>{role}</span>
        </div>

        {headerExtra && <div className="mb-4">{headerExtra}</div>}

        <div className="pt-2 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          {sectionLabel}
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== '/admin' &&
                item.href !== '/hod' &&
                pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User Info & Sign Out */}
      <div className="border-t border-gray-200 pt-4">
        <div className="mb-3 truncate text-xs text-gray-500" title={userEmail}>
          {userEmail}
        </div>
        <form action={logoutUserAction}>
          <Button
            type="submit"
            variant="outline"
            className="w-full justify-start gap-2 text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 md:flex-row">
      {/* Mobile Top Header Bar (< md) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 md:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-2 text-gray-700 hover:bg-gray-100"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-lg font-bold tracking-tight text-gray-900">
            MasterO banker
          </span>
        </div>
        <span className={`text-xs font-semibold uppercase ${roleAccentClass}`}>
          {role}
        </span>
      </header>

      {/* Mobile Backdrop + Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-gray-900/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[80vw] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop Fixed Sidebar (>= md) */}
      <aside className="hidden w-64 shrink-0 border-r border-gray-200 bg-white md:sticky md:top-0 md:block md:h-screen">
        {sidebarContent}
      </aside>

      {/* Main Content Area */}
      <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
        {children}
      </main>
    </div>
  );
}