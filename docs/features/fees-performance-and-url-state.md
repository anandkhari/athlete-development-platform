# Feature Specification: Fees Ledger Performance & State Persistence

## 1. Objective
Improve the Fees Management page (`/admin/fees`) user experience by:
1. Instantly restoring the user's view when navigating back from a student profile.
2. Persisting active month and sport filters directly in the browser URL.
3. Accelerating initial page load from 2–3s down to ~1s by parallelizing independent database queries on the server.

---

## 2. Requirements & Scope

### Item A: Client-Side Data Caching (SWR)
- **Goal:** When an administrator visits `/admin/players/[id]` and presses the browser's Back button, the fee ledger displays immediately with cached data instead of showing a blank skeleton or spinner.
- **Library:** `swr` (lightweight ~4KB library by Vercel).
- **Behavior:**
  - Cached list shows instantly (stale-while-revalidate).
  - Background refresh triggers silently.
  - Cache explicitly revalidates (`mutate()`) upon recording a payment, generating charges, or editing fees.

### Item B: URL Query Parameter State Synchronization
- **Goal:** Keep the active month and filters in the browser URL (e.g. `/admin/fees?month=2026-11&sport=football&status=all`).
- **Behavior:**
  - Page reads initial state from `useSearchParams()`.
  - When the user changes month or filters, URL updates smoothly via `router.replace(..., { scroll: false })`.
  - Hitting browser Back or Forward restores the exact month and filter state.
  - Page component wrapped in `<Suspense>` to ensure Next.js 16 static/client compatibility.

### Item C: Server-Side Query Parallelization
- **Goal:** Cut `/api/admin/fees/student-fees` response latency by 50–60%.
- **Behavior:**
  - Replace sequential `await` calls with `Promise.all([ ... ])` for independent queries:
    1. Active players list (`players`)
    2. Fee structures (`fee_structures`)
    3. Monthly charges (`student_fee_charges`)
    4. Direct month payments (`student_fee_payments`)

---

## 3. Affected Files
1. `lips-dashboard/src/app/admin/fees/page.jsx` (Client UI, URL state, SWR caching)
2. `lips-dashboard/src/app/api/admin/fees/student-fees/route.js` (Server API, `Promise.all` optimization)
3. `lips-dashboard/package.json` (Adding `swr` dependency)

---

## 4. Risk Assessment & Mitigations
- **Next.js 16 Client De-opt:** Using `useSearchParams()` requires a `<Suspense>` boundary. *Mitigation:* Extract the ledger into an inner component and wrap with `<Suspense fallback={<DashboardSkeleton />}>`.
- **Cache Invalidation:** Stale data could display if a payment is recorded. *Mitigation:* Trigger `mutate()` immediately on modal submission success (`onPaymentSuccess`, `onGenerateSuccess`).

