# Security Design

## 1. Authentication & Session Management
* Powered by Supabase Auth (JWTs).
* Roles are stored in the custom `roles` and `user_roles` tables, injected into the JWT claims or checked securely via middleware to prevent unauthorized API access.

## 2. Authorization & Data Isolation
* **Row Level Security (RLS):** Supabase RLS policies will be strictly enforced.
  * *Policy Example:* A `SELECT` or `UPDATE` on the `questions` table requires `auth.uid()` to exist in `user_subjects` for the corresponding `subject_id`, UNLESS the user holds the `admin` or `superuser` role.

## 3. File Security & Storage Limits
* **1MB Hard Limit:** Supabase Storage bucket policies will be written to reject any `INSERT` where `file_size > 1048576` bytes.
* **MIME Type Restriction:** Only `image/jpeg`, `image/png`, `image/webp`, and `image/svg+xml` will be permitted in the bucket.

## 4. Input Validation
* All Next.js Server Actions will use **Zod** schemas to validate incoming data, preventing malicious HTML injection in the TipTap payload (sanitization will allow LaTeX and images, but strip `<script>` tags).