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




import {
  parseSyllabusTemplate,
  type ParsedSection,
} from '@/core/parsers/syllabus-template.parser';

export interface PreviewSubtopic {
  name: string;
  tags: string[];
  exists: boolean;
}

export interface PreviewTopic {
  name: string;
  tags: string[];
  exists: boolean;
  subtopics: PreviewSubtopic[];
}

export interface PreviewSection {
  name: string;
  exists: boolean;
  topics: PreviewTopic[];
}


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

  /**
   * Retrieves the complete read-only curriculum tree across all subjects for Superusers/Admins.
   */
  async getOverallCurriculum() {
    return await this.taxonomyRepository.getAllSubjectsCurriculumWithHods();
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



// Add inside TaxonomyService:

async previewSyllabusImport(
  subjectId: string,
  rawText: string,
  allowedSubjectIds?: string[]
): Promise<{
  sections: PreviewSection[];
  stats: {
    totalSections: number;
    newSections: number;
    totalTopics: number;
    newTopics: number;
    totalSubtopics: number;
    newSubtopics: number;
    uniqueTags: number;
  };
}> {
  if (allowedSubjectIds && !allowedSubjectIds.includes(subjectId)) {
    throw new Error('You can only import curriculum into subjects assigned to you.');
  }

  const parsed = parseSyllabusTemplate(rawText);
  if (parsed.length === 0) {
    throw new Error(
      'No valid Sections, Topics, or Subtopics found. Please check the template format.'
    );
  }

  // Fetch current curriculum for this subject to flag existing items in the preview
  const existingTree = await this.taxonomyRepository.getFullCurriculumTree(subjectId);
  const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();

  const existingSectionMap = new Map<string, any>(
    (existingTree?.sections || []).map((s: any) => [norm(s.name), s])
  );

  let newSections = 0;
  let totalTopics = 0;
  let newTopics = 0;
  let totalSubtopics = 0;
  let newSubtopics = 0;
  const allTagsSet = new Set<string>();

  const previewSections: PreviewSection[] = parsed.map((sec) => {
    const matchedSec = existingSectionMap.get(norm(sec.name));
    const secExists = Boolean(matchedSec);
    if (!secExists) newSections++;

    const existingTopicMap = new Map<string, any>(
      (matchedSec?.topics || []).map((t: any) => [norm(t.name), t])
    );

    const topics: PreviewTopic[] = sec.topics.map((top) => {
      totalTopics++;
      const matchedTop = existingTopicMap.get(norm(top.name));
      const topExists = Boolean(matchedTop);
      if (!topExists) newTopics++;

      const existingSubSet = new Set(
        (matchedTop?.sub_topics || []).map((st: any) => norm(st.name))
      );

      const subtopics: PreviewSubtopic[] = top.subtopics.map((sub) => {
        totalSubtopics++;
        const subExists = existingSubSet.has(norm(sub.name));
        if (!subExists) newSubtopics++;
        sub.tags.forEach((tag) => allTagsSet.add(tag));

        return {
          name: sub.name,
          tags: sub.tags,
          exists: subExists,
        };
      });

      return {
        name: top.name,
        tags: top.tags,
        exists: topExists,
        subtopics,
      };
    });

    return {
      name: sec.name,
      exists: secExists,
      topics,
    };
  });

  return {
    sections: previewSections,
    stats: {
      totalSections: previewSections.length,
      newSections,
      totalTopics,
      newTopics,
      totalSubtopics,
      newSubtopics,
      uniqueTags: allTagsSet.size,
    },
  };
}

async commitSyllabusImport(
  subjectId: string,
  sections: ParsedSection[],
  allowedSubjectIds?: string[]
) {
  if (allowedSubjectIds && !allowedSubjectIds.includes(subjectId)) {
    throw new Error('You can only import curriculum into subjects assigned to you.');
  }

  for (const section of sections) {
    const dbSection = await this.taxonomyRepository.findOrCreateSection(
      subjectId,
      section.name
    );

    for (const topic of section.topics) {
      const dbTopic = await this.taxonomyRepository.findOrCreateTopic(
        subjectId,
        dbSection.id,
        topic.name
      );

      for (const subtopic of topic.subtopics) {
        const dbSubtopic = await this.taxonomyRepository.findOrCreateSubTopic(
          dbTopic.id,
          subtopic.name
        );

        await this.taxonomyRepository.attachTagsToSubTopic(
          dbSubtopic.id,
          subtopic.tags
        );
      }
    }
  }
}

  async getEditorCurriculumTrees(subjectIds?: string[]) {
    if (subjectIds && subjectIds.length > 0) {
      return await this.taxonomyRepository.getCurriculumForSubjects(subjectIds);
    }

    const allSubjects = await this.taxonomyRepository.getSubjects();
    const allIds = (allSubjects || []).map((s: any) => s.id);
    return await this.taxonomyRepository.getCurriculumForSubjects(allIds);
  }


async addSection(subjectId: string, name: string, allowedSubjectIds?: string[]) {
    if (!name || name.trim().length < 2) {
      throw new Error('Section name must be at least 2 characters long.');
    }
    if (allowedSubjectIds && !allowedSubjectIds.includes(subjectId)) {
      throw new Error('You can only manage sections in subjects assigned to you.');
    }
    return await this.taxonomyRepository.createSection(subjectId, name);
  }

  async updateSection(id: string, name: string) {
    if (!name || name.trim().length < 2) {
      throw new Error('Section name must be at least 2 characters long.');
    }
    return await this.taxonomyRepository.updateSection(id, name);
  }

  async deleteSection(id: string) {
    await this.taxonomyRepository.deleteSection(id);
  }

  async addTopicInSection(
    subjectId: string,
    sectionId: string,
    name: string,
    allowedSubjectIds?: string[]
  ) {
    if (!name || name.trim().length < 2) {
      throw new Error('Topic name must be at least 2 characters long.');
    }
    if (allowedSubjectIds && !allowedSubjectIds.includes(subjectId)) {
      throw new Error('You can only manage topics in subjects assigned to you.');
    }
    return await this.taxonomyRepository.createTopicInSection(subjectId, sectionId, name);
  }

  async addTagsToSubTopic(subTopicId: string, rawTagInput: string) {
    const parsedTags = rawTagInput
      .split(/[\s,]+/)
      .map((t) => t.replace(/^#/, '').trim().toLowerCase())
      .filter(Boolean);

    if (parsedTags.length === 0) {
      throw new Error('Enter at least one valid tag.');
    }

    await this.taxonomyRepository.attachTagsToSubTopic(subTopicId, parsedTags);
  }

  async removeTagFromSubTopic(subTopicId: string, tagId: string) {
    await this.taxonomyRepository.removeTagFromSubTopic(subTopicId, tagId);
  }


}