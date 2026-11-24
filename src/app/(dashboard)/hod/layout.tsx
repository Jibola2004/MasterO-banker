import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, FileQuestion, FolderTree, LogOut, UserCheck } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { Button } from '@/components/ui/button';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';
import { logoutUserAction } from '@/app/(auth)/login/actions';

async function HodShell({ children }: { children: React.ReactNode }) {
  await connection();

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const userRepository = new UserRepository(supabase);
  const [role, assignedSubjects] = await Promise.all([
    userRepository.getUserRole(user.id),
    userRepository.getUserAssignedSubjects(user.id),
  ]);

  if (role !== 'HOD' && role !== 'Admin' && role !== 'Superuser') {
    if (role === 'Teacher') redirect('/questions');
    redirect('/pending-approval');
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* HOD Sidebar */}
      <aside className="flex w-64 flex-col justify-between border-r border-gray-200 bg-white p-6">
        <div>
          <div className="mb-6 text-xl font-bold tracking-tight text-gray-900">
            MasterO banker
          </div>

          <div className="mb-2 text-xs font-semibold uppercase text-gray-500">
            Role: <span className="text-indigo-600">{role}</span>
          </div>

          {assignedSubjects.length > 0 && (
            <div className="mb-6 flex flex-wrap gap-1">
              {assignedSubjects.map((sub) => (
                <span
                  key={sub.id}
                  className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
                >
                  {sub.name}
                </span>
              ))}
            </div>
          )}

          <div className="pt-2 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Department Management
          </div>

          <nav className="space-y-1.5">
            <Link
              href="/hod"
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900"
            >
              <FolderTree className="h-4 w-4 text-gray-500" />
              Curriculum & Approvals
            </Link>

            <Link
              href="/questions"
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900"
            >
              <FileQuestion className="h-4 w-4 text-gray-500" />
              Question Repository
            </Link>

            <Link
              href="/questions/editor"
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900"
            >
              <BookOpen className="h-4 w-4 text-gray-500" />
              Draft Question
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

export default function HodLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DynamicSuspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gray-50 text-sm text-gray-500">
          Loading HOD workspace...
        </div>
      }
    >
      <HodShell>{children}</HodShell>
    </DynamicSuspense>
  );
}