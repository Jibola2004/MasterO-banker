'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import type { SubjectInput, UpdateSubjectInput } from '@/core/schemas/taxonomy.schema';
import type { ActionResponse } from '@/core/types/action-response';

export async function addSubjectAction(data: SubjectInput): Promise<ActionResponse> {
  try {
    const supabase = await createServerSupabaseClient();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    await taxonomyService.addSubject(data);

    revalidatePath('/admin/subject');
    revalidatePath('/admin');
    return { success: true, message: 'Subject added successfully.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to add subject.' };
  }
}

export async function updateSubjectAction(data: UpdateSubjectInput): Promise<ActionResponse> {
  try {
    const supabase = await createServerSupabaseClient();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    await taxonomyService.updateSubject(data);

    revalidatePath('/admin/subject');
    revalidatePath('/admin');
    return { success: true, message: 'Subject updated successfully.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update subject.' };
  }
}

export async function deleteSubjectAction(id: string): Promise<ActionResponse> {
  try {
    const supabase = await createServerSupabaseClient();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    await taxonomyService.deleteSubject(id);

    revalidatePath('/admin/subject');
    revalidatePath('/admin');
    return { success: true, message: 'Subject deleted successfully.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to delete subject.' };
  }
}