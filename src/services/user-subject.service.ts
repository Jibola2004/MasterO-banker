import { UserSubjectRepository } from '@/repositories/user-subject.repository';
import { UserSubjectSchema, type UserSubjectInput } from '@/core/schemas/user-subject.schema';

export class UserSubjectService {
  private repository: UserSubjectRepository;

  constructor(repository: UserSubjectRepository) {
    this.repository = repository;
  }

  async assignSubject(input: UserSubjectInput) {
    const validatedData = UserSubjectSchema.safeParse(input);
    
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    await this.repository.assignSubjectToUser(
      validatedData.data.userId, 
      validatedData.data.subjectId
    );
  }

  async removeSubject(input: UserSubjectInput) {
    const validatedData = UserSubjectSchema.safeParse(input);
    
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    await this.repository.removeSubjectFromUser(
      validatedData.data.userId, 
      validatedData.data.subjectId
    );
  }
}