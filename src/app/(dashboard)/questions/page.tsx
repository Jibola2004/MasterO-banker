import { Suspense } from 'react';
import { connection } from 'next/server';
import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { QuestionRepository } from '@/repositories/question.repository';
import { QuestionService } from '@/services/question.service';
import { DataTable } from './data-table';
import { columns } from './columns';
import { Button } from '@/components/ui/button';

// 1. Dynamic data-fetching component isolated inside Suspense
async function QuestionsDataSection() {
  // Opt into dynamic request-time rendering inside the Suspense boundary
  await connection();

  // Instantiate Dependencies
  const supabase = await createServerSupabaseClient();
  const questionRepository = new QuestionRepository(supabase);
  const questionService = new QuestionService(questionRepository);

  // Fetch the Data via the Service Layer
  const questions = await questionService.getDashboardQuestions();

  return <DataTable columns={columns} data={questions || []} />;
}

// 2. Static Page Shell (Prerenders immediately without blocking)
export default function QuestionsPage() {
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

      {/* 3. Stream the dynamic table */}
      <Suspense
        fallback={
          <div className="rounded-md border bg-white p-12 text-center text-sm text-gray-500">
            Loading question repository...
          </div>
        }
      >
        <QuestionsDataSection />
      </Suspense>
    </div>
  );
}