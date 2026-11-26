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

import mammoth from 'mammoth';
import type { PreviewSection } from '@/services/taxonomy.service';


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


export async function previewSyllabusUploadAction(
  formData: FormData
): Promise<ActionResponse<Awaited<ReturnType<TaxonomyService['previewSyllabusImport']>>>> {
  try {
    const subjectId = formData.get('subjectId') as string;
    const file = formData.get('file') as File | null;

    if (!subjectId) return { success: false, error: 'Please select a target subject.' };
    if (!file || file.size === 0) {
      return { success: false, error: 'Please select a .docx or .txt syllabus file.' };
    }

    const { supabase, role, subjectIds } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    const allowedIds =
      role === 'Admin' || role === 'Superuser' ? undefined : subjectIds;

    let rawText = '';
    const fileName = file.name.toLowerCase();

    if (fileName.endsWith('.docx')) {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ buffer: Buffer.from(arrayBuffer) });
      rawText = result.value;
    } else if (fileName.endsWith('.txt') || fileName.endsWith('.md')) {
      rawText = await file.text();
    } else {
      return {
        success: false,
        error: 'Unsupported file format. Please upload a .docx or .txt file.',
      };
    }

    const preview = await taxonomyService.previewSyllabusImport(
      subjectId,
      rawText,
      allowedIds
    );

    return { success: true, data: preview };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to parse syllabus document.',
    };
  }
}

export async function saveSyllabusPreviewAction(
  subjectId: string,
  sections: PreviewSection[]
): Promise<ActionResponse> {
  try {
    if (!subjectId || !sections || sections.length === 0) {
      return { success: false, error: 'Nothing to save.' };
    }

    const { supabase, role, subjectIds } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    const allowedIds =
      role === 'Admin' || role === 'Superuser' ? undefined : subjectIds;

    await taxonomyService.commitSyllabusImport(subjectId, sections, allowedIds);

    revalidatePath('/hod');
    revalidatePath('/questions/editor');
    return {
      success: true,
      message: 'Syllabus sections, topics, subtopics, and tags saved successfully.',
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to save syllabus to database.',
    };
  }
}


export async function addSectionAction(
  subjectId: string,
  name: string
): Promise<ActionResponse> {
  try {
    const { supabase, role, subjectIds } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    const allowedIds = role === 'Admin' || role === 'Superuser' ? undefined : subjectIds;
    await taxonomyService.addSection(subjectId, name, allowedIds);

    revalidatePath('/hod');
    revalidatePath('/questions/editor');
    return { success: true, message: 'Section created successfully.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to create section.' };
  }
}

export async function updateSectionAction(
  id: string,
  name: string
): Promise<ActionResponse> {
  try {
    const { supabase } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    await taxonomyService.updateSection(id, name);

    revalidatePath('/hod');
    revalidatePath('/questions/editor');
    return { success: true, message: 'Section updated successfully.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update section.' };
  }
}

export async function deleteSectionAction(id: string): Promise<ActionResponse> {
  try {
    const { supabase } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    await taxonomyService.deleteSection(id);

    revalidatePath('/hod');
    revalidatePath('/questions/editor');
    return { success: true, message: 'Section deleted.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to delete section.' };
  }
}

export async function addTopicInSectionAction(
  subjectId: string,
  sectionId: string,
  name: string
): Promise<ActionResponse> {
  try {
    const { supabase, role, subjectIds } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    const allowedIds = role === 'Admin' || role === 'Superuser' ? undefined : subjectIds;
    await taxonomyService.addTopicInSection(subjectId, sectionId, name, allowedIds);

    revalidatePath('/hod');
    revalidatePath('/questions/editor');
    return { success: true, message: 'Topic added successfully.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to add topic.' };
  }
}

export async function addSubTopicTagsAction(
  subTopicId: string,
  rawTagInput: string
): Promise<ActionResponse> {
  try {
    const { supabase } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    await taxonomyService.addTagsToSubTopic(subTopicId, rawTagInput);

    revalidatePath('/hod');
    revalidatePath('/questions/editor');
    return { success: true, message: 'Tag(s) added.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to add tags.' };
  }
}

export async function removeSubTopicTagAction(
  subTopicId: string,
  tagId: string
): Promise<ActionResponse> {
  try {
    const { supabase } = await getActorContext();
    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);

    await taxonomyService.removeTagFromSubTopic(subTopicId, tagId);

    revalidatePath('/hod');
    revalidatePath('/questions/editor');
    return { success: true, message: 'Tag removed.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to remove tag.' };
  }
}