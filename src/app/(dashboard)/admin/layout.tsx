import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { BookOpen, BookOpenCheck, LayoutDashboard, Users } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';
import { ResponsiveSidebarShell } from '@/components/navigation/responsive-sidebar-shell';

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

  const navItems = [
    {
      href: '/admin',
      label: 'Admin Overview',
      icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
    },
    {
      href: '/admin/users',
      label: 'Users & Roles',
      icon: <Users className="h-4 w-4 shrink-0" />,
    },
    {
      href: '/admin/subject',
      label: 'Subjects',
      icon: <BookOpen className="h-4 w-4 shrink-0" />,
    },
    {
      href: '/admin/curriculum',
      label: 'Overall Curriculum',
      icon: <BookOpenCheck className="h-4 w-4 shrink-0" />,
    },
  ];

  return (
    <ResponsiveSidebarShell
      role={role}
      roleAccentClass="text-blue-600"
      sectionLabel="Administration"
      navItems={navItems}
      userEmail={user.email || ''}
    >
      {children}
    </ResponsiveSidebarShell>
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