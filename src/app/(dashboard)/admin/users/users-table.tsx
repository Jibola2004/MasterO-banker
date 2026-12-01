'use client';

import { useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { RoleSelect } from './role-select';

interface RoleOption {
  id: string;
  name: string;
}

interface SubjectOption {
  id: string;
  name: string;
}

interface UsersTableProps {
  users: any[];
  roles: RoleOption[];
  subjects: SubjectOption[];
}

export function UsersTable({ users, roles, subjects }: UsersTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');

  const normalizedUsers = useMemo(() => {
    return (users || []).map((rowUser: any) => {
      const currentRoleEntry = rowUser.user_roles?.[0]?.roles;
      const currentRoleObj = Array.isArray(currentRoleEntry)
        ? currentRoleEntry[0]
        : currentRoleEntry;

      const currentRoleId: string | undefined = currentRoleObj?.id;
      const currentRoleName: string = currentRoleObj?.name || 'Unassigned';

      const assignedSubjects: { id: string; name: string }[] = (
        rowUser.user_subjects || []
      )
        .map((us: any) => {
          const sub = Array.isArray(us.subjects) ? us.subjects[0] : us.subjects;
          return sub && sub.id && sub.name ? { id: sub.id, name: sub.name } : null;
        })
        .filter(Boolean);

      return {
        ...rowUser,
        currentRoleId,
        currentRoleName,
        isSuperuserRow: currentRoleName === 'Superuser',
        assignedSubjects,
      };
    });
  }, [users]);

  const filteredUsers = useMemo(() => {
    return normalizedUsers.filter((u) => {
      // 1. Search by name or email
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const matchesName = u.full_name?.toLowerCase().includes(q);
        const matchesEmail = u.email?.toLowerCase().includes(q);
        if (!matchesName && !matchesEmail) return false;
      }

      // 2. Filter by status
      if (statusFilter !== 'all') {
        if ((u.status || '').toLowerCase() !== statusFilter.toLowerCase()) {
          return false;
        }
      }

      // 3. Filter by role
      if (roleFilter !== 'all') {
        if (u.currentRoleName !== roleFilter) {
          return false;
        }
      }

      // 4. Filter by assigned subject
      if (subjectFilter !== 'all') {
        if (subjectFilter === 'unassigned') {
          if (u.assignedSubjects.length > 0) return false;
        } else {
          const hasSubject = u.assignedSubjects.some(
            (s: { id: string; name: string }) => s.id === subjectFilter
          );
          if (!hasSubject) return false;
        }
      }

      return true;
    });
  }, [normalizedUsers, searchQuery, statusFilter, roleFilter, subjectFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'all' ||
    roleFilter !== 'all' ||
    subjectFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setRoleFilter('all');
    setSubjectFilter('all');
  };

  return (
    <div className="space-y-4">
      {/* Multi-Criteria Filter Toolbar */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name or email..."
              className="pl-9"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by role"
            className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">All Roles</option>
            <option value="Superuser">Superuser</option>
            <option value="Admin">Admin</option>
            <option value="HOD">HOD</option>
            <option value="Teacher">Teacher</option>
            <option value="Unassigned">Unassigned</option>
          </select>

          {/* Assigned Subject Filter */}
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by assigned subject"
            className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">All Assigned Subjects</option>
            <option value="unassigned">No Subject Assigned</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </div>

        {/* Result Count & Clear Filters */}
        <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5 text-xs text-gray-500">
          <span>
            Showing <strong className="text-gray-800">{filteredUsers.length}</strong> of{' '}
            <strong className="text-gray-800">{normalizedUsers.length}</strong> staff members
          </span>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-7 gap-1.5 px-2 text-xs text-blue-600 hover:bg-blue-50 hover:text-blue-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </Button>
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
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
            {filteredUsers.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-6 py-10 text-center text-sm text-gray-500"
                >
                  No users match the selected filter criteria.
                </td>
              </tr>
            ) : (
              filteredUsers.map((rowUser) => (
                <tr key={rowUser.id} className="hover:bg-gray-50">
                  <td className="whitespace-nowrap px-6 py-4">
                    <div className="font-medium text-gray-900">
                      {rowUser.full_name}
                    </div>
                    <div className="text-sm text-gray-500">{rowUser.email}</div>
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-600">
                    {rowUser.isSuperuserRow ? (
                      <span className="text-xs italic text-gray-400">
                        System-wide access
                      </span>
                    ) : rowUser.assignedSubjects.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {rowUser.assignedSubjects.map(
                          (sub: { id: string; name: string }) => (
                            <span
                              key={sub.id}
                              className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                            >
                              {sub.name}
                            </span>
                          )
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">
                        Unassigned subject
                      </span>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-6 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold leading-5 ${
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
                      currentRoleId={rowUser.currentRoleId}
                      currentRoleName={rowUser.currentRoleName}
                      roles={roles}
                      disabled={rowUser.isSuperuserRow}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}