import { z } from 'zod';

// ============================================================================
// 1. SHARED ENUMS & CONFIG SCHEMAS
// ============================================================================

export const ExamModeSchema = z.enum(['standard', 'waec_strict'], {
  message: "Exam mode must be 'standard' or 'waec_strict'.",
});

export const HeaderTemplateSchema = z.enum(
  ['standard_school', 'minimal_quiz', 'waec_style', 'custom'],
  { message: 'Invalid header template.' }
);

export const ExamStatusSchema = z.enum(
  ['draft', 'in_review', 'finalized', 'archived'],
  { message: 'Invalid exam status.' }
);

export const SectionQuestionTypeSchema = z.enum(
  ['mcq', 'theory', 'short_answer', 'true_false', 'mixed'],
  { message: 'Invalid section question type.' }
);

export const QuestionDifficultyFilterSchema = z.enum(['easy', 'medium', 'hard'], {
  message: 'Difficulty must be easy, medium, or hard.',
});

export const AnswerSpaceSchema = z.object({
  style: z.enum(['lined', 'blank', 'grid', 'none']).default('lined'),
  lines: z.coerce.number().int().min(0).max(40).default(4),
});

export const HeaderConfigSchema = z
  .object({
    show_logo: z.boolean().optional(),
    show_address: z.boolean().optional(),
    show_motto: z.boolean().optional(),
    show_student_id_box: z.boolean().optional(),
    show_name_field: z.boolean().optional(),
    show_date: z.boolean().optional(),
    show_date_field: z.boolean().optional(),
    show_score_box: z.boolean().optional(),
    show_score_summary: z.boolean().optional(),
    answer_mode: z.enum(['inline_space', 'answer_booklet']).optional(),
    answer_space_style: z.enum(['lined', 'blank', 'grid']).optional(),
    custom_instructions: z.array(z.string()).optional(),
  })
  .passthrough();

export const ExamEntityIdSchema = z.string().uuid({ message: 'Invalid record ID.' });

// ============================================================================
// 2. SCHOOL HEADER SETTINGS SCHEMA
// ============================================================================

export const UpdateSchoolHeaderSchema = z.object({
  schoolId: z.string().uuid({ message: 'Valid school ID is required.' }),
  name: z.string().min(2, { message: 'School name must be at least 2 characters.' }),
  code: z.string().max(32).optional().nullable(),
  logoUrl: z.string().url({ message: 'Invalid logo URL.' }).optional().nullable(),
  address: z.string().max(500).optional().nullable(),
  motto: z.string().max(255).optional().nullable(),
  defaultHeaderTemplate: HeaderTemplateSchema.default('standard_school'),
  headerConfig: HeaderConfigSchema.default({}),
});

export type UpdateSchoolHeaderInput = z.infer<typeof UpdateSchoolHeaderSchema>;

// ============================================================================
// 3. BLUEPRINT & SECTION RULE SCHEMAS
// ============================================================================

/**
 * Defines a single selection slot inside a blueprint section
 * (e.g., 10 easy MCQs from Section I / Topic Algebra).
 */
export const BlueprintSelectionSlotSchema = z.object({
  sectionId: z.string().uuid().optional().nullable(),
  topicId: z.string().uuid().optional().nullable(),
  subTopicId: z.string().uuid().optional().nullable(),
  questionType: z.enum(['mcq', 'theory', 'short_answer', 'true_false']).optional(),
  difficulty: QuestionDifficultyFilterSchema.optional(),
  tags: z.array(z.string()).default([]),
  count: z.coerce
    .number()
    .int({ message: 'Question count must be a whole number.' })
    .min(1, { message: 'Each rule slot must request at least 1 question.' })
    .max(200),
  marksPerQuestion: z.coerce
    .number()
    .positive({ message: 'Marks per question must be greater than 0.' })
    .optional(),
});

/**
 * Defines one full exam section inside an Exam Blueprint (e.g., SECTION A: Objective Test).
 */
export const BlueprintSectionRuleSchema = z
  .object({
    sectionOrder: z.coerce.number().int().min(1),
    sectionLabel: z.string().min(1, { message: 'Section label is required (e.g., SECTION A).' }),
    title: z.string().max(255).optional().nullable(),
    subtitle: z.string().max(255).optional().nullable(),
    instructions: z.string().optional().nullable(),
    questionType: SectionQuestionTypeSchema.default('mixed'),
    layoutColumns: z.coerce
      .number()
      .int()
      .refine((v) => v === 1 || v === 2, { message: 'Layout columns must be 1 or 2.' })
      .default(1),
    startsOnNewPage: z.boolean().default(false),
    questionsToAnswer: z.coerce.number().int().min(1).optional().nullable(),
    slots: z
      .array(BlueprintSelectionSlotSchema)
      .min(1, { message: 'Each section must define at least one question selection slot.' }),
  })
  .refine(
    (sec) => {
      if (!sec.questionsToAnswer) return true;
      const totalSelected = sec.slots.reduce((sum, slot) => sum + slot.count, 0);
      return sec.questionsToAnswer <= totalSelected;
    },
    {
      message: 'Questions to answer cannot exceed total questions selected in the section.',
      path: ['questionsToAnswer'],
    }
  );

export const CreateExamBlueprintSchema = z.object({
  schoolId: z.string().uuid({ message: 'Valid school ID is required.' }),
  subjectId: z.string().uuid({ message: 'Valid subject is required.' }),
  name: z.string().min(2, { message: 'Blueprint name must be at least 2 characters.' }),
  description: z.string().optional().nullable(),
  examMode: ExamModeSchema.default('standard'),
  headerTemplate: HeaderTemplateSchema.default('standard_school'),
  headerConfig: HeaderConfigSchema.default({}),
  noRepeatDays: z.coerce
    .number()
    .int()
    .min(0, { message: 'No-repeat window cannot be negative.' })
    .max(3650)
    .default(180),
  sectionRules: z
    .array(BlueprintSectionRuleSchema)
    .min(1, { message: 'A blueprint must contain at least one section.' }),
});

export type BlueprintSelectionSlotInput = z.infer<typeof BlueprintSelectionSlotSchema>;
export type BlueprintSectionRuleInput = z.infer<typeof BlueprintSectionRuleSchema>;
export type CreateExamBlueprintInput = z.infer<typeof CreateExamBlueprintSchema>;

// ============================================================================
// 4. EXAM GENERATION & EDITOR MUTATION SCHEMAS
// ============================================================================

export const GenerateExamSchema = z.object({
  schoolId: z.string().uuid({ message: 'Valid school ID is required.' }),
  subjectId: z.string().uuid({ message: 'Valid subject is required.' }),
  blueprintId: z.string().uuid().optional().nullable(),
  title: z.string().min(2, { message: 'Exam title must be at least 2 characters.' }),
  examMode: ExamModeSchema.default('standard'),
  academicSession: z.string().max(32).optional().nullable(),
  term: z.string().max(32).optional().nullable(),
  classLevel: z.string().max(32).optional().nullable(),
  examDate: z.string().optional().nullable(), // YYYY-MM-DD
  durationMinutes: z.coerce.number().int().min(1).max(600).optional().nullable(),
  headerTemplate: HeaderTemplateSchema.default('standard_school'),
  headerConfig: HeaderConfigSchema.default({}),
  generalInstructions: z.array(z.string()).default([]),
  noRepeatDays: z.coerce.number().int().min(0).max(3650).default(180),
  randomSeed: z.number().min(0).max(1).optional(),
  sectionRules: z
    .array(BlueprintSectionRuleSchema)
    .min(1, { message: 'At least one section rule is required to generate an exam.' }),
});

export type GenerateExamInput = z.infer<typeof GenerateExamSchema>;

export const UpdateExamQuestionOverrideSchema = z.object({
  examQuestionId: z.string().uuid({ message: 'Invalid exam question ID.' }),
  marksOverride: z.coerce.number().positive().optional().nullable(),
  answerSpaceOverride: AnswerSpaceSchema.optional().nullable(),
  isPinned: z.boolean().optional(),
  questionOrder: z.coerce.number().int().min(1).optional(),
});

export type UpdateExamQuestionOverrideInput = z.infer<
  typeof UpdateExamQuestionOverrideSchema
>;

export const SwapExamQuestionSchema = z.object({
  examId: z.string().uuid({ message: 'Invalid exam ID.' }),
  examQuestionId: z.string().uuid({ message: 'Invalid exam question slot ID.' }),
  replacementQuestionId: z.string().uuid().optional(), // Omit to auto-pick a fresh replacement
});

export type SwapExamQuestionInput = z.infer<typeof SwapExamQuestionSchema>;

export const CreateExamVariantsSchema = z.object({
  examId: z.string().uuid({ message: 'Invalid exam ID.' }),
  variantCodes: z
    .array(z.string().min(1).max(16))
    .min(1, { message: 'Provide at least one variant code (e.g., Type A).' })
    .max(10)
    .default(['Type A', 'Type B']),
  shuffleQuestions: z.boolean().default(true),
  shuffleMcqOptions: z.boolean().default(true),
});

export type CreateExamVariantsInput = z.infer<typeof CreateExamVariantsSchema>;