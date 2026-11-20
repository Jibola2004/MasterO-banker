import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { LogOut } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { Button } from '@/components/ui/button';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';
import { logoutUserAction } from '@/app/(auth)/login/actions';

async function DashboardShell({ children }: { children: React.ReactNode }) {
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

  const isAdmin = role === 'Superuser' || role === 'Admin';

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="flex w-64 flex-col justify-between border-r bg-white p-6">
        <div>
          <div className="mb-8 text-xl font-bold tracking-tight text-gray-900">
            MasterO banker
          </div>

          <div className="mb-4 text-xs font-semibold uppercase text-gray-500">
            Role: <span className="text-blue-600">{role || 'Pending'}</span>
          </div>

          <nav className="space-y-2">
            <Link
              href="/questions"
              className="block rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              Question Repository
            </Link>

            {isAdmin && (
              <>
                <div className="pt-4 pb-2 text-xs font-semibold uppercase text-gray-500">
                  Administration
                </div>
                <Link
                  href="/admin"
                  className="block rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  Admin Hub
                </Link>
                <Link
                  href="/admin/taxonomy"
                  className="block rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  Manage Subjects
                </Link>
                <Link
                  href="/admin/users"
                  className="block rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                >
                  Manage Users
                </Link>
              </>
            )}
          </nav>
        </div>

        {/* Logout Button */}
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

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DynamicSuspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gray-50 text-sm text-gray-500">
          Loading dashboard...
        </div>
      }
    >
      <DashboardShell>{children}</DashboardShell>
    </DynamicSuspense>
  );
}