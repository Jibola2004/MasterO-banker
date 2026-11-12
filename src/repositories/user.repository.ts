import { SupabaseClient } from '@supabase/supabase-js';

export class UserRepository {
  private supabase: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabase = supabaseClient;
  }

  async getUserRole(userId: string): Promise<string | null> {
    // 1. Changed .single() to .maybeSingle() to prevent errors on empty results
    const { data, error } = await this.supabase
      .from('user_roles')
      .select(`
        roles (
          name
        )
      `)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.error('[UserRepository.getUserRole] Error:', error.message);
      throw new Error('Failed to retrieve user role from the database.');
    }

    // 2. Safely handle users who have no role assigned yet
    if (!data || !data.roles) {
      return null;
    }

    const roleName = Array.isArray(data.roles) 
      ? data.roles[0]?.name 
      : (data.roles as { name: string }).name;

    return roleName || null;
  }
}