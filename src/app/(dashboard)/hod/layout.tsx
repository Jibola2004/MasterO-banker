import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { Book, BookOpen, FileQuestion, FolderTree } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';
import { ResponsiveSidebarShell } from '@/components/navigation/responsive-sidebar-shell';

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

  const navItems = [
    {
      href: '/hod',
      label: 'Curriculum & Approvals',
      icon: <FolderTree className="h-4 w-4 shrink-0" />,
    },
    {
      href: '/questions',
      label: 'Question Repository',
      icon: <FileQuestion className="h-4 w-4 shrink-0" />,
    },
    {
      href: '/questions/editor',
      label: 'Draft Question',
      icon: <BookOpen className="h-4 w-4 shrink-0" />,
    },
  {
    href: "/exams",
    label: "Exam Generator",
    icon: <Book className='h-4 w-4 shrink-0'/>
  },

  ];

  const subjectBadges =
    assignedSubjects.length > 0 ? (
      <div className="flex flex-wrap gap-1">
        {assignedSubjects.map((sub) => (
          <span
            key={sub.id}
            className="inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
          >
            {sub.name}
          </span>
        ))}
      </div>
    ) : null;

  return (
    <ResponsiveSidebarShell
      role={role}
      roleAccentClass="text-indigo-600"
      sectionLabel="Department Management"
      navItems={navItems}
      userEmail={user.email || ''}
      headerExtra={subjectBadges}
    >
      {children}
    </ResponsiveSidebarShell>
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