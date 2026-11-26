import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { QuestionRepository } from '@/repositories/question.repository';
import { QuestionService } from '@/services/question.service';
import { QuestionForm } from './question-form';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';

async function EditorContent({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  await connection();

  const resolvedParams = await searchParams;
  const existingId = resolvedParams?.id;

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const userRepository = new UserRepository(supabase);
  const role = await userRepository.getUserRole(user.id);

  let allowedSubjectIds: string[] | undefined = undefined;
  if (role !== 'Admin' && role !== 'Superuser') {
    const assigned = await userRepository.getUserAssignedSubjects(user.id);
    allowedSubjectIds = assigned.map((s) => s.id);
  }

  const taxonomyRepository = new TaxonomyRepository(supabase);
  const taxonomyService = new TaxonomyService(taxonomyRepository);
  const curriculum = await taxonomyService.getEditorCurriculumTrees(allowedSubjectIds);

  let initialData: any = undefined;
  if (existingId) {
    const questionRepository = new QuestionRepository(supabase);
    const questionService = new QuestionService(questionRepository);
    const rawQuestion = await questionService.getQuestionById(existingId);

    if (rawQuestion) {
      const meta =
        typeof rawQuestion.qti_metadata === 'string'
          ? JSON.parse(rawQuestion.qti_metadata)
          : rawQuestion.qti_metadata || {};

      initialData = {
        type: rawQuestion.type,
        subjectId: rawQuestion.subject_id || '',
        sectionId: rawQuestion.section_id || '',
        topicId: rawQuestion.topic_id || '',
        subTopicId: rawQuestion.sub_topic_id || '',
        difficulty: meta.difficulty || rawQuestion.difficulty || 'medium',
        tags: meta.tags || [],
        timeLimitSeconds: meta.timeLimitSeconds ?? 60,
        explanation: meta.explanation || '',
        content: meta.content || '',
        options: meta.options || [
          { id: 'A', text: '', isCorrect: true },
          { id: 'B', text: '', isCorrect: false },
        ],
        correctAnswer: meta.correctAnswer ?? true,
        acceptableAnswers: (meta.acceptableAnswers || ['']).map((v: string) => ({
          value: v,
        })),
        caseSensitive: meta.caseSensitive ?? false,
        modelAnswer: meta.modelAnswer || '',
        wordLimit: meta.wordLimit ?? undefined,
        markingPoints:
          Array.isArray(meta.markingPoints) && meta.markingPoints.length > 0
            ? meta.markingPoints.map((v: string) => ({ value: v }))
            : [{ value: '' }],
      };
    }
  }

  return (
    <QuestionForm
      key={existingId || 'new'}
      curriculum={curriculum || []}
      initialData={initialData}
      existingId={existingId}
    />
  );
}

export default function EditorPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Question Authoring Engine
        </h1>
        <p className="mt-2 text-gray-500">
          Select a Subject, Section, Topic, and Subtopic to automatically load curriculum tags, then author your question.
        </p>
      </div>

      <DynamicSuspense
        fallback={
          <div className="rounded-xl border bg-white p-12 text-center text-sm text-gray-500">
            Loading authoring engine...
          </div>
        }
      >
        <EditorContent searchParams={searchParams} />
      </DynamicSuspense>
    </div>
  );
}