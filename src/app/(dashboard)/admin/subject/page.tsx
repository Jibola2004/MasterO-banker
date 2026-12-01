import { connection } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { SubjectManager } from './subject-manager';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';
import SubjectsLoading from './loading';

async function SubjectsContent() {
  await connection();
  const supabase = await createServerSupabaseClient();
  const taxonomyRepository = new TaxonomyRepository(supabase);
  const taxonomyService = new TaxonomyService(taxonomyRepository);

  const subjects = await taxonomyService.getSubjectsWithAssignedStaff();
  return <SubjectManager subjects={subjects} />;
}

export default function SubjectsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Subject Management
        </h1>
        <p className="mt-1 text-gray-500">
          Create institutional subjects, filter coverage, and inspect assigned HODs and Teachers.
        </p>
      </div>

      <DynamicSuspense fallback={<SubjectsLoading />}>
        <SubjectsContent />
      </DynamicSuspense>
    </div>
  );
}