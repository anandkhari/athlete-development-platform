# LIPS Athlete Development Platform — Development Rules & Standards

> **Purpose:** Permanent engineering rules, coding standards, and safety constraints for all changes across the codebase.

---

## 1. General Principles

1. **Optimize for Simplicity & Reliability**: Avoid over-engineering, unnecessary abstractions, and redundant micro-packages.
2. **Zero Regressions**: Existing functionality, calculations, database structures, and UI workflows must be preserved unless an explicit change is requested and approved.
3. **Strict Scope Adherence**: Modify only the specific files directly relevant to the approved task. Never perform speculative refactoring outside the task scope.
4. **Inspect First**: Always inspect existing implementations, database schemas, and documentation before proposing or writing code.

---

## 2. Coding & Framework Standards

### 2.1 Next.js 16 (App Router) & React 19
- Add `"use client"` at the top of client components that use React hooks (`useState`, `useEffect`, `useRef`), browser APIs, or interactive event listeners.
- Use Server Components where interactive client state is not needed.
- Place shared business logic in `src/lib/` and reusable UI components in `src/components/`.
- Use the `@/*` path alias mapping (`@/lib/*`, `@/components/*`) consistently.

### 2.2 Tailwind CSS v4 & Styling
- Use Tailwind utility classes for styling.
- Merge dynamic conditional classes using `cn(...)` from `@/lib/utils`.
- Preserve responsive breakpoints (`sm:`, `md:`, `lg:`, `xl:`).
- For printable receipts, use isolated inline styling or dedicated `@media print` rules in `globals.css` to ensure consistent PDF rendering across diverse browser engines.

---

## 3. Database & Backend Safety

### 3.1 Security & Secret Management
- **Never expose secrets**: `SUPABASE_SERVICE_ROLE_KEY` and `CLERK_SECRET_KEY` must strictly remain on the server side (`src/app/api/*`).
- **Never expose sensitive student info**: Medical notes, personal phone numbers, and emergency contacts must not be exposed on public routes.
- **Client Queries**: Direct client-side queries (`@supabase/ssr`) must only use `NEXT_PUBLIC_SUPABASE_ANON_KEY` subject to Row-Level Security policies.

### 3.2 Database Migrations & Compatibility
- Database modifications must be idempotent using `IF NOT EXISTS` guards.
- Never drop or rename columns without a verified migration audit and backward-compatible fallbacks in code.
- Financial transactions (fee generation, payment recording, voids, and allocations) must execute server-side in API routes using the Supabase Service Role client.

---

## 4. Feature Request Workflow

When a new feature is requested:
1. **Understand Intended Outcome**: Clarify the business goal.
2. **Inspect Existing Implementation**: Check existing components, APIs, and database tables.
3. **Identify Essential Requirements**: Isolate core needs from extraneous additions.
4. **Identify Affected Surfaces**: List exact pages, components, APIs, and tables.
5. **Identify Risks**: Document potential regressions, edge cases, and backward compatibility.
6. **Recommend One Best Solution**: Present a single, simple, robust approach.
7. **Wait for Approval**: **Do not implement anything until the product owner approves the plan.**

---

## 5. Post-Implementation Verification & Reporting

After implementing an approved change:
1. **Lint & Build Verification**: Ensure syntax and types parse cleanly.
2. **Functional Testing**: Test the affected user workflow end-to-end.
3. **Regression Check**: Verify neighboring components and routes remain intact.
4. **Implementation Report**: Provide a concise summary containing:
   - What was implemented.
   - Which files were changed.
   - What tests were performed.
   - Whether anything remains incomplete or pending.
5. **Documentation Update**: Update relevant documentation files in `docs/`.
