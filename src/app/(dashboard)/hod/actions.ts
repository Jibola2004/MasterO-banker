'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { HodRepository } from '@/repositories/hod.repository';
import { HodService } from '@/services/hod.service';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import type {
  ApproveTeacherInput,
  TopicInput,
  UpdateTopicInput,
  SubTopicInput,
  UpdateSubTopicInput,
} from '@/core/schemas/taxonomy.schema';
import type { ActionResponse } from '@/core/types/action-response';

async function getActorContext() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Unauthorized.');
  }

  const userRepository = new UserRepository(supabase);
  const [role, assignedSubjects] = await Promise.all([
    userRepository.getUserRole(user.id),
    userRepository.getUserAssignedSubjects(user.id),
  ]);

  return {
    supabase,
    user,
    role,
    subjectIds: assignedSubjects.map((s) => s.id),
  };
}

export async function approveTeacherApplicantAction(
  input: ApproveTeacherInput
): Promise<ActionResponse> {
  try {
    const { supabase, role, subjectIds } = await getActorContext();
    const hodRepository = new HodRepository(supabase);
    const hodService = new HodService(hodRepository);

    await hodService.approveTeacherApplicant(input, role, subjectIds);

    revalidatePath('/hod');
    revalidatePath('/admin/users');
    revalidatePath('/admin/subject');
    return { success: true, message: 'Applicant approved and promoted to Teacher.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to approve applicant.' };
  }
}

export async function addTopicAction(input: TopicInput): Promise<ActionResponse> {
  try {
    const { supabase, role, subjectIds } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    const allowedIds =
      role === 'Admin' || role === 'Superuser' ? undefined : subjectIds;

    await taxonomyService.addTopic(input, allowedIds);

    revalidatePath('/hod');
    return { success: true, message: 'Topic added successfully.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to add topic.' };
  }
}

export async function updateTopicAction(input: UpdateTopicInput): Promise<ActionResponse> {
  try {
    const { supabase } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    await taxonomyService.updateTopic(input);

    revalidatePath('/hod');
    return { success: true, message: 'Topic updated.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update topic.' };
  }
}

export async function deleteTopicAction(id: string): Promise<ActionResponse> {
  try {
    const { supabase } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    await taxonomyService.deleteTopic(id);

    revalidatePath('/hod');
    return { success: true, message: 'Topic deleted.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to delete topic.' };
  }
}

export async function addSubTopicAction(input: SubTopicInput): Promise<ActionResponse> {
  try {
    const { supabase } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    await taxonomyService.addSubTopic(input);

    revalidatePath('/hod');
    return { success: true, message: 'Subtopic added successfully.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to add subtopic.' };
  }
}

export async function updateSubTopicAction(
  input: UpdateSubTopicInput
): Promise<ActionResponse> {
  try {
    const { supabase } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    await taxonomyService.updateSubTopic(input);

    revalidatePath('/hod');
    return { success: true, message: 'Subtopic updated.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update subtopic.' };
  }
}

export async function deleteSubTopicAction(id: string): Promise<ActionResponse> {
  try {
    const { supabase } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    await taxonomyService.deleteSubTopic(id);

    revalidatePath('/hod');
    return { success: true, message: 'Subtopic deleted.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to delete subtopic.' };
  }
}