'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserSubjectRepository } from '@/repositories/user-subject.repository';
import { UserSubjectService } from '@/services/user-subject.service';
import { UserSubjectInput } from '@/core/schemas/user-subject.schema';
import type { ActionResponse } from '@/core/types/action-response';

export async function assignSubjectAction(data: UserSubjectInput): Promise<ActionResponse> {
  try {
    const supabase = await createServerSupabaseClient();
    const repository = new UserSubjectRepository(supabase);
    const service = new UserSubjectService(repository);

    await service.assignSubject(data);

    revalidatePath('/admin/users');
    return { success: true, message: 'Subject successfully assigned.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to assign subject.' };
  }
}

export async function removeSubjectAction(data: UserSubjectInput): Promise<ActionResponse> {
  try {
    const supabase = await createServerSupabaseClient();
    const repository = new UserSubjectRepository(supabase);
    const service = new UserSubjectService(repository);

    await service.removeSubject(data);

    revalidatePath('/admin/users');
    return { success: true, message: 'Subject removed.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to remove subject.' };
  }
}