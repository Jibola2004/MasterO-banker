import { createServerSupabaseClient } from '@/lib/supabase/server';
import { AdminRepository } from '@/repositories/admin.repository';
import { AdminService } from '@/services/admin.service';
import { RoleSelect } from './role-select';

export default async function UsersManagementPage() {
  const supabase = await createServerSupabaseClient();
  const adminRepository = new AdminRepository(supabase);
  const adminService = new AdminService(adminRepository);

  // Execute queries in parallel for performance
  const [users, roles] = await Promise.all([
    adminService.getDashboardUsers(),
    adminService.getAvailableRoles()
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          User & Role Management
        </h1>
        <p className="text-gray-500">
          Assign system roles (Admin, HOD, Teacher) to registered staff.
        </p>
      </div>

      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">User</th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">System Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {users && users.map((user: any) => {
              // Extract current role ID based on the nested Supabase return structure
              const currentRoleArray = user.user_roles;
              const currentRoleId = currentRoleArray && currentRoleArray.length > 0 
                ? currentRoleArray[0].roles?.id 
                : undefined;

              return (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="whitespace-nowrap px-6 py-4">
                    <div className="font-medium text-gray-900">{user.full_name}</div>
                    <div className="text-sm text-gray-500">{user.email}</div>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <span className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${
                      user.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {user.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <RoleSelect 
                      userId={user.id} 
                      currentRoleId={currentRoleId} 
                      roles={roles} 
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}