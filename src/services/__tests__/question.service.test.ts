import { QuestionService } from '../question.service';
import { QuestionSubmissionInput } from '@/core/schemas/question.schema';
import * as xlsx from 'xlsx';

describe('QuestionService Unit Tests', () => {
  let service: QuestionService;
  let mockRepository: any;

  beforeEach(() => {
    mockRepository = {
      createQuestion: jest.fn(),
      uploadInlineImage: jest.fn(),
      deleteQuestion: jest.fn(),
      updateQuestionStatus: jest.fn(),
      getQuestionById: jest.fn(),
      updateQuestion: jest.fn(),
      createQuestionsBatch: jest.fn(),
      exportQuestions: jest.fn(),
      getQuestionsForTable: jest.fn(),
    };

    service = new QuestionService(mockRepository);
  });

  it('successfully validates and routes a valid MCQ question to the repository as a draft', async () => {
    const mockInput: QuestionSubmissionInput = {
      type: 'mcq',
      subjectId: '123e4567-e89b-12d3-a456-426614174000',
      difficulty: 'medium',
      tags: ['science'],
      timeLimitSeconds: 60,
      explanation: '',
      content: '<p>What is the speed of light?</p>',
      options: [
        { id: 'A', text: '299,792 km/s', isCorrect: true },
        { id: 'B', text: '150,000 km/s', isCorrect: false },
      ],
    };

    mockRepository.createQuestion.mockResolvedValue({ id: 'new-question-id' });

    const result = await service.createDraftQuestion(mockInput, 'author-123');

    expect(mockRepository.createQuestion).toHaveBeenCalledTimes(1);
    expect(mockRepository.createQuestion).toHaveBeenCalledWith({
      subject_id: mockInput.subjectId,
      topic_id: undefined,
      sub_topic_id: undefined,
      author_id: 'author-123',
      type: 'mcq',
      status: 'draft',
      qti_metadata: expect.any(Object),
    });
    expect(result).toEqual({ id: 'new-question-id' });
  });

  it('throws a validation error if an MCQ question has no correct options', async () => {
    const invalidInput: any = {
      type: 'mcq',
      subjectId: '123e4567-e89b-12d3-a456-426614174000',
      difficulty: 'medium',
      tags: [],
      timeLimitSeconds: 60,
      explanation: '',
      content: '<p>Invalid question</p>',
      options: [
        { id: 'A', text: 'Option A', isCorrect: false },
        { id: 'B', text: 'Option B', isCorrect: false },
      ],
    };

    await expect(service.createDraftQuestion(invalidInput, 'author-123')).rejects.toThrow(
      'At least one option must be marked as correct.'
    );

    expect(mockRepository.createQuestion).not.toHaveBeenCalled();
  });

  it('throws an error if an uploaded image exceeds 1MB', async () => {
    const largeFile = { size: 2097152, type: 'image/jpeg', name: 'big.jpg' } as File;

    await expect(service.uploadQuestionMedia(largeFile)).rejects.toThrow(
      'Image size must be less than 1MB.'
    );

    expect(mockRepository.uploadInlineImage).not.toHaveBeenCalled();
  });

  describe('deleteQuestion', () => {
    it('successfully validates a valid UUID and calls the repository', async () => {
      const validId = '123e4567-e89b-12d3-a456-426614174000';

      await service.deleteQuestion(validId);

      expect(mockRepository.deleteQuestion).toHaveBeenCalledTimes(1);
      expect(mockRepository.deleteQuestion).toHaveBeenCalledWith(validId);
    });

    it('throws a validation error for an invalid UUID and protects the repository', async () => {
      await expect(service.deleteQuestion('invalid-id')).rejects.toThrow(
        'Invalid question ID.'
      );

      expect(mockRepository.deleteQuestion).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('successfully validates and routes a valid status update', async () => {
      const validId = '123e4567-e89b-12d3-a456-426614174000';
      const validStatus = 'approved';

      await service.updateStatus(validId, validStatus);

      expect(mockRepository.updateQuestionStatus).toHaveBeenCalledTimes(1);
      expect(mockRepository.updateQuestionStatus).toHaveBeenCalledWith(validId, validStatus);
    });

    it('throws a validation error for an invalid status string', async () => {
      const validId = '123e4567-e89b-12d3-a456-426614174000';

      await expect(service.updateStatus(validId, 'published')).rejects.toThrow(
        'Invalid status.'
      );

      expect(mockRepository.updateQuestionStatus).not.toHaveBeenCalled();
    });

    it('throws a validation error for an invalid UUID during status update', async () => {
      await expect(service.updateStatus('bad-id', 'pending')).rejects.toThrow(
        'Invalid question ID.'
      );

      expect(mockRepository.updateQuestionStatus).not.toHaveBeenCalled();
    });
  });

  describe('getQuestionById', () => {
    it('successfully validates a valid UUID and retrieves the question', async () => {
      const validId = '123e4567-e89b-12d3-a456-426614174000';
      const mockQuestion = {
        id: validId,
        type: 'mcq',
        qti_metadata: { content: '<p>Test content</p>', options: [] },
      };
      mockRepository.getQuestionById.mockResolvedValue(mockQuestion);

      const result = await service.getQuestionById(validId);

      expect(mockRepository.getQuestionById).toHaveBeenCalledTimes(1);
      expect(mockRepository.getQuestionById).toHaveBeenCalledWith(validId);
      expect(result).toEqual(mockQuestion);
    });

    it('throws a validation error for an invalid UUID and protects the repository', async () => {
      await expect(service.getQuestionById('invalid-id')).rejects.toThrow(
        'Invalid question ID.'
      );

      expect(mockRepository.getQuestionById).not.toHaveBeenCalled();
    });
  });

  describe('editQuestion', () => {
    const validId = '123e4567-e89b-12d3-a456-426614174000';
    const authorId = 'author-123';

    const mockInput: QuestionSubmissionInput = {
      type: 'mcq',
      subjectId: '123e4567-e89b-12d3-a456-426614174000',
      difficulty: 'medium',
      tags: [],
      timeLimitSeconds: 60,
      explanation: '',
      content: '<p>Updated content</p>',
      options: [
        { id: 'A', text: 'Option A', isCorrect: true },
        { id: 'B', text: 'Option B', isCorrect: false },
      ],
    };

    it('updates a draft or pending question in place and forces status to draft', async () => {
      mockRepository.getQuestionById.mockResolvedValue({ id: validId, status: 'draft' });

      await service.editQuestion(validId, mockInput, authorId);

      expect(mockRepository.updateQuestion).toHaveBeenCalledTimes(1);
      expect(mockRepository.updateQuestion).toHaveBeenCalledWith(
        validId,
        expect.objectContaining({
          subject_id: mockInput.subjectId,
          status: 'draft',
        })
      );
      expect(mockRepository.createQuestion).not.toHaveBeenCalled();
    });

    it('spawns a new draft version when editing an approved question', async () => {
      mockRepository.getQuestionById.mockResolvedValue({ id: validId, status: 'approved' });

      await service.editQuestion(validId, mockInput, authorId);

      expect(mockRepository.createQuestion).toHaveBeenCalledTimes(1);
      expect(mockRepository.createQuestion).toHaveBeenCalledWith(
        expect.objectContaining({
          parent_id: validId,
          author_id: authorId,
          status: 'draft',
        })
      );
      expect(mockRepository.updateQuestion).not.toHaveBeenCalled();
    });

    it('throws a validation error for invalid input and protects the repository', async () => {
      const invalidInput: any = {
        ...mockInput,
        options: [
          { id: 'A', text: 'Option A', isCorrect: false },
          { id: 'B', text: 'Option B', isCorrect: false },
        ],
      };

      await expect(service.editQuestion(validId, invalidInput, authorId)).rejects.toThrow(
        'At least one option must be marked as correct.'
      );

      expect(mockRepository.getQuestionById).not.toHaveBeenCalled();
      expect(mockRepository.updateQuestion).not.toHaveBeenCalled();
      expect(mockRepository.createQuestion).not.toHaveBeenCalled();
    });
  });

  describe('Bulk Operations (Import/Export)', () => {
    const authorId = 'author-123';
    const mockCurriculumTree = [
      {
        id: 'sub-math-123',
        name: 'Mathematics',
        sections: [
          {
            id: 'sec-alg-1',
            name: 'Section II: Algebra',
            topics: [
              {
                id: 'top-eq-1',
                name: 'Linear Equations',
                sub_topics: [
                  { id: 'subtop-1', name: 'One-variable equations' },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'sub-sci-456',
        name: 'Science',
        sections: [],
      },
    ];

    const createDummyExcelBuffer = (data: any[]) => {
      const worksheet = xlsx.utils.json_to_sheet(data);
      const workbook = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
      return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    };

    describe('previewBulkImport', () => {
      it('parses, validates, and flags valid vs invalid rows without writing to DB', async () => {
        const rawExcelData = [
          {
            'Subject Name': 'Mathematics',
            'Section Name': 'Section II: Algebra',
            'Topic Name': 'Linear Equations',
            'Subtopic Name': 'One-variable equations',
            Type: 'mcq',
            Difficulty: 'hard',
            Content: 'What is 2 + 2?',
            'Option A': '3',
            'Option B': '4',
            'Option C': '5',
            'Option D': '6',
            'Correct Answer': '4',
            Explanation: '2 + 2 equals 4.',
            'Time Limit (s)': 45,
            Tags: 'addition, basic',
          },
          {
            'Subject Name': 'Science',
            Type: 'true_false',
            Content: 'The Earth is flat.',
            'Correct Answer': 'false',
          },
          {
            'Subject Name': 'History',
            Type: 'short_answer',
            Content: 'Who won the war?',
            'Correct Answer': 'Allies',
          },
        ];

        const buffer = createDummyExcelBuffer(rawExcelData);

        const result = await service.previewBulkImport(
          buffer,
          authorId,
          mockCurriculumTree
        );

        expect(result.stats.total).toBe(3);
        expect(result.stats.validCount).toBe(2);
        expect(result.stats.invalidCount).toBe(1);

        // Row 2: Valid MCQ with curriculum mapping
        expect(result.items[0].isValid).toBe(true);
        expect(result.items[0].payload?.subject_id).toBe('sub-math-123');
        expect(result.items[0].payload?.section_id).toBe('sec-alg-1');
        expect(result.items[0].payload?.topic_id).toBe('top-eq-1');
        expect(result.items[0].payload?.sub_topic_id).toBe('subtop-1');
        expect(result.items[0].payload?.qti_metadata.options).toHaveLength(4);
        expect(result.items[0].payload?.qti_metadata.options[1].isCorrect).toBe(true);
        expect(result.items[0].payload?.qti_metadata.explanation).toBe('2 + 2 equals 4.');
        expect(result.items[0].payload?.qti_metadata.timeLimitSeconds).toBe(45);
        expect(result.items[0].payload?.qti_metadata.tags).toEqual(['addition', 'basic']);

        // Row 3: Valid True/False
        expect(result.items[1].isValid).toBe(true);
        expect(result.items[1].payload?.subject_id).toBe('sub-sci-456');
        expect(result.items[1].payload?.qti_metadata.correctAnswer).toBe(false);
        expect(result.items[1].payload?.qti_metadata.timeLimitSeconds).toBe(60);

        // Row 4: Invalid Subject flagged in preview
        expect(result.items[2].isValid).toBe(false);
        expect(result.items[2].errors[0]).toContain('Subject "History" does not exist');
        expect(mockRepository.createQuestionsBatch).not.toHaveBeenCalled();
      });

      it('flags invalid Zod fields and unassigned subjects as invalid preview rows', async () => {
        const rawExcelData = [
          {
            'Subject Name': 'Science',
            Type: 'invalid_type_string',
            Content: '',
            'Correct Answer': '4',
          },
        ];
        const buffer = createDummyExcelBuffer(rawExcelData);

        const result = await service.previewBulkImport(
          buffer,
          authorId,
          mockCurriculumTree,
          ['sub-math-123']
        );

        expect(result.stats.validCount).toBe(0);
        expect(result.stats.invalidCount).toBe(1);
        expect(result.items[0].isValid).toBe(false);
        expect(result.items[0].errors.join(' ')).toContain(
          "Type: Type must be 'mcq', 'true_false', 'short_answer', or 'theory'."
        );
        expect(result.items[0].errors.join(' ')).toContain(
          'You are not assigned to "Science".'
        );
      });
    });

    describe('commitBulkImport', () => {
      it('saves validated payloads via createQuestionsBatch', async () => {
        const validPayloads = [
          {
            subject_id: 'sub-math-123',
            section_id: null,
            topic_id: null,
            sub_topic_id: null,
            author_id: authorId,
            type: 'mcq',
            status: 'draft' as const,
            qti_metadata: { content: '2+2?', options: [] },
          },
        ];

        mockRepository.createQuestionsBatch.mockResolvedValue([{ id: 'q-1' }]);

        await service.commitBulkImport(validPayloads, ['sub-math-123']);

        expect(mockRepository.createQuestionsBatch).toHaveBeenCalledTimes(1);
        expect(mockRepository.createQuestionsBatch).toHaveBeenCalledWith(validPayloads);
      });

      it('blocks saving questions for an unauthorized subject', async () => {
        const unauthorizedPayloads = [
          {
            subject_id: 'sub-sci-456',
            section_id: null,
            topic_id: null,
            sub_topic_id: null,
            author_id: authorId,
            type: 'true_false',
            status: 'draft' as const,
            qti_metadata: { content: 'Test', correctAnswer: true },
          },
        ];

        await expect(
          service.commitBulkImport(unauthorizedPayloads, ['sub-math-123'])
        ).rejects.toThrow(
          'One or more questions belong to a subject not assigned to you.'
        );

        expect(mockRepository.createQuestionsBatch).not.toHaveBeenCalled();
      });
    });

    describe('generateExportFile', () => {
      it('successfully fetches questions and generates an Excel buffer', async () => {
        mockRepository.exportQuestions.mockResolvedValue([
          {
            id: 'q-123',
            type: 'mcq',
            difficulty: 'easy',
            status: 'approved',
            created_at: '2026-11-16T00:00:00.000Z',
            subjects: { name: 'Mathematics' },
            users: { full_name: 'Admin User' },
            qti_metadata: {
              content: '<p>Test Question</p>',
              explanation: 'Sample rationale',
              timeLimitSeconds: 60,
              options: [
                { text: 'A', isCorrect: true },
                { text: 'B', isCorrect: false },
              ],
            },
          },
        ]);

        const buffer = await service.generateExportFile();

        expect(mockRepository.exportQuestions).toHaveBeenCalledTimes(1);
        expect(Buffer.isBuffer(buffer)).toBe(true);
      });
    });
  });

  describe('getDashboardQuestions', () => {
    it('fetches all questions when no subject restriction is passed (Admin/Superuser/HOD)', async () => {
      const mockRows = [
        { id: 'q-1', subjectName: 'Mathematics' },
        { id: 'q-2', subjectName: 'Physics' },
      ];
      mockRepository.getQuestionsForTable.mockResolvedValue(mockRows);

      const result = await service.getDashboardQuestions();

      expect(mockRepository.getQuestionsForTable).toHaveBeenCalledTimes(1);
      expect(mockRepository.getQuestionsForTable).toHaveBeenCalledWith(undefined);
      expect(result).toEqual(mockRows);
    });

    it('passes assigned subject IDs to enforce Teacher subject isolation', async () => {
      const assignedSubjects = ['sub-math-123', 'sub-chem-456'];
      const filteredRows = [{ id: 'q-1', subjectName: 'Mathematics' }];
      mockRepository.getQuestionsForTable.mockResolvedValue(filteredRows);

      const result = await service.getDashboardQuestions(assignedSubjects);

      expect(mockRepository.getQuestionsForTable).toHaveBeenCalledTimes(1);
      expect(mockRepository.getQuestionsForTable).toHaveBeenCalledWith(assignedSubjects);
      expect(result).toEqual(filteredRows);
    });
  });

  describe('Explanation & Time Limit Metadata', () => {
    it('stores custom explanation and timeLimitSeconds inside qti_metadata', async () => {
      const inputWithMeta: QuestionSubmissionInput = {
        type: 'true_false',
        subjectId: '123e4567-e89b-12d3-a456-426614174000',
        difficulty: 'easy',
        tags: ['physics'],
        content: '<p>Water boils at 100°C at 1 atm.</p>',
        correctAnswer: true,
        timeLimitSeconds: 90,
        explanation: 'At standard atmospheric pressure (1 atm), pure water boils at 100°C.',
      };

      mockRepository.createQuestion.mockResolvedValue({ id: 'q-meta-1' });

      await service.createDraftQuestion(inputWithMeta, 'author-123');

      expect(mockRepository.createQuestion).toHaveBeenCalledWith(
        expect.objectContaining({
          qti_metadata: expect.objectContaining({
            timeLimitSeconds: 90,
            explanation:
              'At standard atmospheric pressure (1 atm), pure water boils at 100°C.',
          }),
        })
      );
    });

    it('rejects a time limit below 5 seconds', async () => {
      const invalidTimeInput: any = {
        type: 'true_false',
        subjectId: '123e4567-e89b-12d3-a456-426614174000',
        difficulty: 'easy',
        tags: [],
        content: '<p>Sample question text</p>',
        correctAnswer: true,
        timeLimitSeconds: 2,
      };

      await expect(
        service.createDraftQuestion(invalidTimeInput, 'author-123')
      ).rejects.toThrow('Time limit must be at least 5 seconds.');

      expect(mockRepository.createQuestion).not.toHaveBeenCalled();
    });
  });
});