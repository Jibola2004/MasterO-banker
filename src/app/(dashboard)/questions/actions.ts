'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { QuestionRepository } from '@/repositories/question.repository';
import { BulkImportPreviewResult, QuestionImportPreviewItem, QuestionService } from '@/services/question.service';
import { QuestionSubmissionInput, QuestionSubmissionSchema } from '@/core/schemas/question.schema';
import type { ActionResponse } from '@/core/types/action-response';


import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';

import { UserRepository } from '@/repositories/user.repository';



export async function createQuestionAction(data: QuestionSubmissionInput): Promise<ActionResponse> {
  // 1. Initial schema validation
  const validatedFields = QuestionSubmissionSchema.safeParse(data);
  
  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.issues[0].message };
  }

  try {
    // 2. Instantiate Dependencies
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return { success: false, error: 'Unauthorized.' };
    }

    const repository = new QuestionRepository(supabase);
    const service = new QuestionService(repository);

    // 3. Execute Business Logic (Creates as 'draft')
    await service.createDraftQuestion(validatedFields.data, user.id);

    revalidatePath('/questions');
    return { success: true, message: 'Question saved as draft.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to save question.' };
  }
}

export async function uploadQuestionImageAction(formData: FormData): Promise<ActionResponse<string>> {
  const file = formData.get('file') as File;
  
  if (!file) {
    return { success: false, error: 'No file provided.' };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const repository = new QuestionRepository(supabase);
    const service = new QuestionService(repository);

    // Enforces the 1MB limit and uploads to Supabase Storage
    const publicUrl = await service.uploadQuestionMedia(file);

    return { success: true, data: publicUrl };
  } catch (error: any) {
    return { success: false, error: error.message || 'Image upload failed.' };
  }
}

export async function deleteQuestionAction(id: string): Promise<ActionResponse> {
  try {
    const supabase = await createServerSupabaseClient();
    const repository = new QuestionRepository(supabase);
    const service = new QuestionService(repository);

    await service.deleteQuestion(id);
    revalidatePath('/questions');
    
    return { success: true, message: 'Question deleted successfully.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to delete question.' };
  }
}

export async function updateQuestionStatusAction(id: string, status: string): Promise<ActionResponse> {
  try {
    const supabase = await createServerSupabaseClient();
    const repository = new QuestionRepository(supabase);
    const service = new QuestionService(repository);

    await service.updateStatus(id, status);
    revalidatePath('/questions');
    
    return { success: true, message: `Status updated to ${status}.` };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update status.' };
  }
}

export async function editQuestionAction(id: string, data: QuestionSubmissionInput): Promise<ActionResponse> {
  const validatedFields = QuestionSubmissionSchema.safeParse(data);
  
  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.issues[0].message };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return { success: false, error: 'Unauthorized.' };

    const repository = new QuestionRepository(supabase);
    const service = new QuestionService(repository);

    await service.editQuestion(id, validatedFields.data, user.id);

    revalidatePath('/questions');
    return { success: true, message: 'Question updated successfully.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update question.' };
  }
}





export async function bulkExportQuestionsAction(): Promise<ActionResponse<string>> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return { success: false, error: 'Unauthorized.' };

    const questionRepository = new QuestionRepository(supabase);
    const questionService = new QuestionService(questionRepository);

    // Generate the Excel buffer
    const fileBuffer = await questionService.generateExportFile();
    
    // Convert to Base64 so it can safely cross the Server Action boundary to the client
    const base64Data = fileBuffer.toString('base64');

    return { success: true, data: base64Data };
  } catch (error: any) {
    return { success: false, error: error.message || 'Bulk export failed.' };
  }
}






export async function reviewQuestionAction(
  id: string,
  decision: 'approved' | 'rejected',
  notes?: string
): Promise<ActionResponse> {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { success: false, error: 'Unauthorized.' };

    const userRepository = new UserRepository(supabase);
    const [role, assignedSubjects] = await Promise.all([
      userRepository.getUserRole(user.id),
      userRepository.getUserAssignedSubjects(user.id),
    ]);

    const questionRepository = new QuestionRepository(supabase);
    const questionService = new QuestionService(questionRepository);

    await questionService.reviewQuestion(
      id,
      decision,
      {
        id: user.id,
        role,
        assignedSubjectIds: assignedSubjects.map((s) => s.id),
      },
      notes
    );

    revalidatePath('/questions');
    revalidatePath('/hod');
    revalidatePath('/admin');
    return {
      success: true,
      message: `Question ${decision === 'approved' ? 'approved' : 'rejected'} successfully.`,
    };
  } catch (error: any) {
    return { success: false, error: error.message || 'Review action failed.' };
  }
}

export async function toggleFlagQuestionAction(
  id: string,
  isFlagged: boolean,
  notes?: string
): Promise<ActionResponse> {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { success: false, error: 'Unauthorized.' };

    const questionRepository = new QuestionRepository(supabase);
    const questionService = new QuestionService(questionRepository);

    await questionService.toggleFlag(id, isFlagged, user.id, notes);

    revalidatePath('/questions');
    revalidatePath('/hod');
    return {
      success: true,
      message: isFlagged ? 'Question flagged for review.' : 'Question flag cleared.',
    };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update flag.' };
  }
}


export async function previewBulkImportQuestionsAction(
  formData: FormData
): Promise<ActionResponse<BulkImportPreviewResult>> {
  const file = formData.get('file') as File;

  if (!file || file.size === 0) {
    return { success: false, error: 'Please select a .xlsx or .csv file.' };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { success: false, error: 'Unauthorized.' };

    const userRepository = new UserRepository(supabase);
    const role = await userRepository.getUserRole(user.id);

    if (!role || role === 'Unassigned') {
      return {
        success: false,
        error: 'Your account is not authorized to import questions.',
      };
    }

    const assignedSubjects =
      role === 'Admin' || role === 'Superuser'
        ? undefined
        : await userRepository.getUserAssignedSubjects(user.id);

    const allowedSubjectIds = assignedSubjects?.map((s) => s.id);

    const taxonomyRepository = new TaxonomyRepository(supabase);
    const taxonomyService = new TaxonomyService(taxonomyRepository);
    const subjects = await taxonomyService.getAllSubjects();

    const targetSubjects = allowedSubjectIds
      ? (subjects || []).filter((s: any) => allowedSubjectIds.includes(s.id))
      : subjects || [];

    const curriculumTree = await Promise.all(
      targetSubjects.map((s: any) =>
        taxonomyRepository.getFullCurriculumTree(s.id)
      )
    );

    const questionRepository = new QuestionRepository(supabase);
    const questionService = new QuestionService(questionRepository);

    const arrayBuffer = await file.arrayBuffer();
    const preview = await questionService.previewBulkImport(
      arrayBuffer,
      user.id,
      curriculumTree.filter(Boolean),
      allowedSubjectIds
    );

    return { success: true, data: preview };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to parse question spreadsheet.',
    };
  }
}

/**
 * Step 2: Saves only the validated preview rows as Draft questions.
 */
export async function commitBulkImportQuestionsAction(
  payloads: NonNullable<QuestionImportPreviewItem['payload']>[]
): Promise<ActionResponse> {
  if (!payloads || payloads.length === 0) {
    return { success: false, error: 'There are no valid questions to save.' };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { success: false, error: 'Unauthorized.' };

    const userRepository = new UserRepository(supabase);
    const role = await userRepository.getUserRole(user.id);

    const assignedSubjects =
      role === 'Admin' || role === 'Superuser'
        ? undefined
        : await userRepository.getUserAssignedSubjects(user.id);

    const allowedSubjectIds = assignedSubjects?.map((s) => s.id);

    const questionRepository = new QuestionRepository(supabase);
    const questionService = new QuestionService(questionRepository);

    // Enforce authenticated author_id and draft status on every payload
    const sanitizedPayloads = payloads.map((p) => ({
      ...p,
      author_id: user.id,
      status: 'draft' as const,
    }));

    await questionService.commitBulkImport(sanitizedPayloads, allowedSubjectIds);

    revalidatePath('/questions');
    return {
      success: true,
      message: `${sanitizedPayloads.length} valid question(s) imported as Drafts.`,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to save imported questions.',
    };
  }
}
