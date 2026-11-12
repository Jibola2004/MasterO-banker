### `docs/SYSTEM_ARCHITECTURE.md`
```markdown
# System Architecture

## 1. Architectural Style
MasterO banker follows a **Serverless Monolithic Architecture** utilizing Next.js (App Router) for both the frontend UI and backend API routes, interfacing directly with Supabase for data persistence, authentication, and file storage.

## 2. Component Responsibilities
* **Next.js Client Components:** Handle TipTap rich text rendering, TanStack table state (sorting, filtering, column visibility), and interactive forms (React Hook Form + Zod).
* **Next.js Server Actions / API Routes:** Handle secure database mutations, Excel/CSV file parsing (SheetJS), and QTI JSON structure validation.
* **Supabase PostgreSQL:** Executes complex relational queries, enforces Row Level Security (RLS) ensuring HODs/Teachers only access assigned subjects, and manages JSONB querying.
* **Supabase Storage:** Hosts uploaded images. Configured with a strict 1MB size limit policy at the bucket level.

## 3. Data Flow: Image Upload & Question Creation
1. Teacher pastes/inserts an image into the TipTap editor.
2. Frontend validates file size (< 1MB). If valid, uploads directly to Supabase Storage.
3. Supabase returns a public/signed URL. TipTap embeds this URL into the HTML payload.
4. Teacher submits the question. Next.js formats the payload into the QTI-ready JSONB structure and inserts the record into the `questions` table with `status = 'draft'`.