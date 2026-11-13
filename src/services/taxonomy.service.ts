import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { SubjectSchema, SubjectInput } from '@/core/schemas/taxonomy.schema';

export class TaxonomyService {
  private taxonomyRepository: TaxonomyRepository;

  constructor(taxonomyRepository: TaxonomyRepository) {
    this.taxonomyRepository = taxonomyRepository;
  }

  async getAllSubjects() {
    return await this.taxonomyRepository.getSubjects();
  }

  async addSubject(input: SubjectInput) {
    // 1. Validate incoming data
    const validatedData = SubjectSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    // 2. Execute repository mutation
    return await this.taxonomyRepository.createSubject(validatedData.data.name);
  }
}