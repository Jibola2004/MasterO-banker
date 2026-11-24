import { HodRepository } from '@/repositories/hod.repository';
import { ApproveTeacherSchema, type ApproveTeacherInput } from '@/core/schemas/taxonomy.schema';

export class HodService {
  private hodRepository: HodRepository;

  constructor(hodRepository: HodRepository) {
    this.hodRepository = hodRepository;
  }

  /**
   * Lists Unassigned applicants waiting to join any of the HOD's subjects.
   */
  async getPendingApplicants(hodSubjectIds: string[]) {
    return await this.hodRepository.getPendingApplicantsForSubjects(hodSubjectIds);
  }

  /**
   * Approves an Unassigned applicant and promotes them to Teacher for the HOD's subject.
   */
  async approveTeacherApplicant(
    input: ApproveTeacherInput,
    actorRole: string | null,
    hodSubjectIds: string[]
  ) {
    const validatedData = ApproveTeacherSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    const isPrivilegedAdmin = actorRole === 'Superuser' || actorRole === 'Admin';
    const isAuthorizedHod =
      actorRole === 'HOD' && hodSubjectIds.includes(validatedData.data.subjectId);

    if (!isPrivilegedAdmin && !isAuthorizedHod) {
      throw new Error('You are not authorized to approve teachers for this subject.');
    }

    await this.hodRepository.approveApplicantAsTeacher(
      validatedData.data.userId,
      validatedData.data.subjectId
    );
  }
}