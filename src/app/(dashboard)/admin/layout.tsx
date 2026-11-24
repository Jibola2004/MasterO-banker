import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, LayoutDashboard, LogOut, Users } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { Button } from '@/components/ui/button';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';
import { logoutUserAction } from '@/app/(auth)/login/actions';

async function AdminShell({ children }: { children: React.ReactNode }) {
  await connection();

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const userRepository = new UserRepository(supabase);
  const role = await userRepository.getUserRole(user.id);

  if (role !== 'Admin' && role !== 'Superuser') {
    if (role === 'HOD') redirect('/hod');
    if (role === 'Teacher') redirect('/questions');
    redirect('/pending-approval');
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Admin-Only Sidebar (No Question Repository item) */}
      <aside className="flex w-64 flex-col justify-between border-r border-gray-200 bg-white p-6">
        <div>
          <div className="mb-8 text-xl font-bold tracking-tight text-gray-900">
            MasterO banker
          </div>

          <div className="mb-4 text-xs font-semibold uppercase text-gray-500">
            Role: <span className="text-blue-600">{role}</span>
          </div>

          <div className="pt-2 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Administration
          </div>

          <nav className="space-y-1.5">
            <Link
              href="/admin"
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900"
            >
              <LayoutDashboard className="h-4 w-4 text-gray-500" />
              Admin Overview
            </Link>

            <Link
              href="/admin/users"
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900"
            >
              <Users className="h-4 w-4 text-gray-500" />
              Users & Roles
            </Link>

            <Link
              href="/admin/subject"
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900"
            >
              <BookOpen className="h-4 w-4 text-gray-500" />
              Subjects
            </Link>
          </nav>
        </div>

        {/* User Info & Sign Out */}
        <div className="border-t border-gray-200 pt-4">
          <div className="mb-3 truncate text-xs text-gray-500" title={user.email}>
            {user.email}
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
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-8">{children}</main>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DynamicSuspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gray-50 text-sm text-gray-500">
          Loading admin workspace...
        </div>
      }
    >
      <AdminShell>{children}</AdminShell>
    </DynamicSuspense>
  );
}