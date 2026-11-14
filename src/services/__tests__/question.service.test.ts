import { QuestionService } from '../question.service';
import { QuestionSubmissionInput } from '@/core/schemas/question.schema';

describe('QuestionService Unit Tests', () => {
  let service: QuestionService;
  let mockRepository: any;

  beforeEach(() => {
    // 1. Create a "fake" repository that just listens for calls instead of hitting Supabase
    mockRepository = {
      createQuestion: jest.fn(),
      uploadInlineImage: jest.fn(),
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
});