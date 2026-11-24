---
name: frontend-design
description: High-craft frontend design system and art direction skill for creating distinctive, production-grade sports SaaS interfaces, landing pages, bento grids, and interactive product showcases. Use whenever designing, building, or polishing frontend pages, landing pages, or UI components.
---

# Frontend Design & Art Direction Skill

This skill guides the creation of distinctive, high-craft frontend interfaces that avoid generic "AI-generated" aesthetics and instead deliver agency-grade sports-tech and B2B SaaS visual quality (inspired by Hudl, Strava, Linear, and Stripe).

## 1. Typography & Hierarchy
- **Display Headings:** Use tight tracking (`tracking-tight` / `-0.03em`), strong weight contrast (`font-black` paired with `font-medium` lead copy), and purposeful line breaks (`leading-[1.04]`).
- **Eyebrow Badges:** Frame section eyebrows inside tactile pill containers with a live status dot or geometric accent bar, uppercase tracking (`tracking-[0.16em]`), and high-contrast ink.
- **Numeric Precision:** Always apply `tabular-nums` (`font-mono` or `tabular-nums`) to athletic ratings, attendance percentages, currency figures, and KPI counters.

## 2. Surface Depth, Lighting & Texture
- **Architectural Backdrops:** Never leave large sections on flat `#ffffff` alone. Layer subtle radial colour meshes (`bg-[radial-gradient(...)]`) and ultra-fine dot/grid SVG patterns (`bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)]`) with soft fade masks.
- **Multi-Layered Cards:** Combine a crisp outer border (`border-slate-200/80`) with a subtle inner highlight (`ring-1 ring-inset ring-white/80`) and soft ambient elevation (`shadow-[0_12px_36px_-12px_rgba(15,23,42,0.08)]`).
- **Floating Glassmorphic Overlays:** Frame hero photography with floating glassmorphic telemetry badges (`bg-white/90 backdrop-blur-md border border-white/60 shadow-xl`) that anchor the photo to the product's domain.

## 3. Bento Cards & Mini-UI Previews
- **Show, Don't Just Tell:** In feature grids ("The Platform"), never render plain boxes with only an icon and two lines of text. Every feature card must include a **tactile mini-UI preview** inside the card (e.g., a live student profile pill, an attendance toggle bar, an official `LIPS-RCP` fee receipt chip, a coach session tag, or a mini skill progress bar).

## 4. Interactive Product Showcases
- **Switchable Live Previews:** Replace static screenshots with interactive, multi-tabbed product previews where visitors can click between real workflows:
  1. **Admin Command Center** (KPIs, attendance gauge, sport distribution, fee collection)
  2. **Coach Mobile Field App** (Interactive tap-to-toggle squad attendance & skill evaluation)
  3. **Parent WhatsApp Alerts** (Realistic WhatsApp Business notification showing an automated digital fee receipt and attendance update)
  4. **Athlete Sporting Record** (FIFA-style player rating card & 6-pillar athletic metrics)
