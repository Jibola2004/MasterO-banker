import { z } from 'zod';

export const SubjectSchema = z.object({
  name: z.string().min(2, { message: 'Subject name must be at least 2 characters long.' }),
});

export type SubjectInput = z.infer<typeof SubjectSchema>;

export const UpdateSubjectSchema = z.object({
  id: z.string().uuid({ message: 'Invalid subject ID.' }),
  name: z.string().min(2, { message: 'Subject name must be at least 2 characters long.' }),
});

export type UpdateSubjectInput = z.infer<typeof UpdateSubjectSchema>;

export const EntityIdSchema = z.string().uuid({ message: 'Invalid record ID.' });

export const TopicSchema = z.object({
  subjectId: z.string().uuid({ message: 'A valid subject is required.' }),
  name: z.string().min(2, { message: 'Topic name must be at least 2 characters long.' }),
});

export type TopicInput = z.infer<typeof TopicSchema>;

export const UpdateTopicSchema = z.object({
  id: z.string().uuid({ message: 'Invalid topic ID.' }),
  name: z.string().min(2, { message: 'Topic name must be at least 2 characters long.' }),
});

export type UpdateTopicInput = z.infer<typeof UpdateTopicSchema>;

export const SubTopicSchema = z.object({
  topicId: z.string().uuid({ message: 'A valid topic is required.' }),
  name: z.string().min(2, { message: 'Subtopic name must be at least 2 characters long.' }),
});

export type SubTopicInput = z.infer<typeof SubTopicSchema>;

export const UpdateSubTopicSchema = z.object({
  id: z.string().uuid({ message: 'Invalid subtopic ID.' }),
  name: z.string().min(2, { message: 'Subtopic name must be at least 2 characters long.' }),
});

export type UpdateSubTopicInput = z.infer<typeof UpdateSubTopicSchema>;

export const ApproveTeacherSchema = z.object({
  userId: z.string().uuid({ message: 'Invalid applicant user ID.' }),
  subjectId: z.string().uuid({ message: 'Invalid subject ID.' }),
});

export type ApproveTeacherInput = z.infer<typeof ApproveTeacherSchema>;