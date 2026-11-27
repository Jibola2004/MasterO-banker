import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { CheckCircle2, Clock } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { Button } from '@/components/ui/button';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';
import { logoutUserAction } from '../login/actions';

async function PendingApprovalContent({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string }>;
}) {
  await connection();

  const resolvedParams = await searchParams;
  const justRegistered = resolvedParams?.registered === 'true';

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const userRepository = new UserRepository(supabase);
  const role = await userRepository.getUserRole(user.id);

  // If already approved, redirect them straight to their workspace
  if (role === 'Superuser' || role === 'Admin') redirect('/admin');
  if (role === 'HOD') redirect('/hod');
  if (role === 'Teacher') redirect('/questions');

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md space-y-6 rounded-xl border bg-white p-8 text-center shadow-md">
        {justRegistered && (
          <div className="flex items-start gap-2.5 rounded-lg border border-green-200 bg-green-50 p-3.5 text-left text-sm text-green-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
            <span>
              Application submitted! Your Head of Department (HOD) will review and
              activate your Teacher access.
            </span>
          </div>
        )}

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <Clock className="h-6 w-6" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Account Pending Approval
          </h1>
          <p className="text-sm text-gray-600">
            Your account (<strong>{user.email}</strong>) is registered with{' '}
            <span className="font-semibold text-amber-700">Unassigned</span> status.
          </p>
          <p className="text-sm text-gray-500">
            The Head of Department (HOD) for your requested subject has been notified. Once approved, you will automatically gain Teacher access to your subject repository.
          </p>
        </div>

        <form action={logoutUserAction}>
          <Button type="submit" variant="outline" className="w-full">
            Sign Out
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function PendingApprovalPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string }>;
}) {
  return (
    <DynamicSuspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gray-50 text-sm text-gray-500">
          Checking account status...
        </div>
      }
    >
      <PendingApprovalContent searchParams={searchParams} />
    </DynamicSuspense>
  );
}