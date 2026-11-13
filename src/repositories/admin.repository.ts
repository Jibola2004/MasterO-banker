import { SupabaseClient } from '@supabase/supabase-js';

export class AdminRepository {
  private supabase: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabase = supabaseClient;
  }

  async getUsersWithRolesAndSubjects() {
    const { data, error } = await this.supabase
      .from('users')
      .select(`
        id,
        full_name,
        email,
        status,
        user_roles(roles(id, name)),
        user_subjects(subjects(id, name))
      `)
      .order('full_name');

    if (error) {
      console.error('[AdminRepository.getUsers] Error:', error.message);
      throw new Error('Failed to retrieve users.');
    }
    return data;
  }

  async getRoles() {
    const { data, error } = await this.supabase
      .from('roles')
      .select('id, name')
      .order('name');
      
    if (error) {
      console.error('[AdminRepository.getRoles] Error:', error.message);
      throw new Error('Failed to retrieve available roles.');
    }
    return data;
  }

  async assignRole(userId: string, roleId: string) {
    // Remove any existing role first to ensure a strict 1:1 mapping per our RBAC design
    await this.supabase.from('user_roles').delete().eq('user_id', userId);
    
    const { error } = await this.supabase
      .from('user_roles')
      .insert([{ user_id: userId, role_id: roleId }]);

    if (error) {
      console.error('[AdminRepository.assignRole] Error:', error.message);
      throw new Error('Failed to assign the new role.');
    }
  }
}