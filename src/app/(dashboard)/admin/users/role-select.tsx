'use client';

import { useState, useTransition } from 'react';
import { assignUserRoleAction } from './actions';
import { AssignRoleInput } from '@/core/schemas/admin.schema';

interface RoleSelectProps {
  userId: string;
  currentRoleId: string | undefined;
  currentRoleName?: string;
  roles: { id: string; name: string }[];
  disabled?: boolean;
}

export function RoleSelect({
  userId,
  currentRoleId,
  currentRoleName,
  roles,
  disabled = false,
}: RoleSelectProps) {
  const [isPending, startTransition] = useTransition();
  const [statusMsg, setStatusMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  if (disabled) {
    return (
      <span className="inline-flex items-center rounded-md bg-purple-100 px-2.5 py-1 text-xs font-semibold text-purple-800">
        {currentRoleName || 'Superuser'} (Locked)
      </span>
    );
  }

  const handleRoleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newRoleId = e.target.value;
    if (!newRoleId) return;

    setStatusMsg(null);
    const payload: AssignRoleInput = { userId, roleId: newRoleId };

    startTransition(async () => {
      const result = await assignUserRoleAction(payload);

      if (!result.success) {
        setStatusMsg({ type: 'error', text: result.error });
      } else {
        setStatusMsg({ type: 'success', text: result.message || 'Updated' });
        setTimeout(() => setStatusMsg(null), 3000);
      }
    });
  };

  return (
    <div className="flex flex-col space-y-1">
      <select
        disabled={isPending}
        defaultValue={currentRoleId || ''}
        onChange={handleRoleChange}
        className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
      >
        <option value="" disabled>
          Select a role...
        </option>
        {roles.map((role) => (
          <option key={role.id} value={role.id}>
            {role.name}
          </option>
        ))}
      </select>

      {statusMsg && (
        <span
          className={`text-xs ${statusMsg.type === 'error' ? 'text-red-600' : 'text-green-600'}`}
        >
          {statusMsg.text}
        </span>
      )}
    </div>
  );
}