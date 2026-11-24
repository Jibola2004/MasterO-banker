import { QuestionService } from '../question.service';
import { QuestionSubmissionInput } from '@/core/schemas/question.schema';
import * as xlsx from 'xlsx';

describe('QuestionService Unit Tests', () => {
  let service: QuestionService;
  let mockRepository: any;

  beforeEach(() => {
    // 1. Create a "fake" repository that just listens for calls instead of hitting Supabase
    mockRepository = {
      createQuestion: jest.fn(),
      uploadInlineImage: jest.fn(),
      deleteQuestion: jest.fn(),        
      updateQuestionStatus: jest.fn(),
      getQuestionById: jest.fn(),  
      updateQuestion: jest.fn(),
      createQuestionsBatch: jest.fn(), 
      exportQuestions: jest.fn(),
      getQuestionsForTable: jest.fn()
      
    };
    
    // 2. Inject the fake repository into our real service
    service = new QuestionService(mockRepository);
  });

  it('successfully validates and routes a valid MCQ question to the repository as a draft', async () => {
    // Arrange: A perfectly valid MCQ payload
    const mockInput: QuestionSubmissionInput = {
      type: 'mcq',
      subjectId: '123e4567-e89b-12d3-a456-426614174000', // Valid UUID
      difficulty: 'medium',
      tags: ['science'],
      content: '<p>What is the speed of light?</p>',
      options: [
        { id: 'A', text: '299,792 km/s', isCorrect: true },
        { id: 'B', text: '150,000 km/s', isCorrect: false },
      ]
    };

    mockRepository.createQuestion.mockResolvedValue({ id: 'new-question-id' });

    // Act: Call our service
    const result = await service.createDraftQuestion(mockInput, 'author-123');

    // Assert: Verify Zod passed and the repository was called with the correct database payload
    expect(mockRepository.createQuestion).toHaveBeenCalledTimes(1);
    expect(mockRepository.createQuestion).toHaveBeenCalledWith({
      subject_id: mockInput.subjectId,
      topic_id: undefined,
      sub_topic_id: undefined,
      author_id: 'author-123',
      type: 'mcq',
      status: 'draft', // The service should FORCE this to be a draft
      qti_metadata: expect.any(Object), // The rest of the data gets bundled as JSONB metadata
    });
    expect(result).toEqual({ id: 'new-question-id' });
  });

  it('throws a validation error if an MCQ question has no correct options', async () => {
    // Arrange: An invalid MCQ payload (no true options)
    const invalidInput: any = {
      type: 'mcq',
      subjectId: '123e4567-e89b-12d3-a456-426614174000',
      difficulty: 'medium',
      tags: [],
      content: '<p>Invalid question</p>',
      options: [
        { id: 'A', text: 'Option A', isCorrect: false },
        { id: 'B', text: 'Option B', isCorrect: false },
      ]
    };

    // Act & Assert: The service should throw the exact Zod error message
    await expect(service.createDraftQuestion(invalidInput, 'author-123'))
      .rejects
      .toThrow('At least one option must be marked as correct.');
      
    // The repository should NEVER be called because validation failed first
    expect(mockRepository.createQuestion).not.toHaveBeenCalled();
  });

  it('throws an error if an uploaded image exceeds 1MB', async () => {
    // Arrange: Mock a file that is 2MB (2,097,152 bytes)
    const largeFile = { size: 2097152, type: 'image/jpeg', name: 'big.jpg' } as File;

    // Act & Assert
    await expect(service.uploadQuestionMedia(largeFile))
      .rejects
      .toThrow('Image size must be less than 1MB.');
      
    expect(mockRepository.uploadInlineImage).not.toHaveBeenCalled();
  });
describe('deleteQuestion', () => {
    it('successfully validates a valid UUID and calls the repository', async () => {
      // Arrange
      const validId = '123e4567-e89b-12d3-a456-426614174000';
      
      // Act
      await service.deleteQuestion(validId);
      
      // Assert
      expect(mockRepository.deleteQuestion).toHaveBeenCalledTimes(1);
      expect(mockRepository.deleteQuestion).toHaveBeenCalledWith(validId);
    });

    it('throws a validation error for an invalid UUID and protects the repository', async () => {
      // Act & Assert
      await expect(service.deleteQuestion('invalid-id'))
        .rejects
        .toThrow('Invalid question ID.');
        
      expect(mockRepository.deleteQuestion).not.toHaveBeenCalled();
    });
  });

  describe('updateStatus', () => {
    it('successfully validates and routes a valid status update', async () => {
      // Arrange
      const validId = '123e4567-e89b-12d3-a456-426614174000';
      const validStatus = 'approved';
      
      // Act
      await service.updateStatus(validId, validStatus);
      
      // Assert
      expect(mockRepository.updateQuestionStatus).toHaveBeenCalledTimes(1);
      expect(mockRepository.updateQuestionStatus).toHaveBeenCalledWith(validId, validStatus);
    });

    it('throws a validation error for an invalid status string', async () => {
      // Arrange
      const validId = '123e4567-e89b-12d3-a456-426614174000';
      
      // Act & Assert
      await expect(service.updateStatus(validId, 'published')) // 'published' is not in our enum
        .rejects
        .toThrow('Invalid status.');
        
      expect(mockRepository.updateQuestionStatus).not.toHaveBeenCalled();
    });

    it('throws a validation error for an invalid UUID during status update', async () => {
      // Act & Assert
      await expect(service.updateStatus('bad-id', 'pending'))
        .rejects
        .toThrow('Invalid question ID.');
        
      expect(mockRepository.updateQuestionStatus).not.toHaveBeenCalled();
    });
  });
describe('getQuestionById', () => {
    it('successfully validates a valid UUID and retrieves the question', async () => {
      // Arrange
      const validId = '123e4567-e89b-12d3-a456-426614174000';
      const mockQuestion = {
        id: validId,
        type: 'mcq',
        qti_metadata: { content: '<p>Test content</p>', options: [] }
      };
      mockRepository.getQuestionById.mockResolvedValue(mockQuestion);

      // Act
      const result = await service.getQuestionById(validId);

      // Assert
      expect(mockRepository.getQuestionById).toHaveBeenCalledTimes(1);
      expect(mockRepository.getQuestionById).toHaveBeenCalledWith(validId);
      expect(result).toEqual(mockQuestion);
    });

    it('throws a validation error for an invalid UUID and protects the repository', async () => {
      // Act & Assert
      await expect(service.getQuestionById('invalid-id'))
        .rejects
        .toThrow('Invalid question ID.');

      expect(mockRepository.getQuestionById).not.toHaveBeenCalled();
    });
  });

  describe('editQuestion', () => {
    const validId = '123e4567-e89b-12d3-a456-426614174000';
    const authorId = 'author-123';
    
    // A perfectly valid MCQ payload
    const mockInput: QuestionSubmissionInput = {
      type: 'mcq',
      subjectId: '123e4567-e89b-12d3-a456-426614174000',
      difficulty: 'medium',
      tags: [],
      content: '<p>Updated content</p>',
      options: [
        { id: 'A', text: 'Option A', isCorrect: true },
        { id: 'B', text: 'Option B', isCorrect: false },
      ]
    };

    it('updates a draft or pending question in place and forces status to draft', async () => {
      // Arrange: Pretend the database returns a 'draft' question
      mockRepository.getQuestionById.mockResolvedValue({ id: validId, status: 'draft' });

      // Act
      await service.editQuestion(validId, mockInput, authorId);

      // Assert
      expect(mockRepository.updateQuestion).toHaveBeenCalledTimes(1);
      expect(mockRepository.updateQuestion).toHaveBeenCalledWith(validId, expect.objectContaining({
        subject_id: mockInput.subjectId,
        status: 'draft',
      }));
      expect(mockRepository.createQuestion).not.toHaveBeenCalled(); // No new version spawned
    });

    it('spawns a new draft version when editing an approved question', async () => {
      // Arrange: Pretend the database returns an 'approved' question
      mockRepository.getQuestionById.mockResolvedValue({ id: validId, status: 'approved' });

      // Act
      await service.editQuestion(validId, mockInput, authorId);

      // Assert
      expect(mockRepository.createQuestion).toHaveBeenCalledTimes(1);
      expect(mockRepository.createQuestion).toHaveBeenCalledWith(expect.objectContaining({
        parent_id: validId, // Must point back to the original
        author_id: authorId,
        status: 'draft',
      }));
      expect(mockRepository.updateQuestion).not.toHaveBeenCalled(); // Original is left untouched
    });

    it('throws a validation error for invalid input and protects the repository', async () => {
      // Arrange: Provide exactly 2 options so it passes the min(2) check, but make both FALSE
      const invalidInput: any = { 
        ...mockInput, 
        options: [
          { id: 'A', text: 'Option A', isCorrect: false },
          { id: 'B', text: 'Option B', isCorrect: false }
        ] 
      };

      // Act & Assert
      await expect(service.editQuestion(validId, invalidInput, authorId))
        .rejects
        .toThrow('At least one option must be marked as correct.');

      expect(mockRepository.getQuestionById).not.toHaveBeenCalled();
      expect(mockRepository.updateQuestion).not.toHaveBeenCalled();
      expect(mockRepository.createQuestion).not.toHaveBeenCalled();
    });
  });
 describe('Bulk Operations (Import/Export)', () => {
    const authorId = 'author-123';
    const availableSubjects = [
      { id: 'sub-math-123', name: 'Mathematics' },
      { id: 'sub-sci-456', name: 'Science' }
    ];

    // Helper to generate a real ArrayBuffer from JSON data for testing
    const createDummyExcelBuffer = (data: any[]) => {
      const worksheet = xlsx.utils.json_to_sheet(data);
      const workbook = xlsx.utils.book_new();
      xlsx.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
      return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    };

    describe('processBulkImport', () => {
      it('successfully parses, validates, and formats a mixed batch of questions', async () => {
        // Arrange: Create a spreadsheet with MCQ and True/False
        const rawExcelData = [
          {
            'Subject Name': 'Mathematics',
            'Type': 'mcq',
            'Difficulty': 'hard',
            'Content': 'What is 2 + 2?',
            'Option A': '3',
            'Option B': '4',
            'Option C': '5',
            'Option D': '6',
            'Correct Answer': '4',
            'Tags': 'addition, basic'
          },
          {
            'Subject Name': 'Science',
            'Type': 'true_false',
            'Content': 'The Earth is flat.',
            'Correct Answer': 'false',
          }
        ];

        const buffer = createDummyExcelBuffer(rawExcelData);
        mockRepository.createQuestionsBatch.mockResolvedValue([{ id: 'batch-success' }]);

        // Act
        await service.processBulkImport(buffer, authorId, availableSubjects);

        // Assert
        expect(mockRepository.createQuestionsBatch).toHaveBeenCalledTimes(1);
        
        const batchedPayloads = mockRepository.createQuestionsBatch.mock.calls[0][0];
        expect(batchedPayloads).toHaveLength(2);

        // Check MCQ formatting
        expect(batchedPayloads[0].subject_id).toBe('sub-math-123');
        expect(batchedPayloads[0].qti_metadata.options).toHaveLength(4);
        expect(batchedPayloads[0].qti_metadata.options[1].isCorrect).toBe(true); // Option B ('4')
        expect(batchedPayloads[0].qti_metadata.tags).toEqual(['addition', 'basic']);

        // Check True/False formatting
        expect(batchedPayloads[1].subject_id).toBe('sub-sci-456');
        expect(batchedPayloads[1].qti_metadata.correctAnswer).toBe(false);
      });

      it('throws a Zod validation error if the raw spreadsheet headers or data are invalid', async () => {
        // Arrange: Invalid type and missing content
        const rawExcelData = [{
          'Subject Name': 'Mathematics',
          'Type': 'invalid_type_string', 
          'Content': '', 
          'Correct Answer': '4'
        }];
        const buffer = createDummyExcelBuffer(rawExcelData);

        // Act & Assert
        await expect(service.processBulkImport(buffer, authorId, availableSubjects))
          .rejects
          .toThrow("Row 2: Type - Type must be 'mcq', 'true_false', or 'short_answer'.");

        expect(mockRepository.createQuestionsBatch).not.toHaveBeenCalled();
      });

      it('throws an error if a subject name does not match the database', async () => {
        // Arrange: 'History' is not in our availableSubjects array
        const rawExcelData = [{
          'Subject Name': 'History',
          'Type': 'short_answer',
          'Content': 'Who won the war?',
          'Correct Answer': 'Allies'
        }];
        const buffer = createDummyExcelBuffer(rawExcelData);

        // Act & Assert
        await expect(service.processBulkImport(buffer, authorId, availableSubjects))
          .rejects
          .toThrow("Row 2: Subject 'History' not found in the database. Please ensure exact spelling.");

        expect(mockRepository.createQuestionsBatch).not.toHaveBeenCalled();
      });
    });

    describe('generateExportFile', () => {
      it('successfully fetches questions and generates an Excel buffer', async () => {
        // Arrange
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
              options: [{ text: 'A', isCorrect: true }, { text: 'B', isCorrect: false }]
            }
          }
        ]);

        // Act
        const buffer = await service.generateExportFile();

        // Assert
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
});