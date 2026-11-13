import { AdminRepository } from '@/repositories/admin.repository';
import { AssignRoleSchema, type AssignRoleInput } from '@/core/schemas/admin.schema';

export class AdminService {
  private adminRepository: AdminRepository;

  constructor(adminRepository: AdminRepository) {
    this.adminRepository = adminRepository;
  }

  async getDashboardUsers() {
    return await this.adminRepository.getUsersWithRolesAndSubjects();
  }

  async getAvailableRoles() {
    return await this.adminRepository.getRoles();
  }

  async assignUserRole(input: AssignRoleInput) {
    // 1. Validate incoming data
    const validatedData = AssignRoleSchema.safeParse(input);
    
    if (!validatedData.success) {
      // Using .error.issues[0].message per your correction
      throw new Error(validatedData.error.issues[0].message);
    }

    // 2. Execute repository mutation
    await this.adminRepository.assignRole(
      validatedData.data.userId, 
      validatedData.data.roleId
    );
    
    return { success: true };
  }
}