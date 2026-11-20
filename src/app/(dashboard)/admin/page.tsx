import { connection } from 'next/server';
import Link from 'next/link';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { AdminRepository } from '@/repositories/admin.repository';
import { AdminService } from '@/services/admin.service';
import { TaxonomyRepository } from '@/repositories/taxonomy.repository';
import { TaxonomyService } from '@/services/taxonomy.service';
import { QuestionRepository } from '@/repositories/question.repository';
import { QuestionService } from '@/services/question.service';
import {
  Users,
  FolderTree,
  ArrowRight,
  ShieldCheck,
  BookOpen,
  FileQuestion,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export default async function AdminOverviewPage() {
  // Opt into request-time dynamic rendering for Next.js 16
  await connection();

  const supabase = await createServerSupabaseClient();

  // Instantiate Services
  const adminRepository = new AdminRepository(supabase);
  const adminService = new AdminService(adminRepository);
  const taxonomyRepository = new TaxonomyRepository(supabase);
  const taxonomyService = new TaxonomyService(taxonomyRepository);
  const questionRepository = new QuestionRepository(supabase);
  const questionService = new QuestionService(questionRepository);

  // Fetch live summary counts in parallel
  const [users, subjects, questions] = await Promise.all([
    adminService.getDashboardUsers(),
    taxonomyService.getAllSubjects(),
    questionService.getDashboardQuestions(),
  ]);

  const totalUsers = users?.length || 0;
  const activeUsers = users?.filter((u: any) => u.status === 'active').length || 0;
  const totalSubjects = subjects?.length || 0;
  const totalQuestions = questions?.length || 0;
  const pendingQuestions =
    questions?.filter((q: any) => q.status === 'pending').length || 0;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Administration Hub
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage institutional staff, curriculum taxonomy, and the central question bank.
          </p>
        </div>

        <Link href="/questions/editor">
          <Button className="gap-2 bg-blue-600 hover:bg-blue-700 text-white">
            <BookOpen className="h-4 w-4" />
            + Draft New Question
          </Button>
        </Link>
      </div>

      {/* Quick Metrics Overview */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Questions
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900">{totalQuestions}</span>
            <span className="text-xs font-medium text-amber-600">
              {pendingQuestions} pending review
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Registered Staff
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900">{totalUsers}</span>
            <span className="text-xs font-medium text-emerald-600">
              {activeUsers} active
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Active Subjects
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900">{totalSubjects}</span>
            <span className="text-xs text-slate-500">Curriculum roots</span>
          </div>
        </div>
      </div>

      {/* Navigation Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Card 1: Question Repository */}
        <Link
          href="/questions"
          className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition-all hover:border-emerald-500 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <FileQuestion className="h-6 w-6" />
              </div>
              <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                Datagrid & Bulk
              </span>
            </div>

            <h2 className="mt-6 text-xl font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
              Question Repository
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Browse, filter, review, and approve questions across all subjects, or perform bulk CSV/Excel imports and exports.
            </p>
          </div>

          <div className="mt-8 flex items-center text-sm font-semibold text-emerald-600">
            Open Question Table
            <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </div>
        </Link>

        {/* Card 2: Users & Roles */}
        <Link
          href="/admin/users"
          className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition-all hover:border-blue-500 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Users className="h-6 w-6" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                <ShieldCheck className="h-3.5 w-3.5 text-blue-600" /> RBAC
              </span>
            </div>

            <h2 className="mt-6 text-xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
              User & Role Management
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Manage registered educators, assign Superuser, Admin, HOD, or Teacher roles, and map staff to subjects.
            </p>
          </div>

          <div className="mt-8 flex items-center text-sm font-semibold text-blue-600">
            Manage Users & Roles
            <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </div>
        </Link>

        {/* Card 3: Taxonomy */}
        <Link
          href="/admin/taxonomy"
          className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition-all hover:border-indigo-500 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <FolderTree className="h-6 w-6" />
              </div>
              <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                Subjects & Topics
              </span>
            </div>

            <h2 className="mt-6 text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
              Taxonomy Management
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Create and organize the global curriculum hierarchy—managing Subjects, Topics, and Subtopics across the platform.
            </p>
          </div>

          <div className="mt-8 flex items-center text-sm font-semibold text-indigo-600">
            Manage Taxonomy
            <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </div>
        </Link>
      </div>
    </div>
  );
}