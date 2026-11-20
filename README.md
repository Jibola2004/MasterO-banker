# MasterO Banker

## Introduction

### What It Does

MasterO banker is an enterprise-grade, unified question management system. It serves as a centralized platform for educators, department heads, and system administrators to collaboratively author, review, approve, and organize rich-text academic questions.

### Why It Does It

Educational institutions frequently struggle with fragmented question banks scattered across local hard drives, disjointed spreadsheets, and unverified documents. MasterO banker solves this fragmentation by providing a single source of truth equipped with strict content governance, mathematical formatting support, and a structured database designed specifically for seamless future Learning Management System (LMS) integrations.

### How It Does It

The platform operates as a secure, role-based web application. It enforces a strict multi-tier workflow where questions move through specific lifecycle stages (Draft, Pending Approval, Approved, Rejected). By combining a rich-text authoring environment with robust version control and a highly structured database architecture, the system guarantees data integrity and scalability.

---

## Architectural Style

The application is built on a **Serverless Monolithic Architecture** utilizing Next.js, strictly adhering to a **3-Tier Layered Architecture (N-Tier)** to guarantee a complete separation of concerns and high testability:

* **Presentation Layer (Controllers/UI):** Powered by the Next.js App Router, React Components, and Server Actions. This layer strictly handles user interface rendering, client-side state, and routing. It captures input and immediately delegates it to the Service layer without touching the database.
* **Service Layer (Business Logic):** Pure TypeScript classes that act as the "brain" of the application. This tier handles input validation via Zod, enforces Role-Based Access Control (RBAC), manages the multi-stage approval workflows, and orchestrates actions.
* **Data Access Layer (Repositories):** Dedicated modules encapsulating all Supabase client calls. This layer acts as the single source of truth for database interactions, isolating complex JSONB queries and Row Level Security (RLS) contexts from the rest of the application.
  
---

## Features Implemented

* **Authentication & Advanced RBAC:** Secure sessions managed via Supabase Auth with dynamic custom roles (Superuser, Admin, HOD, Teacher). Roles are strictly enforced at the edge via middleware and deep within Next.js Layouts.
* **Deep Taxonomy Management:** Hierarchical mapping of Subjects, Topics, and Subtopics. Administrators can dynamically create taxonomy trees and securely map Teachers to specific subjects to enforce RLS boundaries.
* **The Rich Question Engine:** A TipTap-powered authoring environment supporting inline LaTeX equations (KaTeX) and image uploads. Image uploads are strictly gated by a 1MB file size limit enforced by both frontend validation and Supabase Storage bucket policies.
* **Dynamic Question Formats:** Extensible architecture supporting Multiple Choice (MCQ), True/False, Multiple Response, and Short Answer. All data is saved into a flexible, QTI-ready JSONB payload (`qti_metadata`).
* **Content Governance & Version Control:** Questions undergo strict lifecycle tracking. Editing an already-approved question automatically spawns a new Draft version pointing to the original's `parent_id`, keeping the active version pristine until the new draft is approved.
* **Central Question Repository:** A high-performance, unified datagrid built with TanStack Table and shadcn/ui. Features include server-side pagination, faceted filtering (by Subject, Topic, Difficulty, Status), and dynamic column visibility toggles.
* **Data Integrity & Testing:** A complete CRUD lifecycle equipped with custom delete modals and soft deletion capabilities (archiving). The Service layer is thoroughly fortified with Jest unit tests ensuring business logic operates independently of the database.
  
---

## Tools & Technologies Used

* **Frontend Framework:** Next.js 16+ (App Router, Turbopack) & React
* **Styling & UI:** TailwindCSS, shadcn/ui
* **Rich Text Engine:** TipTap (StarterKit, Image, Placeholder extensions) & KaTeX for mathematical rendering
* **Backend & Database:** Supabase (PostgreSQL, Auth, Storage)
* **Data Validation & Forms:** Zod, React Hook Form
* **Testing:** Jest (Service Layer Unit Testing)
* **Datagrid:** TanStack Table.
