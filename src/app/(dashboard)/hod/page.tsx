import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { UserRepository } from '@/repositories/user.repository';
import { HodRepository } from '@/repositories/hod.repository';
import { HodService } from '@/services/hod.service';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { HodWorkspace } from './hod-workspace';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';

async function HodContent() {
  await connection();

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const userRepository = new UserRepository(supabase);
  const role = await userRepository.getUserRole(user.id);

  // Admins/Superusers see all subjects; HODs see their assigned subjects
  let subjectIds: string[] = [];
  if (role === 'Admin' || role === 'Superuser') {
    const taxonomyRepo = new TaxonomyRepository(supabase);
    const allSubjects = await taxonomyRepo.getSubjects();
    subjectIds = (allSubjects || []).map((s: any) => s.id);
  } else {
    const assigned = await userRepository.getUserAssignedSubjects(user.id);
    subjectIds = assigned.map((s) => s.id);
  }

  const hodRepository = new HodRepository(supabase);
  const hodService = new HodService(hodRepository);
  const taxonomyRepository = new TaxonomyRepository(supabase);
  const taxonomyService = new TaxonomyService(taxonomyRepository);

  const [applicants, curriculum] = await Promise.all([
    hodService.getPendingApplicants(subjectIds),
    taxonomyService.getDepartmentCurriculum(subjectIds),
  ]);

  return (
    <HodWorkspace
      applicants={applicants || []}
      curriculum={curriculum || []}
    />
  );
}

export default function HodDashboardPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Head of Department (HOD) Panel
        </h1>
        <p className="mt-1 text-gray-500">
          Import syllabi, manage Sections, Topics, Subtopics, and Tags, and approve pending Teacher applications.
        </p>
      </div>

      <DynamicSuspense
        fallback={
          <div className="rounded-xl border bg-white p-12 text-center text-sm text-gray-500">
            Loading department workspace...
          </div>
        }
      >
        <HodContent />
      </DynamicSuspense>
    </div>
  );
}