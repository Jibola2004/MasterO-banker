import { connection } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { RegisterForm } from './register-form';

export default async function RegisterPage() {
  await connection();

  const supabase = await createServerSupabaseClient();
  const taxonomyRepository = new TaxonomyRepository(supabase);
  const taxonomyService = new TaxonomyService(taxonomyRepository);

  const subjects = await taxonomyService.getAllSubjects();

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <RegisterForm subjects={subjects || []} />
    </div>
  );
}