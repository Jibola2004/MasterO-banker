# Project Structure

To enforce the layered architecture, the repository is structured by technical concern and domain logic.

```text
mastero-banker/
├── src/
│   ├── app/                        # Presentation: Next.js App Router (Controllers)
│   │   ├── (auth)/                 # Auth routes and pages
│   │   ├── (dashboard)/            # Admin and user dashboard pages
│   │   └── api/                    # External API endpoints
│   │
│   ├── components/                 # Presentation: UI Components
│   │   ├── ui/                     # Dumb/Shared components (shadcn/ui)
│   │   ├── editor/                 # Rich text editor components
│   │   └── domain/                 # Domain-specific components (e.g., QuestionCard)
│   │
│   ├── services/                   # Business Logic Layer
│   │   ├── auth.service.ts         # Session and role management
│   │   ├── question.service.ts     # Workflow, validation, and QTI mapping
│   │   └── taxonomy.service.ts     # Subject/Topic management logic
│   │
│   ├── repositories/               # Data Access Layer
│   │   ├── question.repository.ts  # Supabase queries for questions
│   │   ├── user.repository.ts      # Supabase queries for users/roles
│   │   └── taxonomy.repository.ts  # Supabase queries for subjects
│   │
│   ├── core/                       # Core application utilities
│   │   ├── errors/                 # Custom error classes (e.g., UnauthorizedError)
│   │   ├── config/                 # Environment variables and constants
│   │   └── schemas/                # Zod validation schemas
│   │
│   ├── lib/                        # Infrastructure & Third-Party Clients
│   │   ├── supabase/               # Supabase client instantiation
│   │   └── sheetjs/                # Excel/CSV parser wrappers
│   │
│   └── types/                      # TypeScript type definitions and interfaces