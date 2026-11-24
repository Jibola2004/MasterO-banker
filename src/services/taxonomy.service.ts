import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import {
  SubjectSchema,
  UpdateSubjectSchema,
  EntityIdSchema,
  TopicSchema,
  UpdateTopicSchema,
  SubTopicSchema,
  UpdateSubTopicSchema,
  type SubjectInput,
  type UpdateSubjectInput,
  type TopicInput,
  type UpdateTopicInput,
  type SubTopicInput,
  type UpdateSubTopicInput,
} from '@/core/schemas/taxonomy.schema';

export class TaxonomyService {
  private taxonomyRepository: TaxonomyRepository;

  constructor(taxonomyRepository: TaxonomyRepository) {
    this.taxonomyRepository = taxonomyRepository;
  }

  // ============================================================================
  // SUBJECTS (Admin Management)
  // ============================================================================

  async getAllSubjects() {
    return await this.taxonomyRepository.getSubjects();
  }

  async getSubjectsWithAssignedStaff() {
    return await this.taxonomyRepository.getSubjectsWithAssignedStaff();
  }

  async addSubject(input: SubjectInput) {
    const validatedData = SubjectSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    return await this.taxonomyRepository.createSubject(validatedData.data.name);
  }

  async updateSubject(input: UpdateSubjectInput) {
    const validatedData = UpdateSubjectSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    return await this.taxonomyRepository.updateSubject(
      validatedData.data.id,
      validatedData.data.name
    );
  }

  async deleteSubject(id: string) {
    const validId = EntityIdSchema.safeParse(id);
    if (!validId.success) {
      throw new Error(validId.error.issues[0].message);
    }

    await this.taxonomyRepository.deleteSubject(validId.data);
  }

  // ============================================================================
  // TOPICS & SUBTOPICS (HOD Curriculum Management)
  // ============================================================================

  async getDepartmentCurriculum(subjectIds: string[]) {
    return await this.taxonomyRepository.getCurriculumForSubjects(subjectIds);
  }

  async addTopic(input: TopicInput, allowedSubjectIds?: string[]) {
    const validatedData = TopicSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    if (
      allowedSubjectIds &&
      !allowedSubjectIds.includes(validatedData.data.subjectId)
    ) {
      throw new Error('You can only add topics to subjects assigned to you.');
    }

    return await this.taxonomyRepository.createTopic(
      validatedData.data.subjectId,
      validatedData.data.name
    );
  }

  async updateTopic(input: UpdateTopicInput) {
    const validatedData = UpdateTopicSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    return await this.taxonomyRepository.updateTopic(
      validatedData.data.id,
      validatedData.data.name
    );
  }

  async deleteTopic(id: string) {
    const validId = EntityIdSchema.safeParse(id);
    if (!validId.success) {
      throw new Error(validId.error.issues[0].message);
    }

    await this.taxonomyRepository.deleteTopic(validId.data);
  }

  async addSubTopic(input: SubTopicInput) {
    const validatedData = SubTopicSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    return await this.taxonomyRepository.createSubTopic(
      validatedData.data.topicId,
      validatedData.data.name
    );
  }

  async updateSubTopic(input: UpdateSubTopicInput) {
    const validatedData = UpdateSubTopicSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    return await this.taxonomyRepository.updateSubTopic(
      validatedData.data.id,
      validatedData.data.name
    );
  }

  async deleteSubTopic(id: string) {
    const validId = EntityIdSchema.safeParse(id);
    if (!validId.success) {
      throw new Error(validId.error.issues[0].message);
    }

    await this.taxonomyRepository.deleteSubTopic(validId.data);
  }
}