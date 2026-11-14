# Feature: Athlete Discovery Landing Page & Directory

## Overview
Implements the high-impact public **Athlete Discovery Landing Page** (`/`) and the interactive **Discover Our Athletes Directory** (`/athletes`) for Little India Public School.

## Visual Design & Brand Identity
- **New Brand Identity**:
  - 4-shape geometric symbol (Yellow circle, Coral triangle, Teal square, Coral arch) + bold `LIPS` wordmark.
  - Institutional subtitle: `LITTLE INDIA PUBLIC SCHOOL —— Life Education ——`.
- **Palette**:
  - Deep Midnight Navy background (`#061523`).
  - Electric Teal (`#05b292`) for CTAs, section markers, and active interactive elements.
  - Warm Golden Amber (`#f1b719`) for headline accents, active navbar indicators, and geometric motifs.
  - Pure white and light mint for content readability sections.
- **Hero Geometric Motifs**:
  - Crisp teal circle behind the lead runner.
  - Warm amber circle behind the midfield runner.
  - Coral triangle on the top right edge.
- **Multi-Coloured Athlete Cards** (`AthleteFifaCard.jsx`):
  - Individual vibrant theme colors:
    - Muhammed Nihal (82 FW): Golden Amber
    - Adil Rahman (78 GK): Lime Green
    - Fathima Hana (76 🏊): Cyan Blue
    - Ridha Fathima (74 🏃): Tangerine Orange
    - Afnan Shamil (77 🏸): Cobalt Blue
    - Ibrahim Shahan (75 ⚽): Electric Teal
  - High-contrast white typography and 5-column sport-specific stat matrix.
  - Direct navigation to athlete profiles (`/player/[id]`).

## Pages Implemented
1. **Public Landing Page** (`src/app/page.js`):
   - Hero banner with geometric accents and pitch photography.
   - "Our Belief" mentorship section with top-right yellow triangle graphic.
   - "Meet Our Young Athletes" multi-coloured card showcase.
   - "Explore Sports" 4-sport showcase (Football, Swimming, Kho Kho, Badminton) with live athlete counts.
   - Value pillars: Athlete Profiles, Performance Records, and Achievements.
   - "For Parents" recognition banner with corner geometric cutouts.
   - Institutional footer with campus address, phone numbers, and navigation.

2. **Discover Our Athletes Directory** (`src/app/athletes/page.js`):
   - Page hero banner with team huddle photography.
   - Collapsible filter sidebar:
     - Sport: All Sports, Football, Swimming, Kho Kho, Badminton.
     - Age Category: All Categories, U10, U12, U14, U16.
     - Gender: All, Boys, Girls.
     - Clear filters button.
   - Top search bar by athlete name, total count badge, sort dropdown (Rating, Name), and Grid/List toggle.
   - 4-column responsive grid rendering authentic cards.
   - Pagination controls (`< 1 2 3 4 5 >`).

3. **Public API Endpoint** (`src/app/api/athletes/route.js`):
   - Serves filtered, sorted, and paginated athlete data with theme mapping and live category counts.
