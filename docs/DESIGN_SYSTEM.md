# LIPS Athlete Development Platform — Design System & UI Guide

> **Theme:** Modern High-Performance Sports Dashboard  
> **CSS Engine:** Tailwind CSS v4 (`@import "tailwindcss";`)  
> **Fonts:** Inter (UI Application), Roboto (Printable Receipts), Monospace (Financials & IDs)  

---

## 1. UI Principles & Aesthetics

1. **Clarity First**: Athletic performance and financial ledgers must be readable at a glance without clutter.
2. **Sports Dynamic**: High-contrast dark-slate cards paired with vivid athletic blue (`#258cf4`) accents.
3. **Graceful Loading**: Never leave empty blanks or flashing layouts; always render responsive skeletons (`DashboardSkeleton.jsx`, `Loader2`).
4. **Pristine Print Outputs**: Official printable fee receipts match institutional standards, isolated completely from application UI.

---

## 2. Colour Tokens

### 2.1 Core Application Palette
| Token Name | Hex Code | Tailwind / Role | Usage |
|---|---|---|---|
| `--background` | `#f4f7fc` | Page background | Cool soft grey-blue application canvas |
| `--foreground` | `#0f172a` | `text-slate-900` | Primary headings, athlete names, dark accents |
| `--matchly-blue` | `#258cf4` | Brand Primary | Primary action buttons, active navigation states, links |
| `--matchly-blue-hover` | `#1b74e4` | Brand Hover | Hover state for primary buttons |
| `--sports-dark` | `#0d141e` | Deep Slate | Header cards, dark badges, high-contrast surfaces |
| `border-slate-200` | `#e2e8f0` | Card borders | Clean borders dividing metric cards |
| `bg-slate-50` | `#f8fafc` | Input backgrounds | Background for form controls and table headers |

### 2.2 Semantic Status Palette
| Status | Background | Text / Stroke | Indicator |
|---|---|---|---|
| **Success / Paid / Active** | `bg-emerald-50` | `text-emerald-700` (`#10b981`) | Verified payments, active status, present attendance |
| **Warning / Partial** | `bg-amber-50` | `text-amber-700` (`#f59e0b`) | Partial fee payments, missing structures |
| **Danger / Unpaid / Absent** | `bg-rose-50` | `text-rose-700` (`#ef4444`) | Overdue fees, unrecorded payments, absent roster tags |
| **Neutral / Credit** | `bg-blue-50` | `text-blue-700` (`#1b74e4`) | Advance student credit, general information |

### 2.3 Official Receipt Palette (`ReceiptTemplate.jsx`)
| Element | Hex Code | Role |
|---|---|---|
| **Dark Green** | `#176B4D` | Special Training Programme title, verified status badge |
| **Accent Green** | `#198754` | Table headers, primary receipt checkmarks |
| **Light Green Tint** | `#EEF8F2` | Receipt title band, subtle highlighted backgrounds |
| **Border Green** | `#D5E7DC` | Receipt structural dividing borders |
| **Navy** | `#193653` | Receipt subheaders, motto text, student detail labels |

---

## 3. Typography

### 3.1 UI Application Fonts
```css
font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
```
- **Display Headings:** `font-black text-2xl tracking-tight text-slate-900`
- **Section Titles:** `font-bold text-lg text-slate-800`
- **Body & Labels:** `font-medium text-xs sm:text-sm text-slate-600`
- **Micro Tags:** `font-bold text-[10px] tracking-wider uppercase`

### 3.2 Printable Receipt Fonts
```css
font-family: 'Roboto', 'Inter', system-ui, sans-serif;
```
- Headings: `font-weight: 800`, `letter-spacing: 0.5px`
- Table Text: `font-size: 12px`, `line-height: 1.4`
- Signatory / Footer: `font-size: 10px`, `color: #666666`

### 3.3 Monospace Financials & IDs
```css
font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
```
- Used for: Fee amounts (`₹2,500`), receipt numbers (`LIPS-RCP-202611-0001`), jersey numbers, and split timings.

---

## 4. UI Components & Patterns

### 4.1 Modals & Overlays
- **Backdrop:** `fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in`
- **Container:** `bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-y-auto animate-in zoom-in-95`
- **Close Button:** Top-right `X` button (`p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors`).

### 4.2 Form Controls & Inputs
- **Number & Currency Inputs:**
  ```jsx
  <input
    type="number"
    min="1"
    step="1"
    required
    className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-black text-lg focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4]"
  />
  ```
  *(Important: `step="1"` allows whole-rupee entry and prevents step-validation popover errors).*

### 4.3 Visualizations (Recharts Radar Charts)
- Component: `<RadarChart cx="50%" cy="50%" outerRadius="80%" data={data}>`
- Polygons: Green-emerald filled polygon (`#10b981`, fillOpacity `0.3`) overlaid on polar grids.
