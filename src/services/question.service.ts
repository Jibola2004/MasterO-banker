import { QuestionRepository } from '@/repositories/question.repository';
import {
  QuestionSubmissionSchema,
  type QuestionSubmissionInput,
  QuestionIdSchema,
  QuestionStatusSchema,
  BulkImportRowSchema,
} from '@/core/schemas/question.schema';
import * as xlsx from 'xlsx';

export interface QuestionImportPreviewItem {
  rowNumber: number;
  isValid: boolean;
  errors: string[];
  summary: {
    subjectName: string;
    sectionName: string;
    topicName: string;
    subtopicName: string;
    type: string;
    difficulty: string;
    content: string;
    answerPreview: string;
    timeLimitSeconds: number;
    tags: string[];
  };
  payload?: {
    subject_id: string;
    section_id: string | null;
    topic_id: string | null;
    sub_topic_id: string | null;
    author_id: string;
    type: string;
    status: 'draft';
    qti_metadata: Record<string, any>;
  };
}

export interface BulkImportPreviewResult {
  items: QuestionImportPreviewItem[];
  stats: {
    total: number;
    validCount: number;
    invalidCount: number;
  };
}

export class QuestionService {
  private questionRepository: QuestionRepository;

  constructor(questionRepository: QuestionRepository) {
    this.questionRepository = questionRepository;
  }

  /**
   * Validates and creates a new question, defaulting to 'draft' status.
   */
  async createDraftQuestion(input: QuestionSubmissionInput, authorId: string) {
    const validatedData = QuestionSubmissionSchema.safeParse(input);

    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    const { subjectId, topicId, subTopicId, type, ...qtiMetadata } =
      validatedData.data;

    const payload = {
      subject_id: subjectId,
      topic_id: topicId,
      sub_topic_id: subTopicId,
      author_id: authorId,
      type: type,
      status: 'draft',
      qti_metadata: qtiMetadata,
    };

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

    await this.questionRepository.updateQuestionStatus(
      validId.data,
      validStatus.data
    );
  }

  async getQuestionById(id: string) {
    const validId = QuestionIdSchema.safeParse(id);
    if (!validId.success) throw new Error(validId.error.issues[0].message);

    return await this.questionRepository.getQuestionById(validId.data);
  }

  async editQuestion(
    id: string,
    input: QuestionSubmissionInput,
    authorId: string
  ) {
    const validId = QuestionIdSchema.safeParse(id);
    const validatedData = QuestionSubmissionSchema.safeParse(input);

    if (!validId.success) throw new Error(validId.error.issues[0].message);
    if (!validatedData.success)
      throw new Error(validatedData.error.issues[0].message);

    const existingQuestion = await this.questionRepository.getQuestionById(
      validId.data
    );

    const { subjectId, topicId, subTopicId, type, ...qtiMetadata } =
      validatedData.data;

    const payload: any = {
      subject_id: subjectId,
      topic_id: topicId,
      sub_topic_id: subTopicId,
      type: type,
      qti_metadata: qtiMetadata,
    };

    if (existingQuestion.status === 'approved') {
      payload.parent_id = existingQuestion.id;
      payload.author_id = authorId;
      payload.status = 'draft';
      return await this.questionRepository.createQuestion(payload);
    } else {
      payload.status = 'draft';
      return await this.questionRepository.updateQuestion(validId.data, payload);
    }
  }

  /**
   * Step 1: Parses an Excel/CSV buffer and validates every row without saving to DB,
   * returning a row-by-row preview showing valid questions vs rows with errors.
   */
  async previewBulkImport(
    fileBuffer: ArrayBuffer,
    authorId: string,
    curriculumTree: any[],
    allowedSubjectIds?: string[]
  ): Promise<BulkImportPreviewResult> {
    const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawRows = xlsx.utils.sheet_to_json<Record<string, any>>(worksheet, {
      defval: '',
    });

    if (!rawRows || rawRows.length === 0) {
      throw new Error('The uploaded spreadsheet is empty.');
    }

    const norm = (v: unknown) =>
      String(v ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

    const subjectMap = new Map<string, any>(
      (curriculumTree || []).map((s: any) => [norm(s.name), s])
    );

    const items: QuestionImportPreviewItem[] = [];
    let validCount = 0;
    let invalidCount = 0;

    for (let i = 0; i < rawRows.length; i++) {
      const rowNumber = i + 2;
      const raw = rawRows[i];
      const errors: string[] = [];

      const parsed = BulkImportRowSchema.safeParse(raw);
      if (!parsed.success) {
        parsed.error.issues.forEach((issue) => {
          const field = issue.path[0] ? `${String(issue.path[0])}: ` : '';
          errors.push(`${field}${issue.message}`);
        });
      }

      const data = parsed.success
        ? parsed.data
        : {
            'Subject Name': String(raw['Subject Name'] || '').trim(),
            'Section Name': String(raw['Section Name'] || '').trim(),
            'Topic Name': String(raw['Topic Name'] || '').trim(),
            'Subtopic Name': String(raw['Subtopic Name'] || '').trim(),
            Type: String(raw['Type'] || '').trim().toLowerCase(),
            Difficulty: String(raw['Difficulty'] || 'medium').trim().toLowerCase(),
            Content: String(raw['Content'] || '').trim(),
            'Option A': String(raw['Option A'] || '').trim(),
            'Option B': String(raw['Option B'] || '').trim(),
            'Option C': String(raw['Option C'] || '').trim(),
            'Option D': String(raw['Option D'] || '').trim(),
            'Correct Answer': String(raw['Correct Answer'] || '').trim(),
            'Model Answer': String(raw['Model Answer'] || '').trim(),
            'Marking Points': String(raw['Marking Points'] || '').trim(),
            'Word Limit':
              raw['Word Limit'] === '' || raw['Word Limit'] == null
                ? undefined
                : Number(raw['Word Limit']),
            Explanation: String(raw['Explanation'] || '').trim(),
            'Time Limit (s)': Number(raw['Time Limit (s)']) || 60,
            Tags: String(raw['Tags'] || '').trim(),
          };

      // 1. Validate Subject & RBAC permissions
      const matchedSubject = subjectMap.get(norm(data['Subject Name']));
      if (!matchedSubject) {
        errors.push(
          `Subject "${data['Subject Name'] || '(blank)'}" does not exist in the database.`
        );
      } else if (
        allowedSubjectIds &&
        !allowedSubjectIds.includes(matchedSubject.id)
      ) {
        errors.push(`You are not assigned to "${matchedSubject.name}".`);
      }

      // 2. Match optional Section -> Topic -> Subtopic against HOD's curriculum
      let sectionId: string | null = null;
      let topicId: string | null = null;
      let subTopicId: string | null = null;

      if (matchedSubject) {
        const sections: any[] = matchedSubject.sections || [];
        const allTopics: any[] = sections.flatMap((sec: any) => sec.topics || []);

        if (data['Section Name']) {
          const matchedSec = sections.find(
            (sec: any) => norm(sec.name) === norm(data['Section Name'])
          );
          if (!matchedSec) {
            errors.push(
              `Section "${data['Section Name']}" was not found under ${matchedSubject.name}.`
            );
          } else {
            sectionId = matchedSec.id;
          }
        }

        if (data['Topic Name']) {
          const candidateTopics = sectionId
            ? sections.find((s: any) => s.id === sectionId)?.topics || []
            : allTopics;
          const matchedTop = candidateTopics.find(
            (t: any) => norm(t.name) === norm(data['Topic Name'])
          );
          if (!matchedTop) {
            errors.push(
              `Topic "${data['Topic Name']}" was not found under ${matchedSubject.name}.`
            );
          } else {
            topicId = matchedTop.id;
            if (!sectionId && matchedTop.section_id) {
              sectionId = matchedTop.section_id;
            }

            if (data['Subtopic Name']) {
              const matchedSub = (matchedTop.sub_topics || []).find(
                (st: any) => norm(st.name) === norm(data['Subtopic Name'])
              );
              if (!matchedSub) {
                errors.push(
                  `Subtopic "${data['Subtopic Name']}" was not found under Topic "${matchedTop.name}".`
                );
              } else {
                subTopicId = matchedSub.id;
              }
            }
          }
        } else if (data['Subtopic Name']) {
          errors.push('Topic Name is required when Subtopic Name is specified.');
        }
      }

      // 3. Build QTI Metadata using your exact schema fields
      const normalizedDifficulty = ['easy', 'medium', 'hard'].includes(
        norm(data.Difficulty)
      )
        ? (norm(data.Difficulty) as 'easy' | 'medium' | 'hard')
        : 'medium';

      const tags = data.Tags
        ? data.Tags.split(',')
            .map((t) => t.trim().replace(/^#/, ''))
            .filter(Boolean)
        : [];

      const qtiMetadata: Record<string, any> = {
        content: data.Content,
        difficulty: normalizedDifficulty,
        explanation: data.Explanation || '',
        timeLimitSeconds: Number(data['Time Limit (s)']) || 60,
        tags,
      };

      let answerPreview = data['Correct Answer'] || '';
      const qType = norm(data.Type);

      if (qType === 'mcq') {
        const normalizedCorrect = norm(data['Correct Answer']);
        const options = [
          { id: 'A', text: String(data['Option A'] || '').trim() },
          { id: 'B', text: String(data['Option B'] || '').trim() },
          { id: 'C', text: String(data['Option C'] || '').trim() },
          { id: 'D', text: String(data['Option D'] || '').trim() },
        ]
          .filter((o) => o.text !== '')
          .map((o) => ({
            ...o,
            isCorrect:
              normalizedCorrect !== '' && norm(o.text) === normalizedCorrect,
          }));

        if (options.length < 2) {
          errors.push('MCQ questions must have at least 2 options (Option A & B).');
        }
        if (!normalizedCorrect) {
          errors.push('Correct Answer is required for MCQ questions.');
        } else if (!options.some((o) => o.isCorrect)) {
          errors.push(
            `Correct Answer "${data['Correct Answer']}" does not match any of the provided options.`
          );
        }

        qtiMetadata.options = options;
        const correctOpt = options.find((o) => o.isCorrect);
        answerPreview = correctOpt
          ? `${correctOpt.id}: ${correctOpt.text}`
          : data['Correct Answer'];
      } else if (qType === 'true_false') {
        const tf = norm(data['Correct Answer']);
        if (tf !== 'true' && tf !== 'false') {
          errors.push('For true_false, Correct Answer must be "true" or "false".');
        }
        qtiMetadata.correctAnswer = tf === 'true';
        answerPreview =
          tf === 'true' ? 'True' : tf === 'false' ? 'False' : data['Correct Answer'];
      } else if (qType === 'short_answer') {
        const answers = String(data['Correct Answer'] || '')
          .split(';')
          .map((a) => a.trim())
          .filter(Boolean);
        if (answers.length === 0) {
          errors.push('Provide at least one Correct Answer for short_answer.');
        }
        qtiMetadata.acceptableAnswers = answers;
        qtiMetadata.caseSensitive = false;
        answerPreview = answers.join(' | ');
      } else if (qType === 'theory') {
        const modelAnswer = String(
          data['Model Answer'] || data.Explanation || ''
        ).trim();
        const points = String(
          data['Marking Points'] || data['Correct Answer'] || ''
        )
          .split(/[;|]/)
          .map((p) => p.trim())
          .filter(Boolean);

        if (!modelAnswer && points.length === 0) {
          errors.push(
            'For theory, provide a Model Answer (or Explanation) or Marking Points.'
          );
        }

        qtiMetadata.modelAnswer = modelAnswer;
        qtiMetadata.markingPoints = points;
        if (
          data['Word Limit'] !== undefined &&
          !Number.isNaN(Number(data['Word Limit']))
        ) {
          qtiMetadata.wordLimit = Number(data['Word Limit']);
        }
        if (!qtiMetadata.explanation && modelAnswer) {
          qtiMetadata.explanation = modelAnswer;
        }

        answerPreview =
          points.length > 0
            ? `${points.length} marking point(s)${
                qtiMetadata.wordLimit ? ` • max ${qtiMetadata.wordLimit}w` : ''
              }`
            : `Model Answer provided${
                qtiMetadata.wordLimit ? ` • max ${qtiMetadata.wordLimit}w` : ''
              }`;
      }

      const isValid = errors.length === 0 && Boolean(matchedSubject);
      if (isValid) validCount++;
      else invalidCount++;

      items.push({
        rowNumber,
        isValid,
        errors,
        summary: {
          subjectName: matchedSubject?.name || data['Subject Name'] || '—',
          sectionName: data['Section Name'] || '',
          topicName: data['Topic Name'] || '',
          subtopicName: data['Subtopic Name'] || '',
          type: qType || 'unknown',
          difficulty: normalizedDifficulty,
          content: data.Content || '(empty)',
          answerPreview,
          timeLimitSeconds: Number(data['Time Limit (s)']) || 60,
          tags,
        },
        payload: isValid
          ? {
              subject_id: matchedSubject.id,
              section_id: sectionId,
              topic_id: topicId,
              sub_topic_id: subTopicId,
              author_id: authorId,
              type: qType,
              status: 'draft',
              qti_metadata: qtiMetadata,
            }
          : undefined,
      });
    }

    return {
      items,
      stats: {
        total: items.length,
        validCount,
        invalidCount,
      },
    };
  }

  /**
   * Step 2: Saves only the validated payloads from the preview step in chunked batches.
   */
  async commitBulkImport(
    payloads: NonNullable<QuestionImportPreviewItem['payload']>[],
    allowedSubjectIds?: string[]
  ) {
    if (!payloads || payloads.length === 0) {
      throw new Error('No valid questions selected to save.');
    }

    if (allowedSubjectIds) {
      const unauthorized = payloads.find(
        (p) => !allowedSubjectIds.includes(p.subject_id)
      );
      if (unauthorized) {
        throw new Error(
          'One or more questions belong to a subject not assigned to you.'
        );
      }
    }

    return await this.questionRepository.createQuestionsBatch(payloads);
  }

  async generateExportFile(): Promise<Buffer> {
    const questions = await this.questionRepository.exportQuestions();

    const exportData = (questions || []).map((q: any) => {
      const meta =
        typeof q.qti_metadata === 'string'
          ? JSON.parse(q.qti_metadata)
          : q.qti_metadata || {};
      const subjectObj = Array.isArray(q.subjects) ? q.subjects[0] : q.subjects;
      const sectionObj = Array.isArray(q.sections) ? q.sections[0] : q.sections;
      const topicObj = Array.isArray(q.topics) ? q.topics[0] : q.topics;
      const subTopicObj = Array.isArray(q.sub_topics)
        ? q.sub_topics[0]
        : q.sub_topics;
      const userObj = Array.isArray(q.users) ? q.users[0] : q.users;
      const options = Array.isArray(meta.options) ? meta.options : [];

      const correctAnswer =
        q.type === 'mcq'
          ? options.find((o: any) => o.isCorrect)?.text || ''
          : q.type === 'true_false'
            ? String(meta.correctAnswer ?? '')
            : q.type === 'short_answer' && Array.isArray(meta.acceptableAnswers)
              ? meta.acceptableAnswers.join('; ')
              : '';

      return {
        ID: q.id,
        'Subject Name': subjectObj?.name || 'Unknown',
        'Section Name': sectionObj?.name || '',
        'Topic Name': topicObj?.name || '',
        'Subtopic Name': subTopicObj?.name || '',
        Type: q.type,
        Difficulty: meta.difficulty || q.difficulty || 'medium',
        Status: q.status,
        Content: meta.content || '',
        'Option A': options[0]?.text || '',
        'Option B': options[1]?.text || '',
        'Option C': options[2]?.text || '',
        'Option D': options[3]?.text || '',
        'Correct Answer': correctAnswer,
        'Model Answer':
          q.type === 'theory' ? meta.modelAnswer || meta.explanation || '' : '',
        'Marking Points':
          q.type === 'theory' && Array.isArray(meta.markingPoints)
            ? meta.markingPoints.join('; ')
            : '',
        'Word Limit': q.type === 'theory' ? (meta.wordLimit ?? '') : '',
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

  async reviewQuestion(
    id: string,
    decision: 'approved' | 'rejected',
    actor: { id: string; role: string | null; assignedSubjectIds: string[] },
    notes?: string
  ) {
    const validId = QuestionIdSchema.safeParse(id);
    if (!validId.success) throw new Error(validId.error.issues[0].message);

    if (
      actor.role !== 'Superuser' &&
      actor.role !== 'Admin' &&
      actor.role !== 'HOD'
    ) {
      throw new Error(
        'Only HODs, Admins, or Superusers can approve or reject questions.'
      );
    }

    const question = await this.questionRepository.getQuestionById(validId.data);

    if (
      actor.role === 'HOD' &&
      !actor.assignedSubjectIds.includes(question.subject_id)
    ) {
      throw new Error(
        'You can only review questions within your assigned department subjects.'
      );
    }

    await this.questionRepository.updateQuestionStatus(validId.data, decision);
    await this.questionRepository.logAuditEvent({
      question_id: validId.data,
      actor_id: actor.id,
      action: decision,
      notes: notes || `Question marked as ${decision} by ${actor.role}.`,
    });
  }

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
      notes:
        notes ||
        (isFlagged ? 'Flagged for quality review.' : 'Flag cleared.'),
    });
  }
}