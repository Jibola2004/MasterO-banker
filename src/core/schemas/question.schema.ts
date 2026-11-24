import { z } from 'zod';



// 1. Base schema for shared taxonomic and metadata properties
const BaseQuestionSchema = z.object({
  subjectId: z.string().uuid({ message: 'A valid subject is required.' }),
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

  // The TipTap rich text HTML (including image URLs and LaTeX)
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
  correctAnswer: z.boolean({ message: "Please select True or False." })
});

// 4. Short Answer Specific Metadata
export const ShortAnswerSchema = BaseQuestionSchema.extend({
  type: z.literal('short_answer'),
  acceptableAnswers: z.array(z.string()).min(1, { message: "Provide at least one acceptable answer." }),
  caseSensitive: z.boolean().default(false)
});

// 5. Discriminated Union for the Service Layer
export const QuestionSubmissionSchema = z.discriminatedUnion('type', [
  MCQSchema,
  TrueFalseSchema,
  ShortAnswerSchema
]);


export const QuestionIdSchema = z.string().uuid({ message: "Invalid question ID." });

export const QuestionStatusSchema = z.enum(
  ['draft', 'pending', 'approved', 'rejected'],
  { message: 'Invalid status.' }
)


// --- Bulk Import Schemas ---

export const BulkImportRowSchema = z.object({
  'Subject Name': z.coerce.string().min(1, { message: 'Subject Name is required.' }),
  'Type': z.enum(['mcq', 'true_false', 'short_answer'], {
    message: "Type must be 'mcq', 'true_false', or 'short_answer'.",
  }),
  'Difficulty': z.coerce.string().default('medium'),
  'Content': z.coerce.string().min(1, { message: 'Question content cannot be empty.' }),
  'Option A': z.coerce.string().optional(),
  'Option B': z.coerce.string().optional(),
  'Option C': z.coerce.string().optional(),
  'Option D': z.coerce.string().optional(),
  'Correct Answer': z.coerce.string().min(1, { message: 'Correct Answer is required.' }),
  'Explanation': z.coerce.string().optional().default(''),
  'Time Limit (s)': z.coerce.number().int().min(5).max(3600).optional().default(60),
  'Tags': z.coerce.string().optional(),
});

export const BulkImportPayloadSchema = z.array(BulkImportRowSchema).min(1, { 
  message: "The uploaded file contains no valid data rows." 
});

export type BulkImportRowInput = z.infer<typeof BulkImportRowSchema>;

export type QuestionSubmissionInput = z.infer<typeof QuestionSubmissionSchema>;


export type QuestionSubmissionRawInput = z.input<typeof QuestionSubmissionSchema>;