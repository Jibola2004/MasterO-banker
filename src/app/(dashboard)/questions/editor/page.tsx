import { connection } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { QuestionRepository } from '@/repositories/question.repository';
import { QuestionService } from '@/services/question.service';
import { QuestionForm } from './question-form';

export default async function EditorPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  await connection();
  const { id } = await searchParams;

  const supabase = await createServerSupabaseClient();
  
  // 1. Fetch Taxonomy
  const taxonomyRepository = new TaxonomyRepository(supabase);
  const taxonomyService = new TaxonomyService(taxonomyRepository);
  const subjects = await taxonomyService.getAllSubjects();

  // 2. Fetch Existing Question Data (if editing)
  let initialData = null;
  let existingId = null;

  if (id) {
    const questionRepository = new QuestionRepository(supabase);
    const questionService = new QuestionService(questionRepository);
    
    try {
      const rawQuestion = await questionService.getQuestionById(id);
      const metadata = typeof rawQuestion.qti_metadata === 'string' 
        ? JSON.parse(rawQuestion.qti_metadata) 
        : rawQuestion.qti_metadata;

      existingId = rawQuestion.id;
      
      // Map JSONB strictly back to our React Hook Form flat values
      initialData = {
        type: rawQuestion.type,
        subjectId: rawQuestion.subject_id,
        difficulty: metadata.difficulty || 'medium',
        tags: metadata.tags || [],
        content: metadata.content || '',
        options: metadata.options || [
          { id: 'A', text: '', isCorrect: true },
          { id: 'B', text: '', isCorrect: false }
        ],
        correctAnswer: metadata.correctAnswer ?? true,
        // Map string[] back to { value: string }[] for useFieldArray
        acceptableAnswers: metadata.acceptableAnswers 
          ? metadata.acceptableAnswers.map((ans: string) => ({ value: ans }))
          : [{ value: '' }],
      };
    } catch (e) {
      console.error("Failed to load question for editing.", e);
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
            : 'Draft new questions using rich text, LaTeX equations, and inline images.'}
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