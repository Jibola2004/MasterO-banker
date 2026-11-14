'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { QuestionRepository } from '@/repositories/question.repository';
import { QuestionService } from '@/services/question.service';
import { QuestionSubmissionInput, QuestionSubmissionSchema } from '@/core/schemas/question.schema';
import type { ActionResponse } from '@/core/types/action-response';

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