import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Opt into request-time dynamic rendering for Next.js 16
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

  // Only Admins and Superusers can access /admin/*
  if (role !== 'Admin' && role !== 'Superuser') {
    if (role === 'HOD') redirect('/hod');
    if (role === 'Teacher') redirect('/questions');
    redirect('/pending-approval');
  }

  return <>{children}</>;
}