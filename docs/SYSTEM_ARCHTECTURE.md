# System Architecture

## 1. Architectural Style
MasterO banker follows a **Layered (N-Tier) Architecture** deployed within a Next.js Serverless environment. To ensure high maintainability and testability, the system strictly enforces the separation of concerns across three primary layers: Presentation (UI/Controllers), Service (Business Logic), and Data Access (Repositories).

## 2. System Layers
* **Presentation Layer (`src/app`, `src/components`):** Renders UI, manages client state, and handles routing. Next.js Server Actions act as controllers.
* **Service Layer (`src/services`):** Contains core business logic, validation (Zod), workflow state transitions, and file parsing.
* **Data Access Layer (`src/repositories`):** Encapsulates all Supabase client calls and complex database queries.

## 3. Component Responsibilities
* **Next.js Client Components (Presentation):** Handle TipTap rich text rendering, TanStack table state (sorting, filtering, column visibility), and interactive forms (React Hook Form + Zod).
* **Next.js Server Actions / API Routes (Controllers):** Receive HTTP requests and client mutations, acting as a bridge that immediately delegates data to the Service layer.
* **Service Modules (Business Logic):** Handle Excel/CSV file parsing (SheetJS), QTI JSON structure validation, and authorization checks.
* **Repository Modules (Data Access):** Construct and execute complex queries, ensuring data is formatted correctly before hitting the database.
* **Supabase PostgreSQL:** Executes complex relational queries, enforces Row Level Security (RLS) ensuring HODs/Teachers only access assigned subjects, and manages JSONB querying natively.
* **Supabase Storage:** Hosts uploaded images. Configured with a strict 1MB size limit policy at the bucket level.

## 4. Data Flow: Image Upload & Question Creation
1. Teacher pastes/inserts an image into the TipTap editor.
2. Frontend validates file size (< 1MB). If valid, uploads directly to Supabase Storage (or via a signed URL requested from the Presentation layer).
3. Supabase returns a public/signed URL. TipTap embeds this URL into the HTML payload.
4. Teacher submits the question.
   * **Controller:** The Next.js Server Action receives the request and passes it to the `QuestionService`.
   * **Service Layer:** Formats the payload into the QTI-ready JSONB structure, validates business rules, and sets `status = 'draft'`. 
   * **Data Access Layer:** The `QuestionRepository` executes the database mutation, inserting the record into the `questions` table and returning the result.