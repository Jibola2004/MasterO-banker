import { z } from 'zod';

// 1. Base schema for shared taxonomic and metadata properties
const BaseQuestionSchema = z.object({
  subjectId: z.string().uuid({ message: 'A valid subject is required.' }),
  sectionId: z.string().uuid().optional(),
  topicId: z.string().uuid().optional(),
  subTopicId: z.string().uuid().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  tags: z.array(z.string()).default([]),
  timeLimitSeconds: z.coerce
    .number()
    .int({ message: 'Time limit must be a whole number in seconds.' })
    .min(5, { message: 'Time limit must be at least 5 seconds.' })
    .max(3600, { message: 'Time limit cannot exceed 3600 seconds (1 hour).' })
    .default(60),
  explanation: z.string().optional().default(''),
  content: z.string().min(5, { message: 'Question content cannot be empty.' }),
});

// 2. MCQ-Specific Metadata (QTI-ready structure)
export const MCQSchema = BaseQuestionSchema.extend({
  type: z.literal('mcq'),
  options: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().min(1, { message: 'Option text is required.' }),
        isCorrect: z.boolean(),
      })
    )
    .min(2, { message: 'MCQ must have at least 2 options.' }),
}).refine((data) => data.options.some((opt) => opt.isCorrect), {
  message: 'At least one option must be marked as correct.',
  path: ['options'],
});

// 3. True/False Specific Metadata
export const TrueFalseSchema = BaseQuestionSchema.extend({
  type: z.literal('true_false'),
  correctAnswer: z.boolean({ message: 'Please select True or False.' }),
});

// 4. Short Answer Specific Metadata
export const ShortAnswerSchema = BaseQuestionSchema.extend({
  type: z.literal('short_answer'),
  acceptableAnswers: z
    .array(z.string())
    .min(1, { message: 'Provide at least one acceptable answer.' }),
  caseSensitive: z.boolean().default(false),
});

// 5. Theory / Essay Specific Metadata
export const TheorySchema = BaseQuestionSchema.extend({
  type: z.literal('theory'),
  modelAnswer: z.string().optional().default(''),
  wordLimit: z.preprocess(
    (val) =>
      val === '' || val === null || val === undefined ? undefined : Number(val),
    z
      .number()
      .int({ message: 'Word limit must be a whole number.' })
      .min(10, { message: 'Word limit must be at least 10 words.' })
      .max(10000, { message: 'Word limit cannot exceed 10,000 words.' })
      .optional()
  ),
  markingPoints: z
    .array(
      z.union([
        z.string(),
        z.object({ value: z.string() }).transform((obj) => obj.value),
      ])
    )
    .optional()
    .default([])
    .transform((points) => points.map((p) => p.trim()).filter(Boolean)),
});

export const QuestionSubmissionSchema = z.discriminatedUnion('type', [
  MCQSchema,
  TrueFalseSchema,
  ShortAnswerSchema,
  TheorySchema,
]);

export const QuestionIdSchema = z
  .string()
  .uuid({ message: 'Invalid question ID.' });

export const QuestionStatusSchema = z.enum(
  ['draft', 'pending', 'approved', 'rejected'],
  { message: 'Invalid status.' }
);

// --- Bulk Import Schemas ---

export const BulkImportRowSchema = z.object({
  'Subject Name': z.coerce
    .string()
    .min(1, { message: 'Subject Name is required.' }),
  'Section Name': z.coerce.string().optional().default(''),
  'Topic Name': z.coerce.string().optional().default(''),
  'Subtopic Name': z.coerce.string().optional().default(''),
  Type: z.enum(['mcq', 'true_false', 'short_answer', 'theory'], {
    message: "Type must be 'mcq', 'true_false', 'short_answer', or 'theory'.",
  }),
  Difficulty: z.coerce.string().default('medium'),
  Content: z.coerce
    .string()
    .min(1, { message: 'Question content cannot be empty.' }),
  'Option A': z.coerce.string().optional(),
  'Option B': z.coerce.string().optional(),
  'Option C': z.coerce.string().optional(),
  'Option D': z.coerce.string().optional(),
  'Correct Answer': z.coerce.string().optional().default(''),
  'Model Answer': z.coerce.string().optional().default(''),
  'Marking Points': z.coerce.string().optional(),
  'Word Limit': z.preprocess(
    (val) =>
      val === '' || val === null || val === undefined ? undefined : Number(val),
    z
      .number({ message: 'Word Limit must be a number.' })
      .int({ message: 'Word Limit must be a whole number.' })
      .min(10, { message: 'Word Limit must be at least 10 words.' })
      .max(10000, { message: 'Word Limit cannot exceed 10,000 words.' })
      .optional()
  ),
  Explanation: z.coerce.string().optional().default(''),
  'Time Limit (s)': z.preprocess(
    (val) =>
      val === '' || val === null || val === undefined ? 60 : Number(val),
    z
      .number({ message: 'Time Limit (s) must be a number.' })
      .int({ message: 'Time Limit (s) must be a whole number.' })
      .min(5, { message: 'Time Limit (s) must be at least 5 seconds.' })
      .max(3600, { message: 'Time Limit (s) cannot exceed 3600 seconds.' })
  ),
  Tags: z.coerce.string().optional(),
});

export const BulkImportPayloadSchema = z.array(BulkImportRowSchema).min(1, {
  message: 'The uploaded file contains no valid data rows.',
});



export type BulkImportRowInput = z.infer<typeof BulkImportRowSchema>;
export type QuestionSubmissionInput = z.infer<typeof QuestionSubmissionSchema>;
export type QuestionSubmissionRawInput = z.input<
  typeof QuestionSubmissionSchema
>;

