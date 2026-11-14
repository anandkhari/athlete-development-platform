# LIPS Athlete Development Platform — Architecture & Technical Specifications

> **Framework:** Next.js 16.3.0 (App Router) + React 19.2.8  
> **Database:** Supabase Cloud PostgreSQL  
> **Authentication:** Clerk Auth (`@clerk/nextjs` 7.9.17) + Internal Role Gateway  
> **Styling:** Tailwind CSS v4 + PostCSS v4  
> **Document Version:** 1.0.0  

---

## 1. System Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Core Framework** | Next.js (App Router) | `16.3.0` | Server-side rendering, nested layouts, API route handlers (`/api/admin/*`) |
| **UI Library** | React | `19.2.8` | Client and Server UI components, state management, concurrent hydration |
| **Database** | Supabase PostgreSQL | Cloud Managed | Relational database hosting institutions, players, coaches, sessions, and fee ledgers |
| **Database SDK** | `@supabase/supabase-js` | `^2.112.2` | Administrative server operations using `SUPABASE_SERVICE_ROLE_KEY` |
| **Browser Client** | `@supabase/ssr` | `^0.12.4` | Direct client-side singleton queries using `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| **Object Storage** | Supabase Storage | Managed CDN | Public bucket storage for institutional crests (`institution-logos`) |
| **Authentication** | Clerk (`@clerk/nextjs`) | `^7.9.17` | Production identity management, user sessions, and middleware |
| **Styling Engine** | Tailwind CSS | `^4.0.0` | Utility-first styling engine, dark-slate mode design system |
| **Icons** | Lucide React | `^1.31.0` | SVG icons for athletic metrics, navigation, and controls |
| **Visualizations** | Recharts | `^3.10.1` | Polygon Radar Charts (`<RadarChart>`) for student athletic profiles |

---

## 2. Architecture & Data Flow

```mermaid
flowchart TD
    subgraph ClientPresentation ["Client Presentation Layer (Browser)"]
        Landing["Landing Page (/)"]
        AdminPortal["Admin Console (/admin/*)"]
        CoachPortal["Coach Hub (/coach/*)"]
        PlayerDashboard["Player Athletic Card (/player/:id)"]
    end

    subgraph AuthLayer ["Authentication & Access Control"]
        ClerkAuth["Clerk Identity Service"]
        MockGateway["Simulated Role Selector (/login)"]
        Middleware["proxy.js (Clerk Proxy)"]
    end

    subgraph NextServer ["Next.js 16 Server Layer"]
        AppRouter["App Router (Server & Client Components)"]
        AdminAPIs["Admin API Handlers (/api/admin/*)"]
        SupabaseSSR["@supabase/ssr Client Singleton"]
    end

    subgraph SupabaseCloud ["Supabase Backend Layer"]
        PostgresDB[(PostgreSQL Relational DB)]
        StorageBucket[(Supabase Storage: institution-logos)]
    end

    ClientPresentation --> Middleware
    Middleware --> ClerkAuth
    ClientPresentation --> AppRouter

    %% Direct client-side reads for coach and student portals
    AppRouter -.->|Client-Side Reads (Anon Key)| SupabaseSSR
    SupabaseSSR -.-> PostgresDB

    %% Administrative server mutations
    AppRouter -->|Relative API Calls| AdminAPIs
    AdminAPIs -->|Service Role Client (Admin Bypass)| PostgresDB
    AdminAPIs -->|Upload/Manage Logos| StorageBucket
```

---

## 3. Communication & Data Access Patterns

### 3.1 Client-Side Querying (`@supabase/ssr`)
- Used for fast read operations in coach workflows (`/coach/sessions/new`, `/coach/sessions/[id]/log`) and the athlete self-service dashboard (`/player/[id]`).
- Utilizes the browser client singleton (`src/lib/supabase.js`) with `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

### 3.2 Administrative Server Handlers (`/api/admin/*`)
- All critical administrative mutations, aggregations, code generation, and financial ledger modifications execute server-side in Next.js Route Handlers.
- Handlers instantiate a Supabase client using `SUPABASE_SERVICE_ROLE_KEY`, bypassing client-side RLS to execute atomic multi-table operations (e.g. FIFO payment allocations and credit reconciliation).

---

## 4. Key Subsystems & Design Patterns

### 4.1 Isolated Iframe Print Generation (`printReceipt`)
To generate clean A4 receipts without including dashboard headers, modal overlays, or browser controls:
1. `printReceipt` creates a hidden, isolated iframe (`lips-receipt-print-iframe`).
2. Clones strictly the `.receipt-page` element into the iframe document.
3. Injects strict A4 print styles:
   ```css
   @page { size: A4 portrait; margin: 0 !important; }
   html, body { width: 210mm; height: 297mm; overflow: hidden; }
   ```
4. Loads the Google Font **Roboto** dynamically.
5. Sets `<title>${pdfFilename}</title>` inside the iframe, ensuring the browser's "Save as PDF" dialog suggests the exact required filename (`StudentName_Month_Year_STP_Receipt.pdf`).

### 4.2 Multi-Tenancy Architecture
- All core tables (`players`, `coaches`, `sessions`, `student_fee_charges`, `fee_structures`) contain a foreign key `school_id` referencing `institutions.id`.
- The primary default tenant is Little India Public School (`bf5fe0b1-4942-494c-be60-a02a44d54da0`). Queries fallback gracefully to Little India Public School if `school_id` is omitted.

---

## 5. Technical Constraints & Existing Debt

1. **Fee Management Paradigm Duality**:
   - The platform contains two parallel fee-generation systems:
     - **Paradigm 1 (Direct Month Demand):** `SetMonthFeeModal.jsx` -> `/api/admin/fees/demand` directly writes into `student_fee_charges`.
     - **Paradigm 2 (Enterprise Ledger):** `/admin/fees` -> `/api/admin/fees/student-fees` generates charges strictly from `fee_structures` and `student_fee_assignments`.
   - *Action Plan:* Consolidate into Paradigm 2 while retaining the quick month-demand modal as a frontend convenience that assigns and charges structures behind the scenes.
2. **Obsolete Analytics Probe**:
   - `/admin/trends` calls `/api/admin/financial-trends/route.js`, which queries non-existent legacy tables `payments` and `student_fees`.
   - *Action Plan:* Rewire `/api/admin/financial-trends` to query `student_fee_charges` and `student_fee_payments`.
