import { connection } from 'next/server';
import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { QuestionRepository } from '@/repositories/question.repository';
import { QuestionService } from '@/services/question.service';
import { DataTable } from './data-table';
import { columns } from './columns';
import { Button } from '@/components/ui/button';
import { BulkImportModal } from './bulk-import-modal';
import { BulkExportButton } from './bulk-export-button';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';

async function QuestionsDataSection() {
  await connection();

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const userRepository = new UserRepository(supabase);
  const questionRepository = new QuestionRepository(supabase);
  const questionService = new QuestionService(questionRepository);

  let allowedSubjectIds: string[] | undefined = undefined;

  if (user) {
    const role = await userRepository.getUserRole(user.id);
    if (role === 'Teacher') {
      const assignedSubjects = await userRepository.getUserAssignedSubjects(user.id);
      allowedSubjectIds = assignedSubjects.map((s) => s.id);
    }
  }

  const questions = await questionService.getDashboardQuestions(allowedSubjectIds);

  return <DataTable columns={columns} data={questions || []} />;
}

export default function QuestionsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Question Repository
          </h1>
          <p className="mt-1 text-gray-500">
            Manage, filter, and review academic questions within your assigned curriculum.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <BulkExportButton />
          <BulkImportModal />
          <Link href="/questions/editor">
            <Button>+ Draft New Question</Button>
          </Link>
        </div>
      </div>

      <DynamicSuspense
        fallback={
          <div className="rounded-md border bg-white p-12 text-center text-sm text-gray-500">
            Loading question repository...
          </div>
        }
      >
        <QuestionsDataSection />
      </DynamicSuspense>
    </div>
  );
}