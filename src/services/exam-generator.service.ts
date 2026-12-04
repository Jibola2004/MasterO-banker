import {
  ExamRepository,
  type CandidateQuestionRow,
} from '@/repositories/exam.repository';
import {
  GenerateExamSchema,
  UpdateExamQuestionOverrideSchema,
  SwapExamQuestionSchema,
  CreateExamVariantsSchema,
  ExamEntityIdSchema,
  type GenerateExamInput,
  type UpdateExamQuestionOverrideInput,
  type SwapExamQuestionInput,
  type CreateExamVariantsInput,
  type BlueprintSectionRuleInput,
  type BlueprintSelectionSlotInput,
} from '@/core/schemas/exam.schema';
import type { BlueprintActor } from './exam-blueprint.service';

export type ExamActorContext = BlueprintActor;

export interface SlotDeficitItem {
  sectionOrder: number;
  sectionLabel: string;
  slotIndex: number;
  requested: number;
  available: number;
  shortfall: number;
  criteria: {
    sectionId?: string | null;
    topicId?: string | null;
    subTopicId?: string | null;
    questionType?: string;
    difficulty?: string;
    tags: string[];
  };
}

export interface DeficitReport {
  isFulfillable: boolean;
  totalRequested: number;
  totalAvailable: number;
  deficits: SlotDeficitItem[];
}

export class ExamGeneratorService {
  private examRepository: ExamRepository;

  constructor(examRepository: ExamRepository) {
    this.examRepository = examRepository;
  }

  // ==========================================================================
  // 1. ACCESS CONTROL & DETERMINISTIC PRNG HELPERS
  // ==========================================================================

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

    throw new Error('You are not authorized to generate or manage exams for this subject.');
  }

  /**
   * Deterministic seeded PRNG (Mulberry32) so seeded exams & shuffled variants
   * produce reproducible ordering.
   */
  private createSeededRng(seedFloat: number): () => number {
    let state = Math.floor((seedFloat % 1) * 4294967296) >>> 0;
    return () => {
      state += 0x6d2b79f5;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  private hashStringToSeed(input: string): number {
    let hash = 2166136261;
    for (let i = 0; i < input.length; i++) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return ((hash >>> 0) % 1000000) / 1000000;
  }

  private deterministicShuffle<T>(items: T[], rng: () => number): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // ==========================================================================
  // 2. SCOPE RESOLVER & CANDIDATE FILTERING
  // ==========================================================================

  private matchesSlot(
    question: CandidateQuestionRow,
    slot: BlueprintSelectionSlotInput,
    sectionQuestionType: string
  ): boolean {
    const effectiveType =
      slot.questionType ??
      (sectionQuestionType !== 'mixed' ? sectionQuestionType : undefined);

    if (effectiveType && question.type !== effectiveType) {
      return false;
    }

    if (slot.difficulty && question.difficulty !== slot.difficulty) {
      return false;
    }

    // Curriculum hierarchy scope: subTopicId -> topicId -> sectionId
    if (slot.subTopicId) {
      if (question.sub_topic_id !== slot.subTopicId) return false;
    } else if (slot.topicId) {
      if (question.topic_id !== slot.topicId) return false;
    } else if (slot.sectionId) {
      if (question.section_id !== slot.sectionId) return false;
    }

    if (slot.tags && slot.tags.length > 0) {
      const qTags: string[] = Array.isArray(question.qti_metadata?.tags)
        ? question.qti_metadata.tags.map((t: string) => t.toLowerCase())
        : [];
      const hasAllTags = slot.tags.every((tag) => qTags.includes(tag.toLowerCase()));
      if (!hasAllTags) return false;
    }

    return true;
  }

  /**
   * In 'waec_strict' mode, spreads selection across distinct topics/sections
   * before picking multiple questions from the same topic.
   */
  private selectCandidatesForSlot(
    eligible: CandidateQuestionRow[],
    count: number,
    examMode: 'standard' | 'waec_strict',
    rng: () => number
  ): CandidateQuestionRow[] {
    const shuffled = this.deterministicShuffle(eligible, rng);

    if (examMode === 'standard') {
      return shuffled.slice(0, count);
    }

    // waec_strict: Round-robin across topic buckets for balanced syllabus coverage
    const buckets = new Map<string, CandidateQuestionRow[]>();
    for (const q of shuffled) {
      const bucketKey = q.topic_id || q.section_id || 'general';
      const list = buckets.get(bucketKey) || [];
      list.push(q);
      buckets.set(bucketKey, list);
    }

    const bucketKeys = this.deterministicShuffle(Array.from(buckets.keys()), rng);
    const picked: CandidateQuestionRow[] = [];

    while (picked.length < count) {
      let addedInPass = false;
      for (const key of bucketKeys) {
        if (picked.length >= count) break;
        const bucket = buckets.get(key);
        if (bucket && bucket.length > 0) {
          picked.push(bucket.shift()!);
          addedInPass = true;
        }
      }
      if (!addedInPass) break;
    }

    return picked;
  }

  // ==========================================================================
  // 3. PRE-GENERATION DEFICIT CHECK & EXAM GENERATION
  // ==========================================================================

  /**
   * Dry-runs selection rules against the approved question pool and school
   * no-repeat history to produce a DeficitReport before creating an exam.
   */
  async checkCoverage(
    params: {
      schoolId: string;
      subjectId: string;
      noRepeatDays: number;
      sectionRules: BlueprintSectionRuleInput[];
    },
    actor: BlueprintActor
  ): Promise<DeficitReport> {
    this.assertCanManageSubject(actor, params.subjectId);

    const [approvedPool, usedLineageIds] = await Promise.all([
      this.examRepository.getApprovedQuestionsForSubject(params.subjectId),
      this.examRepository.getRecentlyUsedLineageIds(
        params.schoolId,
        params.subjectId,
        params.noRepeatDays
      ),
    ]);

    const freshPool = approvedPool.filter(
      (q) => !usedLineageIds.has(q.lineage_root_id)
    );

    const claimedLineageIds = new Set<string>();
    const deficits: SlotDeficitItem[] = [];
    let totalRequested = 0;
    let totalAvailable = 0;

    for (const section of params.sectionRules) {
      section.slots.forEach((slot, slotIndex) => {
        totalRequested += slot.count;
        const candidates = freshPool.filter(
          (q) =>
            !claimedLineageIds.has(q.lineage_root_id) &&
            this.matchesSlot(q, slot, section.questionType)
        );

        const usableCount = Math.min(candidates.length, slot.count);
        totalAvailable += usableCount;

        // Reserve matched lineages so overlapping slots don't double-count
        candidates
          .slice(0, usableCount)
          .forEach((c) => claimedLineageIds.add(c.lineage_root_id));

        if (candidates.length < slot.count) {
          deficits.push({
            sectionOrder: section.sectionOrder,
            sectionLabel: section.sectionLabel,
            slotIndex,
            requested: slot.count,
            available: candidates.length,
            shortfall: slot.count - candidates.length,
            criteria: {
              sectionId: slot.sectionId,
              topicId: slot.topicId,
              subTopicId: slot.subTopicId,
              questionType: slot.questionType,
              difficulty: slot.difficulty,
              tags: slot.tags,
            },
          });
        }
      });
    }

    return {
      isFulfillable: deficits.length === 0,
      totalRequested,
      totalAvailable,
      deficits,
    };
  }

  /**
   * Generates and persists a complete draft exam from blueprint/section rules.
   */
  async generateExam(input: GenerateExamInput, actor: BlueprintActor) {
    const validatedData = GenerateExamSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    const data = validatedData.data;

    if (actor.schoolId !== data.schoolId) {
      throw new Error('Exam school does not match your assigned school.');
    }

    this.assertCanManageSubject(actor, data.subjectId);

    const [approvedPool, usedLineageIds] = await Promise.all([
      this.examRepository.getApprovedQuestionsForSubject(data.subjectId),
      this.examRepository.getRecentlyUsedLineageIds(
        data.schoolId,
        data.subjectId,
        data.noRepeatDays
      ),
    ]);

    const freshPool = approvedPool.filter(
      (q) => !usedLineageIds.has(q.lineage_root_id)
    );

    const seed = data.randomSeed ?? Math.random();
    const rng = this.createSeededRng(seed);
    const selectedLineageIds = new Set<string>();
    const deficits: SlotDeficitItem[] = [];

    let examTotalMarks = 0;

    const sectionsPayload = data.sectionRules
      .sort((a, b) => a.sectionOrder - b.sectionOrder)
      .map((section) => {
        const sectionSelectedQuestions: Array<{
          question: CandidateQuestionRow;
          marks: number;
          marksOverride: number | null;
        }> = [];

        section.slots.forEach((slot, slotIndex) => {
          const candidates = freshPool.filter(
            (q) =>
              !selectedLineageIds.has(q.lineage_root_id) &&
              this.matchesSlot(q, slot, section.questionType)
          );

          if (candidates.length < slot.count) {
            deficits.push({
              sectionOrder: section.sectionOrder,
              sectionLabel: section.sectionLabel,
              slotIndex,
              requested: slot.count,
              available: candidates.length,
              shortfall: slot.count - candidates.length,
              criteria: {
                sectionId: slot.sectionId,
                topicId: slot.topicId,
                subTopicId: slot.subTopicId,
                questionType: slot.questionType,
                difficulty: slot.difficulty,
                tags: slot.tags,
              },
            });
            return;
          }

          const picked = this.selectCandidatesForSlot(
            candidates,
            slot.count,
            data.examMode,
            rng
          );

          for (const q of picked) {
            selectedLineageIds.add(q.lineage_root_id);
            const marks = slot.marksPerQuestion ?? q.default_marks ?? 1;
            sectionSelectedQuestions.push({
              question: q,
              marks,
              marksOverride: slot.marksPerQuestion ?? null,
            });
          }
        });

        // Compute section marks (respecting questionsToAnswer when present)
        const sortedMarks = sectionSelectedQuestions
          .map((item) => item.marks)
          .sort((a, b) => b - a);
        const countedMarks = section.questionsToAnswer
          ? sortedMarks.slice(0, section.questionsToAnswer)
          : sortedMarks;
        const sectionMarks = countedMarks.reduce((sum, m) => sum + m, 0);
        examTotalMarks += sectionMarks;

        return {
          sectionMeta: {
            section_order: section.sectionOrder,
            section_label: section.sectionLabel,
            title: section.title ?? null,
            subtitle: section.subtitle ?? null,
            instructions: section.instructions ?? null,
            question_type: section.questionType,
            layout_columns: section.layoutColumns,
            starts_on_new_page: section.startsOnNewPage,
            questions_to_answer: section.questionsToAnswer ?? null,
            section_marks: sectionMarks,
            total_questions: sectionSelectedQuestions.length,
          },
          questions: sectionSelectedQuestions.map((item, idx) => ({
            question_id: item.question.id,
            lineage_root_id: item.question.lineage_root_id,
            question_order: idx + 1,
            marks_override: item.marksOverride,
            answer_space_override: null,
            option_order:
              item.question.type === 'mcq' &&
              Array.isArray(item.question.qti_metadata?.options)
                ? item.question.qti_metadata.options.map((o: any) => o.id)
                : null,
            is_pinned: false,
          })),
        };
      });

    if (deficits.length > 0) {
      const summary = deficits
        .map(
          (d) =>
            `${d.sectionLabel} (slot ${d.slotIndex + 1}): requested ${d.requested}, available ${d.available}`
        )
        .join('; ');
      throw new Error(`Insufficient approved questions to generate exam: ${summary}`);
    }

    return await this.examRepository.createExamWithSectionsAndQuestions({
      examPayload: {
        school_id: data.schoolId,
        blueprint_id: data.blueprintId ?? null,
        subject_id: data.subjectId,
        created_by: actor.id,
        title: data.title,
        exam_mode: data.examMode,
        academic_session: data.academicSession ?? null,
        term: data.term ?? null,
        class_level: data.classLevel ?? null,
        exam_date: data.examDate ?? null,
        duration_minutes: data.durationMinutes ?? null,
        status: 'draft',
        header_template: data.headerTemplate,
        header_config: data.headerConfig,
        general_instructions: data.generalInstructions,
        total_marks: examTotalMarks,
        random_seed: seed,
      },
      sectionsPayload,
    });
  }

  // ==========================================================================
  // 4. EXAM INSPECTION, QUESTION SWAP, OVERRIDES & FINALIZATION
  // ==========================================================================

  async getSchoolExams(actor: BlueprintActor) {
    if (!actor.schoolId) {
      throw new Error('Your account is not linked to a school.');
    }

    if (this.isPrivilegedAdmin(actor.role)) {
      return await this.examRepository.getExamsForSchool(actor.schoolId);
    }

    if (actor.assignedSubjectIds.length === 0) {
      return [];
    }

    return await this.examRepository.getExamsForSchool(
      actor.schoolId,
      actor.assignedSubjectIds
    );
  }

  async getExamDetail(examId: string, actor: BlueprintActor) {
    const validId = ExamEntityIdSchema.safeParse(examId);
    if (!validId.success) {
      throw new Error(validId.error.issues[0].message);
    }

    const detail = await this.examRepository.getExamFullDetail(validId.data);

    if (actor.schoolId && detail.exam.school_id !== actor.schoolId) {
      throw new Error('Exam not found in your school.');
    }

    this.assertCanManageSubject(actor, detail.exam.subject_id);
    return detail;
  }

  /**
   * Recalculates and persists each section's `section_marks` and the parent
   * exam's `total_marks` whenever a question's marks or identity changes.
   */
  private async recalculateExamAndSectionMarks(examId: string): Promise<void> {
    const detail = await this.examRepository.getExamFullDetail(examId);

    for (const sec of detail.sections) {
      const secSum = detail.examQuestions
        .filter((eq: any) => eq.exam_section_id === sec.id)
        .reduce(
          (sum: number, eq: any) =>
            sum + Number(eq.marks_override ?? eq.questions?.default_marks ?? 1),
          0
        );

      if (Number(sec.section_marks ?? 0) !== secSum) {
        await this.examRepository.updateExamSection(sec.id, {
          section_marks: secSum,
        });
      }
    }

    const grandTotal = detail.examQuestions.reduce(
      (sum: number, eq: any) =>
        sum + Number(eq.marks_override ?? eq.questions?.default_marks ?? 1),
      0
    );

    await this.examRepository.updateExam(examId, { total_marks: grandTotal });
  }

  /**
   * Updates per-question marks override, answer space, or pin state on a draft exam,
   * and recalculates both section_marks and exam total_marks.
   */
  async updateExamQuestionOverride(
    examId: string,
    input: UpdateExamQuestionOverrideInput,
    actor: BlueprintActor
  ) {
    const validated = UpdateExamQuestionOverrideSchema.safeParse(input);
    if (!validated.success) {
      throw new Error(validated.error.issues[0].message);
    }

    const detail = await this.getExamDetail(examId, actor);

    if (detail.exam.status === 'finalized') {
      throw new Error('Cannot modify questions on a finalized exam.');
    }

    const targetEq = detail.examQuestions.find(
      (eq: any) => eq.id === validated.data.examQuestionId
    );
    if (!targetEq) {
      throw new Error('Exam question not found in this paper.');
    }

    const updates: Record<string, any> = {};
    if (validated.data.marksOverride !== undefined) {
      updates.marks_override = validated.data.marksOverride;
    }
    if (validated.data.answerSpaceOverride !== undefined) {
      updates.answer_space_override = validated.data.answerSpaceOverride;
    }
    if (validated.data.isPinned !== undefined) {
      updates.is_pinned = validated.data.isPinned;
    }

    await this.examRepository.updateExamQuestion(targetEq.id, updates);

    if (validated.data.marksOverride !== undefined) {
      await this.recalculateExamAndSectionMarks(examId);
    }

    return this.getExamDetail(examId, actor);
  }

  /**
   * Swaps a single unpinned question on a draft exam with another eligible
   * approved question of the same type/subject not already in the exam,
   * then recalculates section_marks and total_marks.
   */
  async swapExamQuestion(
    input: SwapExamQuestionInput,
    actor: BlueprintActor
  ) {
    const validated = SwapExamQuestionSchema.safeParse(input);
    if (!validated.success) {
      throw new Error(validated.error.issues[0].message);
    }

    const detail = await this.getExamDetail(validated.data.examId, actor);

    if (detail.exam.status === 'finalized') {
      throw new Error('Cannot swap questions on a finalized exam.');
    }

    const targetEq = detail.examQuestions.find(
      (eq: any) => eq.id === validated.data.examQuestionId
    );
    if (!targetEq) {
      throw new Error('Exam question not found.');
    }
    if (targetEq.is_pinned) {
      throw new Error('Unpin this question before swapping it.');
    }

    const existingLineages = new Set<string>(
      detail.examQuestions.map((eq: any) => eq.lineage_root_id)
    );

    if (validated.data.replacementQuestionId) {
      const candidatePool = await this.examRepository.getApprovedQuestionsForSubject(
        detail.exam.subject_id
      );
      const explicitReplacement = candidatePool.find(
        (q) => q.id === validated.data.replacementQuestionId
      );

      if (!explicitReplacement) {
        throw new Error('Selected replacement question is not approved or does not exist.');
      }

      if (
        explicitReplacement.lineage_root_id !== targetEq.lineage_root_id &&
        existingLineages.has(explicitReplacement.lineage_root_id)
      ) {
        throw new Error('That question (or another version of it) is already in this exam.');
      }

      await this.examRepository.updateExamQuestion(targetEq.id, {
        question_id: explicitReplacement.id,
        lineage_root_id: explicitReplacement.lineage_root_id,
      });

      await this.recalculateExamAndSectionMarks(validated.data.examId);
      return this.getExamDetail(validated.data.examId, actor);
    }

    // Automatic eligible replacement of the same question type
    const targetType = targetEq.questions?.type;
    const candidatePool = await this.examRepository.getApprovedQuestionsForSubject(
      detail.exam.subject_id
    );

    const eligible = candidatePool.filter(
      (q) =>
        (!targetType || q.type === targetType) &&
        !existingLineages.has(q.lineage_root_id)
    );

    if (eligible.length === 0) {
      throw new Error(
        'No alternative approved questions of this type are available to swap.'
      );
    }

    const replacement = eligible[Math.floor(Math.random() * eligible.length)];

    await this.examRepository.updateExamQuestion(targetEq.id, {
      question_id: replacement.id,
      lineage_root_id: replacement.lineage_root_id,
    });

    await this.recalculateExamAndSectionMarks(validated.data.examId);
    return this.getExamDetail(validated.data.examId, actor);
  }

  /**
   * Locks an exam by storing an immutable snapshot of sections, questions,
   * marks, and option orders so future question bank edits never alter it.
   */
  async finalizeExam(examId: string, actor: BlueprintActor) {
    const detail = await this.getExamDetail(examId, actor);

    if (detail.exam.status === 'finalized') {
      throw new Error('This exam is already finalized.');
    }

    if (detail.examQuestions.length === 0) {
      throw new Error('Cannot finalize an exam with zero questions.');
    }

    const snapshot = {
      title: detail.exam.title,
      exam_mode: detail.exam.exam_mode,
      academic_session: detail.exam.academic_session,
      term: detail.exam.term,
      class_level: detail.exam.class_level,
      duration_minutes: detail.exam.duration_minutes,
      total_marks: detail.exam.total_marks,
      header_template: detail.exam.header_template,
      header_config: detail.exam.header_config,
      general_instructions: detail.exam.general_instructions,
      sections: detail.sections.map((sec: any) => ({
        ...sec,
        questions: detail.examQuestions
          .filter((eq: any) => eq.exam_section_id === sec.id)
          .map((eq: any) => ({
            exam_question_id: eq.id,
            question_id: eq.question_id,
            lineage_root_id: eq.lineage_root_id,
            question_order: eq.question_order,
            marks: eq.marks_override ?? eq.questions?.default_marks ?? 1,
            answer_space:
              eq.answer_space_override ?? eq.questions?.default_answer_space ?? null,
            option_order: eq.option_order,
            type: eq.questions?.type,
            qti_metadata: eq.questions?.qti_metadata,
          })),
      })),
    };

    return await this.examRepository.updateExam(detail.exam.id, {
      status: 'finalized',
      finalized_snapshot: snapshot,
      finalized_at: new Date().toISOString(),
    });
  }

  /**
   * Generates deterministic shuffled variants (e.g., Type A, Type B, Type C)
   * with per-variant question orders, option permutations, and answer keys.
   */
  async generateExamVariants(
    input: CreateExamVariantsInput,
    actor: BlueprintActor
  ) {
    const validated = CreateExamVariantsSchema.safeParse(input);
    if (!validated.success) {
      throw new Error(validated.error.issues[0].message);
    }

    const detail = await this.getExamDetail(validated.data.examId, actor);

    const versionRows = validated.data.variantCodes.map((code) => {
      const shuffleSeed = `${detail.exam.id}:${code}:${detail.exam.random_seed}`;
      const rng = this.createSeededRng(this.hashStringToSeed(shuffleSeed));

      const questionPermutation: Record<string, string[]> = {};
      const optionPermutations: Record<string, string[]> = {};
      const answerKey: Record<string, any> = {};

      for (const sec of detail.sections) {
        const secQuestions = detail.examQuestions.filter(
          (eq: any) => eq.exam_section_id === sec.id
        );

        const orderedQuestions = validated.data.shuffleQuestions
          ? this.deterministicShuffle(secQuestions, rng)
          : secQuestions;

        questionPermutation[sec.id] = orderedQuestions.map((eq: any) => eq.id);

        orderedQuestions.forEach((eq: any, idx: number) => {
          const q = eq.questions;
          const meta = q?.qti_metadata || {};

          if (q?.type === 'mcq' && Array.isArray(meta.options)) {
            const optionIds = meta.options.map((o: any) => o.id);
            const shuffledOptionIds = validated.data.shuffleMcqOptions
              ? this.deterministicShuffle(optionIds, rng)
              : optionIds;

            optionPermutations[eq.id] = shuffledOptionIds;

            const labels = ['A', 'B', 'C', 'D', 'E', 'F'];
            const correctIdx = shuffledOptionIds.findIndex((optId: string) => {
              const opt = meta.options.find((o: any) => o.id === optId);
              return Boolean(opt?.isCorrect);
            });

            answerKey[`${sec.section_label}:${idx + 1}`] = {
              examQuestionId: eq.id,
              correctLabel: correctIdx >= 0 ? labels[correctIdx] : null,
              correctOptionId: correctIdx >= 0 ? shuffledOptionIds[correctIdx] : null,
            };
          } else if (q?.type === 'true_false') {
            answerKey[`${sec.section_label}:${idx + 1}`] = {
              examQuestionId: eq.id,
              correctAnswer: meta.correctAnswer,
            };
          } else if (q?.type === 'short_answer') {
            answerKey[`${sec.section_label}:${idx + 1}`] = {
              examQuestionId: eq.id,
              acceptableAnswers: meta.acceptableAnswers || [],
            };
          } else if (q?.type === 'theory') {
            answerKey[`${sec.section_label}:${idx + 1}`] = {
              examQuestionId: eq.id,
              modelAnswer: meta.modelAnswer || '',
              markingPoints: meta.markingPoints || [],
            };
          }
        });
      }

      return {
        exam_id: detail.exam.id,
        version_code: code,
        shuffle_seed: shuffleSeed,
        question_permutation: questionPermutation,
        option_permutations: optionPermutations,
        answer_key: answerKey,
      };
    });

    return await this.examRepository.upsertExamVersions(versionRows);
  }
}