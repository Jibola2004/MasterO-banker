'use server';

import mammoth from 'mammoth';
import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { ExamRepository } from '@/repositories/exam.repository';
import {
  ExamBlueprintService,
  type BlueprintActor,
} from '@/services/exam-blueprint.service';
import {
  ExamGeneratorService,
  type DeficitReport,
} from '@/services/exam-generator.service';
import {
  ExamExportService,
  type RenderedExamBundle,
} from '@/services/exam-export.service';
import type {
  CreateExamBlueprintInput,
  UpdateSchoolHeaderInput,
  GenerateExamInput,
  UpdateExamQuestionOverrideInput,
  SwapExamQuestionInput,
  CreateExamVariantsInput,
  BlueprintSectionRuleInput,
} from '@/core/schemas/exam.schema';

export type ActionResponse<T = void> =
  | { success: true; data?: T; message?: string }
  | { success: false; error: string };

/**
 * Resolves the authenticated actor (id, role, schoolId, assignedSubjectIds)
 * from Supabase Auth and public.users / user_subjects.
 */
async function resolveExamActor(): Promise<{
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>;
  actor: BlueprintActor;
}> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Unauthorized. Please sign in.');
  }

  const userRepository = new UserRepository(supabase);
  const role = await userRepository.getUserRole(user.id);

  if (!role || role === 'Unassigned') {
    throw new Error('Your account is pending approval and cannot access exams.');
  }

  const { data: userProfile, error: profileError } = await supabase
    .from('users')
    .select('school_id')
    .eq('id', user.id)
    .single();

  if (profileError || !userProfile?.school_id) {
    throw new Error(
      'Your account is not linked to a school yet. Ask an Admin to assign your school.'
    );
  }

  const assignedSubjects =
    role === 'Superuser' || role === 'Admin' || role === 'exam_officer'
      ? []
      : await userRepository.getUserAssignedSubjects(user.id);

  return {
    supabase,
    actor: {
      id: user.id,
      role,
      schoolId: userProfile.school_id,
      assignedSubjectIds: assignedSubjects.map((s) => s.id),
    },
  };
}

// ============================================================================
// 1. SCHOOL EXAM HEADER ACTIONS
// ============================================================================

export async function getSchoolHeaderAction(): Promise<ActionResponse<any>> {
  try {
    const { supabase, actor } = await resolveExamActor();
    const service = new ExamBlueprintService(new ExamRepository(supabase));
    const school = await service.getSchoolHeaderSettings(actor.schoolId!);
    return { success: true, data: school };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to load school settings.' };
  }
}

export async function updateSchoolHeaderAction(
  input: Omit<UpdateSchoolHeaderInput, 'schoolId'>
): Promise<ActionResponse<any>> {
  try {
    const { supabase, actor } = await resolveExamActor();
    const service = new ExamBlueprintService(new ExamRepository(supabase));
    const updated = await service.updateSchoolHeaderSettings(
      { ...input, schoolId: actor.schoolId! },
      actor
    );
    revalidatePath('/exams');
    return {
      success: true,
      data: updated,
      message: 'School exam header settings saved.',
    };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to save header settings.' };
  }
}

// ============================================================================
// 2. EXAM BLUEPRINT ACTIONS
// ============================================================================

export async function createBlueprintAction(
  input: Omit<CreateExamBlueprintInput, 'schoolId'>
): Promise<ActionResponse<any>> {
  try {
    const { supabase, actor } = await resolveExamActor();
    const service = new ExamBlueprintService(new ExamRepository(supabase));
    const created = await service.createBlueprint(
      { ...input, schoolId: actor.schoolId! },
      actor
    );
    revalidatePath('/exams');
    return {
      success: true,
      data: created,
      message: 'Exam blueprint created successfully.',
    };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to create blueprint.' };
  }
}

export async function deleteBlueprintAction(
  blueprintId: string
): Promise<ActionResponse> {
  try {
    const { supabase, actor } = await resolveExamActor();
    const service = new ExamBlueprintService(new ExamRepository(supabase));
    await service.deleteBlueprint(blueprintId, actor);
    revalidatePath('/exams');
    return { success: true, message: 'Blueprint deleted.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to delete blueprint.' };
  }
}

// ============================================================================
// 3. EXAM COVERAGE CHECK & GENERATION ACTIONS
// ============================================================================

export async function checkExamCoverageAction(params: {
  subjectId: string;
  noRepeatDays: number;
  sectionRules: BlueprintSectionRuleInput[];
}): Promise<ActionResponse<DeficitReport>> {
  try {
    const { supabase, actor } = await resolveExamActor();
    const service = new ExamGeneratorService(new ExamRepository(supabase));
    const report = await service.checkCoverage(
      {
        schoolId: actor.schoolId!,
        subjectId: params.subjectId,
        noRepeatDays: params.noRepeatDays,
        sectionRules: params.sectionRules,
      },
      actor
    );
    return { success: true, data: report };
  } catch (error: any) {
    return { success: false, error: error.message || 'Coverage check failed.' };
  }
}

export async function generateExamAction(
  input: Omit<GenerateExamInput, 'schoolId'>
): Promise<ActionResponse<any>> {
  try {
    const { supabase, actor } = await resolveExamActor();
    const service = new ExamGeneratorService(new ExamRepository(supabase));
    const exam = await service.generateExam(
      { ...input, schoolId: actor.schoolId! },
      actor
    );
    revalidatePath('/exams');
    return {
      success: true,
      data: exam,
      message: 'Exam draft generated successfully.',
    };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to generate exam.' };
  }
}

// ============================================================================
// 4. EXAM PAPER EDITOR, FINALIZATION & VARIANT ACTIONS
// ============================================================================

export async function updateExamQuestionOverrideAction(
  examId: string,
  input: UpdateExamQuestionOverrideInput
): Promise<ActionResponse> {
  try {
    const { supabase, actor } = await resolveExamActor();
    const service = new ExamGeneratorService(new ExamRepository(supabase));
    await service.updateExamQuestionOverride(input, examId, actor);
    revalidatePath(`/exams/${examId}`);
    return { success: true, message: 'Question settings updated.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update question.' };
  }
}

export async function swapExamQuestionAction(
  input: SwapExamQuestionInput
): Promise<ActionResponse> {
  try {
    const { supabase, actor } = await resolveExamActor();
    const service = new ExamGeneratorService(new ExamRepository(supabase));
    await service.swapExamQuestion(input, actor);
    revalidatePath(`/exams/${input.examId}`);
    return { success: true, message: 'Question swapped successfully.' };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to swap question.' };
  }
}

export async function finalizeExamAction(
  examId: string
): Promise<ActionResponse> {
  try {
    const { supabase, actor } = await resolveExamActor();
    const service = new ExamGeneratorService(new ExamRepository(supabase));
    await service.finalizeExam(examId, actor);
    revalidatePath('/exams');
    revalidatePath(`/exams/${examId}`);
    return {
      success: true,
      message: 'Exam finalized and locked with an immutable snapshot.',
    };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to finalize exam.' };
  }
}

export async function generateExamVariantsAction(
  input: CreateExamVariantsInput
): Promise<ActionResponse<any[]>> {
  try {
    const { supabase, actor } = await resolveExamActor();
    const service = new ExamGeneratorService(new ExamRepository(supabase));
    const versions = await service.generateExamVariants(input, actor);
    revalidatePath(`/exams/${input.examId}`);
    return {
      success: true,
      data: versions,
      message: `Generated ${versions.length} shuffled variant(s).`,
    };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to generate variants.' };
  }
}

export async function renderExamPreviewAction(
  examId: string,
  variantCode?: string | null
): Promise<ActionResponse<RenderedExamBundle>> {
  try {
    const { supabase, actor } = await resolveExamActor();
    const generatorService = new ExamGeneratorService(new ExamRepository(supabase));
    const detail = await generatorService.getExamDetail(examId, actor);

    const selectedVariant = variantCode
      ? detail.versions.find((v: any) => v.version_code === variantCode) ?? null
      : null;

    const exportService = new ExamExportService();
    const bundle = exportService.renderExamDocuments({
      exam: detail.exam,
      sections: detail.sections,
      examQuestions: detail.examQuestions,
      variant: selectedVariant,
    });

    return { success: true, data: bundle };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to render exam preview.' };
  }
}


export async function parseCoverTemplateFileAction(
  formData: FormData
): Promise<ActionResponse<{ html: string; fileName: string }>> {
  try {
    await resolveExamActor();
    const file = formData.get('file') as File | null;

    if (!file) {
      return { success: false, error: 'Please select a .html or .docx file to upload.' };
    }

    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.html') || lowerName.endsWith('.htm')) {
      const html = await file.text();
      return { success: true, data: { html, fileName: file.name } };
    }

    if (lowerName.endsWith('.docx')) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const result = await mammoth.convertToHtml({ buffer });
      return { success: true, data: { html: result.value, fileName: file.name } };
    }

    return {
      success: false,
      error: 'Unsupported file format. Upload a .html, .htm, or .docx file.',
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to parse cover page template file.',
    };
  }
}

export async function updateExamCoverHtmlAction(
  examId: string,
  coverPageHtml: string | null
): Promise<ActionResponse> {
  try {
    const { supabase, actor } = await resolveExamActor();
    const repo = new ExamRepository(supabase);
    const generatorService = new ExamGeneratorService(repo);
    const detail = await generatorService.getExamDetail(examId, actor);

    if (detail.exam.status === 'finalized') {
      return { success: false, error: 'Finalized exams cannot be modified.' };
    }

    const nextHeaderConfig = {
      ...(detail.exam.header_config || {}),
      cover_page_html: coverPageHtml?.trim() || null,
    };

    await repo.updateExam(examId, {
      header_template: coverPageHtml?.trim() ? 'custom' : 'standard_school',
      header_config: nextHeaderConfig,
    });

    revalidatePath(`/exams/${examId}`);
    return {
      success: true,
      message: coverPageHtml?.trim()
        ? 'Custom cover page template applied.'
        : 'Reverted to default OMR cover sheet.',
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Failed to update exam cover page.',
    };
  }
}