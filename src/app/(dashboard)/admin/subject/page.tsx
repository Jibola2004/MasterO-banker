import { connection } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { SubjectManager } from './subject-manager';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';

async function SubjectContent() {
  await connection();

  const supabase = await createServerSupabaseClient();
  const taxonomyRepository = new TaxonomyRepository(supabase);
  const taxonomyService = new TaxonomyService(taxonomyRepository);

  const subjects = await taxonomyService.getSubjectsWithAssignedStaff();

  return <SubjectManager subjects={subjects || []} />;
}

export default function AdminSubjectsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Subject Management
        </h1>
        <p className="mt-1 text-gray-500">
          Create, edit, or delete academic subjects and view the Teachers and HODs assigned to each department.
        </p>
      </div>

      <DynamicSuspense
        fallback={
          <div className="rounded-xl border bg-white p-12 text-center text-sm text-gray-500">
            Loading subjects and assigned educators...
          </div>
        }
      >
        <SubjectContent />
      </DynamicSuspense>
    </div>
  );
}