import { z } from 'zod';

export const SubjectSchema = z.object({
  name: z.string().min(2, { message: "Subject name must be at least 2 characters long." }),
});

export type SubjectInput = z.infer<typeof SubjectSchema>;