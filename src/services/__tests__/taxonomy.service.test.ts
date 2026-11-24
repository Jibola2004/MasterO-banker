import { TaxonomyService } from '../taxonomy.service';

describe('TaxonomyService Unit Tests', () => {
  let service: TaxonomyService;
  let mockRepository: any;

  const validSubjectId = '123e4567-e89b-12d3-a456-426614174000';
  const validTopicId = '987fcdeb-51a2-43d7-9012-345678901234';
  const validSubTopicId = '550e8400-e29b-41d4-a716-446655440000';

  beforeEach(() => {
    mockRepository = {
      getSubjects: jest.fn(),
      getSubjectsWithAssignedStaff: jest.fn(),
      createSubject: jest.fn(),
      updateSubject: jest.fn(),
      deleteSubject: jest.fn(),
      getCurriculumForSubjects: jest.fn(),
      createTopic: jest.fn(),
      updateTopic: jest.fn(),
      deleteTopic: jest.fn(),
      createSubTopic: jest.fn(),
      updateSubTopic: jest.fn(),
      deleteSubTopic: jest.fn(),
    };
    service = new TaxonomyService(mockRepository);
  });

  describe('Subject CRUD', () => {
    it('creates a valid subject', async () => {
      mockRepository.createSubject.mockResolvedValue({ id: validSubjectId, name: 'Quantum Physics' });

      const result = await service.addSubject({ name: 'Quantum Physics' });

      expect(mockRepository.createSubject).toHaveBeenCalledWith('Quantum Physics');
      expect(result).toEqual({ id: validSubjectId, name: 'Quantum Physics' });
    });

    it('rejects a subject name shorter than 2 characters', async () => {
      await expect(service.addSubject({ name: 'A' })).rejects.toThrow(
        'Subject name must be at least 2 characters long.'
      );
      expect(mockRepository.createSubject).not.toHaveBeenCalled();
    });

    it('updates a subject with valid UUID and name', async () => {
      mockRepository.updateSubject.mockResolvedValue({ id: validSubjectId, name: 'Applied Physics' });

      const result = await service.updateSubject({ id: validSubjectId, name: 'Applied Physics' });

      expect(mockRepository.updateSubject).toHaveBeenCalledWith(validSubjectId, 'Applied Physics');
      expect(result.name).toBe('Applied Physics');
    });

    it('deletes a subject with a valid UUID', async () => {
      await service.deleteSubject(validSubjectId);
      expect(mockRepository.deleteSubject).toHaveBeenCalledWith(validSubjectId);
    });

    it('rejects deleting a subject with an invalid UUID', async () => {
      await expect(service.deleteSubject('bad-uuid')).rejects.toThrow('Invalid record ID.');
      expect(mockRepository.deleteSubject).not.toHaveBeenCalled();
    });
  });

  describe('Topics & Subtopics CRUD', () => {
    it('allows adding a topic to an assigned subject', async () => {
      mockRepository.createTopic.mockResolvedValue({ id: validTopicId, name: 'Thermodynamics' });

      const result = await service.addTopic(
        { subjectId: validSubjectId, name: 'Thermodynamics' },
        [validSubjectId]
      );

      expect(mockRepository.createTopic).toHaveBeenCalledWith(validSubjectId, 'Thermodynamics');
      expect(result.name).toBe('Thermodynamics');
    });

    it('blocks HOD from adding a topic to an unassigned subject', async () => {
      await expect(
        service.addTopic(
          { subjectId: validSubjectId, name: 'Thermodynamics' },
          ['00000000-0000-0000-0000-000000000001']
        )
      ).rejects.toThrow('You can only add topics to subjects assigned to you.');

      expect(mockRepository.createTopic).not.toHaveBeenCalled();
    });

    it('creates and updates a subtopic cleanly', async () => {
      mockRepository.createSubTopic.mockResolvedValue({ id: validSubTopicId, name: 'Entropy' });
      await service.addSubTopic({ topicId: validTopicId, name: 'Entropy' });
      expect(mockRepository.createSubTopic).toHaveBeenCalledWith(validTopicId, 'Entropy');

      mockRepository.updateSubTopic.mockResolvedValue({ id: validSubTopicId, name: 'Second Law & Entropy' });
      await service.updateSubTopic({ id: validSubTopicId, name: 'Second Law & Entropy' });
      expect(mockRepository.updateSubTopic).toHaveBeenCalledWith(
        validSubTopicId,
        'Second Law & Entropy'
      );
    });
  });
});