import { connection } from 'next/server';
import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { QuestionRepository } from '@/repositories/question.repository';
import { QuestionService } from '@/services/question.service';
import { DataTable } from './data-table';
import { columns } from './columns';
import { Button } from '@/components/ui/button';

export default async function QuestionsPage() {
  // Opt into dynamic request-time rendering
  await connection();

  // 1. Instantiate Dependencies
  const supabase = await createServerSupabaseClient();
  const questionRepository = new QuestionRepository(supabase);
  const questionService = new QuestionService(questionRepository);

  // 2. Fetch the Data via the Service Layer
  const questions = await questionService.getDashboardQuestions();

  // 3. Render the UI
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Question Repository
          </h1>
          <p className="mt-1 text-gray-500">
            Manage, filter, and review academic questions.
          </p>
        </div>
        
        <Link href="/questions/editor">
          <Button>+ Draft New Question</Button>
        </Link>
      </div>

      <DataTable columns={columns} data={questions || []} />
    </div>
  );
}