import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';

async function AuthenticatedGate({ children }: { children: React.ReactNode }) {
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

  if (!role || role === 'Unassigned') {
    redirect('/pending-approval');
  }

  return <div className="min-h-screen bg-gray-50">{children}</div>;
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
          Loading workspace...
        </div>
      }
    >
      <AuthenticatedGate>{children}</AuthenticatedGate>
    </DynamicSuspense>
  );
}