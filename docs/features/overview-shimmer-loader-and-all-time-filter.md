# Feature: Overview Dashboard Shimmer Loader & "All Time" Filter

## Summary
Upgrades the Overview Dashboard loading experience with high-fidelity geometric shimmer states, adds seamless background state transitions, and introduces an "All Time" cumulative filter for athlete, attendance, training, and coach metrics while keeping fees on the active billing cycle.

## Changes Made
1. **Shimmer Animation Engine** (`src/app/globals.css`):
   - Added hardware-accelerated `@keyframes shimmer` and `.animate-shimmer` gradient light-wave effect.
2. **High-Fidelity Skeleton** (`src/components/admin/dashboard/DashboardSkeleton.jsx`):
   - Redesigned from flat gray pulsing blocks into an exact geometric twin of the dashboard cards, with colored sport containers (Football, Kho Kho, Swimming), progress bar placeholders, circular coach avatars, and live sync pill.
3. **Smart Timeframe Selector** (`src/app/admin/page.js`):
   - Replaced single month picker with a segmented control: `[All Time] | [📅 November 2026 ▾]`.
   - Added warm-state transitions: when switching filters with existing data, the page dims gently with a floating update badge (`Updating All-Time metrics...`), completely eliminating layout shifts or blank flashes.
4. **Backend Cumulative Aggregations** (`src/app/api/admin/dashboard/route.js`):
   - Added `month=all` handling:
     - Cumulative attendance rate calculated across all historical sessions.
     - Total sessions conducted per sport (Football, Kho Kho, Swimming) till date.
     - Cumulative sessions conducted per coach.
     - Fees remain anchored to the current active monthly billing cycle as requested.
5. **Context Indicators** (`src/components/admin/dashboard/OverviewStrip.jsx` & `FeesSection.jsx`):
   - Clear visual badges indicating "All Time" attendance and training sessions, alongside an active billing cycle badge on fees.

