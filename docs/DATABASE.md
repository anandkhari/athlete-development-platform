# LIPS Athlete Development Platform — Database Schema & Relationships

> **Database:** Supabase Cloud PostgreSQL  
> **Schema:** `public`  
> **Last Verified:** November 2026  

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    institutions ||--o{ players : "enrolls"
    institutions ||--o{ coaches : "employs"
    institutions ||--o{ sessions : "schedules"
    institutions ||--o{ fee_structures : "defines"
    institutions ||--o{ student_fee_assignments : "scopes"
    institutions ||--o{ student_fee_charges : "bills"
    institutions ||--o{ student_fee_payments : "receives"

    coaches o|--o{ sessions : "conducts"
    sessions ||--o{ session_attendance : "tracks"
    players ||--o{ session_attendance : "attends"
    sessions ||--o{ session_technical_skills : "evaluates"
    players ||--o{ session_technical_skills : "receives"
    sessions ||--o{ session_qualitative_ratings : "rates"
    players ||--o{ session_qualitative_ratings : "receives"
    players ||--o{ physical_tests_monthly : "completes"

    players ||--o{ student_fee_assignments : "assigned_to"
    players ||--o{ student_fee_charges : "charged_to"
    players ||--o{ student_fee_payments : "paid_by"

    fee_structures ||--o{ student_fee_assignments : "governs"
    fee_structures ||--o{ student_fee_charges : "basis_for"

    student_fee_charges ||--o{ student_fee_payment_allocations : "settled_by"
    student_fee_payments ||--o{ student_fee_payment_allocations : "allocated_to"
```

---

## 2. Table Inventory & Live Data Audit

| Table / View | Type | Live Row Count | Primary Purpose |
|---|---|---|---|
| `institutions` | Table | 3 | Multi-tenant educational institutions and sports academies |
| `players` | Table | 71 | Student athletes with sports, positions, tags, and contacts |
| `coaches` | Table | 2 | Coaching staff with sport assignments, credentials, and phones |
| `sessions` | Table | 9 | Athletic training sessions and scheduled fixtures |
| `session_attendance` | Table | 0 | Student attendance records per training session |
| `session_technical_skills`| Table | 0 | 12 granular ball mastery / technical scores per athlete |
| `session_qualitative_ratings`| Table | 0 | 5 qualitative coordination ratings per athlete |
| `physical_tests_monthly` | Table | 0 | Monthly athletic conditioning and physical test records |
| `fee_structures` | Table | 3 | Master athletic fee templates by sport and billing type |
| `student_fee_assignments` | Table | 0 | Student-to-fee-structure linkages with custom overrides |
| `student_fee_charges` | Table | 29 | Monthly or term billing charges generated against students |
| `student_fee_payments` | Table | 4 | Recorded fee payments with official receipt numbers |
| `student_fee_payment_allocations` | Table | 4 | FIFO payment-to-charge matching ledger |
| `v_student_fee_charge_balances` | View | 29 | Real-time view tracking charge amounts and remaining balances |
| `v_student_fee_account_balances` | View | 71 | Real-time view tracking student lifetime charges, payments, and credit |

---

## 3. Detailed Table Schema Definitions

### 3.1 `institutions`
- `id` (UUID, PK) — Unique institution identifier.
- `institution_code` (VARCHAR, Unique) — Campus code (e.g. `LIPS-90`).
- `name` (VARCHAR) — Full institution name (`Little India Public School`).
- `institution_type` (VARCHAR) — `school`, `sports_academy`, `sports_club`.
- `contact_email` (VARCHAR), `contact_phone` (VARCHAR)
- `address_line` (VARCHAR), `city` (VARCHAR), `district` (VARCHAR), `state` (VARCHAR), `postal_code` (VARCHAR), `country` (VARCHAR)
- `logo_url` (TEXT) — Storage URL for school crest.
- `status` (VARCHAR) — `active`, `inactive`.
- `created_at` (TIMESTAMPTZ), `updated_at` (TIMESTAMPTZ)

### 3.2 `players`
- `id` (UUID, PK) — Unique athlete identifier.
- `school_id` (UUID, FK -> `institutions.id`)
- `name` (VARCHAR) — Student's full name.
- `email` (VARCHAR), `jersey_number` (INTEGER), `position` (VARCHAR)
- `date_of_birth` (DATE), `gender` (VARCHAR), `blood_group` (VARCHAR)
- `grade_class` (VARCHAR) — Class and section (e.g. `8-B`).
- `primary_sport` (VARCHAR) — `football`, `khokho`, `swimming`.
- `tags` (TEXT[]) — Array containing cohort identifiers: `'scholarship'` or `'standard batch'`.
- `photo_url` (TEXT), `status` (VARCHAR: `active`, `inactive`)
- `guardian_name` (VARCHAR), `guardian_relation` (VARCHAR), `guardian_phone` (VARCHAR), `guardian_email` (VARCHAR)
- `emergency_phone` (VARCHAR), `medical_notes` (TEXT)
- `created_at` (TIMESTAMPTZ), `updated_at` (TIMESTAMPTZ)

### 3.3 `coaches`
- `id` (UUID, PK) — Unique coach identifier.
- `school_id` (UUID, FK -> `institutions.id`)
- `name` (VARCHAR) — Coach's full name.
- `email` (VARCHAR) — Unique per school.
- `phone` (TEXT), `sport` (VARCHAR: `Football`, `Kho Kho`, `Swimming`)
- `status` (VARCHAR: `active`, `inactive`)
- `created_at` (TIMESTAMPTZ)

### 3.4 `sessions`
- `id` (UUID, PK) — Unique training session identifier.
- `school_id` (UUID, FK -> `institutions.id`)
- `coach_id` (UUID, FK -> `coaches.id`)
- `batch_id` (UUID, Nullable)
- `session_date` (DATE: `YYYY-MM-DD`)
- `session_type` (VARCHAR: `training`, `friendly`, `competitive`)
- `sport` (VARCHAR: `football`, `khokho`, `swimming`, `general`)
- `notes` (TEXT)
- `created_at` (TIMESTAMPTZ), `updated_at` (TIMESTAMPTZ)

### 3.5 `fee_structures`
- `id` (UUID, PK) — Unique fee structure template ID.
- `school_id` (UUID, FK -> `institutions.id`)
- `name` (VARCHAR) — Structure title (e.g. `Football Standard Monthly`).
- `sport` (VARCHAR) — Target sport.
- `billing_type` (VARCHAR) — `monthly`, `one_time`, `term`.
- `default_amount` (NUMERIC) — Standard fee amount.
- `is_active` (BOOLEAN) — Active availability flag.
- `created_at` (TIMESTAMPTZ)

### 3.6 `student_fee_assignments`
- `id` (UUID, PK)
- `school_id` (UUID, FK -> `institutions.id`)
- `student_id` (UUID, FK -> `players.id`)
- `fee_structure_id` (UUID, FK -> `fee_structures.id`)
- `custom_amount` (NUMERIC, Nullable) — Optional custom fee override.
- `status` (VARCHAR: `active`, `paused`, `ended`)
- `created_at` (TIMESTAMPTZ)

### 3.7 `student_fee_charges`
- `id` (UUID, PK)
- `school_id` (UUID, FK -> `institutions.id`)
- `student_id` (UUID, FK -> `players.id`)
- `fee_structure_id` (UUID, FK -> `fee_structures.id`, Nullable)
- `fee_item_code` (VARCHAR: `training_fee`, `admission_fee`, etc.)
- `charge_type` (VARCHAR: `monthly`, `term`, `ad_hoc`)
- `billing_period` (DATE: `YYYY-MM-01`)
- `amount` (NUMERIC) — Charged rupee amount.
- `status` (VARCHAR: `active`, `waived`, `cancelled`)
- `calculation_details` (JSONB / TEXT) — Audit details or reason.
- `created_at` (TIMESTAMPTZ)

### 3.8 `student_fee_payments`
- `id` (UUID, PK)
- `school_id` (UUID, FK -> `institutions.id`)
- `player_id` (UUID, FK -> `players.id`)
- `amount` (NUMERIC) — Total actual amount received.
- `received_on` (DATE) — Payment transaction date.
- `payment_method` (VARCHAR: `upi`, `cash`, `bank_transfer`, `cheque`)
- `reference_number` (VARCHAR, Nullable) — Bank / UPI transaction ID.
- `receipt_number` (VARCHAR, Unique) — Sequential official receipt (e.g. `LIPS-RCP-202611-0001`).
- `status` (VARCHAR: `received`, `voided`)
- `notes` (TEXT) — Remarks and structured audit JSON.
- `created_at` (TIMESTAMPTZ)

### 3.9 `student_fee_payment_allocations`
- `id` (UUID, PK)
- `payment_id` (UUID, FK -> `student_fee_payments.id`)
- `charge_id` (UUID, FK -> `student_fee_charges.id`)
- `amount` (NUMERIC) — Amount allocated to this specific charge.
- `created_at` (TIMESTAMPTZ)

---

## 4. Database Views

### 4.1 `v_student_fee_charge_balances`
Calculates real-time balances for every active charge by summing allocations from `student_fee_payment_allocations`:
- `charge_id`
- `student_id`
- `school_id`
- `amount` (Total charge)
- `total_allocated` (Sum of applied payments)
- `outstanding_amount` (`amount - total_allocated`)
- `charge_status` (`unpaid`, `partially_paid`, `paid`)

### 4.2 `v_student_fee_account_balances`
Calculates student-level lifetime balance summary:
- `student_id`
- `total_charges`
- `total_paid`
- `total_applied`
- `outstanding`
- `available_credit` (`total_paid - total_applied`)
