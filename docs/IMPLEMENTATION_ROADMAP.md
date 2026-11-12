---

### `docs/IMPLEMENTATION_ROADMAP.md`
```markdown
# Implementation Roadmap

### Phase 1: Foundation & RBAC (Weeks 1-2)
* **Tasks:** Initialize Next.js, configure Tailwind/shadcn. Setup Supabase Auth. Create database schema for `users`, `roles`, `subjects`, `topics`, and `sub_topics`. Build the Admin UI to manage taxonomy and user roles.
* **Deliverable:** Superusers and Admins can log in, create subjects/topics, and assign HODs/Teachers to subjects.

### Phase 2: Rich Text Editor & Storage (Weeks 3-4)
* **Tasks:** Integrate TipTap with MathJax/KaTeX (equations) and Image extensions. Configure Supabase Storage with the 1MB policy. Build the question authoring form with Zod validation.
* **Deliverable:** Teachers can draft rich-text questions with equations and images securely saved to the database.

### Phase 3: Workflow, Audit, & Versioning (Weeks 5-6)
* **Tasks:** Implement the `status` lifecycle (Draft, Pending, Approved, Rejected). Implement the "Flag for review" toggle. Build the audit logging system. Implement version control (`parent_id` cloning).
* **Deliverable:** Full content governance workflow. HODs can review and approve questions; edits to approved questions create new drafts.

### Phase 4: The Central Question Repository (Weeks 7-8)
* **Tasks:** Implement TanStack Table. Add column visibility, server-side pagination, and complex faceted filtering (by Subject, Topic, Status, Flagged state). Add Batch Actions (Approve Selected, Flag Selected).
* **Deliverable:** A high-performance, filterable datagrid for managing thousands of questions.

### Phase 5: Bulk Operations & QTI Polish (Weeks 9-10)
* **Tasks:** Integrate SheetJS. Build UI for CSV/Excel upload and mapping. Implement bulk export endpoints mapping the JSONB data to standard formats.
* **Deliverable:** Production-ready application with full bulk import/export capabilities, ready for future LMS integrations.