import { SupabaseClient } from '@supabase/supabase-js';

export class UserRepository {
  private supabase: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabase = supabaseClient;
  }
  /**
   * Fetches the assigned role name for a given user ID.
   */
  async getUserRole(userId: string): Promise<string | null> {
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

    if (!data || !data.roles) {
      return null;
    }

    const roleName = Array.isArray(data.roles)
      ? data.roles[0]?.name
      : (data.roles as { name: string }).name;

    return roleName || null;
  }

  /**
   * Creates a public.users record and assigns the default 'Unassigned' role.
   */
  async createUnassignedUserProfile(params: {
    userId: string;
    fullName: string;
    email: string;
    requestedSubjectId: string;
  }): Promise<void> {
    const { userId, fullName, email, requestedSubjectId } = params;

    // 1. Insert into public.users
    const { error: userError } = await this.supabase
      .from('users')
      .insert([
        {
          id: userId,
          full_name: fullName,
          email,
          status: 'active',
          requested_subject_id: requestedSubjectId,
        },
      ]);

    if (userError) {
      console.error('[UserRepository.createUnassignedUserProfile] User insert error:', userError.message);
      throw new Error('Failed to create user profile.');
    }

    // 2. Fetch the 'Unassigned' role ID
    const { data: roleData, error: roleLookupError } = await this.supabase
      .from('roles')
      .select('id')
      .eq('name', 'Unassigned')
      .single();

    if (roleLookupError || !roleData) {
      console.error('[UserRepository.createUnassignedUserProfile] Role lookup error:', roleLookupError?.message);
      throw new Error('Default Unassigned role is not configured in the database.');
    }

    // 3. Assign the 'Unassigned' role in user_roles
    const { error: assignError } = await this.supabase
      .from('user_roles')
      .insert([{ user_id: userId, role_id: roleData.id }]);

    if (assignError) {
      console.error('[UserRepository.createUnassignedUserProfile] Role assign error:', assignError.message);
      throw new Error('Failed to assign default role.');
    }
  }

  /**
   * Finds the subject name and email addresses of all HODs assigned to that subject.
   */
  async getHodContactsForSubject(subjectId: string): Promise<{
    subjectName: string;
    hodEmails: string[];
  }> {
    // 1. Get Subject Name
    const { data: subjectData } = await this.supabase
      .from('subjects')
      .select('name')
      .eq('id', subjectId)
      .maybeSingle();

    const subjectName = subjectData?.name || 'Requested Subject';

    // 2. Find users assigned to this subject who hold the 'HOD' role
    const { data: assignments, error } = await this.supabase
      .from('user_subjects')
      .select(`
        users (
          email,
          user_roles (
            roles ( name )
          )
        )
      `)
      .eq('subject_id', subjectId);

    if (error || !assignments) {
      console.error('[UserRepository.getHodContactsForSubject] Error:', error?.message);
      return { subjectName, hodEmails: [] };
    }

    const hodEmails: string[] = [];

    for (const row of assignments as any[]) {
      const userObj = Array.isArray(row.users) ? row.users[0] : row.users;
      if (!userObj?.email) continue;

      const userRoles = userObj.user_roles || [];
      const isHod = userRoles.some((ur: any) => {
        const rName = Array.isArray(ur.roles) ? ur.roles[0]?.name : ur.roles?.name;
        return rName === 'HOD';
      });

      if (isHod) {
        hodEmails.push(userObj.email);
      }
    }

    return { subjectName, hodEmails };
  }



/**
   * Retrieves all subjects assigned to a specific user (Teacher or HOD).
   */
  async getUserAssignedSubjects(userId: string): Promise<{ id: string; name: string }[]> {
    const { data, error } = await this.supabase
      .from('user_subjects')
      .select(`
        subjects (
          id,
          name
        )
      `)
      .eq('user_id', userId);

    if (error) {
      console.error('[UserRepository.getUserAssignedSubjects] Error:', error.message);
      throw new Error('Failed to retrieve user assigned subjects.');
    }

    if (!data) return [];

    return data
      .map((row: any) => (Array.isArray(row.subjects) ? row.subjects[0] : row.subjects))
      .filter((sub: any) => sub && sub.id && sub.name);
  }













}

/**
   * Retrieves all subjects assigned to a specific user (Teacher or HOD).
   */
