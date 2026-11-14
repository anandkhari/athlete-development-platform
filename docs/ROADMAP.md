# LIPS Athlete Development Platform — Roadmap & Priorities

> **Status:** Phase 1 & 1.5 Complete | Phase 2 Planning  
> **Last Updated:** November 2026  

---

## 1. Completed Milestones (Phase 1 & Phase 1.5)

- [x] **Multi-Sport Administration Core**: Roster management for Football, Kho Kho, and Swimming.
- [x] **Student Athlete Master Registry**: Profile pages, medical notes, guardian contacts, and batch categorization.
- [x] **Performance Radar Visualization**: 8-axis Recharts radar chart mapping technical skill development.
- [x] **Multi-Sport Training Sessions**: Full-width monthly calendar matrix and 2-step session creation wizard.
- [x] **Coach Workflow Hub**: Tactical skill logging (12 parameters) and qualitative coordination rating (5 parameters).
- [x] **Comprehensive Fee Management Ledger**:
  - Two-tier fee structures and student fee assignments.
  - Monthly demand and billing generation with scholarship exemptions.
  - Payment recording with automated First-In-First-Out (FIFO) allocation to outstanding charges.
  - Student advance credit preservation and automatic reconciliation.
  - Isolated A4 portrait receipt printing (`ReceiptTemplate.jsx`) with dynamic PDF naming (`StudentName_Month_Year_STP_Receipt.pdf`).
- [x] **Multi-Tenant Foundation**: Institutional profile management and campus code generation (`LIPS-90`).

---

## 2. Phase 2: System Consolidation & Technical Debt Reduction (Immediate Focus)

### Priority 2.1: Consolidate Fee-System Paradigms
- **Current State:** The dashboard header quick-set modal (`SetMonthFeeModal.jsx` -> `/api/admin/fees/demand`) writes directly into `student_fee_charges`, while the dedicated fees page (`/admin/fees`) manages charges via `fee_structures` and `student_fee_assignments`.
- **Target:** Unify into a single, cohesive engine where the quick-set modal automatically orchestrates standard fee structures behind the scenes, eliminating dual logic and divergent billing records.

### Priority 2.2: Fix Obsolete Financial Trends Subsystem
- **Current State:** `/admin/trends` and `/admin/analytics` query `/api/admin/financial-trends/route.js`, which searches for non-existent legacy tables `payments` and `student_fees`. It continuously reports `isConfigured: false` and 0 metrics.
- **Target:** Rewire `/api/admin/financial-trends/route.js` to aggregate from active `student_fee_charges` and `student_fee_payments` tables to display genuine institutional revenue analytics.

### Priority 2.3: Activate Daily Attendance Tracking
- **Current State:** While sessions exist, `session_attendance` currently has 0 live rows in the database.
- **Target:** Ensure the coach attendance toggle flow (`/coach/sessions/[id]/attendance`) actively records and hydrates attendance records so student attendance streak metrics reflect real-world training participation.

---

## 3. Phase 3: Physical Conditioning & Coach Experience (Medium-Term)

- [ ] **Monthly Physical Conditioning Entry**: Activate `physical_tests_monthly` table UI for coaches to record speed, T-test agility, bleep test endurance, and sprint timings.
- [ ] **Coach Mobile-Optimized Roster View**: Enhanced responsive touch controls for marking attendance pitch-side during training sessions.
- [ ] **Automated Fee Reminder Notifications**: SMS or WhatsApp reminder integrations for student fee balances.

---

## 4. Phase 4: Multi-Academy Scale & Guardian Self-Service (Long-Term)

- [ ] **Guardian / Parent Self-Service Portal**: Secure view for parents to review student progress cards, attendance streaks, and download fee receipts directly.
- [ ] **Online Payment Gateway Integration**: Razorpay / UPI gateway integration for direct online tuition settlement.
- [ ] **Multi-Academy Tenant Switcher**: Global institutional selector allowing sports academy organizations to manage multiple partner campuses under one unified umbrella.
