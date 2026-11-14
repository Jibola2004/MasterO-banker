import { UserSubjectService } from '../user-subject.service';

describe('UserSubjectService Unit Tests', () => {
  let service: UserSubjectService;
  let mockRepository: any;

  beforeEach(() => {
    // Mock the repository methods based on the UserSubjectRepository definition
    mockRepository = {
      assignSubjectToUser: jest.fn(),
      removeSubjectFromUser: jest.fn(),
    };
    
    // Inject the mocked repository into the service
    service = new UserSubjectService(mockRepository);
  });

  describe('assignSubject', () => {
    it('successfully validates and routes a valid assignment payload', async () => {
      // Arrange
      const validPayload = {
        userId: '123e4567-e89b-12d3-a456-426614174000', // Valid UUID
        subjectId: '987fcdeb-51a2-43d7-9012-345678901234', // Valid UUID
      };

      // Act
      await service.assignSubject(validPayload);

      // Assert
      expect(mockRepository.assignSubjectToUser).toHaveBeenCalledTimes(1);
      expect(mockRepository.assignSubjectToUser).toHaveBeenCalledWith(
        validPayload.userId,
        validPayload.subjectId
      );
    });

    it('throws a validation error if the userId is not a valid UUID', async () => {
      // Arrange
      const invalidPayload = {
        userId: 'not-a-uuid',
        subjectId: '987fcdeb-51a2-43d7-9012-345678901234',
      };

      // Act & Assert
      await expect(service.assignSubject(invalidPayload))
        .rejects
        .toThrow('Invalid user ID.');

      // Verify the repository was protected from the bad data
      expect(mockRepository.assignSubjectToUser).not.toHaveBeenCalled();
    });

    it('throws a validation error if the subjectId is not a valid UUID', async () => {
      // Arrange
      const invalidPayload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        subjectId: 'missing-uuid',
      };

      // Act & Assert
      await expect(service.assignSubject(invalidPayload))
        .rejects
        .toThrow('Please select a valid subject.');

      expect(mockRepository.assignSubjectToUser).not.toHaveBeenCalled();
    });
  });

  describe('removeSubject', () => {
    it('successfully validates and routes a valid removal payload', async () => {
      // Arrange
      const validPayload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        subjectId: '987fcdeb-51a2-43d7-9012-345678901234',
      };

      // Act
      await service.removeSubject(validPayload);

      // Assert
      expect(mockRepository.removeSubjectFromUser).toHaveBeenCalledTimes(1);
      expect(mockRepository.removeSubjectFromUser).toHaveBeenCalledWith(
        validPayload.userId,
        validPayload.subjectId
      );
    });

    it('throws a validation error and aborts removal on bad input', async () => {
      // Arrange
      const invalidPayload = {
        userId: '123e4567-e89b-12d3-a456-426614174000',
        subjectId: 'bad-subject-id',
      };

      // Act & Assert
      await expect(service.removeSubject(invalidPayload))
        .rejects
        .toThrow('Please select a valid subject.');

      expect(mockRepository.removeSubjectFromUser).not.toHaveBeenCalled();
    });
  });
});