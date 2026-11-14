# LIPS Sports Tracker — Comprehensive Architecture & Technical Documentation

> **Status:** Production-Ready (Phase 1 Implemented)  
> **Target Institution:** Little India Public School (LIPS), Mongam Campus, Malappuram, Kerala (`bf5fe0b1-4942-494c-be60-a02a44d54da0` / `LIPS-90`)  
> **Platform Version:** Next.js 16 (App Router) + React 19 + Supabase PostgreSQL + Clerk Auth  
> **Document Version:** 1.0.0 — Comprehensive Senior Architect Audit  
> **Last Verified:** October 2026  

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Technology Stack](#2-technology-stack)
3. [Project Directory & File Structure](#3-project-directory--file-structure)
4. [Routes & Navigation Inventory](#4-routes--navigation-inventory)
5. [Architecture & Data Flow](#5-architecture--data-flow)
6. [Database Schema & Entity Documentation](#6-database-schema--entity-documentation)
7. [Feature-by-Feature Workflow Documentation](#7-feature-by-feature-workflow-documentation)
8. [Supabase Backend & Storage Integration](#8-supabase-backend--storage-integration)
9. [UI/UX Design System & Layout Components](#9-uiux-design-system--layout-components)
10. [Setup, Local Development & Deployment Guide](#10-setup-local-development--deployment-guide)
11. [Known Issues, Architectural Risks & Technical Debt](#11-known-issues-architectural-risks--technical-debt)
12. [Implementation Roadmap](#12-implementation-roadmap)

---

## 1. Project Overview

### 1.1 Purpose
The **LIPS Sports Tracker** is a specialized, multi-sport athletic performance tracking, squad attendance monitoring, and sports administration platform built for **Little India Public School (LIPS)** located in Mongam, Malappuram, Kerala. 

The platform bridges institutional athletic management, coach operational workflows, and athlete developmental progress across three core sports disciplines:
- ⚽ **Football** (Technical ball control, tactical positioning, passing matrices, match play)
- 🏃 **Kho Kho** (Speed & agility T-tests, reflex reaction timing, chasing stamina, tag avoidance)
- 🏊 **Swimming** (Aerobic stamina, stroke endurance, aquatic conditioning, split timing)

### 1.2 Target Users & Personas
1. **Academy Administrators / Sports Directors (`/admin`)**:
   - Oversee student enrolment across athletic cohorts and scholarship programs.
   - Configure multi-institutional profiles, campus branches, and institutional codes.
   - Monitor high-level KPIs, attendance rates, sport distributions, and fee collection readiness.
   - Inspect athletic development reports and print formal executive evaluations.
2. **Coaching Staff (`/coach`)**:
   - Daily multi-sport training session scheduling and calendar management.
   - Rapid attendance recording with bulk toggle operations for enrolled squads.
   - Deep tactical session logging: Technical skill scoring and qualitative coordination ratings.
3. **Student Athletes & Guardians (`/player/[id]`)**:
   - Self-service developmental profile tracking.
   - Visual technical skill radar charts across passing, ball mastery, defense, and stamina.
   - Attendance streaks and historical session attendance audit trails.
4. **Prospective Enrollees & Guests (`/`, `/login`)**:
   - Public-facing showcase detailing LIPS academy coaching philosophies, athletic metrics, and program tracks.

### 1.3 Core Business Objectives
- **Cohort Differentiation**: Manage merit-based scholarship athletes (**Scholarship Batch**) alongside standard tuition-based athletes (**Standard Batch**) with dedicated tracking.
- **Data-Driven Progression**: Replace manual paper registers with persistent, normalized database records tracking qualitative ratings and monthly physical tests.
- **Institutional Multi-Tenancy Foundation**: While Little India Public School is the primary tenant (`LIPS-90`), the platform is architected with an `institutions` table to support expansion to partner schools and sports academies.

---

## 2. Technology Stack

### 2.1 Core Framework & Language
| Tool / Library | Version | Role in Project |
|---|---|---|
| **Next.js** | `16.3.0` | React server-side rendering, App Router architecture, nested layout routing, API route handlers (`/api/admin/*`) |
| **React** | `19.2.8` | Client and Server UI components, hooks (`useState`, `useEffect`, `useMemo`), concurrent rendering |
| **React DOM** | `19.2.8` | DOM rendering and portal integration |
| **Node.js** | `>= 18.x` | Runtime execution environment |

### 2.2 Styling & Design Tokens
| Library | Version | Role in Project |
|---|---|---|
| **Tailwind CSS** | `^4.0.0` | Utility-first styling engine, dark-slate mode design system, micro-animations |
| **@tailwindcss/postcss** | `^4.0.0` | PostCSS processing for Tailwind v4 engine |
| **clsx** | `^2.1.1` | Dynamic conditional class string concatenation |
| **tailwind-merge** | `^3.6.0` | Conflict-free class merging utility (`cn(...)`) |
| **Lucide React** | `^1.31.0` | Comprehensive SVG icon library for athletic metrics, navigation, and controls |

### 2.3 Data Layer & Backend
| Tool | Version | Role in Project |
|---|---|---|
| **Supabase PostgreSQL** | Cloud Hosted | Managed relational PostgreSQL database holding tables for institutions, players, coaches, sessions, attendance, and skills |
| **@supabase/supabase-js** | `^2.112.2` | Core Supabase JavaScript SDK utilized in server API route handlers using service-role administrative bypass |
| **@supabase/ssr** | `^0.12.4` | Browser client singleton factory (`createBrowserClient`) for client-side queries and live hydration |
| **Supabase Storage** | Managed CDN | Public bucket storage for institutional crests and logos (`institution-logos`) |

### 2.4 Authentication & Identity
| Tool | Version | Role in Project |
|---|---|---|
| **@clerk/nextjs** | `^7.9.17` | Production-grade identity management, pre-built `<SignIn />`, `<SignUp />`, `<UserButton />`, and proxy middleware |
| **Custom Mock Gateway** | Internal | Standalone simulated role-picker (`/login`, `/signup`) used for testing coach/admin/player routing without Clerk login gating |

### 2.5 Visualization & Charting
| Library | Version | Role in Project |
|---|---|---|
| **Recharts** | `^3.10.1` | Responsive polygon Radar Charts (`<RadarChart>`, `<PolarGrid>`, `<PolarAngleAxis>`) for student athletic profiles |

---

## 3. Project Directory & File Structure

```
d:/Lips/LIps dashboard/
├── dashboard.html                       # Standalone legacy single-page prototype
├── docs/
│   └── PROJECT_DOCUMENTATION.md         # Primary project architecture reference
└── lips-dashboard/                      # Main Next.js application workspace
    ├── .env.local                       # Local environment secrets (Supabase, Clerk)
    ├── package.json                     # Project manifest and package dependencies
    ├── next.config.mjs                  # Next.js bundler configuration
    ├── jsconfig.json                    # Path alias mappings (@/* -> ./src/*)
    ├── eslint.config.mjs                # ESLint configuration
    ├── postcss.config.mjs               # PostCSS plugin registration
    ├── AGENTS.md                        # Next.js 16 App Router agent rules
    ├── README.md                        # Standard repository getting started guide
    ├── supabase/
    │   └── migrations/
    │       └── 20261022_add_sport_to_sessions.sql # DDL migration for sessions.sport
    ├── public/                          # Static public assets, icons, SVGs
    └── src/
        ├── proxy.js                     # Clerk middleware proxy matcher
        ├── lib/                         # Shared libraries, SDK instances, and business logic
        │   ├── supabase.js              # Supabase browser client singleton
        │   ├── utils.js                 # cn() class utility wrapper
        │   ├── players.js               # Player constants, sports codes, and tag sync logic
        │   └── institutions.js          # Institution constants, API fetchers, and code generators
        ├── components/                  # Shared and modular UI components
        │   ├── SkillCard.jsx            # Individual technical rating progress bar card
        │   ├── TechnicalRadarChart.jsx  # Recharts polygon radar visualization
        │   ├── TechnicalSkillsRadar.jsx # Extended 8-axis technical radar component
        │   ├── AttendanceDashboard.jsx  # Streak counters and attendance history calendar
        │   ├── layouts/
        │   │   └── sidebar.jsx          # Primary 6-item desktop and mobile responsive navigation
        │   └── sessions/
        │       └── SessionsCalendar.jsx # Full-width multi-sport calendar matrix, KPIs, and popup modal
        └── app/                         # Next.js App Router root
            ├── globals.css              # Global styles, Tailwind imports, CSS variables
            ├── layout.js                # Root HTML shell, ClerkProvider wrapper, fonts
            ├── page.js                  # Public landing showcase and feature presentation
            ├── sign-in/[[...sign-in]]/  # Clerk managed sign-in route
            ├── sign-up/[[...sign-up]]/  # Clerk managed sign-up route
            ├── login/page.js            # Standalone simulated role-selection login
            ├── signup/page.js           # Standalone simulated role-selection signup
            ├── player/[id]/page.js      # Student athlete deep-dive dashboard & skill report
            ├── coach/                   # Coach hub and training session workflow
            │   ├── page.js              # Coach overview hub with quick session statistics
            │   └── sessions/
            │       ├── page.jsx         # Coach sessions calendar view (renders SessionsCalendar)
            │       ├── new/page.js      # Two-step session creation and roster attendance wizard
            │       └── [id]/
            │           ├── page.jsx     # Session overview, attendance totals, and quick actions
            │           ├── attendance/page.jsx # Live attendance marking roster toggle
            │           ├── edit/page.jsx       # Session metadata editing form
            │           ├── log/page.jsx        # Technical skills scoring form (12 parameters)
            │           └── qualitative/page.jsx # Qualitative coordination rating form (5 parameters)
            └── admin/                   # Administrative console
                ├── layout.js            # Admin layout housing the responsive Sidebar
                ├── page.js              # Administrator overview dashboard (72 athletes, LIPS-90)
                ├── players/
                │   ├── page.js          # Student athletes directory, filters, add modal
                │   └── [id]/page.jsx    # Administrator student profile, edit modal, test history
                ├── coaches/page.jsx     # Coaching staff directory and assignment status
                ├── sessions/page.jsx    # Admin session calendar (renders SessionsCalendar)
                ├── performance/page.jsx # Performance & assessment architecture portal
                ├── reports/page.jsx     # Enrolment distribution and printable athletic reports
                ├── trends/page.jsx      # Financial metrics, fee collection readiness, trends
                ├── analytics/page.jsx   # Redirect wrapper rendering trends/page
                ├── institutions/
                │   ├── page.jsx         # Institution directory, status filters, add modal
                │   └── [id]/page.jsx    # Institution deep-dive, branding, logo upload, edit modal
                └── api/admin/           # Next.js Server API route handlers
                    ├── overview/route.js        # School-scoped overview metrics and student counts
                    ├── players/route.js         # Student athlete CRUD and sub-record retrieval
                    ├── sessions/route.js        # Session list, attendance enrichment, session CRUD
                    ├── institutions/route.js    # Institution CRUD and unique code generation
                    └── financial-trends/route.js # Fee collection probe and revenue projection
```

---

## 4. Routes & Navigation Inventory

### 4.1 Public & Authentication Routes
| Route | Method | File Path | Purpose | Access Control |
|---|---|---|---|---|
| `/` | `GET` | `src/app/page.js` | Public landing page showcasing academy features and radar previews | Public |
| `/login` | `GET` | `src/app/login/page.js` | Simulated role-selection login (Admin, Coach, Student) | Public |
| `/signup` | `GET` | `src/app/signup/page.js` | Simulated registration portal for athletes and coaches | Public |
| `/sign-in/[[...sign-in]]` | `GET` | `src/app/sign-in/[[...sign-in]]/page.jsx` | Production Clerk login component | Public |
| `/sign-up/[[...sign-up]]` | `GET` | `src/app/sign-up/[[...sign-up]]/page.jsx` | Production Clerk account registration | Public |

### 4.2 Student / Player Routes
| Route | Method | File Path | Purpose | Access Control |
|---|---|---|---|---|
| `/player/[id]` | `GET` | `src/app/player/[id]/page.js` | Student athletic card: Technical radar chart, attendance streak, qualitative scores | Student / Guardian / Coach |

### 4.3 Coach Workflow Routes
| Route | Method | File Path | Purpose | Access Control |
|---|---|---|---|---|
| `/coach` | `GET` | `src/app/coach/page.js` | Coach hub: Total squad size, weekly sessions count, last session summary | Coach |
| `/coach/sessions` | `GET` | `src/app/coach/sessions/page.jsx` | Multi-sport calendar with popup session details modal | Coach |
| `/coach/sessions/new` | `GET` | `src/app/coach/sessions/new/page.js` | 2-Step wizard: Sport configuration followed by default-checked squad attendance | Coach |
| `/coach/sessions/[id]` | `GET` | `src/app/coach/sessions/[id]/page.jsx` | Session summary: Attendance stats, assigned coach, direct links to evaluations | Coach |
| `/coach/sessions/[id]/attendance` | `GET` | `src/app/coach/sessions/[id]/attendance/page.jsx` | Rapid present/absent squad attendance toggles | Coach |
| `/coach/sessions/[id]/edit` | `GET` | `src/app/coach/sessions/[id]/edit/page.jsx` | Edit session date, sport, type, and tactical notes | Coach |
| `/coach/sessions/[id]/log` | `GET` | `src/app/coach/sessions/[id]/log/page.jsx` | Log 12 technical ball mastery parameters per present player | Coach |
| `/coach/sessions/[id]/qualitative` | `GET` | `src/app/coach/sessions/[id]/qualitative/page.jsx` | Log 5 qualitative coordination ratings per present player | Coach |

### 4.4 Administrator Portal Routes (`/admin`)
| Route | Method | File Path | Purpose | Access Control |
|---|---|---|---|---|
| `/admin` | `GET` | `src/app/admin/page.js` | Institutional dashboard: KPIs (72 students, 14 sessions), sport split, program breakdown | Administrator |
| `/admin/players` | `GET` | `src/app/admin/players/page.js` | Student Directory (**Students**): Filter by Football, Kho Kho, Swimming, Scholarship vs Standard; Add Athlete modal | Administrator |
| `/admin/players/[id]` | `GET` | `src/app/admin/players/[id]/page.jsx` | Student Athlete Master Record: Profile, guardian details, medical notes, attendance history, radar chart | Administrator |
| `/admin/coaches` | `GET` | `src/app/admin/coaches/page.jsx` | Coaching staff directory with credential overview and assignment badges | Administrator |
| `/admin/sessions` | `GET` | `src/app/admin/sessions/page.jsx` | Full-width calendar matrix with sport KPI bar, batch filters, and centered date modal popup | Administrator |
| `/admin/performance` | `GET` | `src/app/admin/performance/page.jsx` | **Performance & Reports**: Assessment framework portal (Technical, Qualitative, Monthly Tests) | Administrator |
| `/admin/reports` | `GET` | `src/app/admin/reports/page.jsx` | Official Enrolment & Programme Ratio Report with browser print integration | Administrator |
| `/admin/trends` | `GET` | `src/app/admin/trends/page.jsx` | Fee collection readiness probe, revenue projections, and developmental trends | Administrator |
| `/admin/analytics` | `GET` | `src/app/admin/analytics/page.jsx` | Alias route redirecting to `/admin/trends` | Administrator |
| `/admin/institutions` | `GET` | `src/app/admin/institutions/page.jsx` | Multi-institutional directory: Active/inactive status filters, Add Institution modal | Administrator |
| `/admin/institutions/[id]` | `GET` | `src/app/admin/institutions/[id]/page.jsx` | Institution detail card: Logo management, contact info, linked coaches & athletes, deactivation toggle | Administrator |

### 4.5 Backend Server API Route Handlers
| Route | Methods | File Path | Description |
|---|---|---|---|
| `/api/admin/overview` | `GET` | `src/app/api/admin/overview/route.js` | Aggregates school metrics, sport breakdown, program ratios, coach counts, recent sessions |
| `/api/admin/players` | `GET`, `POST`, `PATCH`, `DELETE` | `src/app/api/admin/players/route.js` | Handles student listing, detail with attendance & evaluation joins, student creation, updates, and soft/hard deletes |
| `/api/admin/sessions` | `GET`, `POST`, `PATCH` | `src/app/api/admin/sessions/route.js` | Retrieves enriched sessions with sport/attendance/programme stats, creates sessions with attendance records |
| `/api/admin/institutions` | `GET`, `POST`, `PATCH` | `src/app/api/admin/institutions/route.js` | Handles institution directory queries, auto-generates unique codes (`generateUniqueCode`), creates and updates schools |
| `/api/admin/financial-trends` | `GET` | `src/app/api/admin/financial-trends/route.js` | Inspects database for `student_fees` & `payments` tables, returns readiness status, schemas, or estimated revenue models |

---

## 5. Architecture & Data Flow

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Presentation Layer (Browser)"]
        Landing["Landing Page (/)"]
        AdminUI["Admin Console (/admin/*)"]
        CoachUI["Coach Portal (/coach/*)"]
        PlayerUI["Player Dashboard (/player/:id)"]
    end

    subgraph AuthLayer ["Authentication & Identity Layer"]
        Clerk["Clerk Auth Service"]
        MockAuth["Simulated Role Gateway (/login)"]
        Middleware["proxy.js (Clerk Middleware)"]
    end

    subgraph NextServer ["Next.js 16 Application Server"]
        Pages["App Router Server/Client Components"]
        API["Admin Route Handlers (/api/admin/*)"]
        SupabaseSSR["@supabase/ssr Browser Client"]
    end

    subgraph SupabaseCloud ["Supabase Backend as a Service"]
        Postgres[(PostgreSQL Database)]
        Storage[(Supabase Storage: institution-logos)]
    end

    Landing --> Pages
    AdminUI --> Pages
    CoachUI --> Pages
    PlayerUI --> Pages

    Pages --> Middleware
    Middleware --> Clerk

    Pages -->|Direct Browser Queries (Public Anon Key)| SupabaseSSR
    Pages -->|Relative API Calls| API

    SupabaseSSR -->|Client-Side Read Operations| Postgres
    API -->|Administrative Service Role Operations| Postgres
    API -->|Bucket Operations| Storage
```

### 5.1 Communication Flow Details
1. **Direct Client-Side Querying (`@supabase/ssr`)**:
   Used in Coach workflow pages (`/coach/sessions/new`, `/coach/sessions/[id]/log`, `/coach/sessions/[id]/qualitative`) and Player dashboard (`/player/[id]`). Queries use the public anonymous key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) subject to Supabase Row-Level Security (RLS) policies.
2. **Administrative Server Handlers (`/api/admin/*`)**:
   Used by the Admin portal to ensure robust multi-table aggregation, automated code generation, and bypass of restrictive client-side policies using `SUPABASE_SERVICE_ROLE_KEY`.
3. **Data Hydration Pattern**:
   Pages show immediate skeletons/spinners (`Loader2` from Lucide) during asynchronous fetch, handling null safety gracefully before rendering complex charts or matrices.

---

## 6. Database Schema & Entity Documentation

### 6.1 Database Entity-Relationship Diagram

```mermaid
erDiagram
    institutions ||--o{ players : "enrolls"
    institutions ||--o{ coaches : "employs"
    institutions ||--o{ sessions : "schedules"
    coaches o|--o{ sessions : "conducts"
    sessions ||--o{ session_attendance : "tracks"
    players ||--o{ session_attendance : "attends"
    sessions ||--o{ session_technical_skills : "evaluates"
    players ||--o{ session_technical_skills : "receives"
    sessions ||--o{ session_qualitative_ratings : "rates"
    players ||--o{ session_qualitative_ratings : "receives"
    players ||--o{ physical_tests_monthly : "completes"

    institutions {
        uuid id PK
        varchar institution_code UK "e.g. LIPS-90"
        varchar name "Little India Public School"
        varchar institution_type "school | sports_academy | sports_club"
        varchar contact_email
        varchar contact_phone
        varchar address_line
        varchar city "Mongam"
        varchar district "Malappuram"
        varchar state "Kerala"
        varchar postal_code
        varchar country "India"
        text logo_url
        varchar status "active | inactive"
        timestamptz created_at
        timestamptz updated_at
    }

    players {
        uuid id PK
        uuid school_id FK
        varchar name "e.g. Muhammed Hadi. C"
        varchar email
        integer jersey_number
        varchar position "FW, MID, CB, GK, DEF, WING"
        date date_of_birth
        varchar gender "male | female | other"
        varchar blood_group "A+, B+, O+, etc."
        varchar grade_class "e.g. 8-B"
        varchar primary_sport "football | khokho | swimming"
        text_array tags "Scholarship | Standard Batch"
        text photo_url
        varchar status "active | inactive"
        varchar guardian_name
        varchar guardian_relation "Father | Mother | Guardian"
        varchar guardian_phone
        varchar guardian_email
        varchar emergency_phone
        varchar address_line
        varchar city
        varchar postal_code
        text medical_notes
        timestamptz created_at
        timestamptz updated_at
    }

    coaches {
        uuid id PK
        uuid school_id FK
        varchar name
        varchar email
        varchar phone
        varchar status "active | inactive"
        timestamptz created_at
    }

    sessions {
        uuid id PK
        uuid school_id FK
        uuid coach_id FK
        uuid batch_id FK "Nullable"
        date session_date "YYYY-MM-DD"
        varchar session_type "training | friendly | competitive"
        varchar sport "football | khokho | swimming | general"
        text notes
        timestamptz created_at
        timestamptz updated_at
    }

    session_attendance {
        uuid id PK
        uuid session_id FK
        uuid player_id FK
        boolean present "true = Present, false = Absent"
        timestamptz created_at
    }

    session_technical_skills {
        uuid id PK
        uuid session_id FK
        uuid player_id FK
        numeric drive_control_time
        numeric drive_control_rating
        numeric defend_ball_percent
        numeric receive_ball_percent
        numeric pass_accuracy_percent
        numeric dribbling_feint_time
        numeric dribbling_feint_count
        numeric shooting_accuracy
        numeric header_accuracy
        numeric tackle_success
        numeric right_foot_accuracy
        numeric left_foot_accuracy
        timestamptz created_at
    }

    session_qualitative_ratings {
        uuid id PK
        uuid session_id FK
        uuid player_id FK
        numeric balance_stability "Scale 1-5"
        numeric motor_reaction "Scale 1-5"
        numeric positioning_sense "Scale 1-5"
        numeric pressure_management "Scale 1-5"
        numeric adaptation "Scale 1-5"
        timestamptz created_at
    }

    physical_tests_monthly {
        uuid id PK
        uuid player_id FK
        date test_date
        numeric sprint_20m_seconds
        numeric agility_t_test_seconds
        numeric endurance_beep_level
        integer pushups_count
        numeric plank_hold_seconds
        timestamptz created_at
    }
```

### 6.2 Table Specifications

#### 1. `public.institutions`
- **Primary Key**: `id` (`UUID`, defaults to `gen_random_uuid()`)
- **Unique Constraint**: `institution_code` (`VARCHAR(32)`, case-insensitive unique index)
- **Known Data**: Houses Little India Public School (`bf5fe0b1-4942-494c-be60-a02a44d54da0`, code `LIPS-90`, Mongam Campus, Malappuram).
- **Default Institution ID**: Hardcoded as fallback constant `LIPS_DEFAULT_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0"` across frontends.

#### 2. `public.players`
- **Primary Key**: `id` (`UUID`)
- **Foreign Key**: `school_id` references `institutions(id)`
- **Key Fields**:
  - `primary_sport`: Stores normalized sport code (`football`, `khokho`, `swimming`).
  - `tags`: PostgreSQL text array (`text[]`) holding cohort classifications.
    - Tag `'Scholarship'` designates membership in the **Scholarship Batch**.
    - Tag `'Standard Batch'` designates membership in the **Standard Batch (Paid)**.
- **Current Dataset**: 72 enrolled student athletes at LIPS (38 Football, 20 Kho Kho, 14 Swimming; 41 Scholarship, 31 Standard).

#### 3. `public.coaches`
- **Primary Key**: `id` (`UUID`)
- **Foreign Key**: `school_id` references `institutions(id)`
- **Current State**: Currently 0 coach records linked to LIPS in database. Frontend components feature designed empty states encouraging coach invitation and linking.

#### 4. `public.sessions`
- **Primary Key**: `id` (`UUID`)
- **Foreign Keys**: `school_id` references `institutions(id)`, `coach_id` references `coaches(id)`
- **Migration Verified**: `supabase/migrations/20261022_add_sport_to_sessions.sql` added:
  - Column `sport` (`VARCHAR(32)`) with constraint `chk_sessions_sport` permitting `NULL`, `'football'`, `'khokho'`, `'swimming'`, or `'general'`.
  - Composite Index `idx_sessions_school_date_sport` on `(school_id, session_date, sport)`.

#### 5. `public.session_attendance`
- **Primary Key**: `id` (`UUID`)
- **Foreign Keys**: `session_id` references `sessions(id)` ON DELETE CASCADE, `player_id` references `players(id)`
- **Field**: `present` (`BOOLEAN`, default `false`).

#### 6. `public.session_technical_skills`
- **Primary Key**: `id` (`UUID`)
- **Foreign Keys**: `session_id` references `sessions(id)`, `player_id` references `players(id)`
- **Unique Constraint / Conflict Target**: `(session_id, player_id)`

#### 7. `public.session_qualitative_ratings`
- **Primary Key**: `id` (`UUID`)
- **Foreign Keys**: `session_id` references `sessions(id)`, `player_id` references `players(id)`
- **Conflict Target**: `(session_id, player_id)` for upsert operations

#### 8. Database Functions (RPC)
- `get_player_stats(p_id uuid)`: Database stored procedure invoked by `/player/[id]` to calculate aggregated attendance rate, total sessions, and physical milestones. Fallbacks to standard table selects exist if the RPC is unavailable.

#### 9. Unimplemented / Proposed Tables (Explicitly Verified as Missing)
- `student_fees`: Proposed for billing cycles, fee schedules, and scholarship exemptions. Not currently in PostgreSQL schema (verified via probe in `/api/admin/financial-trends`).
- `payments`: Proposed for transaction receipts, payment methods, and timestamps. Not currently in PostgreSQL schema.

---

## 7. Feature-by-Feature Workflow Documentation

### 7.1 Institution Management (`/admin/institutions`)
- **Listing & Filters**: Filter institutions by status (`all`, `active`, `inactive`) and search by name/code.
- **Auto Code Generation**: Utility `generateCodeFromName()` generates codes like `LIPS-90`, `DPS-48` with collision checking up to 5 attempts.
- **Creation Modal**: Captures name, type (School, Sports Academy, Sports Club), address, city, district, contact email/phone, and status.
- **Detail View (`/admin/institutions/[id]`)**: Displays institutional badge, address, linked student count, linked coach count. Enables deactivation without deleting student history.
- **Logo Upload**: Integrated with Supabase Storage bucket `institution-logos`.

### 7.2 Student Athlete Management (`/admin/players`)
- **Directory**: Displays 72 student athletes with search by name, filter by Sport (Football, Kho Kho, Swimming), and filter by Programme (Scholarship vs. Standard).
- **Roster Export**: Client-side CSV generator exporting full student rosters with contact and guardian details.
- **Athlete Creation**: Modal form validating required fields, institution ID, jersey number, gender, blood group, guardian relation, and syncing tags array (`syncProgrammeTag`).
- **Student Profile (`/admin/players/[id]`)**: Full athletic passport showing personal info, attendance metrics, radar polygon, recent session evaluations, and monthly physical tests.

### 7.3 Multi-Sport Training Session Calendar (`/admin/sessions` & `/coach/sessions`)
- **Top KPI Cards**:
  1. Total Sessions count + verified attendance records logged.
  2. Sessions Breakdown by Sport (Football, Kho Kho, Swimming counts with interactive multi-segment progress bar).
  3. Programme Batches (Scholarship vs. Standard Training counts with quick-filter pills).
  4. Attendance Health (Squad presence percentage, verified student presences).
- **Toolbar Controls**: Month navigation (`< Month Year >`), `Today` button, Programme Filter pills (`All Batches`, `Scholarship`, `Standard`), Sport Filter pills (`All Sports`, `Football`, `Kho Kho`, `Swimming`).
- **Full-Width Matrix**: 7-column calendar grid with generous cell heights (`min-h-[145px]`), day numbers, today highlighted in emerald, and multi-sport chips showing sport icon and attendance rate.
- **Date Modal Popup**: Clicking any date cell opens a centered modal with backdrop blur (`backdrop-blur-xs bg-slate-900/60`):
  - Formatted date title (e.g. *Thursday, October 22, 2026*).
  - Session cards with sport icon, session type badge, scholarship/standard badges with participant counts, assigned coach, tactical notes quote box, and attendance ratio.
  - Action buttons: *Mark Attendance*, *View Roster*, and *Edit Session*.
  - Clean empty state with *Schedule Session for this Date* button for empty calendar days.
  - Closes via `X` button, bottom `Close` button, backdrop click, or `Escape` key.

### 7.4 Session Creation & Attendance Wizard (`/coach/sessions/new`)
- **2-Step Wizard**:
  - **Step 1: Details & Sport**: Pre-fills date and sport from URL query params. Selects Sport (Football, Kho Kho, Swimming), assigned coach, session type (training, friendly, competitive), and notes.
  - **Step 2: Squad Attendance**: Dynamically filters student body to matching sport roster. Pre-checks all matching students as **Present** by default. Provides "Mark All Present" / "Mark All Absent" bulk controls.
- **Submission**: Persists session record into `public.sessions`, followed by batch inserts into `public.session_attendance`. Redirects to calendar or directly to technical skill evaluation.

### 7.5 Technical & Qualitative Assessment Logging (`/coach/sessions/[id]/log`, `/qualitative`)
- **Technical Skills**: Logs up to 12 sport-specific metrics per present player (e.g., Drive & Control rating, Pass Accuracy %, Defend %, Shooting Accuracy %, Tackle Success %, Left/Right Foot accuracy).
- **Qualitative Ratings**: Logs 5 core physical coordination ratings on a 1–5 scale (Balance & Stability, Motor Reaction, Positioning Sense, Pressure Management, Adaptation). Supports native PostgreSQL upsert on `(session_id, player_id)`.

### 7.6 Reports & Analytics (`/admin/reports`, `/admin/trends`)
- **Reports**: Generates athletic enrolment breakdowns (Football 53%, Kho Kho 28%, Swimming 19%) and cohort balance (57% Scholarship vs. 43% Standard). Includes native `window.print()` formatting.
- **Trends & Financial Readiness**: Probes database for financial table readiness, provides full schema specification for billing tables, and projects academy revenue based on standard fee tiers.

---

## 8. Supabase Backend & Storage Integration

### 8.1 Client Configurations
1. **Browser Client (`src/lib/supabase.js`)**:
   - Implemented as a singleton pattern using `createBrowserClient` from `@supabase/ssr`.
   - Reuses client connection across React components.
   - Initialized via `process.env.NEXT_PUBLIC_SUPABASE_URL` and `process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. **Server Administrative Client (`getAdminClient()`)**:
   - Implemented within API route handlers (`src/app/api/admin/*/route.js`).
   - Uses `createClient` from `@supabase/supabase-js`.
   - Uses `SUPABASE_SERVICE_ROLE_KEY` (falling back to anon key if omitted) with `auth: { persistSession: false }`.
   - Bypasses RLS to allow institution creation, administrative roster updates, and cross-table metric aggregation.

### 8.2 Storage Integration
- **Bucket Name**: `institution-logos`
- **Access Level**: Public read access via CDN URL:
  `https://[project-id].supabase.co/storage/v1/object/public/institution-logos/[filename]`
- **Active Asset**: Little India Public School crest (`logo-1792492487551-littleindia.jpg`).

### 8.3 Environment Variables Required
```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL="https://[YOUR_PROJECT_ID].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="[YOUR_SUPABASE_ANON_KEY]"
SUPABASE_SERVICE_ROLE_KEY="[YOUR_SUPABASE_SERVICE_ROLE_KEY]"

# Clerk Identity Configuration
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_[YOUR_CLERK_KEY]"
CLERK_SECRET_KEY="sk_test_[YOUR_CLERK_SECRET]"
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL="/admin"
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL="/admin"
```
*(All actual credentials must be stored strictly in `.env.local` and never committed to version control.)*

---

## 9. UI/UX Design System & Layout Components

### 9.1 Visual Palette & Tokens
- **Backgrounds**: Slate-900 / Slate-950 for high-contrast dark bars; Slate-50 / Slate-100 for clean admin surfaces.
- **Primary Accent**: Emerald-500 (`#10b981`) & Emerald-600 (`#059669`) for active selections, today indicators, and success badges.
- **Sport Accents**:
  - Football: Emerald palette (`bg-emerald-50 text-emerald-700 border-emerald-200`)
  - Kho Kho: Amber palette (`bg-amber-50 text-amber-700 border-amber-200`)
  - Swimming: Cyan palette (`bg-cyan-50 text-cyan-700 border-cyan-200`)
- **Programme Badges**:
  - Scholarship: Purple palette (`bg-purple-50 text-purple-700 border-purple-200`)
  - Standard Batch: Teal palette (`bg-teal-50 text-teal-700 border-teal-200`)

### 9.2 Navigation Sidebar (`src/components/layouts/sidebar.jsx`)
Features a 6-item simplified architecture:
1. **Dashboard** (`/admin`, icon: `LayoutDashboard`)
2. **Students** (`/admin/players`, icon: `Users`)
3. **Coaches** (`/admin/coaches`, icon: `UserCheck`)
4. **Training Sessions** (`/admin/sessions`, icon: `Calendar`)
5. **Performance & Reports** (`/admin/performance`, icon: `Activity`):
   - Active path matching for `/admin/performance`, `/admin/reports`, `/admin/trends`, and `/admin/analytics`.
   - Expandable sub-navigation revealing *Performance Hub*, *Reports*, and *Trends & Analytics*.
6. **Institutions** (`/admin/institutions`, icon: `Building2`)

---

## 10. Setup, Local Development & Deployment Guide

### 10.1 Prerequisites
- **Node.js**: v18.17.0 or higher (v20.x recommended)
- **Package Manager**: npm, yarn, pnpm, or bun
- **Supabase Account**: Accessible PostgreSQL project with migrations applied

### 10.2 Installation Steps
```bash
# 1. Clone repository and navigate to dashboard workspace
cd "d:/Lips/LIps dashboard/lips-dashboard"

# 2. Install dependencies
npm install

# 3. Configure environment variables in .env.local
# (Populate NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, etc.)

# 4. Start local development server
npm run dev
```
The server will start on [http://localhost:3000](http://localhost:3000).

### 10.3 Production Build Verification
```bash
# Execute Next.js production build and linting
npm run build

# Start production server locally
npm run start
```

### 10.4 Deployment Targets
- **Vercel**: Optimized out-of-the-box for Next.js App Router. Set root directory to `lips-dashboard` and configure environment variables in project settings.
- **Docker / Self-Hosted Node**: Next.js standalone output mode supported by setting `output: 'standalone'` in `next.config.mjs`.

---

## 11. Known Issues, Architectural Risks & Technical Debt

### 11.1 Identified Architectural Gaps
1. **Dual Authentication Systems**:
   - Clerk is configured via `src/proxy.js` and `<SignIn />`, but standalone mock routes (`/login`, `/signup`) exist with simulated `setTimeout` transitions.
   - *Recommendation*: Deprecate `/login` and redirect permanently to `/sign-in`.
2. **Missing Logo Upload Route Handler**:
   - `src/lib/institutions.js` calls `fetch('/api/admin/institutions/upload-logo')`, but the file `src/app/api/admin/institutions/upload-logo/route.js` does not exist on disk.
   - *Recommendation*: Implement the dedicated multipart form route handler using Supabase Storage SDK.
3. **Unassigned Coaches in Database**:
   - Database currently contains 0 records in `public.coaches` linked to `LIPS-90`. Sessions currently use `coach_id: null` with display fallbacks.
   - *Recommendation*: Seed certified coach profiles and establish authentication bindings.
4. **Financial Tables Absence**:
   - The `/admin/trends` fee collection section probes for `student_fees` and `payments`. While the UI handles this via an informative schema notice, billing features cannot persist actual transactions until tables are created.
5. **Hardcoded School ID Fallbacks**:
   - Multiple components fallback to the constant `bf5fe0b1-4942-494c-be60-a02a44d54da0` (LIPS). Full multi-tenant expansion requires session-based or subdomain-based active school selection.

---

## 12. Implementation Roadmap

### 12.1 Completed Features (Phase 1 — Operational)
- [x] Multi-sport training calendar with month navigation and today jump.
- [x] Full-width calendar matrix with interactive date sessions popup modal.
- [x] Top KPI dashboard cards with multi-sport session breakdown and program filters.
- [x] Scholarship vs. Standard Training batch filtering across calendar and student directory.
- [x] 72 Student Athlete directory with filters, export to CSV, and individual player passports.
- [x] 2-Step session creation wizard with default-checked squad attendance marking.
- [x] 12-metric technical skill assessment logging form.
- [x] 5-metric qualitative coordination rating form with database upsert.
- [x] Recharts polygon radar visualization for player technical evaluation.
- [x] Institution directory and institution detail management.
- [x] Simplified 6-item admin sidebar navigation with sub-routes.

### 12.2 Partially Implemented Features
- [ ] **Coaching Staff Linkage**: Directory page and assignment workflows exist, but coach database table lacks seeded LIPS coach records.
- [ ] **Image Upload Handlers**: Frontend upload triggers exist in institution and student forms; requires completion of `/api/admin/institutions/upload-logo`.
- [ ] **Clerk Middleware Gating**: Clerk middleware exists in `src/proxy.js`; requires standard route protection enforcement across `/admin/*` and `/coach/*`.

### 12.3 Planned Features (Phase 2)
- [ ] **Fee Management & Invoicing**: DDL migrations for `public.student_fees` and `public.payments`, supporting monthly academy billing.
- [ ] **Parent Portal & SMS Notifications**: Guardian notification system for session attendance streaks and physical test milestone alerts.
- [ ] **Multi-School Tenant Switcher**: Administrative header dropdown allowing sports directors to switch between multiple institutions.
- [ ] **Match Fixture & Tournament Management**: Dedicated tracking for competitive inter-school leagues and tournament brackets.
