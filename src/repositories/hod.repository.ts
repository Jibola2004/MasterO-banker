import { SupabaseClient } from '@supabase/supabase-js';

export class HodRepository {
  private supabase: SupabaseClient;

  constructor(supabaseClient: SupabaseClient) {
    this.supabase = supabaseClient;
  }

  /**
   * Fetches all Unassigned users who requested one of the HOD's assigned subjects.
   */
  async getPendingApplicantsForSubjects(subjectIds: string[]) {
    if (!subjectIds || subjectIds.length === 0) {
      return [];
    }

    const { data, error } = await this.supabase
      .from('users')
      .select(`
        id,
        full_name,
        email,
        requested_subject_id,
        subjects!users_requested_subject_id_fkey ( id, name ),
        user_roles (
          roles ( name )
        )
      `)
      .in('requested_subject_id', subjectIds);

    if (error) {
      console.error('[HodRepository.getPendingApplicantsForSubjects] Error:', error.message);
      throw new Error('Failed to fetch pending teacher applicants.');
    }

    // Filter strictly to users who currently hold the 'Unassigned' role
    return (data || [])
      .filter((u: any) => {
        const roleObj = u.user_roles?.[0]?.roles;
        const roleName = Array.isArray(roleObj) ? roleObj[0]?.name : roleObj?.name;
        return roleName === 'Unassigned';
      })
      .map((u: any) => {
        const subObj = Array.isArray(u.subjects) ? u.subjects[0] : u.subjects;
        return {
          id: u.id,
          fullName: u.full_name,
          email: u.email,
          requestedSubjectId: u.requested_subject_id,
          requestedSubjectName: subObj?.name || 'Unknown Subject',
        };
      });
  }

  /**
   * Promotes an Unassigned user to 'Teacher', assigns them to the subject in user_subjects,
   * and clears their pending requested_subject_id.
   */
 async approveApplicantAsTeacher(userId: string, subjectId: string) {
    // 1. Lookup 'Teacher' role ID
    const { data: roleData, error: roleError } = await this.supabase
      .from('roles')
      .select('id')
      .eq('name', 'Teacher')
      .single();

    if (roleError || !roleData) {
      throw new Error('Teacher role is not configured in the database.');
    }

    // 2. Replace 'Unassigned' role with 'Teacher'
    const { error: deleteRoleError } = await this.supabase
      .from('user_roles')
      .delete()
      .eq('user_id', userId);

    if (deleteRoleError) {
      console.error('[HodRepository.approveApplicantAsTeacher] Role delete error:', deleteRoleError.message);
      throw new Error(`Failed to clear existing role: ${deleteRoleError.message}`);
    }

    const { error: insertRoleError } = await this.supabase
      .from('user_roles')
      .insert([{ user_id: userId, role_id: roleData.id }]);

    if (insertRoleError) {
      console.error('[HodRepository.approveApplicantAsTeacher] Role update error:', insertRoleError.message);
      throw new Error(`Failed to promote user to Teacher: ${insertRoleError.message}`);
    }

    // 3. Map user to the approved subject
    const { error: subjectError } = await this.supabase
      .from('user_subjects')
      .insert([{ user_id: userId, subject_id: subjectId }]);

    if (subjectError && subjectError.code !== '23505') {
      console.error('[HodRepository.approveApplicantAsTeacher] Subject link error:', subjectError.message);
      throw new Error(`Failed to assign subject to the new Teacher: ${subjectError.message}`);
    }

    // 4. Clear requested_subject_id
    const { error: userUpdateError } = await this.supabase
      .from('users')
      .update({ requested_subject_id: null })
      .eq('id', userId);

    if (userUpdateError) {
      console.error('[HodRepository.approveApplicantAsTeacher] User update error:', userUpdateError.message);
    }
  }
}