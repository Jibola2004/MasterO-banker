# MasterO Banker — Upgrade & Refactoring Roadmap

This document outlines the finalized 4-phase implementation plan for upgrading **MasterO Banker**, strictly adhering to our **3-Tier Layered Architecture** (Presentation/Controllers $\rightarrow$ Services $\rightarrow$ Repositories).

---

## Phase 1: Critical Security, Auth, Onboarding & RBAC (Highest Priority)
*Focus: Locking down access, routing newly registered `Unassigned` users to `/pending-approval`, sending HOD notifications via Resend, and enforcing strict hierarchical RBAC.*

- [ ] **Database & Schema – `"Unassigned"` Role & Subject Interest:**
  - Insert `'Unassigned'` into `public.roles` and assign it automatically upon user registration.
  - Add `requested_subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL` to `public.users` (or track pending subject requests in `user_subjects`) so the selected subject is linked to the applicant.
- [ ] **Email Integration (Resend):**
  - Install `resend` (`npm install resend`) and configure `RESEND_API_KEY` in `.env.local`.
  - Create an `EmailService` (`src/services/email.service.ts`) to notify the HOD(s) assigned to the applicant's selected subject whenever a new user registers, including a direct link to `/hod`.
- [ ] **Complete Authentication Suite (`src/app/(auth)/`):**
  - **Register Page (`/register`):** Build UI, Zod schema, `AuthService.register()`, and Server Action with full name, email, password (with preview toggle), and a **Subject of Interest** dropdown. Assign `Unassigned` role and trigger the Resend notification to the subject's HOD.
  - **Pending Approval Page (`/pending-approval`):** Create a dedicated status page informing the user their account is awaiting HOD/Admin approval for their chosen subject, with a Logout button.
  - **Forgot Password & OTP Verification Pages (`/forgot-password`, `/verify-otp`):** Build password reset request and OTP token verification flows via Supabase Auth.
  - **Auth UI Enhancements:** Add a password visibility toggle (`type="password"` $\leftrightarrow$ `type="text"`) across Login, Register, and Reset Password forms, plus disabled/placeholder Social Auth buttons (Google, Microsoft) without wiring backend OAuth logic.
- [ ] **Role-Based Routing & Authorization (`src/proxy.ts` & Layouts):**
  - Update `loginUserAction` and `src/proxy.ts` redirects:
    - `Superuser` / `Admin` $\rightarrow$ `/admin`
    - `HOD` $\rightarrow$ `/hod`
    - `Teacher` $\rightarrow$ `/questions`
    - `Unassigned` $\rightarrow$ `/pending-approval` (and block access to `/questions`, `/hod`, and `/admin`).
- [ ] **Strict Hierarchical Role Management (`/admin/users` & `/hod`):**
  - **Superuser Row Protection:** On `/admin/users`, display Superuser details *only* when the logged-in user is the Superuser, with all edit, role-change, and delete controls disabled on that row.
  - **Upgrade & Assignment Rules in `AdminService` / `HodService`:**
    - **Superuser:** Can assign `Admin`, `HOD`, `Teacher`, or `Unassigned` (cannot assign `Superuser`).
    - **Admin:** Can upgrade `Unassigned` users to `Teacher`, `HOD`, or `Admin`, and assign subjects to Teachers/HODs.
    - **HOD:** Can upgrade `Unassigned` users (who requested the HOD's subject) to `Teacher` directly inside `/hod`.

---

## Phase 2: Architecture, Routing, Layouts & Subject Isolation (High Priority)
*Focus: Resolving Next.js 16 prerender errors, separating Admin, HOD, and Teacher shells, and enforcing strict subject-level data isolation.*

- [ ] **Create Reusable `<Suspense>` Wrapper Component:**
  - Build a dedicated Suspense boundary component (`src/components/shared/dynamic-suspense.tsx`) to wrap dynamic server components (`await connection()`), resolving the Next.js 16 `Date.now()` / dynamic prerender blocking error across all routes.
- [ ] **Enforce 3-Tier Separation of Concerns:**
  - Audit all routes so UI components strictly call Server Actions, business/RBAC rules reside in `src/services/`, and Supabase queries reside in `src/repositories/`.
- [ ] **Fix Homepage Links (`src/app/page.tsx`):**
  - Audit and correct all navigation, CTA, and footer links on the landing page to route accurately (`/login`, `/register`, `/pending-approval`, `/questions`, `/hod`, `/admin`).
- [ ] **Role-Specific Navigation & Shell Layouts:**
  - **`/questions` (Teacher & Repository View):** Completely **remove the sidebar** and replace it with a **Top Navbar** displaying user profile info, assigned subject(s), role badge, quick navigation (`Repository`, `+ Draft Question`, `HOD Panel` / `Admin Hub` switcher if applicable), and `Logout`.
  - **`/admin` (Admin Panel):** Keep the **Admin Sidebar**, remove `"Question Repository"` from the sidebar navigation items, and keep strictly Admin tasks: **Overview** (`/admin`), **Users & Roles** (`/admin/users` — view user details, assign roles, assign users as teachers to specific subjects or leave as unassigned), and **Subjects** (`/admin/subject`).
  - **`/hod` (HOD Panel):** Create a dedicated HOD route group and layout (`src/app/(dashboard)/hod/`) where HODs manage **Topics & Subtopics** for the subjects they oversee, approve/upgrade `Unassigned` applicants for their subject to `Teacher`, and review/approve pending questions.
- [ ] **Enforce Teacher Subject Data Isolation:**
  - Update `QuestionRepository` and Supabase RLS policies so **Teachers** only see questions belonging to their assigned subject(s) in `/questions` and can only author/edit questions within their assigned subject(s).

---

## Phase 3: Subject CRUD & HOD Curriculum Management (Medium-High Priority)
*Focus: Renaming taxonomy to subject management for Admins and empowering HODs to manage Topics and Subtopics.*

- [ ] **Migrate `/admin/taxonomy` to `/admin/subject`:**
  - Rename the route directory, update Admin sidebar/overview links, and update `revalidatePath('/admin/subject')` calls across actions.
- [ ] **Complete Subject CRUD (`/admin/subject`):**
  - Implement **Create, Read, Update, and Delete** for subjects in `SubjectRepository` and `SubjectService`.
  - Update subject queries to join `user_subjects` $\rightarrow$ `users` so each **Subject Card** renders the names and details of assigned Teachers and HOD(s).
- [ ] **Build HOD Curriculum & Teacher Approval Tools (`/hod`):**
  - Allow HODs to **Create, Update, and Delete Topics and Subtopics** strictly under their assigned subject(s).
  - Add a **Pending Teacher Requests** panel in `/hod` listing `Unassigned` users who requested the HOD's subject, with one-click approval (upgrades role to `Teacher` and activates their subject assignment).

---

## Phase 4: Question Engine Overhaul & Viewing (Core Feature Completion)
*Focus: Rich MCQ options, new question metadata fields (`Explanation` & `Time Limit (seconds)`), state reset fixes, and full question inspection.*

- [ ] **Revise Question Schema for Rich MCQ Options & New Fields:**
  - Update `QuestionSubmissionSchema` (`src/core/schemas/question.schema.ts`) and `qti_metadata` JSONB structure:
    - **Rich MCQ Options:** Support **Bold text, LaTeX formulas, and Image uploads** (< 1MB) inside each option via a compact TipTap editor.
    - **New Metadata Fields:** Add `explanation` (rich text/solution walkthrough) and `timeLimitSeconds` (positive integer explicitly labeled in **seconds**).
- [ ] **Fix Add Question State Reset Bug (`/questions/editor`):**
  - Ensure clicking **Add Question** (or navigating to `/questions/editor` without an `?id=` param) resets all React Hook Form fields and TipTap editors cleanly (`key` reset + `form.reset()`) so previous question details never persist.
- [ ] **Upgrade Add/Edit Question Form (`/questions/editor`):**
  - Restrict the Subject dropdown for Teachers to **only their assigned subjects** (HODs see their assigned subjects; Admins/Superusers see all).
  - Cascade **Topics** and **Subtopics** dynamically based on the selected Subject.
  - Include Difficulty, Tags, **Time Limit (seconds)** input with clear `"seconds"` unit label, Question Content, Rich MCQ Options (with Bold, LaTeX, Image upload) / True-False / Short Answer, and **Explanation**.
- [ ] **Fix "View Question" Action & Detail Page (`/questions/[id]`):**
  - Wire the **View Content** button in `columns.tsx` to navigate to `/questions/[id]`.
  - Update `/questions/[id]/page.tsx` to render rich HTML, KaTeX math formulas, rich-media MCQ options (including images and LaTeX), **Time Limit (in seconds)**, and **Explanation**.