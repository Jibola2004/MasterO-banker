**Phase 3: Implementation Planning – Authentication & Role-Based Access Control (RBAC)**

Excellent. Now that our layered architectural foundation is set, we will plan the implementation of our very first and most critical module: **Authentication and RBAC**.

By planning this carefully across our three tiers (Presentation, Service, Data Access), we ensure the application is highly secure and that UI components never speak directly to the database.

Here is the detailed implementation plan.

### 1. Understanding of the Task

We need to implement a secure authentication flow using Supabase Auth. Once a user logs in, the system must identify their custom role (Superuser, Admin, HOD, Teacher) from our PostgreSQL database and grant or restrict access to specific routes (e.g., locking non-admins out of the `/admin` taxonomy pages).

### 2. Analysis and Technical Considerations

* **Cookie-Based Sessions:** Because Next.js App Router relies heavily on Server Components, we must use `@supabase/ssr` to synchronize the user's session securely via cookies.
* **Middleware vs. Layouts:** Next.js `middleware.ts` runs on the edge and is great for checking *if* a user is logged in. However, fetching custom roles from the database inside middleware can be slow or unsupported on the edge. Therefore, we will use middleware strictly for **Authentication** (are they logged in?), and use the Service Layer within Next.js Layouts for **Authorization** (what is their role?).
* **Separation of Concerns:** The UI will only call a Server Action. The Server Action will call `AuthService`. `AuthService` will orchestrate the logic, calling `UserRepository` to fetch the custom role from the database.

### 3. Implementation Tasks Breakdown

We will execute this feature in four logical steps:

* **Task 1: Infrastructure & Clients (`lib/`)**
* Initialize the Supabase SSR clients (server and browser).
* Set up the Next.js `middleware.ts` to protect routes and refresh auth cookies.


* **Task 2: Data Access Layer (`src/repositories/user.repository.ts`)**
* Create a repository class/function responsible for querying the `users` and `user_roles` tables.
* *Constraint:* This file must only return typed data (e.g., `{ id: string, role: string }`) and handle database-level errors.


* **Task 3: Service Layer (`src/services/auth.service.ts`)**
* Create the core business logic for authentication.
* Methods: `login(email, password)`, `logout()`, `getCurrentUserRole()`.
* *Constraint:* This layer validates inputs (using Zod) and calls the repository. It has no knowledge of HTML or HTTP redirects.


* **Task 4: Presentation Layer (`src/app/login` & Server Actions)**
* Build the Login UI using `shadcn/ui` form components.
* Create the Server Action (Controller) that receives the form data, calls `AuthService.login()`, and triggers the Next.js `redirect()` to the dashboard.
* Implement the Admin Layout to block unauthorized roles.



### 4. Acceptance Criteria

Before we consider this feature complete, it must pass the following tests:

1. **Auth State:** A user can successfully log in and log out. Invalid credentials return a user-friendly error message.
2. **Layered Enforcement:** The Login UI component contains zero Supabase initialization or SQL logic.
3. **Route Protection:** An unauthenticated user attempting to visit `/questions` is redirected to `/login`.
4. **Role Protection:** A Teacher attempting to visit `/admin/taxonomy` is safely redirected away, while an Admin is allowed through.

---

### Next Steps

This is our blueprint for Phase 4 (Implementation) of the Auth module. We will implement **Task 1 (Infrastructure) and Task 2 (Repository)** first.

Does this implementation plan and sequence look good to you? If so, I will provide the code for the Data Access Layer and the Supabase SSR clients, fully explaining how they satisfy our architectural constraints.