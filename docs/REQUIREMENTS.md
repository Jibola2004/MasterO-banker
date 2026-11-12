# System Requirements

## 1. Functional Requirements (FR)

| ID | Capability | Description | Status |
|---|---|---|---|
| **FR-001** | Authentication | Users can authenticate via Supabase Auth. | CONFIRMED |
| **FR-002** | Deep Taxonomy | Admins can manage Subjects, Topics, and Subtopics in a hierarchical structure. | CONFIRMED |
| **FR-003** | Question Authoring | Users can create/edit questions using TipTap, supporting LaTeX equations and inline images. | CONFIRMED |
| **FR-004** | Question Formats | Support for MCQ, True/False, Multiple Response, and Short Answer. | CONFIRMED |
| **FR-005** | Approval Workflow | Questions move through states: `Draft` -> `Pending` -> `Approved` / `Rejected`. | CONFIRMED |
| **FR-006** | Question Flagging | Any user with view access can flag an approved question for review (e.g., if an error is found later). | CONFIRMED |
| **FR-007** | Version Control | Editing an `Approved` question generates a new `Draft` version while the original remains active until the new version is approved. | CONFIRMED |
| **FR-008** | Audit Logging | All status changes, approvals, and flags trigger an audit log entry. | CONFIRMED |
| **FR-009** | Batch Operations | HODs/Admins can batch approve/reject/flag questions. All users can bulk import/export via CSV/Excel. | CONFIRMED |
| **FR-010** | Soft Deletion | Deleted questions are marked `is_archived = true` instead of being permanently removed. | CONFIRMED |

## 2. Non-Functional Requirements (NFR)

| ID | Category | Description | Status |
|---|---|---|---|
| **NFR-001** | Media Constraints | Uploaded images must be strictly < 1MB, enforced via frontend validation and Supabase Storage policies. | CONFIRMED |
| **NFR-002** | Interoperability | The JSONB question schema must be structured closely to the QTI (Question and Test Interoperability) standard for future LMS integrations. | CONFIRMED |
| **NFR-003** | Performance | The data table (TanStack) must handle 10,000+ rows seamlessly using server-side pagination and faceted filtering. | CONFIRMED |