# LIPS Sports Tracker — Complete Fee Management Architecture Audit

**Author:** Senior Software Architect  
**Date:** November 2026  
**Audited System:** LIPS Sports Tracker (Little India Public School Athletic Management Platform)  
**Scope:** Complete cross-stack audit of fee configuration, demand generation, fee structures, payment recording, credit reconciliation, calculations, database schemas, and reporting.  
**Investigation Mode:** Read-Only Analysis (No application code, database schemas, or records were altered).

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Complete Fee-System Architecture](#2-complete-fee-system-architecture)
3. [Frontend Component Structure](#3-frontend-component-structure)
4. [Backend and API Structure](#4-backend-and-api-structure)
5. [Database Schema and Relationships](#5-database-schema-and-relationships)
6. [Fee-Setting Workflow](#6-fee-setting-workflow)
7. [Monthly Demand Generation Workflow](#7-monthly-demand-generation-workflow)
8. [Payment Recording Workflow](#8-payment-recording-workflow)
9. [Scholarship and Funded-Student Logic](#9-scholarship-and-funded-student-logic)
10. [Exact Fee Calculation Formulas](#10-exact-fee-calculation-formulas)
11. [Module Dependency Map](#11-module-dependency-map)
12. [Duplicate and Unused Functionality](#12-duplicate-and-unused-functionality)
13. [Potentially Removable Components](#13-potentially-removable-components)
14. [Risks and Dependencies](#14-risks-and-dependencies)
15. [Recommended Simplification Plan](#15-recommended-simplification-plan)
16. [Complete File Inventory with Line References](#16-complete-file-inventory-with-line-references)

---

## 1. Executive Summary

A comprehensive architectural audit of the LIPS Sports Tracker application was performed to understand how athletic fees are configured, demanded, billed, collected, and reconciled across sports, programmes, and students.

### Key Architectural Discovery: Two Competing Fee Paradigms

The codebase currently contains **two parallel, conflicting fee management paradigms** that operate on the same underlying database tables but with completely different assumptions, workflows, and calculations:

```mermaid
flowchart TD
    subgraph Paradigm1["Paradigm 1: Direct Month-Demand Engine (Dashboard Quick-Set)"]
        UI1["Dashboard Header / FeesSection<br/>SetMonthFeeModal.jsx"] --> API1["POST /api/admin/fees/demand"]
        API1 -->|Directly writes/replaces| DB_Charges1["student_fee_charges<br/>(Bypasses fee_structures & assignments)"]
    end

    subgraph Paradigm2["Paradigm 2: Enterprise Structure & Allocation Engine (Fees Page)"]
        UI2["Fees Page (/admin/fees)<br/>Fee Structures Tab"] --> API2A["POST /api/admin/fees<br/>(fee_structures)"]
        UI3["Fees Page (/admin/fees)<br/>Assignments Flow"] --> API2B["POST /api/admin/fees/assignments<br/>(student_fee_assignments)"]
        UI4["Fees Page (/admin/fees)<br/>Generate Charges Button"] --> API2C["POST /api/admin/fees/student-fees<br/>(student_fee_charges)"]
        UI5["RecordPaymentDialog.jsx"] --> API2D["POST /api/admin/fees/record-payment<br/>(FIFO allocations to charges)"]
        UI6["Credit Reconcile Flow"] --> API2E["POST /api/admin/fees/reconcile"]
    end

    subgraph SharedTables["Underlying PostgreSQL Schema"]
        DB_Charges1 -.-> TBL_Charges["student_fee_charges"]
        API2C --> TBL_Charges
        TBL_Charges --> VW1["v_student_fee_charge_balances"]
        TBL_Charges --> VW2["v_student_fee_account_balances"]
    end
```

1. **Paradigm 1: Direct Month-Demand Engine (Dashboard Quick-Set)**:
   - **Interface:** `SetMonthFeeModal.jsx` launched from the Dashboard header ("Set Month Fee" button) and from `FeesSection.jsx`.
   - **Backend:** `src/app/api/admin/fees/demand/route.js`.
   - **Mechanism:** The administrator selects a month, a sport (Football, Kho Kho, Swimming, or All), enters an amount (e.g. ₹2,500), and an optional reason (e.g. "Reduced sessions due to exams"). The backend directly inserts rows into `student_fee_charges` for all active Standard Batch students, bypassing `fee_structures` and `student_fee_assignments` entirely.
   - **Re-generation:** Re-submitting overwrites prior charges for that month/sport. Setting amount to 0 waives the fee.

2. **Paradigm 2: Enterprise Structure & Allocation Engine (Dedicated Fees Page)**:
   - **Interface:** `src/app/admin/fees/page.jsx`, `RecordPaymentDialog.jsx`.
   - **Backend:** `/api/admin/fees`, `/api/admin/fees/assignments`, `/api/admin/fees/student-fees`, `/api/admin/fees/record-payment`, `/api/admin/fees/reconcile`.
   - **Mechanism:** A formal multi-tier ledger system:
     - Defines `fee_structures` per sport/programme/billing type.
     - Assigns structures to students in `student_fee_assignments` with optional custom rates.
     - Batch-generates monthly charges strictly from assignments (`POST /api/admin/fees/student-fees`). Hardcoded fallback rates are disallowed; unassigned students are blocked.
     - Records payments with automated First-In-First-Out (FIFO) allocation into `student_fee_payment_allocations`.
     - Automatically reconciles advance credit balances against newly generated charges.

3. **Paradigm 3: Student-Level Payment Modal (Player Directory & Profile)**:
   - **Interface:** `SimplePaymentModal.jsx` inside `src/app/admin/players/page.js` and `src/app/admin/players/[id]/page.jsx`.
   - **Backend:** `src/app/api/admin/players/payments/route.js`.
   - **Mechanism:** A third payment recording mechanism that accepts payments directly for a student, writes to `student_fee_payments`, and attempts a single charge allocation if a charge exists for that month.

4. **Major Obsolete Subsystem**:
   - The `/admin/trends` page (`src/app/admin/trends/page.jsx`) and `/admin/analytics` route call `src/app/api/admin/financial-trends/route.js`.
   - This endpoint probes for non-existent legacy tables named `payments` and `student_fees`. Because they do not exist, it consistently reports `isConfigured: false` and displays zero revenue. This is a dead subsystem left behind from early prototyping.

---

## 2. Complete Fee-System Architecture

The fee management system spans 4 distinct UI surfaces, 8 API route handlers, 1 shared library, 5 database tables, and 2 database views:

```mermaid
graph TD
    subgraph UI_Layer["Frontend Presentation Layer"]
        A1["Dashboard (/admin)<br/>OverviewStrip & FeesSection"]
        A2["SetMonthFeeModal<br/>(Dashboard Quick Demand)"]
        A3["Fees Management (/admin/fees)<br/>Student Fees & Structures Tabs"]
        A4["RecordPaymentDialog<br/>(Advanced FIFO Allocations)"]
        A5["Student Directory (/admin/players)<br/>Table & Cards Fee Badges"]
        A6["Student Profile (/admin/players/[id])<br/>Payments Tab & History"]
        A7["SimplePaymentModal<br/>(Quick Player Payment)"]
        A8["EditPaymentModal / ReversePaymentDialog<br/>(Payment Corrections)"]
        A9["Trends Page (/admin/trends)<br/>(OBSOLETE PROBE)"]
    end

    subgraph API_Layer["Next.js Route Handlers (API Layer)"]
        B1["/api/admin/dashboard<br/>(Monthly Aggregated Collections)"]
        B2["/api/admin/fees/demand<br/>(Direct Demand Creation)"]
        B3["/api/admin/fees<br/>(Fee Structure CRUD)"]
        B4["/api/admin/fees/assignments<br/>(Student-Structure Linking)"]
        B5["/api/admin/fees/student-fees<br/>(Batch Charge Generation & Ledger)"]
        B6["/api/admin/fees/record-payment<br/>(FIFO Payment Recording)"]
        B7["/api/admin/fees/reconcile<br/>(Credit Allocation)"]
        B8["/api/admin/players/payments<br/>(Player Payment CRUD)"]
        B9["/api/admin/players/payments/reverse<br/>(DUPLICATE Reversal Route)"]
        B10["/api/admin/financial-trends<br/>(OBSOLETE Probe)"]
    end

    subgraph DB_Layer["Database Layer (Supabase PostgreSQL)"]
        C1[("fee_structures")]
        C2[("student_fee_assignments")]
        C3[("student_fee_charges")]
        C4[("student_fee_payments")]
        C5[("student_fee_payment_allocations")]
        C6[("players (tags, primary_sport)")]
        C7[("institutions")]
        V1[["v_student_fee_account_balances"]]
        V2[["v_student_fee_charge_balances"]]
    end

    A1 --> B1
    A2 --> B2
    A3 --> B3 & B4 & B5 & B7
    A4 --> B6
    A5 --> A7
    A6 --> A7 & A8
    A7 --> B8
    A8 --> B8 & B9
    A9 --> B10

    B2 --> C3 & C6
    B3 --> C1
    B4 --> C1 & C2 & C6
    B5 --> C1 & C2 & C3 & V1 & V2
    B6 --> C4 & C5 & C6 & V2
    B7 --> C4 & C5 & V1 & V2
    B8 --> C4 & C5 & C3
    B9 --> C4 & C5
    B10 -.->|Probes Non-existent| NON_EXIST["payments / student_fees"]
```

---

## 3. Frontend Component Structure

### 3.1 Primary Fee Pages

| Route | File Path | Role | Fee Functionality |
| :--- | :--- | :--- | :--- |
| `/admin` | `src/app/admin/page.js` | Main Admin Dashboard | Renders `OverviewStrip` (Card 4: Total Collected vs Pending) and `FeesSection` (by-sport breakdown). Triggers `SetMonthFeeModal`. |
| `/admin/fees` | `src/app/admin/fees/page.jsx` | Dedicated Fee Portal | Two primary tabs: `student_fees` (ledger table, status badges, balance cards, batch charge generation, credit reconciliation) and `structures` (structure CRUD, suggested templates, assignment modal). |
| `/admin/players` | `src/app/admin/players/page.js` | Student Roster | Lists athletes with `fee_status` badges ("Funded", "+₹X Adv", "Due: ₹X", "Settled") and `total_paid`. Triggers `SimplePaymentModal`. |
| `/admin/players/[id]` | `src/app/admin/players/[id]/page.jsx` | Athlete Profile | Dedicated `payments` tab: shows lifetime total paid, outstanding balance, monthly billing history cards, payment transaction log, triggers `SimplePaymentModal`, `EditPaymentModal`, and `ReversePaymentDialog`. |
| `/admin/trends` | `src/app/admin/trends/page.jsx` | Financial Trends (Obsolete) | Probes `/api/admin/financial-trends`. Constantly shows missing table warning and empty metrics. |

### 3.2 Frontend Components & Modals

#### 1. `SetMonthFeeModal.jsx`
- **File:** `src/components/admin/dashboard/SetMonthFeeModal.jsx` (Lines 1–308)
- **Used in:** `src/app/admin/page.js`, `src/components/admin/dashboard/FeesSection.jsx`, `src/app/admin/fees/page.jsx`.
- **Purpose:** Quick modal to set or adjust a month's training fee for standard students.
- **Inputs:** Month (`<input type="month">`), Sport (`football`, `khokho`, `swimming`, `all`), Fee Amount (number), Reason / Session Note (text).
- **Default Rates in Modal:** Football: ₹2,500, Kho Kho: ₹1,000, Swimming: ₹1,500, All: ₹2,000.
- **Action:** Submits `POST /api/admin/fees/demand`.

#### 2. `FeesSection.jsx`
- **File:** `src/components/admin/dashboard/FeesSection.jsx` (Lines 1–316)
- **Used in:** `src/app/admin/page.js` (Dashboard right column).
- **Purpose:** Renders the "Fees Collection by Sport" panel.
- **Displays:** Football Academy, Kho Kho Training, Swimming Conditioning. Shows Collected (₹), Demanded (₹), Pending (₹), paying student count, and progress bar (% collected).
- **Actions:** Header Sliders button opens `SetMonthFeeModal`. Link "View Fee Details" navigates to `/admin/fees`.

#### 3. `OverviewStrip.jsx`
- **File:** `src/components/admin/dashboard/OverviewStrip.jsx` (Lines 1–202)
- **Used in:** `src/app/admin/page.js`.
- **Purpose:** Four top KPI cards (Active Students, Attendance, Sessions, Fees).
- **Card 4 (Fees):** Displays `₹{collectedAmount} collected · ₹{pendingAmount} pending`.

#### 4. `RecordPaymentDialog.jsx`
- **File:** `src/components/admin/fees/RecordPaymentDialog.jsx` (Lines 1–800)
- **Used in:** `src/app/admin/fees/page.jsx`.
- **Purpose:** Advanced payment dialog for recording student fees.
- **Features:**
  - Student selector (filtered to Standard Batch only; Scholarship athletes blocked).
  - Live allocation preview across unpaid charges using `calculateAllocationPreview()` FIFO logic.
  - Duplicate payment detection for same month (`allow_duplicate` override).
  - Submits to `POST /api/admin/fees/record-payment`.
  - Displays printable verified payment receipt with unique receipt number (e.g. `LIPS-RCP-202610-0001`).

#### 5. `SimplePaymentModal.jsx`
- **File:** `src/components/admin/students/SimplePaymentModal.jsx` (Lines 1–395)
- **Used in:** `src/app/admin/players/page.js`, `src/app/admin/players/[id]/page.jsx`.
- **Purpose:** Lightweight modal to record payment directly from player roster or profile.
- **Inputs:** Student name (readonly), amount, payment date, billing month, payment method, reference number, notes.
- **Action:** Submits `POST /api/admin/players/payments`.

#### 6. `EditPaymentModal.jsx`
- **File:** `src/components/admin/students/EditPaymentModal.jsx` (Lines 1–444)
- **Used in:** `src/app/admin/players/[id]/page.jsx` (Payments tab).
- **Purpose:** Modifies existing payment transactions (amount, date, billing period, method, reference, notes). Appends audit trail entry into payment notes JSON. Also provides a delete/reversal button calling `DELETE /api/admin/players/payments`.

#### 7. `ReversePaymentDialog.jsx`
- **File:** `src/components/admin/students/ReversePaymentDialog.jsx` (Lines 1–232)
- **Used in:** `src/app/admin/players/[id]/page.jsx` (Payments tab).
- **Purpose:** Standalone confirmation modal to void/reverse a payment. Calls `POST /api/admin/players/payments/reverse`.

---

## 4. Backend and API Structure

### 4.1 Route Handlers Inventory

```mermaid
classDiagram
    class RouteHandlers {
        +GET /api/admin/dashboard
        +GET/POST /api/admin/fees/demand
        +GET/POST/PATCH/DELETE /api/admin/fees
        +GET/POST /api/admin/fees/assignments
        +GET/POST /api/admin/fees/student-fees
        +POST /api/admin/fees/record-payment
        +GET/POST /api/admin/fees/reconcile
        +GET/POST/PATCH/DELETE /api/admin/players/payments
        +POST /api/admin/players/payments/reverse
        +GET /api/admin/financial-trends
    }
```

#### 1. `GET /api/admin/dashboard`
- **File:** `src/app/api/admin/dashboard/route.js` (Lines 1–734)
- **Parameters:** `month=YYYY-MM`, `school_id`, `programme=all|scholarship|standard`.
- **Fee Queries (Lines 418–432):**
  - Fetches `student_fee_charges` where `billing_period = '${month}-01'` and `status = 'active'`.
  - Fetches `student_fee_payments` where `received_on >= startDate` and `received_on <= endDate` and `status = 'received'`.
- **Calculations:**
  - `toCollect = sum(charges.amount)`
  - `collected = sum(payments.amount)`
  - `stillToCollect = Math.max(0, toCollect - collected)`
  - Aggregates by sport: Football, Kho Kho, Swimming.
- **Output:** Returns `overview.stillToCollect` and `sectionFees`.

#### 2. `GET / POST /api/admin/fees/demand`
- **File:** `src/app/api/admin/fees/demand/route.js` (Lines 1–203)
- **GET (Lines 21–71):** Returns existing charges for the requested month grouped by sport.
- **POST (Lines 73–203):**
  - Accepts `{ month, sport, amount, reason, school_id }`.
  - Queries active players in `players` table.
  - Filters out players with `"scholarship"` tag.
  - Filters by sport (or all).
  - Deletes existing charges from `student_fee_charges` for that month, school, and player IDs (Lines 140–145).
  - If amount is 0, terminates early (fee waived).
  - Inserts new rows into `student_fee_charges` with `fee_item_code = 'training_fee'`, `charge_type = 'monthly'`, `amount = amount`, and `calculation_details` containing the reason.

#### 3. `GET / POST / PATCH / DELETE /api/admin/fees`
- **File:** `src/app/api/admin/fees/route.js` (Lines 1–509)
- **Operates on:** `fee_structures` table.
- **POST:** Validates name, sport, default_amount (> 0), billing_type (`monthly`, `one_time`, `term`), and date ranges. Inserts structure and optionally auto-assigns to eligible Standard students.
- **PATCH:** Updates structure fields.
- **DELETE:** Soft-deactivates (`is_active = false`) if active assignments exist; hard-deletes only if no assignments exist.

#### 4. `GET / POST /api/admin/fees/assignments`
- **File:** `src/app/api/admin/fees/assignments/route.js` (Lines 1–387)
- **Operates on:** `student_fee_assignments` table.
- **GET:** Returns assignments enriched with player name and structure name. Supports `?preview=true&fee_structure_id=...` to preview eligible vs already assigned vs excluded students.
- **POST:** Links fee structures to students. Supports single assignment (`assign_single`) or batch assignment (`assign_structure`, `sync_all_active`). Strictly excludes students tagged with `"scholarship"`.

#### 5. `GET / POST /api/admin/fees/student-fees`
- **File:** `src/app/api/admin/fees/student-fees/route.js` (Lines 1–573)
- **GET (Lines 15–288):**
  - Queries `players`, `v_student_fee_account_balances`, `v_student_fee_charge_balances`, `student_fee_assignments`, and `fee_structures`.
  - Classifies students via `classifyStudentFeeEligibility()`.
  - Returns array of Standard students with lifetime `total_charges`, `total_paid`, `total_applied`, `outstanding_amount`, `available_credit`, `payment_status` (`unpaid`, `partially_paid`, `paid`, `credit`), and missing structure warnings.
- **POST (Lines 290–573):**
  - Batch generates charges for a billing period (`billing_period=YYYY-MM-01`).
  - Requires valid `student_fee_assignments` and active `fee_structures`.
  - **No fallback rates allowed**: If a student lacks a valid structure/assignment, charge generation is blocked for that student and recorded in `missing_structures`.
  - Checks duplicate charges for that period/sport.
  - Inserts new rows into `student_fee_charges`.
  - Auto-triggers credit reconciliation if any affected student has advance credit.

#### 6. `POST /api/admin/fees/record-payment`
- **File:** `src/app/api/admin/fees/record-payment/route.js` (Lines 1–330)
- **Operates on:** `student_fee_payments`, `student_fee_payment_allocations`.
- **Workflow:**
  - Validates student existence and checks eligibility (Scholarship students strictly rejected with HTTP 400).
  - Detects duplicate payment for same month unless `allow_duplicate` is true.
  - Generates unique sequential receipt number: `LIPS-RCP-YYYYMM-XXXX`.
  - Inserts into `student_fee_payments` with structured audit trail in `notes`.
  - Queries outstanding charges from view `v_student_fee_charge_balances` (ordered oldest first: `due_date ASC, created_at ASC`).
  - Performs FIFO allocation across outstanding charges, inserting rows into `student_fee_payment_allocations`.
  - Returns receipt data, applied amount, and excess credit.

#### 7. `GET / POST /api/admin/fees/reconcile`
- **File:** `src/app/api/admin/fees/reconcile/route.js` (Lines 1–304)
- **Operates on:** `student_fee_payment_allocations`.
- **GET:** Scans `v_student_fee_account_balances` for students with `available_credit > 0` and outstanding charges > 0. Previews FIFO allocation plan.
- **POST:** Executes the allocation plan, writing rows into `student_fee_payment_allocations` referencing the original payment records. Never creates duplicate receipts.

#### 8. `GET / POST / PATCH / DELETE /api/admin/players/payments`
- **File:** `src/app/api/admin/players/payments/route.js` (Lines 1–593)
- **GET:** Returns payments for a specific student or totals grouped by player.
- **POST:** Records payment from `SimplePaymentModal.jsx`. Generates receipt number, writes to `student_fee_payments`, and attempts single allocation to `student_fee_charges` for that billing period.
- **PATCH:** Edits payment amount, date, method, reference, or notes. Updates audit trail in notes JSON. Updates allocation amount.
- **DELETE:** Soft-reverses payment by setting `status = 'voided'`, writes audit trail entry, and deletes matching allocation row from `student_fee_payment_allocations`.

#### 9. `POST /api/admin/players/payments/reverse`
- **File:** `src/app/api/admin/players/payments/reverse/route.js` (Lines 1–141)
- **Redundancy:** Exact duplicate of `DELETE /api/admin/players/payments`. Sets `status = 'voided'`, logs reason, deletes allocations, and recalculates total paid.

#### 10. `GET /api/admin/financial-trends`
- **File:** `src/app/api/admin/financial-trends/route.js` (Lines 1–167)
- **Status:** **Obsolete / Broken Probe**.
- **Issue:** Probes `payments` and `student_fees` tables (Lines 75–86). Because the actual tables are `student_fee_payments` and `student_fee_charges`, it always returns `isConfigured: false` and 0 metrics.

---

## 5. Database Schema and Relationships

### 5.1 Tables and Views Inventory

```mermaid
erDiagram
    institutions ||--o{ players : "enrolls"
    institutions ||--o{ fee_structures : "defines"
    institutions ||--o{ student_fee_assignments : "scopes"
    institutions ||--o{ student_fee_charges : "bills"
    institutions ||--o{ student_fee_payments : "receives"
    
    players ||--o{ student_fee_assignments : "assigned_to"
    players ||--o{ student_fee_charges : "charged_to"
    players ||--o{ student_fee_payments : "paid_by"
    
    fee_structures ||--o{ student_fee_assignments : "governs"
    fee_structures ||--o{ student_fee_charges : "basis_for"
    
    student_fee_charges ||--o{ student_fee_payment_allocations : "settled_by"
    student_fee_payments ||--o{ student_fee_payment_allocations : "allocated_to"

    players {
        uuid id PK
        uuid school_id FK
        text name
        text primary_sport
        text[] tags "['scholarship'] or ['standard batch']"
        text status "active | inactive"
    }

    fee_structures {
        uuid id PK
        uuid school_id FK
        text name
        text sport "football | khokho | swimming | all"
        text billing_type "monthly | one_time | term"
        numeric default_amount
        integer standard_sessions
        date effective_from
        date effective_until
        boolean is_active
    }

    student_fee_assignments {
        uuid id PK
        uuid school_id FK
        uuid player_id FK
        uuid fee_structure_id FK
        numeric custom_amount "NULL uses structure default"
        date effective_from
        date effective_until
        text notes
    }

    student_fee_charges {
        uuid id PK
        uuid school_id FK
        uuid player_id FK
        uuid fee_structure_id FK "Nullable in quick demand"
        uuid assignment_id FK "Nullable in quick demand"
        text sport
        text fee_item_code "training_fee"
        text charge_type "monthly"
        date billing_period "YYYY-MM-01"
        date due_date
        numeric amount
        text description
        text status "active | waived | cancelled"
        jsonb calculation_details
    }

    student_fee_payments {
        uuid id PK
        uuid school_id FK
        uuid player_id FK
        numeric amount
        date received_on
        text payment_method "cash | upi | bank_transfer | card | cheque"
        text receipt_number "LIPS-RCP-YYYYMM-XXXX"
        text reference_number
        text status "received | voided | refunded"
        text notes "JSON formatted with audit_trail & billing_period"
    }

    student_fee_payment_allocations {
        uuid id PK
        uuid school_id FK
        uuid payment_id FK
        uuid charge_id FK
        numeric amount
        text allocation_type "apply | refund | credit"
        text reason
    }
```

### 5.2 Database Views

#### 1. `v_student_fee_account_balances`
- **Referenced in:** `src/app/api/admin/fees/student-fees/route.js`, `src/app/api/admin/fees/reconcile/route.js`, `scripts/audit-fee-linkage.mjs`.
- **Purpose:** Cumulative account balance view per student.
- **Exposed Columns:**
  - `player_id`: UUID
  - `school_id`: UUID
  - `total_charges`: Lifetime sum of active charges for this student
  - `total_payments_received`: Lifetime sum of non-voided payments received
  - `total_applied_to_charges`: Total amount allocated to charges via `student_fee_payment_allocations`
  - `outstanding_amount`: Unpaid balance (`total_charges - total_applied_to_charges`)
  - `available_credit`: Unallocated payment balance (`total_payments_received - total_applied_to_charges`)

#### 2. `v_student_fee_charge_balances`
- **Referenced in:** `src/app/api/admin/fees/student-fees/route.js`, `src/app/api/admin/fees/record-payment/route.js`, `src/app/api/admin/fees/reconcile/route.js`.
- **Purpose:** Charge-level balance view tracking each individual invoice/charge.
- **Exposed Columns:**
  - `charge_id`: UUID of `student_fee_charges`
  - `player_id`: UUID
  - `school_id`: UUID
  - `sport`: text
  - `billing_period`: date
  - `due_date`: date
  - `description`: text
  - `original_amount`: numeric
  - `allocated_amount`: numeric sum of allocations from `student_fee_payment_allocations`
  - `outstanding_amount`: remaining unpaid amount on this specific charge (`original_amount - allocated_amount`)
  - `is_settled`: boolean (`outstanding_amount <= 0`)

---

## 6. Fee-Setting Workflow

### Comprehensive Trace: Setting a Monthly Fee (Step-by-Step)

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrator
    participant Dashboard as Admin Dashboard (/admin)
    participant Modal as SetMonthFeeModal.jsx
    participant API as POST /api/admin/fees/demand
    participant DB_P as DB: players
    participant DB_C as DB: student_fee_charges
    participant S_API as GET /api/admin/dashboard

    Admin->>Dashboard: Clicks "Set Month Fee" button
    Dashboard->>Modal: Opens with month = Current Month
    Admin->>Modal: Selects Sport ("Football"), Amount (₹2,500), Reason ("Standard monthly")
    Admin->>Modal: Clicks "Apply Fee"
    Modal->>API: POST { month: "2026-11", sport: "football", amount: 2500, reason: "..." }
    API->>DB_P: Query active players where school_id = LIPS
    DB_P-->>API: 27 players returned
    API->>API: Filter: Exclude tags.includes("scholarship") & Match primary_sport == "football"
    Note over API: 19 eligible Standard Football athletes identified
    API->>DB_C: DELETE WHERE billing_period='2026-11-01' AND player_id IN (19 IDs)
    API->>DB_C: INSERT 19 rows (amount=2500, billing_period='2026-11-01', calculation_details={...})
    DB_C-->>API: Successfully inserted 19 rows
    API-->>Modal: { success: true, students_billed: 19, total_demanded: 47500 }
    Modal-->>Dashboard: Trigger onSuccess -> fetchDashboardData(true)
    Dashboard->>S_API: GET /api/admin/dashboard?month=2026-11
    S_API-->>Dashboard: Updated toCollect = ₹47,500, stillToCollect = ₹47,500
    Dashboard-->>Admin: Displays updated Fees card and Sport breakdown
```

### Detailed Answers to Phase 2 Inquiries:

1. **Where does the administrator configure the monthly fee?**  
   - Two locations: (1) Dashboard header via `SetMonthFeeModal.jsx`; (2) `/admin/fees` page via the Fee Structures tab and Generate Billing modal.
2. **Which component or modal handles configuration?**  
   - Quick Demand: `SetMonthFeeModal.jsx`.  
   - Structured: Structure Modal and Assignment Modal in `src/app/admin/fees/page.jsx`.
3. **What input fields are available?**  
   - In `SetMonthFeeModal`: Month (YYYY-MM), Sport (`football`, `khokho`, `swimming`, `all`), Amount (₹), Reason/Session note (optional text).  
   - In Fee Structures: Structure name, sport, batch name, programme, billing type (`monthly`, `one_time`, `term`), default amount, standard session count, effective from, effective until, active status, description.
4. **Can fees be configured separately by sport?**  
   - Yes, both interfaces support sport-specific configurations (Football, Kho Kho, Swimming, or All).
5. **Can fees differ by programme or student category?**  
   - Yes. Scholarship students are 100% funded and excluded from charges. In `student_fee_assignments`, individual students can have a `custom_amount` that overrides the structure default.
6. **Is the fee configuration stored at student, sport, programme, batch, or institution level?**  
   - Base rates: `fee_structures` at institution + sport level.  
   - Assignments: `student_fee_assignments` at individual student level.  
   - Generated charges: `student_fee_charges` at individual student level for each billing period.  
   - Quick Demand (`SetMonthFeeModal`): Skips structure and assignment levels, writing directly to `student_fee_charges` at student level.
7. **How are monthly fee demands generated?**  
   - Handled via `POST /api/admin/fees/demand` (direct write) or `POST /api/admin/fees/student-fees` (structure-assignment based).
8. **When are they generated?**  
   - On demand when the administrator submits either modal. There are no automated cron jobs.
9. **Can the administrator modify a demand after generation?**  
   - Yes. Submitting `POST /api/admin/fees/demand` for an existing month/sport deletes prior charges and creates new ones with the updated amount. If the amount is set to ₹0, charges are deleted and the fee is waived.
10. **How are reduced training sessions or partial-month adjustments handled?**  
    - The admin manually enters an adjusted fee in `SetMonthFeeModal` and enters a reason (e.g. "Only 2 weeks of sessions due to school exams"). The reason and `adjusted_rate` are stored in `student_fee_charges.calculation_details`. The system does not have an automatic session-count-to-fee formula.
11. **How are scholarships and 100% funded students excluded?**  
    - Via tag filtering: `tags.includes("scholarship")`. The backend excludes them from all billing runs and rejects payment submissions for them.
12. **How are payments recorded?**  
    - Via `RecordPaymentDialog.jsx` (`POST /api/admin/fees/record-payment`) with FIFO allocation, or `SimplePaymentModal.jsx` (`POST /api/admin/players/payments`).
13. **How are pending amounts calculated?**  
    - Dashboard: `toCollect - collected` for that calendar month.  
    - Fees Page: `outstanding_amount` from view `v_student_fee_account_balances` (cumulative unpaid charges).
14. **How does the dashboard retrieve and display the totals?**  
    - Calls `GET /api/admin/dashboard?month=YYYY-MM`, querying `student_fee_charges` for that billing period and `student_fee_payments` received in that calendar month.

---

## 7. Monthly Demand Generation Workflow

### Pathway A vs Pathway B Comparison

| Attribute | Pathway A: Dashboard Quick Demand | Pathway B: Fees Page Billing Run |
| :--- | :--- | :--- |
| **Trigger** | "Set Month Fee" button on Dashboard | "Generate Charges" button on `/admin/fees` |
| **Component** | `SetMonthFeeModal.jsx` | `BillingPreviewModal` in `fees/page.jsx` |
| **API Endpoint** | `POST /api/admin/fees/demand` | `POST /api/admin/fees/student-fees` |
| **Structure Required?** | **No** (Uses inline input rate) | **Yes** (Requires active `fee_structures`) |
| **Assignment Required?** | **No** (Directly queries all standard players) | **Yes** (Requires `student_fee_assignments`) |
| **Missing Structure Handling** | Ignores structures | **Blocks generation** for unassigned students |
| **Duplicate Handling** | **Deletes & overwrites** existing charges | **Skips** students already charged |
| **Auto-Credit Reconcile** | No | **Yes** (Auto-calls `/api/admin/fees/reconcile`) |
| **Database Effect** | Writes to `student_fee_charges` with `fee_structure_id = NULL` | Writes to `student_fee_charges` with `fee_structure_id` and `assignment_id` |

---

## 8. Payment Recording Workflow

### 8.1 Advanced Payment with FIFO Allocation (`/api/admin/fees/record-payment`)

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrator
    participant Dialog as RecordPaymentDialog.jsx
    participant API as POST /api/admin/fees/record-payment
    participant DB_P as DB: players
    participant DB_Pay as DB: student_fee_payments
    participant VW_Chg as DB: v_student_fee_charge_balances
    participant DB_Alloc as DB: student_fee_payment_allocations

    Admin->>Dialog: Selects Student, Amount (₹2,500), Date, Method ("UPI")
    Dialog->>Dialog: Computes live FIFO allocation preview
    Admin->>Dialog: Submits Payment
    Dialog->>API: POST { player_id, amount: 2500, payment_method: "upi", ... }
    API->>DB_P: Check student tags (Reject if "scholarship")
    API->>DB_Pay: Duplicate check for billing period (Prompt if duplicate)
    API->>API: Generate receipt number LIPS-RCP-202611-0001
    API->>DB_Pay: INSERT payment row (status='received', notes=JSON)
    API->>VW_Chg: Query outstanding charges for student (ORDER BY due_date ASC)
    loop For each unpaid charge until payment depleted
        API->>DB_Alloc: INSERT allocation row (payment_id, charge_id, amount)
    end
    API-->>Dialog: Return receipt metadata, allocations, account balances
    Dialog-->>Admin: Displays verified printable receipt
```

### 8.2 Payment Correction and Reversal

The system provides payment editing and reversal with an audit trail:
- **Edit (`PATCH /api/admin/players/payments`):** Updates payment amount, payment date, method, reference, or notes. Appends previous values and editor name into the `audit_trail` array in `student_fee_payments.notes`. Updates matching `student_fee_payment_allocations`.
- **Soft Reversal (`DELETE /api/admin/players/payments` or `POST /api/admin/players/payments/reverse`):**
  - Sets `status = 'voided'` on `student_fee_payments`.
  - Appends `void_reason`, `voided_at`, and `voided_by` into the audit trail.
  - Deletes the allocation records from `student_fee_payment_allocations`, returning the associated charge to **Unpaid** status.
  - Recalculates student lifetime paid total.

---

## 9. Scholarship and Funded-Student Logic

### Exclusion Rules

1. **Classification Function:** `classifyStudentFeeEligibility(tags)` in `src/lib/fees.js` (Lines 114–146):
   - Tags containing `"scholarship"` $\rightarrow$ Status: `"scholarship"`, Label: `"Scholarship (100% Funded)"`.
   - Tags containing `"standard batch"` or `"standard"` $\rightarrow$ Status: `"standard"`, Label: `"Standard Training Batch"`.
   - Both tags present or neither present $\rightarrow$ Status: `"review_required"`, Label: `"Ambiguous / Review Required"`.

2. **Enforcement Across the Stack:**
   - **Charge Generation (`/api/admin/fees/demand` Lines 111–124 & `/api/admin/fees/student-fees` Lines 401–404):** Scholarship athletes are strictly filtered out and never billed.
   - **Structure Assignment (`/api/admin/fees/assignments` Lines 76–79 & 300–303):** Excluded from fee structures.
   - **Payment Recording (`/api/admin/fees/record-payment` Lines 111–117):** If payment is attempted for a scholarship student, the server returns HTTP 400: `"Payment rejected: Student is enrolled in Scholarship Training (100% funded) and does not pay programme fees."`
   - **Roster & Table Badges (`StudentTable.jsx` Line 161, `StudentCards.jsx` Line 137):** Renders a purple `"Funded"` badge instead of payment due/advance amounts.

---

## 10. Exact Fee Calculation Formulas

### 10.1 Mathematical Formulas

#### Formula 1: Monthly Fee Demand (Dashboard)
$$\text{toCollect} = \sum_{c \in \text{charges}(\text{billing\_period}, \text{active})} c.\text{amount}$$
- **Implemented at:** `src/app/api/admin/dashboard/route.js` (Line 437).
- **Executed in:** Node.js API runtime over Supabase `student_fee_charges` query.

#### Formula 2: Monthly Collected (Dashboard)
$$\text{collected} = \sum_{p \in \text{payments}(\text{received\_on} \in [\text{start}, \text{end}], \text{received})} p.\text{amount}$$
- **Implemented at:** `src/app/api/admin/dashboard/route.js` (Line 438).
- **Executed in:** Node.js API runtime over Supabase `student_fee_payments` query.
- **Critical Detail:** This sums all payments received in that calendar month, regardless of which month's charge they were intended for or allocated to!

#### Formula 3: Still to Collect / Pending (Dashboard)
$$\text{stillToCollect} = \max(0, \text{toCollect} - \text{collected})$$
- **Implemented at:** `src/app/api/admin/dashboard/route.js` (Line 439).

#### Formula 4: Advance Credit (Dashboard)
$$\text{advanceCredit} = \max(0, \text{collected} - \text{toCollect})$$
- **Implemented at:** `src/app/api/admin/dashboard/route.js` (Line 440).

#### Formula 5: Realized Collection Percentage (Dashboard)
$$\text{realizedPercentage} = \begin{cases} \min\left(100, \text{round}\left(\frac{\text{collected}}{\text{toCollect}} \times 100\right)\right) & \text{if } \text{toCollect} > 0 \\ 100 & \text{if } \text{toCollect} = 0 \land \text{collected} > 0 \\ 0 & \text{otherwise} \end{cases}$$
- **Implemented at:** `src/app/api/admin/dashboard/route.js` (Lines 468–470).

#### Formula 6: Outstanding Charge Amount (Database View)
$$\text{outstanding\_amount}_i = \text{original\_amount}_i - \sum_{a \in \text{allocations}(i)} a.\text{amount}$$
- **Implemented in:** PostgreSQL View `v_student_fee_charge_balances`.

#### Formula 7: Student Available Credit (Database View)
$$\text{available\_credit}_s = \sum_{p \in \text{payments}(s, \text{received})} p.\text{amount} - \sum_{a \in \text{allocations}(s)} a.\text{amount}$$
- **Implemented in:** PostgreSQL View `v_student_fee_account_balances`.

#### Formula 8: FIFO Payment Allocation Logic
Given payment amount $A$ and ordered outstanding charges $[C_1, C_2, \dots, C_n]$ where $C_i$ has balance $R_i$:
For each charge $i = 1 \dots n$:
$$a_i = \min(A, R_i)$$
$$A \leftarrow A - a_i$$
$$R_i \leftarrow R_i - a_i$$
If $A > 0$ after $C_n$, excess amount becomes unallocated credit: $\text{credit} = A$.
- **Implemented at:** `src/lib/fees.js` (`calculateAllocationPreview`, Lines 208–254) and `src/app/api/admin/fees/record-payment/route.js` (Lines 220–250).

---

### 10.2 Major Calculation Discrepancies Identified

> [!WARNING]
> **Discrepancy 1: Dashboard Monthly Metrics vs Fees Page Cumulative Ledger**
> - The **Dashboard** calculates `toCollect`, `collected`, and `stillToCollect` on a **single calendar month window** (`billing_period = '${month}-01'` and `received_on BETWEEN start AND end`).
> - The **Fees Page (`/admin/fees`)** calculates `totalBilled`, `totalCollected`, and `totalOutstanding` on **lifetime cumulative account balances** from view `v_student_fee_account_balances`.
> - **Result:** An administrator seeing ₹0 pending for November on the dashboard may open `/admin/fees` and see ₹25,000 outstanding because older months remain unpaid.

> [!WARNING]
> **Discrepancy 2: Dashboard OverviewStrip Property Name Mismatch**
> - In `src/app/api/admin/dashboard/route.js` (Lines 620–625), the overview card returns:
>   `overview.stillToCollect = { amount: stillToCollect, formatted: "₹...", sample: false }`
> - In `src/components/admin/dashboard/OverviewStrip.jsx` (Lines 38–40), the component reads:
>   `const collectedAmount = stillToCollect?.collected ?? 0;`  
>   `const pendingAmount = stillToCollect?.pending ?? (stillToCollect?.stillToCollect ?? 0);`
> - **Result:** Neither `.collected` nor `.pending` exists on `overview.stillToCollect`. Card 4 on the dashboard overview strip always defaults to `₹0 collected · ₹0 pending` even when active collections exist (as seen in the dashboard screenshot).

> [!WARNING]
> **Discrepancy 3: Payments Attributed by Calendar Date Rather than Billing Allocation**
> - In `src/app/api/admin/dashboard/route.js` (Lines 426–432), payments are filtered by `received_on` between the 1st and last day of the month.
> - If an athlete pays on November 2 for their October fee, the Dashboard counts that payment toward November's collection, reducing November's `stillToCollect`, while October's charge remains marked unpaid in the underlying allocation ledger.

---

## 11. Module Dependency Map

```
src/app/admin/page.js
  ├── components/admin/dashboard/OverviewStrip.jsx
  ├── components/admin/dashboard/FeesSection.jsx
  │     └── components/admin/dashboard/SetMonthFeeModal.jsx
  │           └── API: /api/admin/fees/demand
  └── API: /api/admin/dashboard
        └── DB: student_fee_charges, student_fee_payments, players, institutions

src/app/admin/fees/page.jsx
  ├── lib/fees.js (constants, helpers, client API callers)
  ├── components/admin/dashboard/SetMonthFeeModal.jsx
  ├── components/admin/fees/RecordPaymentDialog.jsx
  │     ├── lib/fees.js (calculateAllocationPreview, recordStudentPayment)
  │     └── API: /api/admin/fees/record-payment
  │           └── DB: student_fee_payments, student_fee_payment_allocations, v_student_fee_charge_balances
  └── APIs:
        ├── /api/admin/fees (fee_structures CRUD)
        ├── /api/admin/fees/assignments (student_fee_assignments)
        ├── /api/admin/fees/student-fees (charges generation, ledger)
        └── /api/admin/fees/reconcile (credit allocation)

src/app/admin/players/page.js
  ├── components/admin/students/StudentTable.jsx
  ├── components/admin/students/StudentCards.jsx
  ├── components/admin/students/SimplePaymentModal.jsx
  │     └── API: /api/admin/players/payments
  └── API: /api/admin/players
        └── DB: student_fee_payments, student_fee_charges, players

src/app/admin/players/[id]/page.jsx
  ├── components/admin/students/SimplePaymentModal.jsx
  ├── components/admin/students/EditPaymentModal.jsx
  │     └── API: /api/admin/players/payments (PATCH, DELETE)
  ├── components/admin/students/ReversePaymentDialog.jsx
  │     └── API: /api/admin/players/payments/reverse (POST)
  └── API: /api/admin/players?id=...

src/app/admin/trends/page.jsx (OBSOLETE)
  └── API: /api/admin/financial-trends (OBSOLETE)
        └── Probes non-existent: payments, student_fees
```

---

## 12. Duplicate and Unused Functionality

### Classification Table

| Item | Type | Classification | Evidence & Impact |
| :--- | :--- | :--- | :--- |
| **`POST /api/admin/players/payments/reverse`** | API Route | **B. Duplicate** | Performs the exact same soft-reversal as `DELETE /api/admin/players/payments`. Both update `status='voided'`, append to `audit_trail`, delete allocations, and return updated paid total. |
| **`SimplePaymentModal.jsx` vs `RecordPaymentDialog.jsx`** | Frontend Component | **B. Duplicate** | Two separate modal components for recording student payments. `SimplePaymentModal` performs basic unallocated payments; `RecordPaymentDialog` performs FIFO allocations, receipt generation, and duplicate warnings. |
| **`/api/admin/fees/demand` vs `/api/admin/fees/student-fees`** | API Route | **B. Duplicate / Conflict** | Two competing charge generation engines. The first writes directly without fee structures; the second requires fee structures and assignments. They write to the same table (`student_fee_charges`) with different metadata. |
| **`classifyStudentFeeEligibility()` vs inline `tags.includes()`** | Logic / Helper | **B. Duplicate** | `classifyStudentFeeEligibility` in `src/lib/fees.js` is the central tag classifier, but `src/app/api/admin/fees/demand/route.js`, `src/app/api/admin/dashboard/route.js`, and `src/app/api/admin/players/route.js` reimplement raw inline checks (`tags.some(t => t.includes('scholarship'))`). |
| **`/api/admin/financial-trends/route.js`** | API Route | **C. Unused / Obsolete** | Probes non-existent tables `payments` and `student_fees`. Returns `isConfigured: false` 100% of the time. |
| **`/admin/trends/page.jsx` & `/admin/analytics/page.jsx`** | Frontend Route | **C. Unused / Obsolete** | Displays dummy metrics and schema configuration warnings because of the broken probe. Never connects to actual fee tables. |
| **`DELETE` in `EditPaymentModal.jsx` vs `ReversePaymentDialog.jsx`** | Frontend Component | **B. Duplicate** | `EditPaymentModal` has an internal delete button calling `DELETE /api/admin/players/payments`, while `ReversePaymentDialog` is a separate dialog calling `POST /api/admin/players/payments/reverse`. |
| **`fee_structures.standard_sessions` column** | Database Column | **D. Unclear / Unused** | Stored in `fee_structures` and populated by templates (e.g. 16), but no code formula uses it to calculate pro-rata fee reductions. |

---

## 13. Potentially Removable Components

The following components and routes can be safely deprecated or consolidated in a future refactoring turn:

1. **`src/app/api/admin/players/payments/reverse/route.js`**:
   - Safe to eliminate by pointing `ReversePaymentDialog.jsx` to `DELETE /api/admin/players/payments`.
2. **`src/app/api/admin/financial-trends/route.js`**:
   - Either remove or rewrite to query `student_fee_charges` and `student_fee_payments`.
3. **`src/components/admin/students/SimplePaymentModal.jsx`**:
   - Can be replaced by reusing `RecordPaymentDialog.jsx` across all student surfaces, ensuring consistent receipt numbering and FIFO allocations everywhere.
4. **Duplicate Reversal UI**:
   - Remove the delete confirmation sub-panel inside `EditPaymentModal.jsx` and delegate all reversals to `ReversePaymentDialog.jsx`.

---

## 14. Risks and Dependencies

Before simplifying or unifying the fee management system, the following risks must be considered:

1. **Existing Charge Records Lack Structure IDs**:
   - Charges created via `SetMonthFeeModal` (`/api/admin/fees/demand`) have `fee_structure_id = NULL` and `assignment_id = NULL`.
   - If the system is strictly switched to require structures, historical charges created via the quick demand engine will have orphaned foreign keys.
2. **Calendar-Month Payment Distortion**:
   - The dashboard fee numbers are coupled to `received_on` dates. Changing the dashboard to allocation-based accounting could suddenly change historical monthly figures shown to administrators.
3. **Database Views Dependency**:
   - `v_student_fee_account_balances` and `v_student_fee_charge_balances` are critical views. Any change to table structures (`student_fee_charges`, `student_fee_payments`, `student_fee_payment_allocations`) will break these views.
4. **Player Tag Dependencies**:
   - Both fee eligibility and dashboard student filtering rely on string tags in `players.tags` (`"scholarship"`, `"standard batch"`, `"standard"`). If student tags are altered or misspelled, students will silently vanish from billing or be inappropriately billed.

---

## 15. Recommended Simplification Plan

When you are ready to proceed with simplification, execute in three phased steps:

### Phase A: Fix Immediate UI / Data Discrepancies (Zero Breaking Changes)
1. **Fix `OverviewStrip.jsx` property mismatch**: Pass `collected` and `stillToCollect` directly from `data?.sectionFees` or update `overview.stillToCollect` in `dashboard/route.js` so Card 4 correctly displays live collected and pending numbers instead of ₹0.
2. **Consolidate Reversal Endpoints**: Point `ReversePaymentDialog.jsx` to `DELETE /api/admin/players/payments` and remove the duplicate `reverse/route.js`.

### Phase B: Unify Payment Recording UI
1. Replace `SimplePaymentModal.jsx` in the student table and profile with `RecordPaymentDialog.jsx`.
2. This ensures that every payment recorded in the application receives an official sequential receipt number (`LIPS-RCP-YYYYMM-XXXX`) and is properly allocated to outstanding charges FIFO.

### Phase C: Harmonize Fee Demands (Bridge Paradigm 1 and 2)
1. Update `POST /api/admin/fees/demand` (`SetMonthFeeModal`) so that when the admin sets a month's fee, it:
   - Locates or updates the active `fee_structure` for that sport.
   - Updates `student_fee_charges` with the `fee_structure_id`.
   - Ensures the Fees page and Dashboard are always looking at the exact same data model.
2. Update `/api/admin/financial-trends/route.js` to query the real fee tables (`student_fee_charges`, `student_fee_payments`) so `/admin/trends` becomes a functional analytics page instead of displaying an error drawer.

---

## 16. Complete File Inventory with Line References

### Core Fee Libraries & Utilities
- `src/lib/fees.js`:
  - Lines 18–35: `DEFAULT_FEE_RATES` (football: 2500, khokho: 1000, swimming: 1500).
  - Lines 79–112: `SUGGESTED_TEMPLATES` (Standard Football Academy ₹2,500, Kho Kho ₹1,000, Swimming ₹1,500).
  - Lines 114–146: `classifyStudentFeeEligibility(tags)` (Scholarship vs Standard vs Review Required).
  - Lines 148–206: Date formatters and currency utilities.
  - Lines 208–254: `calculateAllocationPreview()` (FIFO allocation simulator).
  - Lines 256–469: Client-side fetch functions for structures, assignments, charges, payments, and reconciliations.

### Frontend Pages
- `src/app/admin/page.js`:
  - Lines 17–19: Imports `OverviewStrip`, `FeesSection`, `SetMonthFeeModal`.
  - Lines 315–328: Renders `OverviewStrip` and `FeesSection`.
- `src/app/admin/fees/page.jsx`:
  - Lines 61–163: Full state management for student fees, fee structures, billing preview, assignments modal, and reconciliation modal.
  - Lines 165–289: Data loaders and batch billing actions.
  - Lines 290–380: Assignment and reconciliation execution handlers.
- `src/app/admin/players/page.js`:
  - Lines 43: Import `SimplePaymentModal`.
  - Lines 90–108: `handleOpenPayment` and `handlePaymentSuccess`.
  - Lines 727–735: Pass `onRecordPayment` to `StudentTable` and `StudentCards`.
- `src/app/admin/players/[id]/page.jsx`:
  - Lines 51–52: Import `EditPaymentModal` and `ReversePaymentDialog`.
  - Lines 125–156: Payment modal handlers and refresh callbacks.
  - Lines 158–163: `handleQuickPayMonth` quick payment launcher.
  - Lines 1600–1750: Payment transaction history tab rendering.
- `src/app/admin/trends/page.jsx`:
  - Lines 55: Calls `/api/admin/financial-trends`.
  - Lines 96–136: Renders missing table warnings and dummy data.

### Frontend Components
- `src/components/admin/dashboard/SetMonthFeeModal.jsx`: Lines 1–308 (Quick demand configuration modal).
- `src/components/admin/dashboard/FeesSection.jsx`: Lines 1–316 (Dashboard Fees by Sport card).
- `src/components/admin/dashboard/OverviewStrip.jsx`: Lines 38–41, 160–195 (Top KPI Card 4: Fees).
- `src/components/admin/fees/RecordPaymentDialog.jsx`: Lines 1–800 (Advanced FIFO payment dialog & receipt generator).
- `src/components/admin/students/SimplePaymentModal.jsx`: Lines 1–395 (Lightweight player payment modal).
- `src/components/admin/students/EditPaymentModal.jsx`: Lines 1–444 (Payment transaction editor and audit logger).
- `src/components/admin/students/ReversePaymentDialog.jsx`: Lines 1–232 (Payment reversal modal).
- `src/components/admin/students/StudentTable.jsx`: Lines 132–178 (Student roster fee status badges).
- `src/components/admin/students/StudentCards.jsx`: Lines 122–154 (Student card fee status badges).

### Backend API Routes
- `src/app/api/admin/fees/route.js`: Lines 1–509 (`fee_structures` CRUD).
- `src/app/api/admin/fees/demand/route.js`: Lines 1–203 (Direct month fee demand setter).
- `src/app/api/admin/fees/assignments/route.js`: Lines 1–387 (`student_fee_assignments` manager).
- `src/app/api/admin/fees/student-fees/route.js`: Lines 1–573 (Batch charges generator and student fees summary).
- `src/app/api/admin/fees/record-payment/route.js`: Lines 1–330 (FIFO payment recording and receipt generator).
- `src/app/api/admin/fees/reconcile/route.js`: Lines 1–304 (Credit reconciliation engine).
- `src/app/api/admin/players/payments/route.js`: Lines 1–593 (Player payments CRUD and soft-reversal).
- `src/app/api/admin/players/payments/reverse/route.js`: Lines 1–141 (Duplicate reversal route).
- `src/app/api/admin/dashboard/route.js`: Lines 416–555, 620–625, 690–705 (Live fees collection queries and aggregation).
- `src/app/api/admin/players/route.js`: Lines 65–85, 110–196, 210–276 (Player fee balances and billing history enrichment).
- `src/app/api/admin/financial-trends/route.js`: Lines 1–167 (Obsolete probe for non-existent tables).
- `scripts/audit-fee-linkage.mjs`: Lines 1–180 (Database verification script for fee tables and views).

---
*Report completed and verified against application codebase.*
