import { connection } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { RegisterForm } from './register-form';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';

async function RegisterContent() {
  await connection();
  const supabase = await createServerSupabaseClient();
  const taxonomyRepository = new TaxonomyRepository(supabase);
  const taxonomyService = new TaxonomyService(taxonomyRepository);
  const subjects = await taxonomyService.getAllSubjects();

  return <RegisterForm subjects={subjects || []} />;
}

export default function RegisterPage() {
  return (
    <DynamicSuspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gray-50 text-sm text-gray-500">
          Loading registration form...
        </div>
      }
    >
      <RegisterContent />
    </DynamicSuspense>
  );
}