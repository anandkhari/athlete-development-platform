# LIPS Athlete Development Platform — Product Specification

> **Target Institution:** Little India Public School (LIPS), Mongam Campus, Malappuram, Kerala  
> **Primary Tenant ID:** `bf5fe0b1-4942-494c-be60-a02a44d54da0` (`LIPS-90`)  
> **Status:** Active Production System  

---

## 1. Product Vision & Mission

The **LIPS Athlete Development Platform** (LIPS Sports Tracker) is a dedicated athletic performance monitoring, attendance management, and sports administration platform built for **Little India Public School (LIPS)**.

The platform bridges institutional athletic management, coach operational workflows, athlete development analytics, and sports tuition administration across three primary athletic disciplines:
- ⚽ **Football**: Ball mastery, tactical positioning, passing accuracy, match performance.
- 🏃 **Kho Kho**: Agility timing, reaction reflexes, chasing stamina, tag avoidance.
- 🏊 **Swimming**: Aerobic stamina, stroke endurance, split timing, aquatic conditioning.

---

## 2. Target Users & Key Personas

| Role | Primary User Surface | Key Needs & Core Workflows |
|---|---|---|
| **Academy Administrators** | `/admin/*` | Full institutional oversight, athlete enrolment, fee setting, monthly demand generation, payment recording, official printable receipts, coach oversight, and executive reports. |
| **Coaching Staff** | `/coach/*` | Daily training session scheduling, rapid squad attendance marking, 12-parameter technical scoring, 5-parameter qualitative coordination ratings. |
| **Student Athletes & Guardians** | `/player/[id]` | Self-service developmental profile tracking, 8-axis Recharts radar chart, attendance streaks, session history, and fee payment status. |
| **Prospective Enrollees & Guests** | `/`, `/login` | Public showcase of the academy's sports curriculum, training philosophy, and simulated role gateway. |

---

## 3. Core Cohorts & Business Logic

The platform manages two distinct student cohorts:

1. **Special Training Programme (STP) / Standard Batch**:
   - Tuition-paying student athletes enrolled in after-school and intensive sports training.
   - Billed monthly or term-based through fee structures.
   - Issued official sequentially numbered receipts (`LIPS-RCP-YYYYMM-XXXX`) upon payment.
2. **Scholarship Batch**:
   - Merit-based, fully funded student athletes.
   - **Strict Exemption Rule**: Automatically exempted from all billing charges, fee assignments, and fee demands. Phantom arrears are strictly disallowed.

---

## 4. Core Functional Modules

### 4.1 Executive Dashboard (`/admin`)
- Real-time KPIs: Enrolled athletes (71 active), total training sessions, coach roster, and fee collection readiness.
- Multi-sport distribution breakdowns and batch ratio analytics (Standard Batch vs. Scholarship).
- Quick month fee demand modal (`SetMonthFeeModal.jsx`) for administrative fee setting.

### 4.2 Student Athlete Management (`/admin/players`)
- Directory with multi-criteria filtering: Sport (Football, Kho Kho, Swimming), Batch (Scholarship vs. Standard), and Class/Grade.
- Athlete Master Profile (`/admin/players/[id]`): Personal details, jersey numbers, guardian contacts, emergency numbers, medical notes, attendance history, and technical radar charts.
- Modal-based payment entry and payment reversal audit trail.

### 4.3 Training Sessions & Scheduling (`/admin/sessions`, `/coach/sessions`)
- Full-width responsive multi-sport calendar matrix.
- 2-Step session creation wizard with default-checked squad attendance rosters.
- Granular session evaluation logging:
  - **Technical Skills**: 12 ball mastery and skill parameters.
  - **Qualitative Ratings**: 5 tactical coordination ratings.

### 4.4 Comprehensive Fee Management (`/admin/fees`)
- Two-tier fee architecture: Fee Structures per sport and billing frequency.
- Student fee assignments with custom override rates.
- Batch charge generation per billing period.
- Payment recording with First-In-First-Out (FIFO) allocation against oldest outstanding charges.
- Advance credit balance tracking and automatic reconciliation.
- Single-page A4 printable receipts with dynamic browser filename derivation.

### 4.5 Coaching Staff Directory (`/admin/coaches`)
- Coach directory, assigned sport badges (Football, Kho Kho), credentials, and contact details.

### 4.6 Multi-Institution Management (`/admin/institutions`)
- Institutional profile configuration, campus branch codes (`LIPS-90`), address records, contact info, and Supabase Storage logo uploads.
