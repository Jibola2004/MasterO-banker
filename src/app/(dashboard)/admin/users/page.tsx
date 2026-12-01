import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { AdminRepository } from '@/repositories/admin.repository';
import { AdminService } from '@/services/admin.service';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';
import { UsersTable } from './users-table';
import UsersLoading from './loading';

async function UsersTableContent() {
  await connection();

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const userRepository = new UserRepository(supabase);
  const actorRole = await userRepository.getUserRole(user.id);

  const adminRepository = new AdminRepository(supabase);
  const adminService = new AdminService(adminRepository);
  const taxonomyRepository = new TaxonomyRepository(supabase);
  const taxonomyService = new TaxonomyService(taxonomyRepository);

  const [users, roles, subjects] = await Promise.all([
    adminService.getDashboardUsers(actorRole),
    adminService.getAvailableRoles(actorRole),
    taxonomyService.getAllSubjects(),
  ]);

  return (
    <UsersTable
      users={users || []}
      roles={roles || []}
      subjects={subjects || []}
    />
  );
}

export default function UsersManagementPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          User & Role Management
        </h1>
        <p className="mt-1 text-gray-500">
          Filter registered educators by status, role, or subject and manage system access.
        </p>
      </div>

      <DynamicSuspense fallback={<UsersLoading />}>
        <UsersTableContent />
      </DynamicSuspense>
    </div>
  );
}