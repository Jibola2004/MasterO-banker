import { AdminRepository } from '@/repositories/admin.repository';
import { AssignRoleSchema, type AssignRoleInput } from '@/core/schemas/admin.schema';

const ROLE_RANK: Record<string, number> = {
  Superuser: 4,
  Admin: 3,
  HOD: 2,
  Teacher: 1,
  Unassigned: 0,
};

export class AdminService {
  private adminRepository: AdminRepository;

  constructor(adminRepository: AdminRepository) {
    this.adminRepository = adminRepository;
  }

  /**
   * Fetches all users, hiding Superuser records from non-Superuser viewers.
   */
  async getDashboardUsers(actorRole?: string | null) {
    const users = await this.adminRepository.getUsersWithRolesAndSubjects();
    if (!users) return [];

    if (actorRole === 'Superuser') {
      return users;
    }

    // Hide Superuser details from Admins and lower roles
    return users.filter((user: any) => {
      const roleObj = user.user_roles?.[0]?.roles;
      const roleName = Array.isArray(roleObj) ? roleObj[0]?.name : roleObj?.name;
      return roleName !== 'Superuser';
    });
  }

  /**
   * Returns roles assignable by the currently logged-in actor.
   */
  async getAvailableRoles(actorRole?: string | null) {
    const roles = await this.adminRepository.getRoles();
    if (!roles) return [];

    // Nobody can assign the Superuser role via the UI
    const nonSuperuserRoles = roles.filter((r: any) => r.name !== 'Superuser');

    if (actorRole === 'Superuser' || actorRole === 'Admin') {
      return nonSuperuserRoles;
    }

    if (actorRole === 'HOD') {
      return nonSuperuserRoles.filter((r: any) => r.name === 'Teacher');
    }

    return [];
  }

  /**
   * Validates and enforces hierarchical role assignment permissions.
   */
  async assignUserRole(input: AssignRoleInput, actorRole: string | null) {
    const validatedData = AssignRoleSchema.safeParse(input);
    if (!validatedData.success) {
      throw new Error(validatedData.error.issues[0].message);
    }

    if (!actorRole || !(actorRole in ROLE_RANK) || ROLE_RANK[actorRole] < ROLE_RANK.HOD) {
      throw new Error('You do not have permission to assign user roles.');
    }

    // Fetch current users and roles to inspect the target user's current role and the requested role
    const [allUsers, allRoles] = await Promise.all([
      this.adminRepository.getUsersWithRolesAndSubjects(),
      this.adminRepository.getRoles(),
    ]);

    const targetUser = allUsers?.find((u: any) => u.id === validatedData.data.userId);
    if (!targetUser) {
      throw new Error('Target user not found.');
    }

    const currentRoleObj: any = targetUser.user_roles?.[0]?.roles;
    const targetCurrentRole: string =
      (Array.isArray(currentRoleObj) ? currentRoleObj[0]?.name : currentRoleObj?.name) ||
      'Unassigned';

    // Rule 1: Superuser accounts are immutable
    if (targetCurrentRole === 'Superuser') {
      throw new Error('Superuser account details and roles cannot be modified.');
    }

    const newRoleObj = allRoles?.find((r: any) => r.id === validatedData.data.roleId);
    if (!newRoleObj) {
      throw new Error('Selected role does not exist.');
    }

    const targetNewRole = newRoleObj.name;

    // Rule 2: Nobody can assign the Superuser role
    if (targetNewRole === 'Superuser') {
      throw new Error('The Superuser role cannot be assigned.');
    }

    // Rule 3: HOD can only promote Unassigned users to Teacher
    if (actorRole === 'HOD') {
      if (targetCurrentRole !== 'Unassigned' || targetNewRole !== 'Teacher') {
        throw new Error('HODs can only upgrade Unassigned users to Teacher.');
      }
    }

    // Rule 4: Actors cannot assign roles higher than their own privilege tier
    if (ROLE_RANK[targetNewRole] > ROLE_RANK[actorRole]) {
      throw new Error(`You cannot assign a role higher than ${actorRole}.`);
    }

    await this.adminRepository.assignRole(
      validatedData.data.userId,
      validatedData.data.roleId
    );

    return { success: true };
  }
}