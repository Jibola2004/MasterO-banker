import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  Mail,
  ShieldCheck,
  Sigma,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      {/* Sticky Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-slate-900">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <BookOpen className="h-4 w-4" />
            </div>
            <span>MasterO banker</span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#home" className="hover:text-blue-600">
              Home
            </a>
            <a href="#about" className="hover:text-blue-600">
              About
            </a>
            <a href="#features" className="hover:text-blue-600">
              Capabilities
            </a>
            <a href="#contact" className="hover:text-blue-600">
              Contact Us
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm" className="bg-blue-600 text-white hover:bg-blue-700">
                Apply as Educator
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        id="home"
        className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white py-20 sm:py-28"
      >
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
            QTI-Ready Academic Question Repository
          </span>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
            Centralize, Govern, and Scale Your Institutional Question Bank
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            MasterO banker unifies rich-text LaTeX question authoring, subject-scoped Teacher workspaces, Head of Department (HOD) peer review, and bulk Excel/CSV pipelines in one secure platform[cite: 1, 2].
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link href="/login">
              <Button size="lg" className="bg-blue-600 px-8 text-white hover:bg-blue-700">
                Sign In to Workspace
              </Button>
            </Link>
            <Link href="/register">
              <Button size="lg" variant="outline" className="px-8">
                Request Educator Access
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Built for Academic Integrity and Departmental Governance
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-600">
                Educational institutions often lose valuable assessment items across scattered spreadsheets and unverified documents[cite: 4]. MasterO banker replaces ad-hoc files with a structured curriculum hierarchy—mapping Subjects, Topics, and Subtopics to vetted questions[cite: 2].
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-700">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <span>Strict Row Level Security isolating Teachers to their assigned subjects</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <span>Multi-stage approval lifecycle (Draft → Pending → Approved / Rejected)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <span>Non-destructive versioning when approved items are revised</span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 shadow-sm">
              <h3 className="text-lg font-semibold text-slate-900">
                Role-Based Hierarchy
              </h3>
              <div className="mt-5 space-y-4 text-sm">
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="font-semibold text-blue-700">Superuser &amp; Admin</div>
                  <p className="mt-1 text-slate-600">
                    Configure institutional subjects, assign staff roles, and oversee repository-wide metrics[cite: 2, 6].
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="font-semibold text-indigo-700">Head of Department (HOD)</div>
                  <p className="mt-1 text-slate-600">
                    Approve incoming Teacher applicants, curate Topics &amp; Subtopics, and vet department questions[cite: 2].
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="font-semibold text-emerald-700">Subject Teacher</div>
                  <p className="mt-1 text-slate-600">
                    Author rich-text MCQ, True/False, and Short Answer items with explanations and time limits[cite: 5].
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="features" className="border-t border-slate-100 bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Everything Required for Modern Assessment Authoring
            </h2>
            <p className="mt-3 text-slate-600">
              Engineered on a 3-tier Next.js and Supabase architecture for speed, auditability, and LMS readiness[cite: 1, 2].
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <Sigma className="h-7 w-7 text-blue-600" />
              <h3 className="mt-4 font-semibold text-slate-900">LaTeX &amp; Media Editor</h3>
              <p className="mt-2 text-sm text-slate-600">
                TipTap rich-text authoring with native KaTeX equations and validated inline diagrams[cite: 4, 5].
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <ShieldCheck className="h-7 w-7 text-indigo-600" />
              <h3 className="mt-4 font-semibold text-slate-900">HOD Review Queue</h3>
              <p className="mt-2 text-sm text-slate-600">
                Department heads verify accuracy, flag issues, and approve items before publication[cite: 2].
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <FileSpreadsheet className="h-7 w-7 text-emerald-600" />
              <h3 className="mt-4 font-semibold text-slate-900">Bulk Excel &amp; CSV</h3>
              <p className="mt-2 text-sm text-slate-600">
                Import hundreds of validated rows or export filtered question banks in one click[cite: 3].
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <Layers className="h-7 w-7 text-amber-600" />
              <h3 className="mt-4 font-semibold text-slate-900">QTI-Aligned Schema</h3>
              <p className="mt-2 text-sm text-slate-600">
                Structured JSONB metadata including time limits and worked solutions ready for LMS sync[cite: 2, 5].
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Us Section */}
      <section id="contact" className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h2 className="text-2xl font-bold text-slate-900">Contact Institutional Support</h2>
          <p className="mt-2 text-sm text-slate-600">
            Need help onboarding your department or configuring a new subject curriculum?
          </p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-medium text-slate-800">
            <Mail className="h-4 w-4 text-blue-600" />
            <span>support@masterobanker.edu</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-slate-900 py-8 text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} MasterO banker. All rights reserved.</p>
          <div className="flex gap-6">
            <Link href="/login" className="hover:text-white">
              Staff Login
            </Link>
            <Link href="/register" className="hover:text-white">
              Educator Registration
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}