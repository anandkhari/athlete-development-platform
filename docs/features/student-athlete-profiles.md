# Feature: Student Athlete Profiles & Performance Hub

## 1. Overview
The Student Athlete subsystem manages athlete registrations, sport assignments, medical and guardian contacts, cohort categorization, and athletic performance tracking.

## 2. Core Workflows
1. **Athlete Directory (`/admin/players`)**:
   - Filter athletes by sport (Football, Kho Kho, Swimming) and cohort (Scholarship vs. Standard Batch).
   - Search by name, grade/class, and jersey number.
   - Quick payment recording and balance inspection.
2. **Student Master Profile (`/admin/players/[id]` and `/player/[id]`)**:
   - Comprehensive personal details: DOB, gender, blood group, class/division.
   - Guardian contact, emergency phone numbers, and confidential medical notes.
   - Historical attendance records and session streaks.
   - Recharts 8-axis Polygon Radar Chart evaluating technical ball mastery, tactical awareness, and physical conditioning.

## 3. Database Schema
- `players`
- `session_attendance`
- `session_technical_skills`
- `session_qualitative_ratings`
- `physical_tests_monthly`
