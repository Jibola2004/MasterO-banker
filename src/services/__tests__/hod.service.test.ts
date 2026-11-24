import { HodService } from '../hod.service';

describe('HodService Unit Tests', () => {
  let service: HodService;
  let mockRepository: any;

  const applicantId = '123e4567-e89b-12d3-a456-426614174000';
  const mathSubjectId = '987fcdeb-51a2-43d7-9012-345678901234';
  const physicsSubjectId = '550e8400-e29b-41d4-a716-446655440000';

  beforeEach(() => {
    mockRepository = {
      getPendingApplicantsForSubjects: jest.fn(),
      approveApplicantAsTeacher: jest.fn(),
    };
    service = new HodService(mockRepository);
  });

  it('allows an HOD to approve an applicant for their assigned subject', async () => {
    await service.approveTeacherApplicant(
      { userId: applicantId, subjectId: mathSubjectId },
      'HOD',
      [mathSubjectId]
    );

    expect(mockRepository.approveApplicantAsTeacher).toHaveBeenCalledTimes(1);
    expect(mockRepository.approveApplicantAsTeacher).toHaveBeenCalledWith(
      applicantId,
      mathSubjectId
    );
  });

  it('blocks an HOD from approving an applicant for a subject they do not oversee', async () => {
    await expect(
      service.approveTeacherApplicant(
        { userId: applicantId, subjectId: physicsSubjectId },
        'HOD',
        [mathSubjectId]
      )
    ).rejects.toThrow('You are not authorized to approve teachers for this subject.');

    expect(mockRepository.approveApplicantAsTeacher).not.toHaveBeenCalled();
  });

  it('blocks a Teacher from approving applicants', async () => {
    await expect(
      service.approveTeacherApplicant(
        { userId: applicantId, subjectId: mathSubjectId },
        'Teacher',
        [mathSubjectId]
      )
    ).rejects.toThrow('You are not authorized to approve teachers for this subject.');

    expect(mockRepository.approveApplicantAsTeacher).not.toHaveBeenCalled();
  });

  it('allows an Admin or Superuser to approve applicants across any subject', async () => {
    await service.approveTeacherApplicant(
      { userId: applicantId, subjectId: physicsSubjectId },
      'Admin',
      []
    );

    expect(mockRepository.approveApplicantAsTeacher).toHaveBeenCalledWith(
      applicantId,
      physicsSubjectId
    );
  });
});