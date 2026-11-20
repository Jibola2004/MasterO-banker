'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { AdminRepository } from '@/repositories/admin.repository';
import { AdminService } from '@/services/admin.service';
import { AssignRoleInput } from '@/core/schemas/admin.schema';
import type { ActionResponse } from '@/core/types/action-response';

export async function assignUserRoleAction(data: AssignRoleInput): Promise<ActionResponse> {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: 'Unauthorized.' };
    }

    const userRepository = new UserRepository(supabase);
    const actorRole = await userRepository.getUserRole(user.id);

    const adminRepository = new AdminRepository(supabase);
    const adminService = new AdminService(adminRepository);

    await adminService.assignUserRole(data, actorRole);

    revalidatePath('/admin/users');
    return { success: true, message: 'Role successfully updated.' };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'An unexpected error occurred while assigning the role.',
    };
  }
}