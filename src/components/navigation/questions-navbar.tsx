'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  FileQuestion,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { logoutUserAction } from '@/app/(auth)/login/actions';

interface QuestionsNavbarProps {
  userEmail: string;
  role: string;
  assignedSubjects: { id: string; name: string }[];
}

export function QuestionsNavbar({
  userEmail,
  role,
  assignedSubjects,
}: QuestionsNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const isAdmin = role === 'Superuser' || role === 'Admin';
  const isHod = role === 'HOD';

  // Auto-close mobile menu when navigating to another page
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const isRepositoryActive =
    pathname === '/questions' ||
    (pathname.startsWith('/questions/') && !pathname.startsWith('/questions/editor'));
  const isEditorActive = pathname.startsWith('/questions/editor');

  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Brand & Desktop Links */}
        <div className="flex items-center gap-6">
          <Link
            href="/questions"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-gray-900"
          >
            <BookOpen className="h-5 w-5 text-blue-600" />
            <span>MasterO banker</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/questions"
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                isRepositoryActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <FileQuestion className="h-4 w-4 text-gray-500" />
              Repository
            </Link>

            <Link
              href="/questions/editor"
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                isEditorActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Plus className="h-4 w-4 text-gray-500" />
              Draft Question
            </Link>

            {isHod && (
              <Link
                href="/hod"
                className="inline-flex items-center gap-1.5 rounded-md bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
              >
                <Users className="h-4 w-4" />
                HOD Panel
              </Link>
            )}

            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-200"
              >
                <LayoutDashboard className="h-4 w-4" />
                Admin Hub
              </Link>
            )}
          </nav>
        </div>

        {/* Right: Desktop Subject Badges, User Info, Sign Out & Mobile Hamburger */}
        <div className="flex items-center gap-3">
          {/* Assigned Subjects (Desktop) */}
          <div className="hidden items-center gap-1.5 lg:flex">
            {isAdmin ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-medium text-purple-700">
                <Shield className="h-3 w-3" /> All Subjects
              </span>
            ) : assignedSubjects.length > 0 ? (
              assignedSubjects.map((sub) => (
                <span
                  key={sub.id}
                  className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                >
                  {sub.name}
                </span>
              ))
            ) : (
              <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                No Subject Assigned
              </span>
            )}
          </div>

          {/* Desktop User Info & Sign Out */}
          <div className="hidden items-center gap-3 border-l border-gray-200 pl-3 md:flex">
            <div className="text-right">
              <div className="max-w-[180px] truncate text-xs font-semibold text-gray-900">
                {userEmail}
              </div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-blue-600">
                {role}
              </div>
            </div>

            <form action={logoutUserAction}>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="gap-1.5 text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </Button>
            </form>
          </div>

          {/* Mobile Role Pill & Hamburger Toggle (< md) */}
          <div className="flex items-center gap-2 md:hidden">
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-blue-700">
              {role}
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="rounded-md p-2 text-gray-700 hover:bg-gray-100 focus:outline-none"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Mobile Menu Drawer (< md) */}
      {mobileMenuOpen && (
        <div className="border-t border-gray-200 bg-white px-4 pt-3 pb-5 shadow-lg md:hidden">
          {/* Navigation Links */}
          <nav className="space-y-1">
            <Link
              href="/questions"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium ${
                isRepositoryActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <FileQuestion className="h-4 w-4" />
              Repository
            </Link>

            <Link
              href="/questions/editor"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium ${
                isEditorActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Plus className="h-4 w-4" />
              Draft Question
            </Link>

            <Link
  href="/exams"
  className="rounded-md px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900"
>
  Exam Generator
</Link>

            {isHod && (
              <Link
                href="/hod"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-md bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
              >
                <Users className="h-4 w-4" />
                HOD Panel
              </Link>
            )}

            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200"
              >
                <LayoutDashboard className="h-4 w-4" />
                Admin Hub
              </Link>
            )}
          </nav>

          {/* Assigned Subjects Section */}
          <div className="mt-4 border-t border-gray-100 pt-3">
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Assigned Subjects
            </div>
            <div className="flex flex-wrap gap-1.5">
              {isAdmin ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-medium text-purple-700">
                  <Shield className="h-3 w-3" /> All Subjects
                </span>
              ) : assignedSubjects.length > 0 ? (
                assignedSubjects.map((sub) => (
                  <span
                    key={sub.id}
                    className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                  >
                    {sub.name}
                  </span>
                ))
              ) : (
                <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                  No Subject Assigned
                </span>
              )}
            </div>
          </div>

          {/* Account Info & Sign Out */}
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-gray-900">
                {userEmail}
              </div>
              <div className="text-[11px] font-medium uppercase text-blue-600">
                {role}
              </div>
            </div>

            <form action={logoutUserAction}>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="shrink-0 gap-1.5 text-red-600 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </Button>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}