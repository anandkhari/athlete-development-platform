# Feature: LIPS FIFA / FUT Player Card (`fifa-card`)

## 1. Overview
The **LIPS FIFA Player Card** feature transforms raw coach evaluation scores (`1–10` scale) into an authentic **Golden FIFA Ultimate Team (FUT) Shield Card** for student athletes at **Little India Public School (LIPS)**.

A core architectural principle of this feature is **Raw Storage + Render-Time Calculation**:
- **In Supabase (`assessment_results`)**: Coaches' evaluations are stored in their exact raw **`1–10`** numeric format across 9 fundamental football parameters (`dribbling`, `passing`, `speed`, `stamina`, `tackle`, `ball_control`, `shoot`, `strength`, `acceleration`).
- **At Render / API Time (`AthleteFifaCard.jsx` & `/api/athletes`)**: The 9 raw scores are dynamically aggregated into the **6 FIFA Card Pillars (`0–99` scale)**: **`PAC`**, **`SHO`**, **`PAS`**, **`DRI`**, **`DEF`**, **`PHY`**, and the **Overall Rating (`OVR`)**.

---

## 2. Backend Database Schema & Parameter Registry

### 2.1 Player Identity & Position (`public.players`)
| Column | Type | Purpose on FIFA Card |
| :--- | :--- | :--- |
| `id` | `uuid` | Unique player identifier and link target (`/player/[id]`) |
| `name` | `varchar` | Displayed on the center nameplate banner |
| `grade_class` | `text` | Displayed in the subtitle (`Class 6-B \| Football`) |
| `primary_sport` | `text` | Sport discipline label (`Football`, `Swimming`, `Kho Kho`, `Badminton`) |
| `position` | `varchar` | Displayed under the Overall Rating (`FW`, `MID`, `DEF`, `GK`) |
| `photo_url` | `text` | Athlete cutout portrait image (falls back to LIPS kit silhouette if `NULL`) |
| `tags` | `text[]` | Cohort classification (`['Scholarship']` or `['Standard Batch']`) |

### 2.2 The 9 Player Card Parameters (`public.assessment_parameters`)
All 9 parameters are registered for school `bf5fe0b1-4942-494c-be60-a02a44d54da0` on a `1–10` rating scale (`unit = 'rating_1_10'`, `input_type = 'rating_scale'`, `validation_rules = {"min": 1, "max": 10}`):

| # | Parameter Code | Display Name | Category | Scale | Parameter UUID |
| :- | :--- | :--- | :--- | :---: | :--- |
| 1 | `dribbling` | **Dribbling** | `technical_skill` | `1 – 10` | `c26fb5cc-4df1-4461-8ed6-866c8d012e74` |
| 2 | `passing` | **Passing** | `technical_skill` | `1 – 10` | `05a82f43-f57f-4053-9698-3153571ab136` |
| 3 | `speed` | **Speed** | `fitness` | `1 – 10` | `cdefc771-dbd5-4f71-baed-dbe0eb43df0c` |
| 4 | `stamina` | **Stamina** | `fitness` | `1 – 10` | `d03cb682-9696-47d8-a41d-588b6ba068c2` |
| 5 | `tackle` | **Tackle** | `technical_skill` | `1 – 10` | `3a67843a-c5f5-4413-ba08-5d79bb929049` |
| 6 | `ball_control` | **Ball Control** | `technical_skill` | `1 – 10` | `a1722f4d-d4a8-46b1-a752-b3955f43ac4a` |
| 7 | `shoot` | **Shoot** | `technical_skill` | `1 – 10` | `2edd52ed-1e3e-4a77-9b22-b184ac19b59d` |
| 8 | `strength` | **Strength** | `fitness` | `1 – 10` | `d93b72cc-f8ce-4614-93f3-60e74d661934` |
| 9 | `acceleration` | **Acceleration** | `fitness` | `1 – 10` | `89d405c6-9c87-4ff1-aed2-aeabd0184363` |

### 2.3 Raw Score Storage (`public.assessment_results`)
- Each student's `1–10` score is stored as a row in `public.assessment_results` linked to `parameter_id` and `player_id` (seeded under Assessment Event `43f6a21e-4240-4b71-99ca-f77ab68aeb98` — *"Player Card Skill & Athletic Ratings (1-10)"*).
- Only clean numeric values (`metric_value`) are stored; any spreadsheet annotations (such as `*`) are stripped prior to storage, and unevaluated parameters (`?`) are left as `NULL` (not stored as `0`).

---

## 3. Calculation Rules & Formulas

### 3.1 Mapping 9 Coach Parameters (`1–10`) to 6 FIFA Card Stats (`0–99`)

| Card Pillar | Code | Coach Parameters Used (`1–10`) | Mathematical Formula |
| :--- | :---: | :--- | :--- |
| **Pace** | **`PAC`** | `speed` + `acceleration` | $\text{round}\!\left(\frac{\text{Speed} + \text{Acceleration}}{2} \times 10\right)$ |
| **Shooting** | **`SHO`** | `shoot` | $\text{round}(\text{Shoot} \times 10)$ |
| **Passing** | **`PAS`** | `passing` | $\text{round}(\text{Passing} \times 10)$ |
| **Dribbling** | **`DRI`** | `dribbling` + `ball_control` | $\text{round}\!\left(\frac{\text{Dribbling} + \text{Ball Control}}{2} \times 10\right)$ |
| **Defending** | **`DEF`** | `tackle` | $\text{round}(\text{Tackle} \times 10)$ |
| **Physical** | **`PHY`** | `stamina` + `strength` | $\text{round}\!\left(\frac{\text{Stamina} + \text{Strength}}{2} \times 10\right)$ |

### 3.2 Overall Rating (`OVR`) Formula
The **Overall Rating (`OVR`)** displayed at the top-left of the card is the arithmetic mean of all evaluated card pillars, rounded to the nearest integer:

$$\text{OVR} = \text{round}\!\left(\frac{\text{PAC} + \text{SHO} + \text{PAS} + \text{DRI} + \text{DEF} + \text{PHY}}{N_{\text{valid}}}\right)$$

where $N_{\text{valid}}$ is the number of pillars that have at least one underlying raw score recorded ($N_{\text{valid}} = 6$ for a fully evaluated player).

### 3.3 Missing-Data & Fallback Rules
1. **Single Missing Parameter in a Paired Pillar**:
   - If one parameter in a paired pillar (`PAC`, `DRI`, or `PHY`) is `NULL` while the other is present, the pillar uses the single available parameter multiplied by `10`.
   - *Example*: If `dribbling` is `NULL` and `ball_control` is `7`, then $\text{DRI} = 7 \times 10 = 70$.
2. **Missing Pillar in Overall Rating**:
   - If both parameters of a pillar (or a single-parameter pillar such as `PAS`) are `NULL`, that pillar is excluded from the `OVR` denominator ($N_{\text{valid}} = 5$) so the student is not penalized with a zero.
3. **Position Badge Normalization (`getPositionLabel`)**:
   - Reads `players.position` from Supabase:
     - `FW` / `Forward` / `ST` $\rightarrow$ **`FW`**
     - `MID` / `MF` / `Midfielder` $\rightarrow$ **`MID`**
     - `DEF` / `DF` / `Defender` $\rightarrow$ **`DEF`**
     - `GK` / `Goalkeeper` $\rightarrow$ **`GK`**
   - Defaults to **`MID`** for football players when `players.position` is `NULL`.

---

## 4. Worked Examples

### Example 1: **Rayan. V** (Class 6-B — Complete Evaluation)
- **Raw Scores (`1–10`)**:
  - `speed = 9`, `acceleration = 7`
  - `shoot = 9`
  - `passing = 9`
  - `dribbling = 9`, `ball_control = 8`
  - `tackle = 6`
  - `stamina = 8`, `strength = 6`
- **Calculated 6 Card Pillars**:
  - **`PAC`** = $\frac{9 + 7}{2} \times 10 = \mathbf{80}$
  - **`SHO`** = $9 \times 10 = \mathbf{90}$
  - **`PAS`** = $9 \times 10 = \mathbf{90}$
  - **`DRI`** = $\frac{9 + 8}{2} \times 10 = 8.5 \times 10 = \mathbf{85}$
  - **`DEF`** = $6 \times 10 = \mathbf{60}$
  - **`PHY`** = $\frac{8 + 6}{2} \times 10 = \mathbf{70}$
- **Calculated Overall Rating (`OVR`)**:
  - $\text{OVR} = \text{round}\!\left(\frac{80 + 90 + 90 + 85 + 60 + 70}{6}\right) = \text{round}(79.167) = \mathbf{79}$

### Example 2: **Nehan Abdul Gafoor** (Class 6-A — Forward)
- **Raw Scores (`1–10`)**:
  - `speed = 5`, `acceleration = 6` $\rightarrow$ **`PAC = 55`**
  - `shoot = 8` $\rightarrow$ **`SHO = 80`**
  - `passing = 6` $\rightarrow$ **`PAS = 60`**
  - `dribbling = 7`, `ball_control = 7` $\rightarrow$ **`DRI = 70`**
  - `tackle = 5` $\rightarrow$ **`DEF = 50`**
  - `stamina = 5`, `strength = 8` $\rightarrow$ **`PHY = 65`**
- **Calculated Overall Rating (`OVR`)**:
  - $\text{OVR} = \text{round}\!\left(\frac{55 + 80 + 60 + 70 + 50 + 65}{6}\right) = \text{round}(63.33) = \mathbf{63}$
- **Position**: **`FW`** (from `players.position = 'FW'`)

### Example 3: **MUHAMMED RIFSHIN PC** (Class 7-A — Partial Evaluation)
- **Raw Scores (`1–10`)**:
  - `dribbling = NULL`, `passing = NULL`
  - `speed = 7`, `acceleration = 6`, `shoot = 5`, `ball_control = 7`, `tackle = 6`, `stamina = 7`, `strength = 6`
- **Calculated 6 Card Pillars**:
  - **`PAC`** = $\frac{7 + 6}{2} \times 10 = \mathbf{65}$
  - **`SHO`** = $5 \times 10 = \mathbf{50}$
  - **`PAS`** = *Unevaluated* (displays `60` fallback on card, excluded from `OVR` calculation)
  - **`DRI`** = Uses `ball_control` ($7 \times 10$) = $\mathbf{70}$
  - **`DEF`** = $6 \times 10 = \mathbf{60}$
  - **`PHY`** = $\frac{7 + 6}{2} \times 10 = \mathbf{65}$
- **Calculated Overall Rating (`OVR`)**:
  - $\text{OVR} = \text{round}\!\left(\frac{65 + 50 + 70 + 60 + 65}{5}\right) = \mathbf{62}$

---

## 5. Visual Design & Component Architecture (`AthleteFifaCard.jsx`)

1. **FUT Crested Shield Silhouette (`360 × 520` SVG ViewBox)**:
   - Custom cubic-Bezier SVG path (`FUT_SHIELD_PATH` and `FUT_INNER_SHIELD_PATH`) reproducing the classic FUT top central crown peak, curved shoulder arches, vertical flanks, and pointed bottom shield crest.
   - 3D metallic gold rim gradient (`#fff3b0` $\rightarrow$ `#eab308` $\rightarrow$ `#9a6b13` $\rightarrow$ `#fef08a` $\rightarrow$ `#85580a`).
   - Diagonal sunburst geometric facets in the upper portrait chamber.
2. **Upper Chamber (56.2% Height)**:
   - **Left Column**: Giant dark-charcoal **Overall Rating**, **Position Badge (`MID`/`FW`/`DEF`/`GK`)**, horizontal divider, and the **White LIPS Shield Emblem** with `"Little India Public School"` stacked underneath.
   - **Right Portrait Area**: Cutout athlete image (or a custom SVG LIPS black-and-red diagonal-stripe jersey avatar when `photo_url` is not yet uploaded).
3. **Lower Cradle (43.8% Height)**:
   - **Nameplate**: Centered bold student name + `Class <grade_class> | <Sport>` subtitle.
   - **2-Column × 3-Row Stat Matrix**:
     - Separated by a vertical center hairline divider.
     - **Left Column**: `PAC`, `SHO`, `PAS`
     - **Right Column**: `DRI`, `DEF`, `PHY`

---

## 6. Scholarship Football Squad — Complete Recorded Stats & Card Output

| # | Student Name | Class | Pos | Drib | Pass | Spd | Stam | Tack | Ctrl | Sht | Str | Acc | **PAC** | **SHO** | **PAS** | **DRI** | **DEF** | **PHY** | **OVR** |
| :- | :--- | :---: | :---: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | **Ghazi.N** | 6-A | MID | 7 | 7 | 5 | 6 | 7 | 7 | 6 | 5 | 5 | 50 | 60 | 70 | 70 | 70 | 55 | **63** |
| 2 | **Mohammed Nazimshan.N** | 6-A | MID | 7 | 8 | 6 | 6 | 8 | 8 | 5 | 6 | 5 | 55 | 50 | 80 | 75 | 80 | 60 | **67** |
| 3 | **Muhammed Hadi. C** | 6-A | MID | 5 | 6 | 6 | 8 | 7 | 6 | 6 | 7 | 6 | 60 | 60 | 60 | 55 | 70 | 75 | **63** |
| 4 | **Muhammed Jazil CK** | 6-A | MID | 6 | 7 | 7 | 9 | 7 | 6 | 5 | 7 | 6 | 65 | 50 | 70 | 60 | 70 | 80 | **66** |
| 5 | **Muhammed Shaaz TK** | 6-A | MID | 8 | 8 | 9 | 8 | 8 | 8 | 7 | 6 | 9 | 90 | 70 | 80 | 80 | 80 | 70 | **78** |
| 6 | **Nehan Abdul Gafoor** | 6-A | FW | 7 | 6 | 5 | 5 | 5 | 7 | 8 | 8 | 6 | 55 | 80 | 60 | 70 | 50 | 65 | **63** |
| 7 | **Shayan Ahammed c** | 6-A | MID | 6 | 6 | 6 | 6 | 5 | 7 | 6 | 6 | 6 | 60 | 60 | 60 | 65 | 50 | 60 | **59** |
| 8 | **Mazin CK** | 6-B | MID | 7 | 7 | 7 | 7 | 7 | 8 | 7 | 6 | 7 | 70 | 70 | 70 | 75 | 70 | 65 | **70** |
| 9 | **Rayan. V** | 6-B | MID | 9 | 9 | 9 | 8 | 6 | 8 | 9 | 6 | 7 | 80 | 90 | 90 | 85 | 60 | 70 | **79** |
| 10 | **Fezin Mohammed Kodali** | 7-A | MID | 7 | 6 | 8 | 6 | 6 | 6 | 6 | 5 | 7 | 75 | 60 | 60 | 65 | 60 | 55 | **63** |
| 11 | **Mazin saheed B** | 7-A | MID | 7 | 7 | 5 | 5 | 7 | 6 | 6 | 5 | 5 | 50 | 60 | 70 | 65 | 70 | 50 | **61** |
| 12 | **Muhammad faz ck** | 7-A | MID | 8 | 8 | 7 | 7 | 6 | 8 | 8 | 6 | 6 | 65 | 80 | 80 | 80 | 60 | 65 | **72** |
| 13 | **Muhammed Nazan** | 7-A | MID | 6 | 7 | 7 | 6 | 7 | 7 | 6 | 6 | 6 | 65 | 60 | 70 | 65 | 70 | 60 | **65** |
| 14 | **Muhammed Razin pk** | 7-A | MID | 7 | 6 | 7 | 6 | 6 | 7 | 6 | 7 | 7 | 70 | 60 | 60 | 70 | 60 | 65 | **64** |
| 15 | **MUHAMMED RIFSHIN PC** | 7-A | MID | — | — | 7 | 7 | 6 | 7 | 5 | 6 | 6 | 65 | 50 | — | 70 | 60 | 65 | **62** |
| 16 | **ISHAN AMEEN THANGAL A.T** | 7-B | MID | 6 | 6 | 6 | 6 | 6 | 7 | 6 | 5 | 5 | 55 | 60 | 60 | 65 | 60 | 55 | **59** |
| 17 | **Muhammed Zaman** | 7-B | MID | 5 | 5 | 5 | 5 | 6 | 4 | 5 | 5 | 5 | 50 | 50 | 50 | 45 | 60 | 50 | **51** |
| 18 | **Ashmil** | 8-A | MID | 6 | 8 | 8 | 8 | 8 | 7 | 6 | 8 | 8 | 80 | 60 | 80 | 65 | 80 | 80 | **74** |

---

## 7. Key Files Involved
- **Card Component & Render-Time Calculator**: [src/components/athletes/AthleteFifaCard.jsx](file:///D:/Lips/LIps%20dashboard/lips-dashboard/src/components/athletes/AthleteFifaCard.jsx)
- **Public Athletes Feed & Server-Side Card Aggregator**: [src/app/api/athletes/route.js](file:///D:/Lips/LIps%20dashboard/lips-dashboard/src/app/api/athletes/route.js)
- **Admin Measurements & Card Ratings API**: [src/app/api/admin/players/measurements/route.js](file:///D:/Lips/LIps%20dashboard/lips-dashboard/src/app/api/admin/players/measurements/route.js)
