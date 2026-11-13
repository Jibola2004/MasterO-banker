import { z } from 'zod';

export const AssignRoleSchema = z.object({
  userId: z.string().uuid({ message: "Invalid user ID." }),
  roleId: z.string().uuid({ message: "Please select a valid role." }),
});

export type AssignRoleInput = z.infer<typeof AssignRoleSchema>;