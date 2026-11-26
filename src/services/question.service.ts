import { QuestionRepository } from '@/repositories/question.repository';
import { QuestionSubmissionSchema, type QuestionSubmissionInput } from '@/core/schemas/question.schema';
import { QuestionIdSchema, QuestionStatusSchema } from '@/core/schemas/question.schema';
import * as xlsx from 'xlsx';
import { BulkImportPayloadSchema } from '@/core/schemas/question.schema';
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


  
  async getDashboardQuestions(allowedSubjectIds?: string[]) {
    return await this.questionRepository.getQuestionsForTable(allowedSubjectIds);
  }

  async deleteQuestion(id: string) {
    const validId = QuestionIdSchema.safeParse(id);
    if (!validId.success) throw new Error(validId.error.issues[0].message);
    
    await this.questionRepository.deleteQuestion(validId.data);
  }

  /**
   * Validates and updates a question's status.
   */
  async updateStatus(id: string, status: string) {
    const validId = QuestionIdSchema.safeParse(id);
    const validStatus = QuestionStatusSchema.safeParse(status);
    
    if (!validId.success) throw new Error(validId.error.issues[0].message);
    if (!validStatus.success) throw new Error(validStatus.error.issues[0].message);

    await this.questionRepository.updateQuestionStatus(validId.data, validStatus.data);
  }

  async getQuestionById(id: string) {
    const validId = QuestionIdSchema.safeParse(id);
    if (!validId.success) throw new Error(validId.error.issues[0].message);

    return await this.questionRepository.getQuestionById(validId.data);
  }

  async editQuestion(id: string, input: QuestionSubmissionInput, authorId: string) {
    const validId = QuestionIdSchema.safeParse(id);
    const validatedData = QuestionSubmissionSchema.safeParse(input);

    if (!validId.success) throw new Error(validId.error.issues[0].message);
    if (!validatedData.success) throw new Error(validatedData.error.issues[0].message);

    // 1. Fetch the existing question to check its status
    const existingQuestion = await this.questionRepository.getQuestionById(validId.data);

    const { subjectId, topicId, subTopicId, type, ...qtiMetadata } = validatedData.data;

    // 2. Base payload
    const payload: any = {
      subject_id: subjectId,
      topic_id: topicId,
      sub_topic_id: subTopicId,
      type: type,
      qti_metadata: qtiMetadata,
    };

    // 3. Enforce Versioning Workflow Rules
    if (existingQuestion.status === 'approved') {
      // Spawn a new draft version pointing back to the original
      payload.parent_id = existingQuestion.id;
      payload.author_id = authorId;
      payload.status = 'draft';
      return await this.questionRepository.createQuestion(payload);
    } else {
      // Update in place (resets pending statuses back to draft upon edit)
      payload.status = 'draft';
      return await this.questionRepository.updateQuestion(validId.data, payload);
    }
  }


  
 async processBulkImport(
    fileBuffer: ArrayBuffer,
    authorId: string,
    availableSubjects: { id: string; name: string }[]
  ) {
    const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawData = xlsx.utils.sheet_to_json(worksheet);

    const validatedData = BulkImportPayloadSchema.safeParse(rawData);
    if (!validatedData.success) {
      const firstError = validatedData.error.issues[0];
      const rowIndex = Number(firstError.path[0] ?? 0);
      const field = String(firstError.path[1] ?? '');
      throw new Error(`Row ${rowIndex + 2}: ${field} - ${firstError.message}`);
    }

    const payloads = [];
    const normalize = (str: any) => String(str || '').trim().toLowerCase();

    for (const [index, row] of validatedData.data.entries()) {
      const subjectName = row['Subject Name'].trim();
      const subject = availableSubjects.find(
        (s) => s.name.toLowerCase() === subjectName.toLowerCase()
      );

      if (!subject) {
        throw new Error(
          `Row ${index + 2}: Subject '${subjectName}' not found in the database. Please ensure exact spelling.`
        );
      }

      const type = row['Type'];
      const normalizedCorrect = normalize(row['Correct Answer']);

      if (type !== 'theory' && !normalizedCorrect) {
        throw new Error(
          `Row ${index + 2}: 'Correct Answer' is required for ${type} questions.`
        );
      }

      let options: { id: string; text: string; isCorrect: boolean }[] = [];
      if (type === 'mcq') {
        options = [
          {
            id: 'A',
            text: row['Option A'] || '',
            isCorrect: normalizedCorrect === normalize(row['Option A']),
          },
          {
            id: 'B',
            text: row['Option B'] || '',
            isCorrect: normalizedCorrect === normalize(row['Option B']),
          },
          {
            id: 'C',
            text: row['Option C'] || '',
            isCorrect: normalizedCorrect === normalize(row['Option C']),
          },
          {
            id: 'D',
            text: row['Option D'] || '',
            isCorrect: normalizedCorrect === normalize(row['Option D']),
          },
        ].filter((o) => o.text !== '');

        if (!options.some((o) => o.isCorrect)) {
          throw new Error(
            `Row ${index + 2}: 'Correct Answer' must exactly match the text of one of the provided options.`
          );
        }
      }

      const qtiMetadata: any = {
        difficulty: ['easy', 'medium', 'hard'].includes(
          row['Difficulty'].toLowerCase()
        )
          ? row['Difficulty'].toLowerCase()
          : 'medium',
        content: row['Content'],
        explanation: row['Explanation'] || '',
        timeLimitSeconds: row['Time Limit (s)'] ?? 60,
        tags: row['Tags']
          ? row['Tags']
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
        options: type === 'mcq' ? options : undefined,
        correctAnswer:
          type === 'true_false' ? normalizedCorrect === 'true' : undefined,
        acceptableAnswers:
          type === 'short_answer' ? [row['Correct Answer'].trim()] : undefined,
        modelAnswer:
          type === 'theory' ? row['Model Answer']?.trim() || '' : undefined,
        markingPoints:
          type === 'theory'
            ? row['Marking Points']
              ? row['Marking Points']
                  .split(/[;|]/)
                  .map((p) => p.trim())
                  .filter(Boolean)
              : []
            : undefined,
        wordLimit: type === 'theory' ? row['Word Limit'] : undefined,
      };

      payloads.push({
        subject_id: subject.id,
        author_id: authorId,
        type,
        status: 'draft',
        qti_metadata: qtiMetadata,
      });
    }

    return await this.questionRepository.createQuestionsBatch(payloads);
  }

  /**
   * Fetches questions and generates an Excel file buffer for bulk export.
   */
  async generateExportFile(): Promise<Buffer> {
    const questions = await this.questionRepository.exportQuestions();

    const exportData = (questions || []).map((q: any) => {
      const meta =
        typeof q.qti_metadata === 'string'
          ? JSON.parse(q.qti_metadata)
          : q.qti_metadata || {};
      const subjectObj = Array.isArray(q.subjects) ? q.subjects[0] : q.subjects;
      const userObj = Array.isArray(q.users) ? q.users[0] : q.users;
      const options = Array.isArray(meta.options) ? meta.options : [];

      const correctAnswer =
        q.type === 'mcq'
          ? options.find((o: any) => o.isCorrect)?.text || ''
          : q.type === 'true_false'
            ? String(meta.correctAnswer ?? '')
            : q.type === 'short_answer' && Array.isArray(meta.acceptableAnswers)
              ? meta.acceptableAnswers.join(', ')
              : '';

      return {
        ID: q.id,
        'Subject Name': subjectObj?.name || 'Unknown',
        Type: q.type,
        Difficulty: meta.difficulty || q.difficulty || 'medium',
        Status: q.status,
        Content: meta.content || '',
        'Option A': options[0]?.text || '',
        'Option B': options[1]?.text || '',
        'Option C': options[2]?.text || '',
        'Option D': options[3]?.text || '',
        'Correct Answer': correctAnswer,
        'Model Answer': q.type === 'theory' ? meta.modelAnswer || '' : '',
        'Marking Points':
          q.type === 'theory' && Array.isArray(meta.markingPoints)
            ? meta.markingPoints.join('; ')
            : '',
        'Word Limit': q.type === 'theory' ? meta.wordLimit ?? '' : '',
        Explanation: meta.explanation || '',
        'Time Limit (s)': meta.timeLimitSeconds ?? 60,
        Tags: Array.isArray(meta.tags) ? meta.tags.join(', ') : '',
        Author: userObj?.full_name || 'Unknown',
        'Created At': q.created_at,
      };
    });

    const worksheet = xlsx.utils.json_to_sheet(exportData);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Questions');

    return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }




  /**
   * Allows HODs (for their assigned subjects), Admins, and Superusers to Approve or Reject a question,
   * and writes an audit log entry.
   */
  async reviewQuestion(
    id: string,
    decision: 'approved' | 'rejected',
    actor: { id: string; role: string | null; assignedSubjectIds: string[] },
    notes?: string
  ) {
    const validId = QuestionIdSchema.safeParse(id);
    if (!validId.success) throw new Error(validId.error.issues[0].message);

    if (actor.role !== 'Superuser' && actor.role !== 'Admin' && actor.role !== 'HOD') {
      throw new Error('Only HODs, Admins, or Superusers can approve or reject questions.');
    }

    const question = await this.questionRepository.getQuestionById(validId.data);

    if (
      actor.role === 'HOD' &&
      !actor.assignedSubjectIds.includes(question.subject_id)
    ) {
      throw new Error('You can only review questions within your assigned department subjects.');
    }

    await this.questionRepository.updateQuestionStatus(validId.data, decision);
    await this.questionRepository.logAuditEvent({
      question_id: validId.data,
      actor_id: actor.id,
      action: decision,
      notes: notes || `Question marked as ${decision} by ${actor.role}.`,
    });
  }

  /**
   * Flags or unflags a question for peer review and logs the action.
   */
  async toggleFlag(
    id: string,
    isFlagged: boolean,
    actorId: string,
    notes?: string
  ) {
    const validId = QuestionIdSchema.safeParse(id);
    if (!validId.success) throw new Error(validId.error.issues[0].message);

    await this.questionRepository.toggleQuestionFlag(validId.data, isFlagged);
    await this.questionRepository.logAuditEvent({
      question_id: validId.data,
      actor_id: actorId,
      action: isFlagged ? 'flagged' : 'unflagged',
      notes: notes || (isFlagged ? 'Flagged for quality review.' : 'Flag cleared.'),
    });
  }
  
}


