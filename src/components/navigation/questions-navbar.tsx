import Link from 'next/link';
import { BookOpen, FileQuestion, LayoutDashboard, LogOut, Shield, Users } from 'lucide-react';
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
  const isAdmin = role === 'Superuser' || role === 'Admin';
  const isHod = role === 'HOD';

  return (
    <header className="sticky top-0 z-30 border-b border-gray-200 bg-white shadow-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Brand & Primary Links */}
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
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900"
            >
              <FileQuestion className="h-4 w-4 text-gray-500" />
              Repository
            </Link>

            <Link
              href="/questions/editor"
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900"
            >
              + Draft Question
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

        {/* Right: Assigned Subjects, Role Badge, Email & Sign Out */}
        <div className="flex items-center gap-3">
          {/* Assigned Subjects */}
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

          {/* User Info & Role */}
          <div className="flex items-center gap-2 border-l border-gray-200 pl-3">
            <div className="hidden text-right sm:block">
              <div className="text-xs font-semibold text-gray-900">{userEmail}</div>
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
        </div>
      </div>
    </header>
  );
}