# Feature: Fee Management & Official Receipts

## 1. Overview
The Fee Management subsystem manages athletic tuition charges, fee structures, monthly billing generation, payment recording, and official receipt printing across Little India Public School's Special Training Programme (STP).

## 2. Core Workflows
1. **Fee Structures (`fee_structures`)**:
   - Defined per sport (`football`, `khokho`, `swimming`), billing type (`monthly`, `one_time`, `term`), and default amount.
2. **Student Assignments (`student_fee_assignments`)**:
   - Standard Batch athletes are linked to applicable fee structures with optional customized override amounts.
   - Scholarship athletes are strictly excluded.
3. **Monthly Charge Generation (`student_fee_charges`)**:
   - Batch-generated per billing period (e.g. `2026-11-01`).
   - Also supports quick-demand override via `SetMonthFeeModal.jsx` and `/api/admin/fees/demand`.
4. **Payment Recording & FIFO Allocations (`student_fee_payments`, `student_fee_payment_allocations`)**:
   - Payments recorded via `RecordPaymentDialog.jsx` (`/api/admin/fees/record-payment`).
   - Sequential receipt number format: `LIPS-RCP-YYYYMM-XXXX`.
   - Payment automatically allocated to outstanding charges oldest-first (FIFO).
   - Any excess amount is preserved as student advance credit.
5. **Printable Official Receipt (`ReceiptTemplate.jsx`)**:
   - Single-page A4 portrait printable layout.
   - Roboto typography with Little India Public School branding.
   - Dynamic filename derivation: `StudentName_Month_Year_STP_Receipt.pdf` (or `StudentName_Admission_STP_Receipt.pdf`).

## 3. Database Schema
- `fee_structures`
- `student_fee_assignments`
- `student_fee_charges`
- `student_fee_payments`
- `student_fee_payment_allocations`
- `v_student_fee_charge_balances`
- `v_student_fee_account_balances`
