'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { SubjectInput } from '@/core/schemas/taxonomy.schema';
import { ActionResponse } from '@/core/types/action-response';

export async function addSubjectAction(data: SubjectInput):Promise<ActionResponse> {
  try {
    const supabase = await createServerSupabaseClient();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    // Note: The service layer validates the input and uses .error.issues[0].message if it fails
    await taxonomyService.addSubject(data);

    revalidatePath('/admin/taxonomy');
    return { success: true };
  } catch (error: any) {
    return {success:false, error: error.message || 'An unexpected error occurred while adding the subject.' };
  }
}