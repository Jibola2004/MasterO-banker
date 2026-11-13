import { z } from 'zod';

export const UserSubjectSchema = z.object({
  userId: z.string().uuid({ message: "Invalid user ID." }),
  subjectId: z.string().uuid({ message: "Please select a valid subject." }),
});

export type UserSubjectInput = z.infer<typeof UserSubjectSchema>;