import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { QuestionRepository } from '@/repositories/question.repository';
import { QuestionService } from '@/services/question.service';
import 'katex/dist/katex.min.css';

export default async function ViewQuestionPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();

  // Unwrap the Next.js 15 dynamic params Promise
  const { id } = await params;

  const supabase = await createServerSupabaseClient();
  const repository = new QuestionRepository(supabase);
  const service = new QuestionService(repository);

  let question;
  try {
    // Safely use the awaited id
    question = await service.getQuestionById(id);
  } catch (error) {
    return notFound();
  }

  // qti_metadata is JSONB. We parse its internal content safely.
  const metadata = typeof question.qti_metadata === 'string' 
    ? JSON.parse(question.qti_metadata) 
    : question.qti_metadata;

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6">
      <div className="flex flex-col space-y-2 border-b pb-4">
        <h1 className="text-3xl font-bold text-gray-900">Question Details</h1>
        <div className="flex space-x-4 text-sm text-gray-500">
          <span><strong>Subject:</strong> {question.subjects?.name}</span>
          <span><strong>Type:</strong> <span className="uppercase">{question.type}</span></span>
          <span><strong>Author:</strong> {question.users?.full_name}</span>
          <span>
            <strong>Status:</strong> 
            <span className={`ml-1 rounded px-2 py-0.5 text-xs text-white ${question.status === 'approved' ? 'bg-green-600' : 'bg-gray-500'}`}>
              {question.status}
            </span>
          </span>
        </div>
      </div>

      {/* Rich Text Content Rendering */}
      <div className="rounded-lg border bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Question Content</h2>
        <div 
          className="prose max-w-none text-gray-800"
          dangerouslySetInnerHTML={{ __html: metadata.content }}
        />
      </div>

      {/* Answer Options Rendering */}
      {metadata.options && metadata.options.length > 0 && (
        <div className="rounded-lg border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">Answer Options</h2>
          <ul className="space-y-3">
            {metadata.options.map((opt: any) => (
              <li 
                key={opt.id} 
                className={`flex items-center rounded-md border p-3 ${opt.isCorrect ? 'border-green-500 bg-green-50' : 'border-gray-200'}`}
              >
                <div className={`mr-4 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${opt.isCorrect ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
                  {opt.isCorrect ? '✓' : '✗'}
                </div>
                <span dangerouslySetInnerHTML={{ __html: opt.text }} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}