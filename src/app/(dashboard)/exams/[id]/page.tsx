import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { ExamRepository } from '@/repositories/exam.repository';
import { ExamGeneratorService } from '@/services/exam-generator.service';
import { ExamExportService } from '@/services/exam-export.service';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';
import { Button } from '@/components/ui/button';
import { ExamPaperEditor } from './exam-paper-editor';

async function ExamDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const userRepository = new UserRepository(supabase);
  const role = await userRepository.getUserRole(user.id);

  if (!role || role === 'Unassigned') {
    redirect('/pending-approval');
  }

  const { data: userProfile } = await supabase
    .from('users')
    .select('school_id')
    .eq('id', user.id)
    .single();

  const isPrivilegedAdmin =
    role === 'Superuser' || role === 'Admin' || role === 'exam_officer';

  const assignedSubjects = isPrivilegedAdmin
    ? []
    : await userRepository.getUserAssignedSubjects(user.id);

  const actor = {
    id: user.id,
    role,
    schoolId: userProfile?.school_id ?? null,
    assignedSubjectIds: assignedSubjects.map((s) => s.id),
  };

  const generatorService = new ExamGeneratorService(new ExamRepository(supabase));
  const detail = await generatorService.getExamDetail(id, actor);

  const exportService = new ExamExportService();
  const initialBundle = exportService.renderExamDocuments({
    exam: detail.exam,
    sections: detail.sections,
    examQuestions: detail.examQuestions,
    variant: null,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              {detail.exam.title}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                detail.exam.status === 'finalized'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {detail.exam.status}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {detail.exam.subjects?.name} • {detail.exam.total_marks} Total Marks
            {detail.exam.duration_minutes
              ? ` • ${detail.exam.duration_minutes} mins`
              : ''}
          </p>
        </div>

        <Link href="/exams">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back to Exams
          </Button>
        </Link>
      </div>

      <ExamPaperEditor detail={detail} initialBundle={initialBundle} />
    </div>
  );
}

export default function ExamDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <DynamicSuspense
        fallback={
          <div className="rounded-xl border bg-white p-12 text-center text-sm text-gray-500">
            Loading exam paper &amp; A4 previewer...
          </div>
        }
      >
        <ExamDetailContent params={params} />
      </DynamicSuspense>
    </div>
  );
}