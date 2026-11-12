import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const userRepository = new UserRepository(supabase);
  const role = await userRepository.getUserRole(user.id);

  if (role !== 'Admin' && role !== 'Superuser') {
    // If they type the URL manually but aren't authorized, kick them to the safe zone
    redirect('/questions');
  }

  return <>{children}</>;
}