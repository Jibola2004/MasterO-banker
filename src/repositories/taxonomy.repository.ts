import { SupabaseClient } from '@supabase/supabase-js';

export class TaxonomyRepository {
  private supabase: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabase = supabaseClient;
  }

  private normalize(val: string): string {
    return val.trim().replace(/\s+/g, ' ').toLowerCase();
  }

  // ============================================================================
  // SUBJECTS
  // ============================================================================

  /**
   * Fetches all subjects ordered alphabetically (used for dropdowns).
   */
  async getSubjects() {
    const { data, error } = await this.supabase
      .from('subjects')
      .select('*')
      .order('name');

    if (error) {
      console.error('[TaxonomyRepository.getSubjects] Error:', error.message);
      throw new Error('Failed to retrieve subjects.');
    }
    return data;
  }

  /**
   * Fetches all subjects along with their assigned Teachers and HODs for /admin/subject.
   */
  async getSubjectsWithAssignedStaff() {
    const { data, error } = await this.supabase
      .from('subjects')
      .select(`
        id,
        name,
        created_at,
        user_subjects (
          users (
            id,
            full_name,
            email,
            user_roles (
              roles ( name )
            )
          )
        )
      `)
      .order('name');

    if (error) {
      console.error('[TaxonomyRepository.getSubjectsWithAssignedStaff] Error:', error.message);
      throw new Error('Failed to retrieve subjects with assigned staff.');
    }

    return (data || []).map((subject: any) => {
      const assignedStaff = (subject.user_subjects || [])
        .map((us: any) => {
          const u = Array.isArray(us.users) ? us.users[0] : us.users;
          if (!u) return null;

          const ur = u.user_roles?.[0]?.roles;
          const roleName = Array.isArray(ur) ? ur[0]?.name : ur?.name;

          return {
            id: u.id,
            fullName: u.full_name,
            email: u.email,
            role: roleName || 'Teacher',
          };
        })
        .filter(Boolean);

      return {
        id: subject.id,
        name: subject.name,
        createdAt: subject.created_at,
        assignedStaff,
      };
    });
  }

  async createSubject(name: string) {
    const { data, error } = await this.supabase
      .from('subjects')
      .insert([{ name }])
      .select()
      .single();

    if (error) {
      console.error('[TaxonomyRepository.createSubject] Error:', error.message);
      if (error.code === '23505') {
        throw new Error('A subject with this name already exists.');
      }
      throw new Error('Failed to create subject.');
    }
    return data;
  }

  async updateSubject(id: string, name: string) {
    const { data, error } = await this.supabase
      .from('subjects')
      .update({ name })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('[TaxonomyRepository.updateSubject] Error:', error.message);
      if (error.code === '23505') {
        throw new Error('Another subject with this name already exists.');
      }
      throw new Error('Failed to update subject.');
    }
    return data;
  }

  async deleteSubject(id: string) {
    const { error } = await this.supabase
      .from('subjects')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[TaxonomyRepository.deleteSubject] Error:', error.message);
      if (error.code === '23503') {
        throw new Error('Cannot delete subject because it still has linked questions or topics.');
      }
      throw new Error('Failed to delete subject.');
    }
  }

  // ============================================================================
  // FULL CURRICULUM TREE & BULK SYLLABUS IMPORT (Sections -> Topics -> Subtopics -> Tags)
  // ============================================================================

  /**
   * Fetches a single subject's full curriculum hierarchy (Sections -> Topics -> Subtopics)
   * used to compare against uploaded syllabus previews and avoid duplicates.
   */
  async getFullCurriculumTree(subjectId: string) {
    const { data, error } = await this.supabase
      .from('subjects')
      .select(`
        id,
        name,
        sections (
          id,
          name,
          topics (
            id,
            name,
            sub_topics (
              id,
              name
            )
          )
        )
      `)
      .eq('id', subjectId)
      .maybeSingle();

    if (error) {
      console.error('[TaxonomyRepository.getFullCurriculumTree] Error:', error.message);
      throw new Error('Failed to load existing curriculum tree for preview.');
    }

    return data;
  }

  /**
   * Finds an existing Section under a Subject (case-insensitive) or creates it.
   */
  async findOrCreateSection(subjectId: string, name: string) {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const { data: existing, error: fetchError } = await this.supabase
      .from('sections')
      .select('id, name')
      .eq('subject_id', subjectId);

    if (fetchError) {
      console.error('[TaxonomyRepository.findOrCreateSection] Fetch error:', fetchError.message);
      throw new Error('Failed to check existing sections.');
    }

    const match = (existing || []).find(
      (s) => this.normalize(s.name) === this.normalize(cleanName)
    );
    if (match) return match;

    const { data, error } = await this.supabase
      .from('sections')
      .insert([{ subject_id: subjectId, name: cleanName }])
      .select('id, name')
      .single();

    if (error) {
      console.error('[TaxonomyRepository.findOrCreateSection] Insert error:', error.message);
      throw new Error(`Failed to create section "${cleanName}".`);
    }
    return data;
  }

  /**
   * Finds an existing Topic under a Subject + Section or creates it.
   */
  async findOrCreateTopic(subjectId: string, sectionId: string, name: string) {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const { data: existing, error: fetchError } = await this.supabase
      .from('topics')
      .select('id, name')
      .eq('subject_id', subjectId)
      .eq('section_id', sectionId);

    if (fetchError) {
      console.error('[TaxonomyRepository.findOrCreateTopic] Fetch error:', fetchError.message);
      throw new Error('Failed to check existing topics.');
    }

    const match = (existing || []).find(
      (t) => this.normalize(t.name) === this.normalize(cleanName)
    );
    if (match) return match;

    const { data, error } = await this.supabase
      .from('topics')
      .insert([{ subject_id: subjectId, section_id: sectionId, name: cleanName }])
      .select('id, name')
      .single();

    if (error) {
      console.error('[TaxonomyRepository.findOrCreateTopic] Insert error:', error.message);
      throw new Error(`Failed to create topic "${cleanName}".`);
    }
    return data;
  }

  /**
   * Finds an existing Subtopic under a Topic or creates it.
   */
  async findOrCreateSubTopic(topicId: string, name: string) {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const { data: existing, error: fetchError } = await this.supabase
      .from('sub_topics')
      .select('id, name')
      .eq('topic_id', topicId);

    if (fetchError) {
      console.error('[TaxonomyRepository.findOrCreateSubTopic] Fetch error:', fetchError.message);
      throw new Error('Failed to check existing subtopics.');
    }

    const match = (existing || []).find(
      (st) => this.normalize(st.name) === this.normalize(cleanName)
    );
    if (match) return match;

    const { data, error } = await this.supabase
      .from('sub_topics')
      .insert([{ topic_id: topicId, name: cleanName }])
      .select('id, name')
      .single();

    if (error) {
      console.error('[TaxonomyRepository.findOrCreateSubTopic] Insert error:', error.message);
      throw new Error(`Failed to create subtopic "${cleanName}".`);
    }
    return data;
  }

  /**
   * Finds or creates each Tag in `tags` and links it to `sub_topic_id` in `sub_topic_tags`.
   * Allows the same tag to be reused across multiple subtopics without duplicating the master tag row.
   */
  async attachTagsToSubTopic(subTopicId: string, tagNames: string[]) {
    if (!tagNames || tagNames.length === 0) return;

    const { data: existingTags, error: fetchError } = await this.supabase
      .from('tags')
      .select('id, name');

    if (fetchError) {
      console.error('[TaxonomyRepository.attachTagsToSubTopic] Fetch error:', fetchError.message);
      throw new Error('Failed to fetch existing tags.');
    }

    const tagLookup = new Map<string, string>(
      (existingTags || []).map((t) => [this.normalize(t.name), t.id])
    );

    const junctionRows: { sub_topic_id: string; tag_id: string }[] = [];

    for (const rawTag of tagNames) {
      const normalized = this.normalize(rawTag);
      if (!normalized) continue;

      let tagId = tagLookup.get(normalized);
      if (!tagId) {
        const { data: newTag, error: insertTagError } = await this.supabase
          .from('tags')
          .insert([{ name: normalized }])
          .select('id')
          .single();

        if (insertTagError) {
          console.error('[TaxonomyRepository.attachTagsToSubTopic] Insert tag error:', insertTagError.message);
          throw new Error(`Failed to create tag "${normalized}".`);
        }
        tagId = newTag.id;
        tagLookup.set(normalized, tagId!);
      }

      junctionRows.push({ sub_topic_id: subTopicId, tag_id: tagId! });
    }

    if (junctionRows.length > 0) {
      const { error: linkError } = await this.supabase
        .from('sub_topic_tags')
        .upsert(junctionRows, { onConflict: 'sub_topic_id,tag_id' });

      if (linkError) {
        console.error('[TaxonomyRepository.attachTagsToSubTopic] Link error:', linkError.message);
        throw new Error('Failed to link tags to subtopic.');
      }
    }
  }

  // ============================================================================
  // TOPICS & SUBTOPICS (HOD Curriculum Management)
  // ============================================================================

  /**
   * Fetches subjects with nested topics and subtopics filtered to specific subject IDs.
   */
  /**
   * Fetches subjects with nested Sections -> Topics -> Subtopics -> Tags
   * filtered to specific subject IDs.
   */
  async getCurriculumForSubjects(subjectIds: string[]) {
    if (!subjectIds || subjectIds.length === 0) {
      return [];
    }

    const { data, error } = await this.supabase
      .from('subjects')
      .select(`
        id,
        name,
        sections (
          id,
          name,
          created_at,
          topics (
            id,
            name,
            created_at,
            sub_topics (
              id,
              name,
              created_at,
              sub_topic_tags (
                tags (
                  id,
                  name
                )
              )
            )
          )
        ),
        topics (
          id,
          name,
          section_id,
          created_at,
          sub_topics (
            id,
            name,
            created_at,
            sub_topic_tags (
              tags (
                id,
                name
              )
            )
          )
        )
      `)
      .in('id', subjectIds)
      .order('name');

    if (error) {
      console.error('[TaxonomyRepository.getCurriculumForSubjects] Error:', error.message);
      throw new Error('Failed to load department curriculum.');
    }

    const mapSubtopics = (subs: any[]) =>
      (subs || []).map((sub: any) => ({
        id: sub.id,
        name: sub.name,
        tags: (sub.sub_topic_tags || [])
          .map((stt: any) => (Array.isArray(stt.tags) ? stt.tags[0] : stt.tags))
          .filter(Boolean),
      }));

    return (data || []).map((subject: any) => {
      const mappedSections = (subject.sections || []).map((section: any) => ({
        id: section.id,
        name: section.name,
        topics: (section.topics || []).map((topic: any) => ({
          id: topic.id,
          name: topic.name,
          sub_topics: mapSubtopics(topic.sub_topics),
        })),
      }));

      // Include any legacy topics created before sections existed
      const unsectionedTopics = (subject.topics || [])
        .filter((t: any) => !t.section_id)
        .map((topic: any) => ({
          id: topic.id,
          name: topic.name,
          sub_topics: mapSubtopics(topic.sub_topics),
        }));

      if (unsectionedTopics.length > 0) {
        mappedSections.push({
          id: `unsectioned-${subject.id}`,
          name: 'General Topics (Unassigned Section)',
          topics: unsectionedTopics,
        });
      }

      return {
        id: subject.id,
        name: subject.name,
        sections: mappedSections,
      };
    });
  }
  async createTopic(subjectId: string, name: string) {
    const { data, error } = await this.supabase
      .from('topics')
      .insert([{ subject_id: subjectId, name }])
      .select()
      .single();

    if (error) {
      console.error('[TaxonomyRepository.createTopic] Error:', error.message);
      throw new Error('Failed to create topic.');
    }
    return data;
  }

  async updateTopic(id: string, name: string) {
    const { data, error } = await this.supabase
      .from('topics')
      .update({ name })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('[TaxonomyRepository.updateTopic] Error:', error.message);
      throw new Error('Failed to update topic.');
    }
    return data;
  }

  async deleteTopic(id: string) {
    const { error } = await this.supabase.from('topics').delete().eq('id', id);
    if (error) {
      console.error('[TaxonomyRepository.deleteTopic] Error:', error.message);
      throw new Error('Failed to delete topic.');
    }
  }

  async createSubTopic(topicId: string, name: string) {
    const { data, error } = await this.supabase
      .from('sub_topics')
      .insert([{ topic_id: topicId, name }])
      .select()
      .single();

    if (error) {
      console.error('[TaxonomyRepository.createSubTopic] Error:', error.message);
      throw new Error('Failed to create subtopic.');
    }
    return data;
  }

  async updateSubTopic(id: string, name: string) {
    const { data, error } = await this.supabase
      .from('sub_topics')
      .update({ name })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('[TaxonomyRepository.updateSubTopic] Error:', error.message);
      throw new Error('Failed to update subtopic.');
    }
    return data;
  }

  async deleteSubTopic(id: string) {
    const { error } = await this.supabase.from('sub_topics').delete().eq('id', id);
    if (error) {
      console.error('[TaxonomyRepository.deleteSubTopic] Error:', error.message);
      throw new Error('Failed to delete subtopic.');
    }
  }



  
  
  async createSection(subjectId: string, name: string) {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const { data, error } = await this.supabase
      .from('sections')
      .insert([{ subject_id: subjectId, name: cleanName }])
      .select('id, name')
      .single();

    if (error) {
      console.error('[TaxonomyRepository.createSection] Error:', error.message);
      if (error.code === '23505') {
        throw new Error('A section with this name already exists in this subject.');
      }
      throw new Error('Failed to create section.');
    }
    return data;
  }

  async updateSection(id: string, name: string) {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const { data, error } = await this.supabase
      .from('sections')
      .update({ name: cleanName })
      .eq('id', id)
      .select('id, name')
      .single();

    if (error) {
      console.error('[TaxonomyRepository.updateSection] Error:', error.message);
      if (error.code === '23505') {
        throw new Error('Another section with this name already exists in this subject.');
      }
      throw new Error('Failed to update section.');
    }
    return data;
  }

  async deleteSection(id: string) {
    const { error } = await this.supabase.from('sections').delete().eq('id', id);
    if (error) {
      console.error('[TaxonomyRepository.deleteSection] Error:', error.message);
      throw new Error('Failed to delete section.');
    }
  }

  /**
   * Creates a topic linked to both subject_id and section_id.
   */
  async createTopicInSection(subjectId: string, sectionId: string, name: string) {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const { data, error } = await this.supabase
      .from('topics')
      .insert([{ subject_id: subjectId, section_id: sectionId, name: cleanName }])
      .select('id, name')
      .single();

    if (error) {
      console.error('[TaxonomyRepository.createTopicInSection] Error:', error.message);
      if (error.code === '23505') {
        throw new Error('This topic already exists under this section.');
      }
      throw new Error('Failed to create topic.');
    }
    return data;
  }

  async removeTagFromSubTopic(subTopicId: string, tagId: string) {
    const { error } = await this.supabase
      .from('sub_topic_tags')
      .delete()
      .eq('sub_topic_id', subTopicId)
      .eq('tag_id', tagId);

    if (error) {
      console.error('[TaxonomyRepository.removeTagFromSubTopic] Error:', error.message);
      throw new Error('Failed to remove tag from subtopic.');
    }
  }

  /**
   * Fetches EVERY subject in the database along with assigned HOD(s) and full nested curriculum
   * (Subject -> Sections -> Topics -> Subtopics -> Tags) in read-only format.
   */
  

  /**
   * Fetches EVERY subject in the database along with assigned HOD(s) and full nested curriculum
   * (Subject -> Sections -> Topics -> Subtopics -> Tags) in read-only format.
   */
  async getAllSubjectsCurriculumWithHods() {
    const { data, error } = await this.supabase
      .from('subjects')
      .select(`
        id,
        name,
        user_subjects (
          users (
            id,
            full_name,
            email,
            user_roles (
              roles ( name )
            )
          )
        ),
        sections (
          id,
          name,
          topics (
            id,
            name,
            sub_topics (
              id,
              name,
              sub_topic_tags (
                tags ( id, name )
              )
            )
          )
        )
      `)
      .order('name', { ascending: true });

    if (error) {
      console.error(
        '[TaxonomyRepository.getAllSubjectsCurriculumWithHods] Error:',
        error.message
      );
      throw new Error('Failed to load institutional curriculum overview.');
    }

    return (data || []).map((subject: any) => {
      // Extract assigned HOD(s) for this subject
      const hods = (subject.user_subjects || [])
        .map((us: any) => {
          const u = Array.isArray(us.users) ? us.users[0] : us.users;
          if (!u) return null;

          const roleObj = u.user_roles?.[0]?.roles;
          const resolvedRole = Array.isArray(roleObj) ? roleObj[0] : roleObj;
          if (resolvedRole?.name !== 'HOD') return null;

          return {
            id: u.id,
            fullName: u.full_name,
            email: u.email,
          };
        })
        .filter(Boolean);

      // Normalize nested Sections -> Topics -> Subtopics -> Tags
      const sections = (subject.sections || [])
        .map((sec: any) => ({
          id: sec.id,
          name: sec.name,
          topics: (sec.topics || [])
            .map((top: any) => ({
              id: top.id,
              name: top.name,
              sub_topics: (top.sub_topics || [])
                .map((sub: any) => ({
                  id: sub.id,
                  name: sub.name,
                  tags: (sub.sub_topic_tags || [])
                    .map((st: any) => {
                      const tagObj = Array.isArray(st.tags) ? st.tags[0] : st.tags;
                      return tagObj && tagObj.id && tagObj.name
                        ? { id: tagObj.id, name: tagObj.name }
                        : null;
                    })
                    .filter(Boolean),
                }))
                .sort((a: any, b: any) => a.name.localeCompare(b.name)),
            }))
            .sort((a: any, b: any) => a.name.localeCompare(b.name)),
        }))
        .sort((a: any, b: any) => a.name.localeCompare(b.name));

      return {
        id: subject.id,
        name: subject.name,
        hods,
        sections,
      };
    });
  }


}