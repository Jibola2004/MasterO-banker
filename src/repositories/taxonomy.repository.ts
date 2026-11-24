import { SupabaseClient } from '@supabase/supabase-js';

export class TaxonomyRepository {
  private supabase: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabase = supabaseClient;
  }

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
  // TOPICS & SUBTOPICS (HOD Curriculum Management)
  // ============================================================================

  /**
   * Fetches subjects with nested topics and subtopics filtered to specific subject IDs.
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
        topics (
          id,
          name,
          sub_topics (
            id,
            name
          )
        )
      `)
      .in('id', subjectIds)
      .order('name');

    if (error) {
      console.error('[TaxonomyRepository.getCurriculumForSubjects] Error:', error.message);
      throw new Error('Failed to load department curriculum.');
    }

    return data || [];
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
}