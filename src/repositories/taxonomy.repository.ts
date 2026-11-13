import { SupabaseClient } from '@supabase/supabase-js';

export class TaxonomyRepository {
  private supabase: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabase = supabaseClient;
  }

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

  async createSubject(name: string) {
    const { data, error } = await this.supabase
      .from('subjects')
      .insert([{ name }])
      .select()
      .single();

    if (error) {
      console.error('[TaxonomyRepository.createSubject] Error:', error.message);
      if (error.code === '23505') { // Postgres unique violation code
        throw new Error('A subject with this name already exists.');
      }
      throw new Error('Failed to create subject.');
    }
    return data;
  }
}