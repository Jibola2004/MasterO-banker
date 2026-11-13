import { SupabaseClient } from '@supabase/supabase-js';

export class UserSubjectRepository {
  private supabase: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabase = supabaseClient;
  }

  async assignSubjectToUser(userId: string, subjectId: string) {
    const { error } = await this.supabase
      .from('user_subjects')
      .insert([{ user_id: userId, subject_id: subjectId }]);

    if (error) {
      console.error('[UserSubjectRepository.assignSubject] Error:', error.message);
      if (error.code === '23505') { // Postgres unique violation
        throw new Error('User is already assigned to this subject.');
      }
      throw new Error('Failed to assign subject.');
    }
  }

  async removeSubjectFromUser(userId: string, subjectId: string) {
    const { error } = await this.supabase
      .from('user_subjects')
      .delete()
      .match({ user_id: userId, subject_id: subjectId });

    if (error) {
      console.error('[UserSubjectRepository.removeSubject] Error:', error.message);
      throw new Error('Failed to remove subject.');
    }
  }
}