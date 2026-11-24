import { connection } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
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
  const { id } = await searchParams;

  const supabase = await createServerSupabaseClient();

  const taxonomyRepository = new TaxonomyRepository(supabase);
  const taxonomyService = new TaxonomyService(taxonomyRepository);
  const subjects = await taxonomyService.getAllSubjects();

  let initialData = null;
  let existingId = null;

  if (id) {
    const questionRepository = new QuestionRepository(supabase);
    const questionService = new QuestionService(questionRepository);

    try {
      const rawQuestion = await questionService.getQuestionById(id);
      const metadata =
        typeof rawQuestion.qti_metadata === 'string'
          ? JSON.parse(rawQuestion.qti_metadata)
          : rawQuestion.qti_metadata;

      existingId = rawQuestion.id;

      initialData = {
        type: rawQuestion.type,
        subjectId: rawQuestion.subject_id,
        difficulty: metadata.difficulty || 'medium',
        tags: metadata.tags || [],
        timeLimitSeconds: metadata.timeLimitSeconds ?? 60,
        explanation: metadata.explanation || '',
        content: metadata.content || '',
        options: metadata.options || [
          { id: 'A', text: '', isCorrect: true },
          { id: 'B', text: '', isCorrect: false },
        ],
        correctAnswer: metadata.correctAnswer ?? true,
        acceptableAnswers: metadata.acceptableAnswers
          ? metadata.acceptableAnswers.map((ans: string) => ({ value: ans }))
          : [{ value: '' }],
      };
    } catch (e) {
      console.error('Failed to load question for editing.', e);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          {existingId ? 'Edit Question' : 'Question Authoring Engine'}
        </h1>
        <p className="mt-2 text-gray-500">
          {existingId
            ? 'Update your existing question. Editing an approved question will safely generate a new draft version.'
            : 'Draft new questions using rich text, LaTeX equations, inline images, time limits, and answer explanations.'}
        </p>
      </div>

      <QuestionForm
        subjects={subjects || []}
        initialData={initialData}
        existingId={existingId}
      />
    </div>
  );
}

export default function EditorPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  return (
    <DynamicSuspense
      fallback={
        <div className="mx-auto max-w-5xl rounded-xl border bg-white p-12 text-center text-sm text-gray-500">
          Loading question editor...
        </div>
      }
    >
      <EditorContent searchParams={searchParams} />
    </DynamicSuspense>
  );
}