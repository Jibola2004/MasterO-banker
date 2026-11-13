import { createServerSupabaseClient } from '@/lib/supabase/server';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { SubjectForm } from './subject-form';

export default async function TaxonomyPage() {
  const supabase = await createServerSupabaseClient();
  const taxonomyRepository = new TaxonomyRepository(supabase);
  const taxonomyService = new TaxonomyService(taxonomyRepository);

  // Fetch subjects server-side
  const subjects = await taxonomyService.getAllSubjects();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Taxonomy Management
        </h1>
        <p className="text-gray-500">
          Manage the global list of Subjects, Topics, and Subtopics.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
        {/* Left Column: Form */}
        <div className="md:col-span-1">
          <SubjectForm />
        </div>

        {/* Right Column: Data Display */}
        <div className="md:col-span-2">
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold text-gray-900">Existing Subjects</h3>
            
            {subjects && subjects.length > 0 ? (
              <ul className="divide-y divide-gray-200 rounded-md border">
                {subjects.map((subject: any) => (
                  <li key={subject.id} className="flex items-center justify-between p-4 hover:bg-gray-50">
                    <span className="font-medium text-gray-900">{subject.name}</span>
                    <span className="text-xs text-gray-400">
                      {new Date(subject.created_at).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-md border border-dashed p-8 text-center text-sm text-gray-500">
                No subjects found. Create your first subject to get started.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}