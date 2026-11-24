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


  async processBulkImport(fileBuffer: ArrayBuffer, authorId: string, availableSubjects: { id: string; name: string }[]) {
    // 1. Read the file
    const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawData = xlsx.utils.sheet_to_json(worksheet);

    // 2. Validate the entire payload using Zod (Schema from Step 2)
    const validatedData = BulkImportPayloadSchema.safeParse(rawData);
    if (!validatedData.success) {
      const firstError = validatedData.error.issues[0];
      const rowIndex = String(firstError.path[0]); 
      const field = String(firstError.path[1]);
      // Offset by 2 to account for 0-index array and the Excel header row
     throw new Error(`Row ${Number(rowIndex) + 2}: ${field} - ${firstError.message}`);
    }

    const payloads = [];

    // 3. Map subjects and format QTI metadata
    for (const [index, row] of validatedData.data.entries()) {
      const subjectName = row['Subject Name'].trim();
      const subject = availableSubjects.find(s => s.name.toLowerCase() === subjectName.toLowerCase());

      if (!subject) {
        throw new Error(`Row ${index + 2}: Subject '${subjectName}' not found in the database. Please ensure exact spelling.`);
      }

      const type = row['Type'];
      const content = row['Content'];
      const difficulty = row['Difficulty'];
      const tags = row['Tags'] ? row['Tags'].split(',').map(t => t.trim()) : [];
      
      // Robust string normalization to prevent MCQ matching failures
      const normalize = (str: any) => String(str || '').trim().toLowerCase();
      const normalizedCorrect = normalize(row['Correct Answer']);

      // Explicitly typed array to resolve the TS 'any[]' error
      let options: { id: string; text: string; isCorrect: boolean }[] = [];
      
      if (type === 'mcq') {
        options = [
          { id: 'A', text: row['Option A'] || '', isCorrect: normalizedCorrect === normalize(row['Option A']) },
          { id: 'B', text: row['Option B'] || '', isCorrect: normalizedCorrect === normalize(row['Option B']) },
          { id: 'C', text: row['Option C'] || '', isCorrect: normalizedCorrect === normalize(row['Option C']) },
          { id: 'D', text: row['Option D'] || '', isCorrect: normalizedCorrect === normalize(row['Option D']) },
        ].filter(o => o.text !== '');

        if (!options.some(o => o.isCorrect)) {
          throw new Error(`Row ${index + 2}: 'Correct Answer' must exactly match the text of one of the provided options.`);
        }
      }

      const qtiMetadata = {
        content,
        options: type === 'mcq' ? options : undefined,
        correctAnswer: type === 'true_false' ? (normalizedCorrect === 'true') : undefined,
        acceptableAnswers: type === 'short_answer' ? [row['Correct Answer'].trim()] : undefined,
        difficulty,
        tags
      };

      payloads.push({
        subject_id: subject.id,
        author_id: authorId,
        type,
        status: 'draft',
        qti_metadata: qtiMetadata
      });
    }

    // 4. Send to chunked repository method
    return await this.questionRepository.createQuestionsBatch(payloads);
  }

  /**
   * Fetches questions and generates an Excel file buffer for bulk export.
   */
  async generateExportFile(): Promise<Buffer> {
    const questions = await this.questionRepository.exportQuestions();

    // Flatten nested DB relations and JSONB data for Excel
    const exportData = questions.map((q: any) => {
      const meta = typeof q.qti_metadata === 'string' ? JSON.parse(q.qti_metadata) : (q.qti_metadata || {});
      return {
        'ID': q.id,
        'Subject Name': q.subjects?.name || 'Unknown',
        'Type': q.type,
        'Difficulty': q.difficulty,
        'Status': q.status,
        'Content': meta.content || '',
        'Correct Answer': q.type === 'mcq' ? meta.options?.find((o: any) => o.isCorrect)?.text 
                        : q.type === 'true_false' ? meta.correctAnswer 
                        : meta.acceptableAnswers?.join(', '),
        'Tags': meta.tags?.join(', ') || '',
        'Author': q.users?.full_name || 'Unknown',
        'Created At': new Date(q.created_at).toLocaleDateString('en-US'),
      };
    });

    const worksheet = xlsx.utils.json_to_sheet(exportData);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Questions');
    
    return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  
}


