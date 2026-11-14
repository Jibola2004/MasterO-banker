import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { connection } from 'next/server';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 1. Instantiate Server Dependencies
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  await connection();

  if (!user) {
    redirect('/login');
  }

  // 2. Fetch Role via Data Access Layer
  const userRepository = new UserRepository(supabase);
  const role = await userRepository.getUserRole(user.id);

  const isAdmin = role === 'Superuser' || role === 'Admin';

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-white p-6">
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
          
          {/* Conditionally render admin routes */}
          {isAdmin && (
            <>
              <div className="pt-4 pb-2 text-xs font-semibold uppercase text-gray-500">
                Administration
              </div>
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
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-8">
        {children}
      </main>
    </div>
  );
}