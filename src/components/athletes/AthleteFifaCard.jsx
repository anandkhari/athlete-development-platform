"use client";

import React, { useId } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { getPlayerProfileUrl } from "@/lib/playerSlug";
import { buildSwimmingCardSummary } from "@/lib/swimmingMetrics";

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
  const breathHold = toNum(raw.breath_hold);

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
    breathHold,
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
  const spd = speed !== null ? Math.round(speed * 10) : null;
  const sta = stamina !== null ? Math.round(stamina * 10) : null;
  const brh = breathHold !== null ? Math.round(breathHold * 10) : null;

  const isSwimRaw = breathHold !== null && sho === null && pas === null && dri === null && def === null;
  const validPillars = isSwimRaw
    ? [spd, sta, brh].filter((v) => v !== null)
    : [pac, sho, pas, dri, def, phy].filter((v) => v !== null);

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
      spd: spd !== null ? spd : "—",
      sta: sta !== null ? sta : "—",
      brh: brh !== null ? brh : "—",
    },
  };
}

/**
 * Returns sport-specific stats arranged into Left and Right columns
 * matching the classic FUT stat matrix.
 * Uses only real backend values (shows "—" when a stat has not been recorded yet).
 */
function getSixSportStats(athlete, computedStats) {
  const sport = (athlete.sport || athlete.primary_sport || "football").toLowerCase();
  const pos = (athlete.position || "").toUpperCase();
  const s = computedStats || athlete.stats || {};

  // 1. Swimming (Speed, Stamina, Breath Hold)
  if (sport.includes("swim")) {
    return {
      left: [
        { label: "SPD", value: s.spd ?? s.pac ?? "—" },
        { label: "STA", value: s.sta ?? s.phy ?? "—" },
      ],
      right: [
        { label: "BRH", value: s.brh ?? "—" },
      ],
    };
  }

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
  if (sport.includes("swim")) return "SWIM";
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
  const iconSize = "w-[9.5cqw] h-[9.5cqw]";

  if (sport.includes("swim")) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${iconSize} fill-none stroke-[#e0f2fe] drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]`}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-label="Swimming"
      >
        <path d="M2 10c2.5-1.5 5.5-1.5 8 0s5.5 1.5 8 0 3.5-1 4-1.2" />
        <path d="M2 15c2.5-1.5 5.5-1.5 8 0s5.5 1.5 8 0 3.5-1 4-1.2" />
        <path d="M2 20c2.5-1.5 5.5-1.5 8 0s5.5 1.5 8 0 3.5-1 4-1.2" />
        <circle cx="12" cy="4.5" r="2.2" fill="#e0f2fe" stroke="none" />
      </svg>
    );
  }

  if (sport.includes("kho")) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${iconSize} fill-none stroke-[#171206]`}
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
        className={`${iconSize} fill-none stroke-[#171206]`}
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
      className={`${iconSize} drop-shadow-[0_1px_1px_rgba(0,0,0,0.15)]`}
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

  const isSwimming = (athlete.sport || athlete.primary_sport || "")
    .toLowerCase()
    .includes("swim");

  const swimSummary = isSwimming ? buildSwimmingCardSummary(athlete.swim_records) : null;
  const computedFromRaw = calculateCardStatsFromRaw(athlete.raw_stats || athlete);
  const rating =
    swimSummary?.ovr ?? computedFromRaw?.rating ?? athlete.rating ?? athlete.overall_rating ?? "—";
  const { left: leftStats, right: rightStats } = getSixSportStats(
    athlete,
    computedFromRaw?.stats
  );
  const swimRows = swimSummary?.rows || [
    { key: "speed", label: "Speed", oldFormatted: "—", newFormatted: "—", improved: false },
    { key: "stamina", label: "Stamina", oldFormatted: "—", newFormatted: "—", improved: false },
    { key: "breath_hold", label: "Breath", oldFormatted: "—", newFormatted: "—", improved: false },
  ];
  const positionBadge = getPositionLabel(athlete);

  const profileUrl = getPlayerProfileUrl(athlete);
  const clipId = `fut-shield-clip-${uid}`;
  const boundsClipId = `fut-bounds-clip-${uid}`;

  return (
    <Link
      href={profileUrl}
      className={cn(
        "group relative block select-none cursor-pointer transition-all duration-300 transform hover:-translate-y-1.5 hover:scale-[1.02] active:scale-[0.98] focus:outline-none",
        className
      )}
    >
      {/* Ambient Hover Halo (Aqua/Ocean for Swimming, Gold for Football) */}
      <div
        className={cn(
          "absolute -inset-2 rounded-[36px] bg-gradient-to-b to-transparent opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-500 pointer-events-none",
          isSwimming
            ? "from-[#22d3ee]/45 via-[#0284c7]/25"
            : "from-[#fcd34d]/35 via-[#d97706]/20"
        )}
      />

      {/* Exact 360:520 ratio matching SVG viewBox + CSS Container Query for perfect scaling on every screen */}
      <div className="relative w-full aspect-[360/520] [container-type:inline-size] drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)]">
        {/* 1. SVG shield */}
        <svg
          viewBox="0 0 360 520"
          className="absolute inset-0 w-full h-full pointer-events-none"
          preserveAspectRatio="none"
        >
          <defs>
            <clipPath id={clipId}>
              <path d={FUT_INNER_SHIELD_PATH} />
            </clipPath>

            {/* Same inner shield, in 0–1 units, used to clip the HTML overlay */}
            <clipPath id={boundsClipId} clipPathUnits="objectBoundingBox">
              <path
                transform="scale(0.0027778 0.0019231)"
                d={FUT_INNER_SHIELD_PATH}
              />
            </clipPath>

            {isSwimming ? (
              <>
                {/* Silver / Ice Metallic Rim */}
                <linearGradient id={`shield-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f8fafc" />
                  <stop offset="24%" stopColor="#cbd5e1" />
                  <stop offset="48%" stopColor="#64748b" />
                  <stop offset="74%" stopColor="#e0f2fe" />
                  <stop offset="100%" stopColor="#475569" />
                </linearGradient>

                {/* Aqua / Ocean-Blue Surface */}
                <linearGradient id={`shield-surface-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="#0891b2" />
                  <stop offset="30%" stopColor="#0284c7" />
                  <stop offset="58%" stopColor="#0369a1" />
                  <stop offset="82%" stopColor="#0e7490" />
                  <stop offset="100%" stopColor="#082f49" />
                </linearGradient>

                {/* Water Caustic Light Rays */}
                <linearGradient id={`sun-ray-1-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#0e7490" stopOpacity="0.4" />
                  <stop offset="50%" stopColor="#a5f3fc" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#0284c7" stopOpacity="0.15" />
                </linearGradient>

                <linearGradient id={`sun-ray-2-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.35" />
                </linearGradient>

                {/* Deep Ocean Lower Cradle */}
                <linearGradient id={`lower-cradle-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0c4a6e" stopOpacity="0.95" />
                  <stop offset="50%" stopColor="#075985" stopOpacity="0.96" />
                  <stop offset="100%" stopColor="#082f49" stopOpacity="0.99" />
                </linearGradient>
              </>
            ) : (
              <>
                <linearGradient id={`shield-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff3b0" />
                  <stop offset="22%" stopColor="#eab308" />
                  <stop offset="48%" stopColor="#9a6b13" />
                  <stop offset="72%" stopColor="#fef08a" />
                  <stop offset="100%" stopColor="#85580a" />
                </linearGradient>

                <linearGradient id={`shield-surface-${uid}`} x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="#fae18c" />
                  <stop offset="30%" stopColor="#ecc04b" />
                  <stop offset="58%" stopColor="#d49e2a" />
                  <stop offset="82%" stopColor="#e7bd4b" />
                  <stop offset="100%" stopColor="#b07c18" />
                </linearGradient>

                <linearGradient id={`sun-ray-1-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#b47d17" stopOpacity="0.45" />
                  <stop offset="50%" stopColor="#fff7cc" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#d49e2a" stopOpacity="0.2" />
                </linearGradient>

                <linearGradient id={`sun-ray-2-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#92620e" stopOpacity="0.35" />
                </linearGradient>

                <linearGradient id={`lower-cradle-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f5d472" stopOpacity="0.95" />
                  <stop offset="50%" stopColor="#dfaf3b" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#bc881e" stopOpacity="0.98" />
                </linearGradient>
              </>
            )}
          </defs>

          <path d={FUT_SHIELD_PATH} fill={`url(#shield-rim-${uid})`} />

          <g clipPath={`url(#${clipId})`}>
            <rect x="0" y="0" width="360" height="520" fill={`url(#shield-surface-${uid})`} />
            <polygon points="90,228 360,30 360,110 165,228" fill={`url(#sun-ray-1-${uid})`} />
            <polygon points="150,228 360,110 360,180 230,228" fill={`url(#sun-ray-2-${uid})`} />
            <polygon
              points="40,228 315,15 360,30 90,228"
              fill={isSwimming ? "#cffafe" : "#fff6c2"}
              fillOpacity={isSwimming ? "0.18" : "0.22"}
            />
            <polygon
              points="220,228 360,160 360,228"
              fill={isSwimming ? "#082f49" : "#8c5d0b"}
              fillOpacity={isSwimming ? "0.32" : "0.25"}
            />
            <circle
              cx="75"
              cy="85"
              r="85"
              fill={isSwimming ? "#e0f2fe" : "#fffbeb"}
              fillOpacity={isSwimming ? "0.2" : "0.25"}
            />
            <rect x="0" y="228" width="360" height="292" fill={`url(#lower-cradle-${uid})`} />
            <line
              x1="22"
              y1="228"
              x2="338"
              y2="228"
              stroke={isSwimming ? "#38bdf8" : "#7c5610"}
              strokeWidth="2"
              strokeOpacity="0.65"
            />
            <line
              x1="22"
              y1="230"
              x2="338"
              y2="230"
              stroke={isSwimming ? "#e0f2fe" : "#fef08a"}
              strokeWidth="1.2"
              strokeOpacity="0.7"
            />
          </g>

          <path
            d={FUT_INNER_SHIELD_PATH}
            fill="none"
            stroke={`url(#shield-rim-${uid})`}
            strokeWidth="3.5"
          />

          <circle cx="18" cy="245" r="3" fill={isSwimming ? "#e0f2fe" : "#fffbeb"} opacity="0.9" />
          <circle cx="255" cy="482" r="3" fill={isSwimming ? "#e0f2fe" : "#fffbeb"} opacity="0.9" />
        </svg>

        {/* 2. Content layer, clipped to the inner shield so nothing touches the border */}
        <div
          className="absolute inset-0 flex flex-col pointer-events-none"
          style={{ clipPath: `url(#${boundsClipId})` }}
        >
          {/* UPPER CHAMBER (44%) */}
          <div className="relative h-[44%] w-full overflow-hidden">
            {/* Rating / position / sport icon: scales cleanly via cqw on every viewport */}
            <div className="absolute top-[25%] left-[10%] z-20 flex flex-col items-center w-[24%]">
              <span
                className={cn(
                  "text-[15.5cqw] font-extrabold tracking-tighter leading-[0.92] tabular-nums",
                  isSwimming ? "text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]" : "text-[#171206]"
                )}
              >
                {rating}
              </span>

              {positionBadge && (
                <span
                  className={cn(
                    "text-[6.2cqw] font-extrabold tracking-wider uppercase mt-[1.2cqw]",
                    isSwimming ? "text-[#bae6fd]" : "text-[#171206]"
                  )}
                >
                  {positionBadge}
                </span>
              )}

              <div
                className={cn(
                  "w-[14cqw] h-[1.5px] my-[2cqw]",
                  isSwimming ? "bg-[#7dd3fc]/60" : "bg-[#6b4c12]/60"
                )}
              />

              <div
                className={cn(
                  "flex items-center justify-center pt-[0.5cqw]",
                  isSwimming ? "text-[#e0f2fe]" : "text-[#171206]"
                )}
              >
                {getSportIcon(athlete)}
              </div>
            </div>

            {/* Portrait: clear, centered, and flush with the chamber divider */}
            <div className="absolute inset-y-0 right-[9%] left-[30%] z-10 flex items-end justify-center">
              {athlete.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={athlete.photo_url}
                  alt={athlete.name}
                  className="w-full h-[84%] object-contain object-bottom drop-shadow-[0_6px_12px_rgba(0,0,0,0.4)] group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-[90%] flex items-end justify-center">
                  <svg
                    viewBox="0 0 200 220"
                    className="w-[88%] h-[88%] drop-shadow-[0_8px_12px_rgba(0,0,0,0.35)] group-hover:scale-105 transition-transform duration-300"
                  >
                    <circle cx="100" cy="66" r="34" fill="#d99b66" />
                    <path
                      d="M66 58 C66 32 134 32 134 58 C130 44 114 40 100 42 C86 40 70 44 66 58 Z"
                      fill="#1e1b18"
                    />
                    <rect x="86" y="94" width="28" height="24" rx="8" fill="#c68853" />
                    <path
                      d="M32 220 C34 152 58 116 86 112 L100 124 L114 112 C142 116 166 152 168 220 Z"
                      fill="#18181b"
                    />
                    <path d="M55 175 L125 130 L132 138 L62 185 Z" fill="#dc2626" />
                    <path d="M65 198 L138 150 L144 157 L72 206 Z" fill="#dc2626" />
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

          {/* LOWER CRADLE (56%) */}
          <div
            className={cn(
              "relative z-20 h-[56%] w-full flex flex-col",
              isSwimming ? "px-[9.5%] pt-[4.5cqw] text-white" : "px-[12%] text-[#171206]"
            )}
          >
            {/* Safe band: strictly inside the straight-sided section of the shield */}
            <div
              className={cn(
                "min-h-0 w-full flex flex-col items-center",
                isSwimming ? "h-[74%] justify-start" : "h-[62%] justify-center"
              )}
            >
              <div className="text-center w-full">
                <h3
                  title={athlete.name}
                  className={cn(
                    "font-black tracking-tight leading-tight truncate px-[1.5cqw]",
                    isSwimming
                      ? cn(
                          "uppercase text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]",
                          (athlete.name || "").length > 16 ? "text-[5.7cqw]" : "text-[6.7cqw]"
                        )
                      : "text-[7.4cqw] text-[#141005]"
                  )}
                >
                  {athlete.name}
                </h3>
                <div
                  className={cn(
                    "mx-auto h-[1px]",
                    isSwimming
                      ? "w-[88%] bg-[#7dd3fc]/40 mt-[2.2cqw] mb-[3cqw]"
                      : "w-[82%] bg-[#785513]/40 mt-[2cqw] mb-[3cqw]"
                  )}
                />
              </div>

              {isSwimming ? (
                <div className="w-full space-y-[1.8cqw]">
                  <div className="grid grid-cols-[0.82fr_1.04fr_1.18fr] gap-x-[1.5cqw] items-center px-[2.6cqw] text-[2.7cqw] font-extrabold uppercase tracking-wider text-[#bae6fd] whitespace-nowrap">
                    <span className="text-left">Metric</span>
                    <span className="text-center">Old Record</span>
                    <span className="text-right">New Record</span>
                  </div>
                  {swimRows.map((row) => (
                    <div
                      key={row.key}
                      className="grid grid-cols-[0.82fr_1.04fr_1.18fr] gap-x-[1.5cqw] items-center bg-[#082f49]/75 border border-[#7dd3fc]/25 rounded-[2.2cqw] px-[2.6cqw] py-[1.9cqw] leading-none"
                    >
                      <span className="text-[3.7cqw] font-bold text-[#e0f2fe] truncate text-left">
                        {row.label}
                      </span>
                      <span className="text-[3.55cqw] font-semibold text-[#bae6fd]/85 text-center tabular-nums whitespace-nowrap">
                        {row.oldFormatted}
                      </span>
                      <span className="text-[3.7cqw] font-black text-white text-right tabular-nums whitespace-nowrap inline-flex items-center justify-end gap-[0.9cqw]">
                        <span>{row.newFormatted}</span>
                        {row.improved && (
                          <span className="text-[#34d399] text-[2.8cqw]" aria-label="Improved">
                            ▲
                          </span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="relative grid grid-cols-2 items-center gap-x-[4cqw] w-full py-[1cqw]">
                  <div className="absolute left-1/2 top-[1cqw] bottom-[1cqw] -translate-x-1/2 w-[1px] bg-[#6b4c12]/50" />

                  <div className="space-y-[2.6cqw] pr-[1.5cqw]">
                    {leftStats.map((st) => (
                      <div
                        key={st.label}
                        className="flex items-center justify-center gap-[2.4cqw] leading-none"
                      >
                        <span className="text-[7.2cqw] font-black text-[#141005] tabular-nums min-w-[9cqw] text-right">
                          {st.value}
                        </span>
                        <span className="text-[5.8cqw] font-bold text-[#241c08] uppercase tracking-wide min-w-[12cqw] text-left">
                          {st.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-[2.6cqw] pl-[1.5cqw]">
                    {rightStats.map((st) => (
                      <div
                        key={st.label}
                        className="flex items-center justify-center gap-[2.4cqw] leading-none"
                      >
                        <span className="text-[7.2cqw] font-black text-[#141005] tabular-nums min-w-[9cqw] text-right">
                          {st.value}
                        </span>
                        <span className="text-[5.8cqw] font-bold text-[#241c08] uppercase tracking-wide min-w-[12cqw] text-left">
                          {st.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
