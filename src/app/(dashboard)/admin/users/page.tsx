import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { AdminRepository } from '@/repositories/admin.repository';
import { AdminService } from '@/services/admin.service';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';
import { RoleSelect } from './role-select';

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

  const [users, roles] = await Promise.all([
    adminService.getDashboardUsers(actorRole),
    adminService.getAvailableRoles(actorRole),
  ]);

  return (
    <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              User
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Assigned Subjects
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              Status
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
              System Role
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white">
          {users &&
            users.map((rowUser: any) => {
              const currentRoleEntry = rowUser.user_roles?.[0]?.roles;
              const currentRoleObj = Array.isArray(currentRoleEntry)
                ? currentRoleEntry[0]
                : currentRoleEntry;

              const currentRoleId = currentRoleObj?.id;
              const currentRoleName = currentRoleObj?.name;
              const isSuperuserRow = currentRoleName === 'Superuser';

              const assignedSubjects = (rowUser.user_subjects || [])
                .map((us: any) => {
                  const sub = Array.isArray(us.subjects) ? us.subjects[0] : us.subjects;
                  return sub?.name;
                })
                .filter(Boolean);

              return (
                <tr key={rowUser.id} className="hover:bg-gray-50">
                  <td className="whitespace-nowrap px-6 py-4">
                    <div className="font-medium text-gray-900">{rowUser.full_name}</div>
                    <div className="text-sm text-gray-500">{rowUser.email}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {isSuperuserRow ? (
                      <span className="text-xs italic text-gray-400">System-wide access</span>
                    ) : assignedSubjects.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {assignedSubjects.map((subName: string) => (
                          <span
                            key={subName}
                            className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                          >
                            {subName}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">Unassigned subject</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <span
                      className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                        rowUser.status === 'active'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {rowUser.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <RoleSelect
                      userId={rowUser.id}
                      currentRoleId={currentRoleId}
                      currentRoleName={currentRoleName}
                      roles={roles}
                      disabled={isSuperuserRow}
                    />
                  </td>
                </tr>
              );
            })}
        </tbody>
      </table>
    </div>
  );
}

export default function UsersManagementPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          User & Role Management
        </h1>
        <p className="text-gray-500">
          View registered staff, promote Unassigned educators, and assign system roles.
        </p>
      </div>

      <DynamicSuspense
        fallback={
          <div className="rounded-xl border bg-white p-12 text-center text-sm text-gray-500 shadow-sm">
            Loading staff directory...
          </div>
        }
      >
        <UsersTableContent />
      </DynamicSuspense>
    </div>
  );
}