# MasterO Banker

MasterO Banker is an enterprise-grade, unified academic question bank and content governance platform built with Next.js (App Router), TailwindCSS, shadcn/ui, TipTap, KaTeX, TanStack Table, SheetJS, and Supabase.

## Introduction

### What It Does

MasterO Banker provides a centralized repository where educators, Heads of Department (HODs), and institutional administrators collaboratively author, categorize, peer-review, version, bulk-import, and export rich-text academic questions across Multiple Choice (MCQ), True/False, and Short Answer formats.

### Why It Does It

Educational institutions often lose assessment quality and institutional memory across scattered spreadsheets, local documents, and unverified question files.

MasterO Banker replaces fragmented workflows with a single source of truth featuring strict departmental boundaries, non-destructive version control, mathematical equation rendering, and a QTI-aligned metadata schema ready for Learning Management System (LMS) integrations.

### How It Does It

The platform enforces a multi-stage governance lifecycle (Draft → Pending → Approved / Rejected) backed by PostgreSQL Row Level Security (RLS), edge role routing, Zod input validation, and audit logging.

Every question stores its rich-text stem, inline media, options, correct answers, time limit (`timeLimitSeconds`), and worked solution (`explanation`) inside a structured `qti_metadata` JSONB payload.

## Architectural Style

MasterO Banker follows a **Serverless Monolithic Architecture** deployed on Next.js, strictly organized into a **3-Tier Layered Architecture (N-Tier)** to enforce separation of concerns and unit-testability.

### 1. Presentation Layer (`src/app`, `src/components`)

- Next.js App Router pages, layouts, and Client Components.
- TipTap rich-text editor.
- TanStack Table datagrid.
- React Hook Form.
- Next.js Server Actions act as thin controllers that parse requests, invoke services, and return a standardized `ActionResponse<T>` envelope.

### 2. Service Layer (`src/services`)

Pure TypeScript business-logic classes:

- `AuthService`
- `QuestionService`
- `TaxonomyService`
- `AdminService`
- `UserSubjectService`

The service layer validates inputs via Zod schemas, enforces role-based access rules, manages versioning through `parent_id`, and transforms Excel/CSV buffers.

### 3. Data Access Layer (`src/repositories`)

Dedicated repository classes:

- `QuestionRepository`
- `UserRepository`
- `TaxonomyRepository`
- `AdminRepository`
- `UserSubjectRepository`

These repositories encapsulate all Supabase PostgreSQL queries, chunked batch inserts, and Supabase Storage operations via dependency injection.

## Implemented Features

### 1. Public Landing Page & Educator Onboarding

- Responsive public homepage (`/`) showcasing platform capabilities.
- Self-registration (`/register`) where incoming educators select a requested subject.
- Newly registered educators enter an Unassigned quarantine (`/pending-approval`) until approved by an HOD or Admin.

### 2. Five-Tier Role-Based Access Control (RBAC)

- **Superuser:** System owner with full authority over Admins, staff roles, subjects, and repository data.
- **Admin:** Manages HODs, Teachers, Subjects, and institutional oversight (`/admin`).
- **HOD (Head of Department):** Approves Unassigned teacher applicants, curates department Topics & Subtopics (`/hod`), and reviews, approves, or flags department questions.
- **Teacher:** Scoped strictly via RLS and service guards to authoring and submitting questions within assigned subjects.
- **Unassigned:** Newly registered applicants awaiting departmental verification.

### 3. Deep Curriculum Taxonomy

- Hierarchical mapping of Subjects → Topics → Subtopics.
- Staff-to-subject assignments managed through `user_subjects`.

### 4. Rich Question Authoring Engine

- Custom TipTap editor with KaTeX inline (`$...$`) and display (`$$...$$`) math nodes.
- Formatting controls.
- Drag-and-drop and picker-based image uploads to Supabase Storage (`question_media` bucket), with a strict file-size limit of less than 1 MB.
- Dynamic forms supporting:
  - Multiple Choice (MCQ)
  - True/False
  - Short Answer
- Time limits in seconds.
- Rich-text answer explanation fields.

### 5. Governance, Versioning & Audit Logs

- Editing an approved question spawns a new draft linked via `parent_id`, preserving the active approved question until the revision is vetted.
- HODs and Admins can Approve, Reject, or Flag for Review directly from the repository table.
- Every governance decision is recorded in `audit_logs`.

### 6. Central Question Repository Datagrid

Powered by TanStack Table, featuring:

- Subject filtering.
- Pagination.
- Row action menus.
- Custom delete confirmation dialogs.
- Dynamic column visibility toggles across:
  - Subject
  - Topic
  - Subtopic
  - Question Content
  - Type
  - Answer
  - Explanation
  - Duration
  - Tags
  - Difficulty
  - Status
  - Author
  - Date Created

### 7. Bulk Excel & CSV Operations

- Powered by SheetJS (`xlsx`).
- Zod row validation.
- Case-insensitive subject lookup.
- Chunked 500-row batch database inserts.
- One-click `.xlsx` repository exports.

### 8. Automated Service Unit Testing

Jest test suites covering:

- `AuthService`
- `QuestionService`
- `TaxonomyService`
- `UserSubjectService`

Tests are implemented using mocked repositories.

## Tech Stack

| Layer | Technologies |
|---|---|
| Framework & Language | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| Styling & UI | TailwindCSS, shadcn/ui, Lucide Icons |
| Rich Text & Math | TipTap, KaTeX |
| Datagrid & Forms | TanStack Table (`@tanstack/react-table`), React Hook Form, Zod |
| Backend & Storage | Supabase (PostgreSQL, Row Level Security, Auth, Storage) |
| Bulk Processing & Testing | SheetJS (`xlsx`), Jest |

## Project Structure

```text
mastero-banker/
├── src/
│   ├── app/
│   │   ├── page.tsx                     # Public landing page
│   │   ├── (auth)/                      # Login, Register, Password Reset
│   │   └── (dashboard)/                  # Authenticated workspace
│   │       ├── admin/                    # Admin overview, subjects, and user/role management
│   │       ├── hod/                      # HOD curriculum & teacher approval panel
│   │       ├── pending-approval/          # Quarantine screen for Unassigned applicants
│   │       └── questions/                 # Repository datagrid, editor, detail view & actions
│   ├── components/
│   │   ├── editor/                        # TipTap rich-text editor & custom KaTeX math node
│   │   ├── shared/                        # DynamicSuspense & KaTeX HTML renderer
│   │   └── ui/                             # shadcn/ui primitives
│   ├── core/
│   │   ├── schemas/                        # Zod validation schemas (auth, question, taxonomy, admin)
│   │   └── types/                          # Uniform ActionResponse<T> envelope
│   ├── lib/
│   │   └── supabase/                        # Browser & SSR Supabase clients
│   ├── repositories/                        # Data Access Layer (PostgreSQL & Storage)
│   ├── services/                            # Business Logic Layer + __tests__/ Jest suites
│   └── proxy.ts                             # Edge session refresh & RBAC route guard
└── package.json
```

## Local Setup & Deployment

### 1. Environment Variables

Create a `.env.local` file in the project root with your Supabase, Resend, and application URL credentials.

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Resend Transactional Email Configuration
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=onboarding@resend.dev

# Application Base URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 2. Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](https://mastero-banker.vercel.app) in your browser.

### 3. Run Unit Tests & Production Build

```bash
npm run test
npm run build
```

### 4. Deploy to Vercel

1. Push your repository to GitHub (`git push -u origin main`).
2. Import the project in Vercel.
3. Add the following environment variables under **Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `RESEND_API_KEY`
   - `RESEND_FROM_EMAIL`
   - `NEXT_PUBLIC_APP_URL`
4. Click **Deploy**.
