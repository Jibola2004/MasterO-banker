import { connection } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';
import { OverallCurriculumViewer } from './overall-curriculum-viewer';
import OverallCurriculumLoading from './loading';

async function OverallCurriculumContent() {
  await connection();
  const supabase = await createServerSupabaseClient();
  const taxonomyRepository = new TaxonomyRepository(supabase);
  const taxonomyService = new TaxonomyService(taxonomyRepository);

  const subjects = await taxonomyService.getOverallCurriculum();
  return <OverallCurriculumViewer subjects={subjects} />;
}

export default function OverallCurriculumPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Overall Curriculum
        </h1>
        <p className="mt-1 text-gray-500">
          Read-only institutional view of all subjects, assigned HODs, sections, topics, and subtopics.
        </p>
      </div>

      <DynamicSuspense fallback={<OverallCurriculumLoading />}>
        <OverallCurriculumContent />
      </DynamicSuspense>
    </div>
  );
}