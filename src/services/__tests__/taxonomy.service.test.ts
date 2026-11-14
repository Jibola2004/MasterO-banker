import { TaxonomyService } from '../taxonomy.service';

describe('TaxonomyService Unit Tests', () => {
  let service: TaxonomyService;
  let mockRepository: any;

  beforeEach(() => {
    mockRepository = {
      createSubject: jest.fn(),
      getSubjects: jest.fn(),
    };
    service = new TaxonomyService(mockRepository);
  });

  it('successfully validates and routes a new subject', async () => {
    // Arrange
    mockRepository.createSubject.mockResolvedValue({ id: 'sub-1', name: 'Quantum Physics' });

    // Act
    const result = await service.addSubject({ name: 'Quantum Physics' });

    // Assert
    expect(mockRepository.createSubject).toHaveBeenCalledWith('Quantum Physics');
    expect(result).toEqual({ id: 'sub-1', name: 'Quantum Physics' });
  });

  it('throws a validation error if the subject name is too short', async () => {
    // Act & Assert
    await expect(service.addSubject({ name: 'A' })) // Only 1 character
      .rejects
      .toThrow('Subject name must be at least 2 characters long.');
      
    // Prove repository was protected
    expect(mockRepository.createSubject).not.toHaveBeenCalled();
  });
});