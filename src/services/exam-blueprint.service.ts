import { ExamRepository } from '@/repositories/exam.repository';
import {
  CreateExamBlueprintSchema,
  UpdateSchoolHeaderSchema,
  ExamEntityIdSchema,
  type CreateExamBlueprintInput,
  type UpdateSchoolHeaderInput,
} from '@/core/schemas/exam.schema';

export interface BlueprintActor {
  id: string;
  role: string | null;
  schoolId: string | null;
  assignedSubjectIds: string[];
}

export class ExamBlueprintService {
  private examRepository: ExamRepository;

  constructor(examRepository: ExamRepository) {
    this.examRepository = examRepository;
  }

  private isPrivilegedAdmin(role: string | null): boolean {
    return role === 'Superuser' || role === 'Admin' || role === 'exam_officer';
  }

  private assertCanManageSubject(actor: BlueprintActor, subjectId: string) {
    if (!actor.schoolId) {
      throw new Error('Your account is not linked to a school.');
    }

    if (this.isPrivilegedAdmin(actor.role)) {
      return;
    }

    if (
      (actor.role === 'HOD' || actor.role === 'Teacher') &&
      actor.assignedSubjectIds.includes(subjectId)
    ) {
      return;
    }

    throw new Error('You are not authorized to manage exam blueprints for this subject.');
  }

  // ==========================================================================
  // 1. SCHOOL HEADER SETTINGS
  // ==========================================================================

  async getSchoolHeaderSettings(schoolId: string) {
    const validId = ExamEntityIdSchema.safeParse(schoolId);
    if (!validId.success) {
      throw new Error(validId.error.issues[0].message);
    }

    return await this.examRepository.getSchoolById(validId.data);
  }

  async updateSchoolHeaderSettings(
    input: UpdateSchoolHeaderInput,
    actor: BlueprintActor
  ) {
    const validatedData = UpdateSchoolHeaderSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    if (!this.isPrivilegedAdmin(actor.role)) {
      throw new Error('Only Admins or Superusers can update school exam header settings.');
    }

    if (actor.schoolId && actor.schoolId !== validatedData.data.schoolId) {
      throw new Error('You cannot modify header settings for another school.');
    }

    return await this.examRepository.updateSchoolHeader(validatedData.data.schoolId, {
      name: validatedData.data.name,
      code: validatedData.data.code ?? null,
      logo_url: validatedData.data.logoUrl ?? null,
      address: validatedData.data.address ?? null,
      motto: validatedData.data.motto ?? null,
      default_header_template: validatedData.data.defaultHeaderTemplate,
      header_config: validatedData.data.headerConfig,
    });
  }

  // ==========================================================================
  // 2. EXAM BLUEPRINTS CRUD
  // ==========================================================================

  async getBlueprints(actor: BlueprintActor, subjectId?: string) {
    if (!actor.schoolId) {
      throw new Error('Your account is not linked to a school.');
    }

    if (subjectId) {
      const validSubjectId = ExamEntityIdSchema.safeParse(subjectId);
      if (!validSubjectId.success) {
        throw new Error(validSubjectId.error.issues[0].message);
      }
      this.assertCanManageSubject(actor, validSubjectId.data);
      return await this.examRepository.getBlueprintsBySubject(
        actor.schoolId,
        validSubjectId.data
      );
    }

    const allBlueprints = await this.examRepository.getBlueprintsBySubject(actor.schoolId);

    if (this.isPrivilegedAdmin(actor.role)) {
      return allBlueprints;
    }

    return allBlueprints.filter((bp: any) =>
      actor.assignedSubjectIds.includes(bp.subject_id)
    );
  }

  async getBlueprintById(id: string, actor: BlueprintActor) {
    const validId = ExamEntityIdSchema.safeParse(id);
    if (!validId.success) {
      throw new Error(validId.error.issues[0].message);
    }

    const blueprint = await this.examRepository.getBlueprintById(validId.data);

    if (actor.schoolId && blueprint.school_id !== actor.schoolId) {
      throw new Error('Blueprint not found in your school.');
    }

    this.assertCanManageSubject(actor, blueprint.subject_id);
    return blueprint;
  }

  async createBlueprint(input: CreateExamBlueprintInput, actor: BlueprintActor) {
    const validatedData = CreateExamBlueprintSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    if (actor.schoolId !== validatedData.data.schoolId) {
      throw new Error('Blueprint school does not match your assigned school.');
    }

    this.assertCanManageSubject(actor, validatedData.data.subjectId);

    return await this.examRepository.createBlueprint({
      school_id: validatedData.data.schoolId,
      subject_id: validatedData.data.subjectId,
      created_by: actor.id,
      name: validatedData.data.name,
      description: validatedData.data.description ?? null,
      exam_mode: validatedData.data.examMode,
      header_template: validatedData.data.headerTemplate,
      header_config: validatedData.data.headerConfig,
      no_repeat_days: validatedData.data.noRepeatDays,
      section_rules: validatedData.data.sectionRules,
    });
  }

  async deleteBlueprint(id: string, actor: BlueprintActor) {
    const validId = ExamEntityIdSchema.safeParse(id);
    if (!validId.success) {
      throw new Error(validId.error.issues[0].message);
    }

    const existing = await this.examRepository.getBlueprintById(validId.data);

    if (actor.schoolId && existing.school_id !== actor.schoolId) {
      throw new Error('Blueprint not found in your school.');
    }

    this.assertCanManageSubject(actor, existing.subject_id);
    await this.examRepository.deleteBlueprint(validId.data);
  }
}