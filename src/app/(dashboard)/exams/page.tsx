import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { ExamRepository } from '@/repositories/exam.repository';
import { ExamBlueprintService } from '@/services/exam-blueprint.service';
import { ExamGeneratorService } from '@/services/exam-generator.service';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';
import { Button } from '@/components/ui/button';
import { ExamsWorkspace } from './exams-workspace';


async function ExamsContent() {
  await connection();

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

  if (!userProfile?.school_id) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-8 text-center">
        <h2 className="text-lg font-bold text-amber-900">
          Account Not Linked to a School
        </h2>
        <p className="mt-2 text-sm text-amber-800">
          Your user profile does not have a <code>school_id</code> assigned yet. Link your user to a school in Supabase or ask an Admin to assign your school before generating exams.
        </p>
      </div>
    );
  }

  const isPrivilegedAdmin =
    role === 'Superuser' || role === 'Admin' || role === 'exam_officer';

  const taxonomyService = new TaxonomyService(new TaxonomyRepository(supabase));
  const [allSubjects, assignedSubjects] = await Promise.all([
    taxonomyService.getAllSubjects(),
    isPrivilegedAdmin ? Promise.resolve([]) : userRepository.getUserAssignedSubjects(user.id),
  ]);

  const availableSubjects = isPrivilegedAdmin ? allSubjects || [] : assignedSubjects || [];

  const actor = {
    id: user.id,
    role,
    schoolId: userProfile.school_id,
    assignedSubjectIds: assignedSubjects.map((s) => s.id),
  };

  const examRepo = new ExamRepository(supabase);
  const blueprintService = new ExamBlueprintService(examRepo);
  const generatorService = new ExamGeneratorService(examRepo);

  const [school, blueprints, exams] = await Promise.all([
    blueprintService.getSchoolHeaderSettings(userProfile.school_id),
    blueprintService.getBlueprints(actor),
    generatorService.getSchoolExams(actor),
  ]);

  return (
    <ExamsWorkspace
      school={school}
      subjects={availableSubjects}
      blueprints={blueprints}
      exams={exams}
      role={role}
    />
  );
}

export default function ExamsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Exam &amp; Quiz Paper Generator
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Build reusable blueprints, assemble WAEC or school exams from approved questions, and export print-ready A4 papers &amp; marking schemes.
          </p>
        </div>

        <Link href="/questions">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Question Repository
          </Button>
        </Link>
      </div>

      <DynamicSuspense
        fallback={
          <div className="rounded-xl border bg-white p-12 text-center text-sm text-gray-500">
            Loading exam generator workspace...
          </div>
        }
      >
        <ExamsContent />
      </DynamicSuspense>
    </div>
  );
}