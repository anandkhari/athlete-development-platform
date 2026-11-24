"use client";

import React, { useId } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Dynamically computes the 6 FIFA/PES card stats (0-99) and Overall Rating
 * at render time from raw 1-10 parameters if present on the athlete object.
 */
export function calculateCardStatsFromRaw(raw = {}) {
  if (!raw || typeof raw !== "object") return null;
  const toNum = (v) =>
    v !== null && v !== undefined && v !== "" && !isNaN(Number(v)) ? Number(v) : null;

  const speed = toNum(raw.speed);
  const acceleration = toNum(raw.acceleration);
  const shoot = toNum(raw.shoot);
  const passing = toNum(raw.passing);
  const dribbling = toNum(raw.dribbling);
  const ballControl = toNum(raw.ball_control);
  const tackle = toNum(raw.tackle);
  const stamina = toNum(raw.stamina);
  const strength = toNum(raw.strength);

  const hasAnyRaw = [
    speed,
    acceleration,
    shoot,
    passing,
    dribbling,
    ballControl,
    tackle,
    stamina,
    strength,
  ].some((v) => v !== null);
  if (!hasAnyRaw) return null;

  const avgPair = (a, b) => {
    if (a !== null && b !== null) return Math.round(((a + b) / 2) * 10);
    if (a !== null) return Math.round(a * 10);
    if (b !== null) return Math.round(b * 10);
    return null;
  };

  const pac = avgPair(speed, acceleration);
  const sho = shoot !== null ? Math.round(shoot * 10) : null;
  const pas = passing !== null ? Math.round(passing * 10) : null;
  const dri = avgPair(dribbling, ballControl);
  const def = tackle !== null ? Math.round(tackle * 10) : null;
  const phy = avgPair(stamina, strength);

  const validPillars = [pac, sho, pas, dri, def, phy].filter((v) => v !== null);

  const overall =
    validPillars.length > 0
      ? Math.round(validPillars.reduce((sum, v) => sum + v, 0) / validPillars.length)
      : null;

  return {
    rating: overall !== null ? overall : "—",
    stats: {
      pac: pac !== null ? pac : "—",
      sho: sho !== null ? sho : "—",
      pas: pas !== null ? pas : "—",
      dri: dri !== null ? dri : "—",
      def: def !== null ? def : "—",
      phy: phy !== null ? phy : "—",
    },
  };
}

/**
 * Returns 6 sport-specific stats arranged into Left (3) and Right (3) columns
 * matching the classic FUT 2x3 stat matrix:
 * Left:  PAC, SHO, PAS
 * Right: DRI, DEF, PHY
 * Uses only real backend values (shows "—" when a stat has not been recorded yet).
 */
function getSixSportStats(athlete, computedStats) {
  const sport = (athlete.sport || athlete.primary_sport || "football").toLowerCase();
  const pos = (athlete.position || "").toUpperCase();
  const s = computedStats || athlete.stats || {};

  // 1. Football Goalkeeper
  if (sport.includes("foot") && (pos === "GK" || pos.includes("GOAL"))) {
    return {
      left: [
        { label: "DIV", value: s.div ?? "—" },
        { label: "HAN", value: s.han ?? "—" },
        { label: "KIC", value: s.kic ?? "—" },
      ],
      right: [
        { label: "REF", value: s.ref ?? "—" },
        { label: "SPD", value: s.spd ?? s.pac ?? "—" },
        { label: "POS", value: s.pos ?? "—" },
      ],
    };
  }

  // 2. Football Outfield (Left = PAC, SHO, PAS | Right = DRI, DEF, PHY)
  return {
    left: [
      { label: "PAC", value: s.pac ?? "—" },
      { label: "SHO", value: s.sho ?? "—" },
      { label: "PAS", value: s.pas ?? "—" },
    ],
    right: [
      { label: "DRI", value: s.dri ?? "—" },
      { label: "DEF", value: s.def ?? "—" },
      { label: "PHY", value: s.phy ?? "—" },
    ],
  };
}

/**
 * Returns normalized 2-3 letter position badge (e.g. MID, FW, DEF, GK)
 */
function getPositionLabel(athlete) {
  const sport = (athlete.sport || athlete.primary_sport || "football").toLowerCase();
  const rawPos = (athlete.position || "").trim().toUpperCase();

  if (rawPos) {
    if (rawPos === "MF" || rawPos.includes("MID")) return "MID";
    if (rawPos === "DF" || rawPos.includes("DEF")) return "DEF";
    if (rawPos.includes("GOAL") || rawPos === "GK") return "GK";
    if (rawPos.includes("FOR") || rawPos === "FW" || rawPos === "ST") return "FW";
    return rawPos.slice(0, 3);
  }

  if (sport.includes("foot") || sport.includes("soccer")) return "FW";
  return "";
}

/**
 * Clean sport icon rendered on the card badge under rating/position.
 * Matches reference mockup: ⚽ Football, 🏊 Swimming, 🏃 Kho Kho, 🏸 Badminton.
 * No brand logo/crest.
 */
function getSportIcon(athlete) {
  const sport = (athlete.sport || athlete.primary_sport || "football").toLowerCase();

  if (sport.includes("swim")) {
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-4 h-4 sm:w-5 sm:h-5 fill-none stroke-[#171206]"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-label="Swimming"
      >
        <path d="M2 10c2.5-1.5 5.5-1.5 8 0s5.5 1.5 8 0 3.5-1 4-1.2" />
        <path d="M2 15c2.5-1.5 5.5-1.5 8 0s5.5 1.5 8 0 3.5-1 4-1.2" />
        <path d="M2 20c2.5-1.5 5.5-1.5 8 0s5.5 1.5 8 0 3.5-1 4-1.2" />
        <circle cx="12" cy="4.5" r="2.2" fill="#171206" stroke="none" />
      </svg>
    );
  }

  if (sport.includes("kho")) {
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-4 h-4 sm:w-5 sm:h-5 fill-none stroke-[#171206]"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-label="Kho Kho"
      >
        <circle cx="16" cy="4" r="2.2" fill="#171206" stroke="none" />
        <path d="M7 21l3-6 4 2 2-5-4-3-3 2-3-2" />
        <path d="M10 15l-3 6" />
        <path d="M14 17l4 4" />
      </svg>
    );
  }

  if (sport.includes("badminton") || sport.includes("racket")) {
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-4 h-4 sm:w-5 sm:h-5 fill-none stroke-[#171206]"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-label="Badminton"
      >
        <circle cx="12" cy="18" r="3" fill="#171206" stroke="none" />
        <path d="M9.5 16L6 5h12l-3.5 11z" />
        <line x1="12" y1="5" x2="12" y2="15" />
        <line x1="8" y1="9" x2="16" y2="9" />
      </svg>
    );
  }

  // Football / Soccer: Classic soccer ball icon matching the mockup
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-4 h-4 sm:w-5 sm:h-5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.15)]"
      aria-label="Football"
    >
      <circle cx="12" cy="12" r="9.5" fill="#fefefe" stroke="#171206" strokeWidth="1.8" />
      <polygon points="12,7 15.5,9.5 14.1,13.8 9.9,13.8 8.5,9.2" fill="#171206" />
      <line x1="12" y1="7" x2="12" y2="2.5" stroke="#171206" strokeWidth="1.6" />
      <line x1="15.5" y1="9.5" x2="20" y2="7.5" stroke="#171206" strokeWidth="1.6" />
      <line x1="14.1" y1="13.8" x2="18.5" y2="17.5" stroke="#171206" strokeWidth="1.6" />
      <line x1="9.9" y1="13.8" x2="5.5" y2="17.5" stroke="#171206" strokeWidth="1.6" />
      <line x1="8.5" y1="9.2" x2="4" y2="7.5" stroke="#171206" strokeWidth="1.6" />
    </svg>
  );
}

/**
 * FUT Crested Shield SVG Path (360 x 520 coordinate space)
 * Matches the classic FIFA Ultimate Team shield with top center crown peak,
 * curved side shoulders, vertical flanks, and pointed lower shield crest.
 */
const FUT_SHIELD_PATH =
  "M 180 8 C 169 24 156 26 144 16 C 110 18 62 34 14 58 L 14 398 C 14 452 108 486 180 512 C 252 486 346 452 346 398 L 346 58 C 298 34 250 18 216 16 C 204 26 191 24 180 8 Z";

const FUT_INNER_SHIELD_PATH =
  "M 180 18 C 170 31 157 33 146 24 C 114 26 68 41 23 63 L 23 396 C 23 445 112 477 180 502 C 248 477 337 445 337 396 L 337 63 C 292 41 246 26 214 24 C 203 33 190 31 180 18 Z";

export default function AthleteFifaCard({ athlete, className }) {
  const uid = useId().replace(/:/g, "");
  if (!athlete) return null;

  // Dynamically calculate card stats at render time when raw 1-10 parameters are provided
  const computedFromRaw = calculateCardStatsFromRaw(athlete.raw_stats || athlete);
  const rating = computedFromRaw?.rating ?? athlete.rating ?? athlete.overall_rating ?? "—";
  const { left: leftStats, right: rightStats } = getSixSportStats(
    athlete,
    computedFromRaw?.stats
  );
  const positionBadge = getPositionLabel(athlete);

  const sportLabel =
    athlete.sport_label ||
    (athlete.primary_sport
      ? athlete.primary_sport.charAt(0).toUpperCase() + athlete.primary_sport.slice(1)
      : athlete.sport || "Football");

  const classOrCategoryLabel = athlete.grade_class
    ? `Class ${athlete.grade_class}`
    : athlete.age_category || athlete.category || "U14";

  const profileUrl = `/player/${athlete.id || "1"}`;
  const clipId = `fut-shield-clip-${uid}`;
  const portraitClipId = `fut-portrait-clip-${uid}`;

  return (
    <Link
      href={profileUrl}
      className={cn(
        "group relative block select-none cursor-pointer transition-all duration-300 transform hover:-translate-y-2 hover:scale-[1.02] focus:outline-none",
        className
      )}
    >
      {/* Ambient Golden Hover Halo */}
      <div className="absolute -inset-2 rounded-[36px] bg-gradient-to-b from-[#fcd34d]/35 via-[#d97706]/20 to-transparent opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-500 pointer-events-none" />

      {/* Main Aspect Container matching the FUT Shield proportions (360/560) */}
      <div className="relative w-full aspect-[360/560] drop-shadow-[0_18px_28px_rgba(0,0,0,0.65)]">
        {/* 1. SVG Shield Background, Sunburst Facets & 3D Metallic Gold Bevel Rim */}
        <svg
          viewBox="0 0 360 520"
          className="absolute inset-0 w-full h-full pointer-events-none"
          preserveAspectRatio="none"
        >
          <defs>
            <clipPath id={clipId}>
              <path d={FUT_INNER_SHIELD_PATH} />
            </clipPath>
            <clipPath id={portraitClipId}>
              <rect x="0" y="0" width="360" height="228" />
            </clipPath>

            {/* Outer Metallic Gold Bevel Gradient */}
            <linearGradient id={`gold-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff3b0" />
              <stop offset="22%" stopColor="#eab308" />
              <stop offset="48%" stopColor="#9a6b13" />
              <stop offset="72%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#85580a" />
            </linearGradient>

            {/* Main Brushed Gold Card Surface */}
            <linearGradient id={`gold-surface-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#fae18c" />
              <stop offset="30%" stopColor="#ecc04b" />
              <stop offset="58%" stopColor="#d49e2a" />
              <stop offset="82%" stopColor="#e7bd4b" />
              <stop offset="100%" stopColor="#b07c18" />
            </linearGradient>

            {/* Diagonal Sunburst Ray Gradients */}
            <linearGradient id={`sun-ray-1-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#b47d17" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#fff7cc" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#d49e2a" stopOpacity="0.2" />
            </linearGradient>

            <linearGradient id={`sun-ray-2-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#92620e" stopOpacity="0.35" />
            </linearGradient>

            {/* Lower Stat Cradle Metallic Sheen */}
            <linearGradient id={`lower-cradle-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f5d472" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#dfaf3b" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#bc881e" stopOpacity="0.98" />
            </linearGradient>
          </defs>

          {/* Outer 3D Gold Shield Body */}
          <path d={FUT_SHIELD_PATH} fill={`url(#gold-rim-${uid})`} />

          {/* Inner Clipped Card Content Surface */}
          <g clipPath={`url(#${clipId})`}>
            {/* Base Gold Fill */}
            <rect x="0" y="0" width="360" height="520" fill={`url(#gold-surface-${uid})`} />

            {/* Diagonal Geometric Sunburst Facets in Upper Chamber */}
            <polygon points="90,228 360,30 360,110 165,228" fill={`url(#sun-ray-1-${uid})`} />
            <polygon points="150,228 360,110 360,180 230,228" fill={`url(#sun-ray-2-${uid})`} />
            <polygon points="40,228 315,15 360,30 90,228" fill="#fff6c2" fillOpacity="0.22" />
            <polygon points="220,228 360,160 360,228" fill="#8c5d0b" fillOpacity="0.25" />

            {/* Subtle Top-Left Radial Glow Behind Rating */}
            <circle cx="75" cy="85" r="85" fill="#fffbeb" fillOpacity="0.25" />

            {/* Lower Cradle Metallic Gold Panel (Below y=228) */}
            <rect x="0" y="228" width="360" height="292" fill={`url(#lower-cradle-${uid})`} />

            {/* Waist Horizontal Bevel Line (Separating Portrait & Nameplate) */}
            <line x1="22" y1="228" x2="338" y2="228" stroke="#7c5610" strokeWidth="2" strokeOpacity="0.65" />
            <line x1="22" y1="230" x2="338" y2="230" stroke="#fef08a" strokeWidth="1.2" strokeOpacity="0.7" />
          </g>

          {/* Inner Metallic Frame Border Hairline */}
          <path
            d={FUT_INNER_SHIELD_PATH}
            fill="none"
            stroke={`url(#gold-rim-${uid})`}
            strokeWidth="3.5"
          />

          {/* Specular Edge Glints (Left & Bottom-Right like Reference Card) */}
          <circle cx="18" cy="245" r="3" fill="#fffbeb" opacity="0.9" />
          <circle cx="255" cy="482" r="3" fill="#fffbeb" opacity="0.9" />
        </svg>

        {/* 2. HTML/React Overlay Layer Inside the Shield */}
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
          {/* UPPER CHAMBER (44% height): Left Rating/Sport Icon + Right Athlete Cutout */}
          <div className="relative h-[44%] w-full overflow-hidden">
            {/* LEFT COLUMN: Rating, Position, Divider & Sport Icon (No Brand Logo) */}
            <div className="absolute top-[25%] left-[8%] z-20 flex flex-col items-center w-[27%]">
              {/* Overall Rating */}
              <span className="text-[26px] sm:text-[32px] font-semibold tracking-tighter text-[#171206] leading-[0.92]">
                {rating}
              </span>

              {/* Position Label */}
              {positionBadge && (
                <span className="text-[10px] sm:text-[12px] font-extrabold tracking-wider text-[#171206] uppercase mt-0.5">
                  {positionBadge}
                </span>
              )}

              {/* Horizontal Rule under Position */}
              <div className="w-8 sm:w-10 h-[1.5px] bg-[#6b4c12]/60 my-1" />

              {/* Sport Icon */}
              <div className="flex items-center justify-center pt-0.5 text-[#171206]">
                {getSportIcon(athlete)}
              </div>
            </div>

            {/* RIGHT / CENTER PORTRAIT CUTOUT */}
            <div className="absolute inset-y-0 right-[4%] left-[24%] z-10 flex items-end justify-center">
              {athlete.photo_url ? (
                <img
                  src={athlete.photo_url}
                  alt={athlete.name}
                  className="w-full h-[95%] object-cover object-top drop-shadow-[0_8px_14px_rgba(0,0,0,0.45)] group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                /* Authentic Jersey Cutout Avatar when photo is not yet uploaded */
                <div className="w-full h-[95%] flex items-end justify-center">
                  <svg
                    viewBox="0 0 200 220"
                    className="w-[88%] h-[88%] drop-shadow-[0_8px_12px_rgba(0,0,0,0.35)] group-hover:scale-105 transition-transform duration-300"
                  >
                    {/* Head & Neck */}
                    <circle cx="100" cy="66" r="34" fill="#d99b66" />
                    <path
                      d="M66 58 C66 32 134 32 134 58 C130 44 114 40 100 42 C86 40 70 44 66 58 Z"
                      fill="#1e1b18"
                    />
                    <rect x="86" y="94" width="28" height="24" rx="8" fill="#c68853" />
                    {/* LIPS Black & Red Slash Football Jersey */}
                    <path
                      d="M32 220 C34 152 58 116 86 112 L100 124 L114 112 C142 116 166 152 168 220 Z"
                      fill="#18181b"
                    />
                    {/* Red Diagonal Kit Stripes matching LIPS Jersey */}
                    <path d="M55 175 L125 130 L132 138 L62 185 Z" fill="#dc2626" />
                    <path d="M65 198 L138 150 L144 157 L72 206 Z" fill="#dc2626" />
                    {/* Collar */}
                    <path
                      d="M83 112 Q100 130 117 112"
                      fill="none"
                      stroke="#27272a"
                      strokeWidth="6"
                    />
                  </svg>
                </div>
              )}
            </div>
          </div>

          {/* LOWER CRADLE (56% height): Tight, balanced spacing between name & stats */}
          <div className="relative z-20 h-[56%] w-full px-[7%] sm:px-[8%] pt-1.5 pb-[9%] flex flex-col items-center justify-center text-[#171206]">
            {/* Header: Player Name */}
            <div className="text-center w-full">
              {/* Player Name with truncation & title to prevent overflow */}
              <h3
                title={athlete.name}
                className="text-[12px] sm:text-[14px] font-black tracking-tight text-[#141005] leading-tight truncate px-1"
              >
                {athlete.name}
              </h3>

              {/* Thin Divider immediately below name */}
              <div className="w-[84%] mx-auto h-[1px] bg-[#785513]/40 mt-1 mb-1.5" />
            </div>

            {/* 2-Column x 3-Row Attribute Grid (Left: PAC, SHO, PAS | Right: DRI, DEF, PHY) */}
            <div className="relative grid grid-cols-2 items-center gap-x-2 sm:gap-x-4 w-full mt-0.5 py-0.5 px-0.5">
              {/* Vertical Center Divider Line */}
              <div className="absolute left-1/2 top-0.5 bottom-0.5 -translate-x-1/2 w-[1px] bg-[#6b4c12]/50" />

              {/* Left Column: PAC, SHO, PAS */}
              <div className="space-y-1 sm:space-y-1.5 pr-1.5 sm:pr-2">
                {leftStats.map((st) => (
                  <div
                    key={st.label}
                    className="flex items-center justify-center gap-1.5 sm:gap-2 leading-none"
                  >
                    <span className="text-xs sm:text-[14px] font-black text-[#141005] tabular-nums min-w-[18px] text-right">
                      {st.value}
                    </span>
                    <span className="text-[9.5px] sm:text-[11px] font-bold text-[#241c08] uppercase tracking-wide min-w-[24px] text-left">
                      {st.label}
                    </span>
                  </div>
                ))}
              </div>

              {/* Right Column: DRI, DEF, PHY */}
              <div className="space-y-1 sm:space-y-1.5 pl-1.5 sm:pl-2">
                {rightStats.map((st) => (
                  <div
                    key={st.label}
                    className="flex items-center justify-center gap-1.5 sm:gap-2 leading-none"
                  >
                    <span className="text-xs sm:text-[14px] font-black text-[#141005] tabular-nums min-w-[18px] text-right">
                      {st.value}
                    </span>
                    <span className="text-[9.5px] sm:text-[11px] font-bold text-[#241c08] uppercase tracking-wide min-w-[24px] text-left">
                      {st.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
