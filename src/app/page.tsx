'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  BookOpen, 
  ShieldCheck, 
  Layers, 
  FileSpreadsheet, 
  CheckCircle2, 
  ArrowRight, 
  Menu, 
  X, 
  Mail, 
  MapPin, 
  Phone,
  Sparkles
} from 'lucide-react';

export default function HomePage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSubmitted(true);
    setTimeout(() => setContactSubmitted(false), 5000);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-blue-600 selection:text-white scroll-smooth">
      
      {/* ================= NAVBAR ================= */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link href="#home" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">
              Master<span className="text-blue-600">O</span> banker
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#home" className="hover:text-blue-600 transition-colors">Home</a>
            <a href="#features" className="hover:text-blue-600 transition-colors">Features</a>
            <a href="#about" className="hover:text-blue-600 transition-colors">About</a>
            <a href="#contact" className="hover:text-blue-600 transition-colors">Contact Us</a>
          </nav>

          {/* Auth CTA Buttons */}
         <div className="hidden md:flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" className="font-medium text-slate-700 hover:text-blue-600">
                Log in
              </Button>
            </Link>
            <Link href="/register">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm">
                Register as Educator <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            className="md:hidden rounded-md p-2 text-slate-600 hover:bg-slate-100"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-slate-200 bg-white px-4 pt-2 pb-6 space-y-3 shadow-lg">
            <a 
              href="#home" 
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-md px-3 py-2 text-base font-medium text-slate-700 hover:bg-slate-50"
            >
              Home
            </a>
            <a 
              href="#features" 
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-md px-3 py-2 text-base font-medium text-slate-700 hover:bg-slate-50"
            >
              Features
            </a>
            <a 
              href="#about" 
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-md px-3 py-2 text-base font-medium text-slate-700 hover:bg-slate-50"
            >
              About
            </a>
            <a 
              href="#contact" 
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-md px-3 py-2 text-base font-medium text-slate-700 hover:bg-slate-50"
            >
              Contact Us
            </a>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                  Sign In to Portal
                </Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* ================= HERO SECTION (HOME) ================= */}
        <section id="home" className="relative overflow-hidden bg-white pt-16 pb-24 sm:pt-24 sm:pb-32 border-b border-slate-200/60">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 mb-8">
              <Sparkles className="h-3.5 w-3.5" />
              <span>QTI-Ready Academic Repository & Governance</span>
            </div>

            <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
              Centralize, Govern, and Scale Your{' '}
              <span className="text-blue-600">Academic Question Bank</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              MasterO banker replaces scattered spreadsheets and unverified documents with a unified, 
              role-based platform built for educators, Heads of Department, and administrators.
            </p>

            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/login">
                <Button size="lg" className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-8 h-12 text-base shadow-md">
                  Sign In to Workspace <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <a href="#features">
                <Button size="lg" variant="outline" className="w-full sm:w-auto px-8 h-12 text-base border-slate-300 text-slate-700 hover:bg-slate-50">
                  Explore Capabilities
                </Button>
              </a>
            </div>

            {/* Platform Metrics / Highlights Bar */}
            <div className="mx-auto mt-16 max-w-4xl grid grid-cols-2 gap-6 sm:grid-cols-4 border-t border-slate-100 pt-10">
              <div>
                <div className="text-2xl font-bold text-slate-900">4-Tier RBAC</div>
                <div className="text-xs font-medium text-slate-500 mt-1">Superuser to Teacher</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">LaTeX & Media</div>
                <div className="text-xs font-medium text-slate-500 mt-1">Rich-Text Equations</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">Versioned</div>
                <div className="text-xs font-medium text-slate-500 mt-1">HOD Approval Lifecycle</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">CSV & Excel</div>
                <div className="text-xs font-medium text-slate-500 mt-1">Bulk Import & Export</div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= CORE FEATURES SECTION ================= */}
        <section id="features" className="py-24 bg-slate-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-blue-600">
                Platform Capabilities
              </h2>
              <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Built for Academic Rigor & Collaboration
              </p>
              <p className="mt-4 text-base text-slate-600">
                Every feature is engineered to maintain curriculum standards, protect question integrity, 
                and streamline departmental reviews.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
              {/* Feature 1 */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 mb-5">
                  <BookOpen className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Rich Question Engine</h3>
                <p className="mt-2.5 text-sm leading-6 text-slate-600">
                  Author MCQs, True/False, Multiple Response, and Short Answer items with inline 
                  LaTeX mathematical equations and optimized diagrams.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 mb-5">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Approval & Versioning</h3>
                <p className="mt-2.5 text-sm leading-6 text-slate-600">
                  Questions move from Draft to HOD review. Editing an approved question spawns a 
                  draft version while keeping the active item intact.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 mb-5">
                  <Layers className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Deep Taxonomy & RBAC</h3>
                <p className="mt-2.5 text-sm leading-6 text-slate-600">
                  Organize content across Subjects, Topics, and Subtopics. Teachers access only their 
                  assigned subjects enforced by database Row-Level Security.
                </p>
              </div>

              {/* Feature 4 */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 mb-5">
                  <FileSpreadsheet className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">Bulk Operations & QTI</h3>
                <p className="mt-2.5 text-sm leading-6 text-slate-600">
                  Import and export hundreds of questions via CSV or Excel. Stored in QTI-ready 
                  structures for seamless LMS interoperability.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= ABOUT SECTION ================= */}
        <section id="about" className="py-24 bg-white border-y border-slate-200/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 items-center">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-blue-600">
                  About MasterO banker
                </h2>
                <h3 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  Solving Assessment Fragmentation for Modern Institutions
                </h3>
                <p className="mt-4 text-base leading-7 text-slate-600">
                  Academic departments often lose valuable assessment material across personal drives, 
                  inconsistent spreadsheets, and unreviewed documents. MasterO banker provides a single, 
                  verifiable source of truth.
                </p>
                <p className="mt-4 text-base leading-7 text-slate-600">
                  By combining strict role-based governance with a clean, filterable repository, 
                  educators spend less time formatting files and more time crafting high-quality evaluations.
                </p>

                <ul className="mt-8 space-y-3">
                  {[
                    'Complete audit trails for every creation, edit, flag, and approval',
                    'Faceted filtering by Subject, Topic, Difficulty, Tags, and Status',
                    'Soft-delete archiving to preserve historical assessment integrity',
                    'Structured JSONB metadata engineered for future LMS integration'
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                      <CheckCircle2 className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Workflow Visual Card */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 shadow-sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-6">
                  Content Governance Pipeline
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between rounded-xl bg-white p-4 border border-slate-200">
                    <div>
                      <span className="text-xs font-bold uppercase text-blue-600">Step 01</span>
                      <h4 className="font-semibold text-slate-900">Teacher Authors Draft</h4>
                      <p className="text-xs text-slate-500">Rich text, LaTeX math, and images under 1MB</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">Draft</span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-white p-4 border border-slate-200">
                    <div>
                      <span className="text-xs font-bold uppercase text-amber-600">Step 02</span>
                      <h4 className="font-semibold text-slate-900">HOD & Admin Review</h4>
                      <p className="text-xs text-slate-500">Subject-level verification and batch approvals</p>
                    </div>
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">Pending</span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-white p-4 border border-slate-200">
                    <div>
                      <span className="text-xs font-bold uppercase text-emerald-600">Step 03</span>
                      <h4 className="font-semibold text-slate-900">Verified Bank & Export</h4>
                      <p className="text-xs text-slate-500">Ready for Excel/CSV export & QTI assessment sync</p>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">Approved</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= CONTACT US SECTION ================= */}
        <section id="contact" className="py-24 bg-slate-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
              {/* Contact Info */}
              <div className="lg:col-span-5 space-y-6">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-blue-600">
                  Contact Us
                </h2>
                <h3 className="text-3xl font-bold tracking-tight text-slate-900">
                  Need Institutional Access or Support?
                </h3>
                <p className="text-base text-slate-600 leading-relaxed">
                  Reach out to our administrative team to request teacher onboarding, subject taxonomy setup, 
                  or technical assistance with bulk imports.
                </p>

                <div className="space-y-4 pt-4 text-sm text-slate-700">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-slate-200 text-blue-600">
                      <Mail className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">Email Support</div>
                      <div className="text-slate-500">support@masterobanker.edu</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-slate-200 text-blue-600">
                      <Phone className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">Department Desk</div>
                      <div className="text-slate-500">+1 (555) 234-5678</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-slate-200 text-blue-600">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">Academic Operations</div>
                      <div className="text-slate-500">Curriculum & Assessment Center</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Form */}
              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                  {contactSubmitted ? (
                    <div className="py-12 text-center space-y-3">
                      <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
                      <h4 className="text-xl font-bold text-slate-900">Message Received</h4>
                      <p className="text-sm text-slate-600 max-w-md mx-auto">
                        Thank you for reaching out. An administrator will review your inquiry and respond shortly.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-5">
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <div>
                          <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1.5">
                            Full Name
                          </label>
                          <Input id="name" required placeholder="Dr. Jane Doe" />
                        </div>
                        <div>
                          <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1.5">
                            Institutional Email
                          </label>
                          <Input id="email" type="email" required placeholder="j.doe@institution.edu" />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="subject" className="block text-sm font-medium text-slate-700 mb-1.5">
                          Subject / Department
                        </label>
                        <Input id="subject" required placeholder="e.g., Mathematics Department Onboarding" />
                      </div>

                      <div>
                        <label htmlFor="message" className="block text-sm font-medium text-slate-700 mb-1.5">
                          Message
                        </label>
                        <textarea
                          id="message"
                          rows={4}
                          required
                          placeholder="How can we assist you?"
                          className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                        />
                      </div>

                      <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white h-11">
                        Send Message
                      </Button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="bg-slate-900 text-slate-400 border-t border-slate-800">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2.5 text-white">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
                  <BookOpen className="h-4 w-4" />
                </div>
                <span className="text-lg font-bold tracking-tight">MasterO banker</span>
              </div>
              <p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">
                Enterprise-grade academic question repository with multi-tier approval workflows, 
                rich LaTeX authoring, and QTI-ready data governance.
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Navigation</h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><a href="#home" className="hover:text-white transition-colors">Home</a></li>
                <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="#about" className="hover:text-white transition-colors">About</a></li>
                <li><a href="#contact" className="hover:text-white transition-colors">Contact Us</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Portal Access</h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link href="/login" className="hover:text-white transition-colors">
                    Staff & Admin Login
                  </Link>
                </li>
                <li>
                  <Link href="/questions" className="hover:text-white transition-colors">
                    Question Repository
                  </Link>
                </li>
                 <li>
                  <Link href="/register" className="hover:text-white transition-colors">
                    Educator Registeration
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 border-t border-slate-800 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
            <p>&copy; 2026 MasterO banker. All rights reserved.</p>
            <p className="mt-2 sm:mt-0">Built for Academic Excellence & Content Governance</p>
          </div>
        </div>
      </footer>
    </div>
  );
}