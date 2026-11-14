# ADR 0002: Standard Batch vs. Scholarship Cohort Fee Model

- **Status:** Approved
- **Date:** 2026-11-06
- **Context:** Student Enrolment and Fee Generation

## Problem
Little India Public School trains both standard tuition-paying student athletes and fully sponsored merit-based scholarship athletes. Generating monthly billing charges or recording fee demands against scholarship athletes creates phantom financial arrears and skews institutional receivables.

## Decision
1. **Student Tag Differentiation**: Classify athletes using the `tags` array on the `players` table:
   - Athletes with `'scholarship'` are enrolled in the **Scholarship Batch**.
   - Athletes with `'standard batch'` (or lacking scholarship tags) are enrolled in the **Standard Batch (Special Training Programme)**.
2. **Strict Exemption in Fee Engines**:
   - `POST /api/admin/fees/demand` strictly excludes scholarship players from billing demand generation.
   - `POST /api/admin/fees/assignments` and `POST /api/admin/fees/student-fees` reject assigning fee structures or billing charges to scholarship athletes.
   - `POST /api/admin/fees/record-payment` rejects payments against scholarship athletes with HTTP 400 Bad Request.

## Consequences
- **Positive:** Guarantees zero phantom arrears for scholarship athletes. Ensures total accuracy of institutional revenue KPIs.
- **Negative:** Requires coaches and administrators to ensure student tags are correctly maintained during player enrolment.
