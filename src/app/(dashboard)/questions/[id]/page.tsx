import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Clock, Lightbulb } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { QuestionRepository } from '@/repositories/question.repository';
import { QuestionService } from '@/services/question.service';
import { Button } from '@/components/ui/button';
import { DynamicSuspense } from '@/components/shared/dynamic-suspense';
import { KatexHtml } from '@/components/shared/katex-html';
import 'katex/dist/katex.min.css';

async function ViewQuestionContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;

  const supabase = await createServerSupabaseClient();
  const repository = new QuestionRepository(supabase);
  const service = new QuestionService(repository);

  let question;
  try {
    question = await service.getQuestionById(id);
  } catch (error) {
    return notFound();
  }

  const metadata =
    typeof question.qti_metadata === 'string'
      ? JSON.parse(question.qti_metadata)
      : question.qti_metadata || {};

  const timeLimitSeconds = metadata.timeLimitSeconds ?? 60;
  const explanation = metadata.explanation || '';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top Back & Edit Actions */}
      <div className="flex items-center justify-between">
        <Link href="/questions">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back to Repository
          </Button>
        </Link>

        <Link href={`/questions/editor?id=${question.id}`}>
          <Button size="sm">Edit Question</Button>
        </Link>
      </div>

      {/* Header Metadata Bar */}
      <div className="flex flex-col space-y-3 border-b pb-4">
        <h1 className="text-3xl font-bold text-gray-900">Question Details</h1>
        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
          <span>
            <strong>Subject:</strong> {question.subjects?.name}
          </span>
          <span>
            <strong>Type:</strong>{' '}
            <span className="uppercase">{question.type}</span>
          </span>
          <span>
            <strong>Author:</strong> {question.users?.full_name}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
            <Clock className="h-3.5 w-3.5" />
            {timeLimitSeconds}s Time Limit
          </span>
          <span>
            <strong>Status:</strong>
            <span
              className={`ml-1.5 rounded px-2 py-0.5 text-xs font-medium capitalize text-white ${
                question.status === 'approved'
                  ? 'bg-green-600'
                  : question.status === 'pending'
                    ? 'bg-amber-600'
                    : 'bg-gray-500'
              }`}
            >
              {question.status}
            </span>
          </span>
        </div>
      </div>

      {/* Rich Text & KaTeX Content Rendering */}
      <div className="rounded-lg border bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          Question Content
        </h2>
        <KatexHtml html={metadata.content || ''} />
      </div>

      {/* MCQ Options Rendering */}
      {question.type === 'mcq' &&
        metadata.options &&
        metadata.options.length > 0 && (
          <div className="rounded-lg border bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              Answer Options
            </h2>
            <ul className="space-y-3">
              {metadata.options.map((opt: any) => (
                <li
                  key={opt.id}
                  className={`flex items-center rounded-md border p-3 ${
                    opt.isCorrect
                      ? 'border-green-500 bg-green-50'
                      : 'border-gray-200'
                  }`}
                >
                  <div
                    className={`mr-4 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      opt.isCorrect
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {opt.isCorrect ? '✓' : '✗'}
                  </div>
                  <span dangerouslySetInnerHTML={{ __html: opt.text }} />
                </li>
              ))}
            </ul>
          </div>
        )}

      {/* True / False Answer Rendering */}
      {question.type === 'true_false' && (
        <div className="rounded-lg border bg-white p-6 shadow-sm">
          <h2 className="mb-2 text-lg font-semibold text-gray-900">
            Correct Answer
          </h2>
          <span
            className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${
              metadata.correctAnswer
                ? 'bg-green-100 text-green-800'
                : 'bg-red-100 text-red-800'
            }`}
          >
            {metadata.correctAnswer ? 'True' : 'False'}
          </span>
        </div>
      )}

      {/* Short Answer Acceptable Responses Rendering */}
      {question.type === 'short_answer' &&
        Array.isArray(metadata.acceptableAnswers) && (
          <div className="rounded-lg border bg-white p-6 shadow-sm">
            <h2 className="mb-3 text-lg font-semibold text-gray-900">
              Acceptable Answers
            </h2>
            <div className="flex flex-wrap gap-2">
              {metadata.acceptableAnswers.map((ans: string, idx: number) => (
                <span
                  key={idx}
                  className="rounded-md border border-green-300 bg-green-50 px-3 py-1 text-sm font-medium text-green-800"
                >
                  {ans}
                </span>
              ))}
            </div>
          </div>
        )}

      {/* Answer Explanation Card */}
      {explanation && explanation.replace(/<[^>]*>/g, '').trim() !== '' && (
        <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-6 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-amber-900">
            <Lightbulb className="h-5 w-5 text-amber-600" />
            Answer Explanation
          </h2>
          <KatexHtml html={explanation} />
        </div>
      )}
    </div>
  );
}

export default function ViewQuestionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <DynamicSuspense
      fallback={
        <div className="mx-auto max-w-4xl rounded-xl border bg-white p-12 text-center text-sm text-gray-500">
          Loading question details...
        </div>
      }
    >
      <ViewQuestionContent params={params} />
    </DynamicSuspense>
  );
}