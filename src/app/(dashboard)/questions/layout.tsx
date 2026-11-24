import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { QuestionsNavbar } from '@/components/navigation/questions-navbar';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';

async function QuestionsShell({ children }: { children: React.ReactNode }) {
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

  if (!role || role === 'Unassigned') {
    redirect('/pending-approval');
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <QuestionsNavbar
        userEmail={user.email || ''}
        role={role}
        assignedSubjects={assignedSubjects}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}

export default function QuestionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DynamicSuspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gray-50 text-sm text-gray-500">
          Loading question workspace...
        </div>
      }
    >
      <QuestionsShell>{children}</QuestionsShell>
    </DynamicSuspense>
  );
}