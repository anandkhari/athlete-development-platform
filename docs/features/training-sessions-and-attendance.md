# Feature: Training Sessions & Attendance

## 1. Overview
The Training Sessions & Attendance subsystem enables administrators and coaching staff to plan daily athletic sessions, record squad attendance, and log technical and qualitative metrics.

## 2. Core Workflows
1. **Multi-Sport Calendar (`/admin/sessions` & `/coach/sessions`)**:
   - Monthly calendar matrix displaying sessions with sport-specific pill badges (Football, Kho Kho, Swimming).
   - High-level KPI strip tracking total sessions, unique athletes trained, and average attendance rates.
2. **Session Creation Wizard (`/coach/sessions/new`)**:
   - Step 1: Select sport, session type (training, match, recovery), date, and tactical focus.
   - Step 2: Auto-loads enrolled squad roster for the selected sport with default-checked attendance toggles.
3. **Session Details & Evaluation Logging (`/coach/sessions/[id]`)**:
   - Attendance management: Toggle present/absent per player (`/attendance`).
   - Technical skills logging (`/log`): 12 granular ball mastery and sports metrics.
   - Qualitative rating logging (`/qualitative`): 5 tactical and coordination ratings on 1–5 scale.

## 3. Database Schema
- `sessions`
- `session_attendance`
- `session_technical_skills`
- `session_qualitative_ratings`
