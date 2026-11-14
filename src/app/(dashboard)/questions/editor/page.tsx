import { createServerSupabaseClient } from '@/lib/supabase/server';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { QuestionForm } from './question-form';
import { connection } from 'next/server';


export default async function EditorPage() {
  await connection();
  const supabase = await createServerSupabaseClient();
  const taxonomyRepository = new TaxonomyRepository(supabase);
  const taxonomyService = new TaxonomyService(taxonomyRepository);
  
  // Fetch subjects so the teacher can assign the question properly
  const subjects = await taxonomyService.getAllSubjects();

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Question Authoring Engine
        </h1>
        <p className="mt-2 text-gray-500">
          Draft new questions using rich text, LaTeX equations, and inline images. 
          Questions are saved as drafts until submitted for HOD approval.
        </p>
      </div>

      {/* Render the dynamic client form and pass in the fetched subjects */}
      <QuestionForm subjects={subjects || []} />
    </div>
  );
}