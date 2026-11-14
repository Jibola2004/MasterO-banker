import { QuestionRepository } from '@/repositories/question.repository';
import { QuestionSubmissionSchema, type QuestionSubmissionInput } from '@/core/schemas/question.schema';

export class QuestionService {
  private questionRepository: QuestionRepository;

  constructor(questionRepository: QuestionRepository) {
    this.questionRepository = questionRepository;
  }

  /**
   * Validates and creates a new question, defaulting to 'draft' status.
   */
  async createDraftQuestion(input: QuestionSubmissionInput, authorId: string) {
    // 1. Validate incoming data against the Zod schema
    const validatedData = QuestionSubmissionSchema.safeParse(input);
    
    if (!validatedData.success) {
      // Using the exact error path we established in Phase 2
      throw new Error(validatedData.error.issues[0].message);
    }

    const { subjectId, topicId, subTopicId, type, ...qtiMetadata } = validatedData.data;

    // 2. Construct the database payload
    const payload = {
      subject_id: subjectId,
      topic_id: topicId,
      sub_topic_id: subTopicId,
      author_id: authorId,
      type: type,
      status: 'draft', // Enforce draft status on initial creation
      qti_metadata: qtiMetadata, // The QTI-ready JSONB blob
    };

    // 3. Execute repository mutation
    return await this.questionRepository.createQuestion(payload);
  }

  /**
   * Pre-validates a file size before passing to the repository for upload.
   */
  async uploadQuestionMedia(file: File): Promise<string> {
    const ONE_MB = 1048576;
    
    if (file.size > ONE_MB) {
      throw new Error('Image size must be less than 1MB.');
    }

    if (!file.type.startsWith('image/')) {
      throw new Error('Only image files are allowed.');
    }

    // Generate a unique, safe filename using crypto
    const fileExtension = file.name.split('.').pop();
    const uniqueFileName = `${crypto.randomUUID()}.${fileExtension}`;

    return await this.questionRepository.uploadInlineImage(file, uniqueFileName);
  }


  async getDashboardQuestions() {
    return await this.questionRepository.getQuestionsForTable();
  }
}