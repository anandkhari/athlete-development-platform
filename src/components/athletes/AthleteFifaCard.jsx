"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Maps athlete theme or sport to color styling
 */
function getCardThemeStyles(athlete) {
  const t = (athlete.theme || "").toLowerCase();
  const sport = (athlete.sport || athlete.primary_sport || "").toLowerCase();

  if (t === "yellow" || t === "amber") {
    return {
      gradient: "from-[#f59e0b] via-[#d97706]/90 to-[#04121d]",
      border: "border-[#f59e0b]/70 group-hover:border-[#fbbf24]",
      glow: "from-[#f59e0b]/30",
      accentText: "text-[#fbbf24]",
      statLabel: "text-amber-200/80",
    };
  }

  if (t === "lime" || t === "olive") {
    return {
      gradient: "from-[#84cc16] via-[#65a30d]/90 to-[#04121d]",
      border: "border-[#84cc16]/70 group-hover:border-[#a3e635]",
      glow: "from-[#84cc16]/30",
      accentText: "text-[#a3e635]",
      statLabel: "text-lime-200/80",
    };
  }

  if (t === "cyan" || t === "sky" || sport.includes("swim")) {
    return {
      gradient: "from-[#0ea5e9] via-[#0284c7]/90 to-[#04121d]",
      border: "border-[#0ea5e9]/70 group-hover:border-[#38bdf8]",
      glow: "from-[#0ea5e9]/30",
      accentText: "text-[#38bdf8]",
      statLabel: "text-cyan-200/80",
    };
  }

  if (t === "orange" || t === "tangerine" || sport.includes("kho")) {
    return {
      gradient: "from-[#f97316] via-[#ea580c]/90 to-[#04121d]",
      border: "border-[#f97316]/70 group-hover:border-[#fb923c]",
      glow: "from-[#f97316]/30",
      accentText: "text-[#fb923c]",
      statLabel: "text-orange-200/80",
    };
  }

  if (t === "blue" || t === "royal" || sport.includes("badminton")) {
    return {
      gradient: "from-[#2563eb] via-[#1d4ed8]/90 to-[#04121d]",
      border: "border-[#2563eb]/70 group-hover:border-[#60a5fa]",
      glow: "from-[#2563eb]/30",
      accentText: "text-[#60a5fa]",
      statLabel: "text-blue-200/80",
    };
  }

  if (t === "teal" || t === "mint") {
    return {
      gradient: "from-[#05b292] via-[#0d9488]/90 to-[#04121d]",
      border: "border-[#05b292]/70 group-hover:border-[#2dd4bf]",
      glow: "from-[#05b292]/30",
      accentText: "text-[#2dd4bf]",
      statLabel: "text-teal-200/80",
    };
  }

  // Fallback defaults to Yellow / Amber
  return {
    gradient: "from-[#f59e0b] via-[#d97706]/90 to-[#04121d]",
    border: "border-[#f59e0b]/70 group-hover:border-[#fbbf24]",
    glow: "from-[#f59e0b]/30",
    accentText: "text-[#fbbf24]",
    statLabel: "text-amber-200/80",
  };
}

/**
 * Returns sport-specific stats for the 5-column footer
 */
function getSportStats(athlete) {
  const sport = (athlete.sport || athlete.primary_sport || "football").toLowerCase();
  const pos = (athlete.position || "").toUpperCase();

  // 1. Football Goalkeeper
  if (sport.includes("foot") && (pos === "GK" || pos.includes("GOAL"))) {
    return [
      { label: "DIV", value: athlete.stats?.div || 80 },
      { label: "HAN", value: athlete.stats?.han || 77 },
      { label: "KIC", value: athlete.stats?.kic || 74 },
      { label: "REF", value: athlete.stats?.ref || 81 },
      { label: "POS", value: athlete.stats?.pos || 76 },
    ];
  }

  // 2. Football Outfield
  if (sport.includes("foot") || sport.includes("soccer")) {
    return [
      { label: "PAC", value: athlete.stats?.pac || 85 },
      { label: "DRI", value: athlete.stats?.dri || 83 },
      { label: "SHO", value: athlete.stats?.sho || 80 },
      { label: "PAS", value: athlete.stats?.pas || 78 },
      { label: "PHY", value: athlete.stats?.phy || 76 },
    ];
  }

  // 3. Swimming
  if (sport.includes("swim")) {
    return [
      { label: "FRE", value: athlete.stats?.fre || 78 },
      { label: "BAC", value: athlete.stats?.bac || 76 },
      { label: "BRE", value: athlete.stats?.bre || 74 },
      { label: "BUT", value: athlete.stats?.but || 72 },
      { label: "END", value: athlete.stats?.end || 80 },
    ];
  }

  // 4. Kho Kho
  if (sport.includes("kho")) {
    return [
      { label: "SPD", value: athlete.stats?.spd || 77 },
      { label: "AGI", value: athlete.stats?.agi || 75 },
      { label: "TAG", value: athlete.stats?.tag || 72 },
      { label: "EVA", value: athlete.stats?.eva || 76 },
      { label: "STA", value: athlete.stats?.sta || 74 },
    ];
  }

  // 5. Badminton
  if (sport.includes("badminton") || sport.includes("racket")) {
    return [
      { label: "SM", value: athlete.stats?.sm || 78 },
      { label: "CL", value: athlete.stats?.cl || 76 },
      { label: "DR", value: athlete.stats?.dr || 79 },
      { label: "FT", value: athlete.stats?.ft || 74 },
      { label: "ST", value: athlete.stats?.st || 75 },
    ];
  }

  return [
    { label: "PAC", value: 80 },
    { label: "DRI", value: 78 },
    { label: "SHO", value: 75 },
    { label: "PAS", value: 77 },
    { label: "PHY", value: 79 },
  ];
}

/**
 * Returns sport icon or position text
 */
function getSportBadge(athlete) {
  const sport = (athlete.sport || athlete.primary_sport || "football").toLowerCase();
  const pos = athlete.position || "";

  if (sport.includes("foot") || sport.includes("soccer")) {
    return {
      subBadge: pos || "FW",
      iconSvg: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
          <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
          <polygon points="12,7 15,10 13.5,15 10.5,15 9,10" />
        </svg>
      ),
    };
  }

  if (sport.includes("swim")) {
    return {
      subBadge: null,
      iconSvg: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2">
          <path d="M2 18c2 1 4 1 6 0s4-1 6 0 4 1 6 0" />
          <path d="M2 21c2 1 4 1 6 0s4-1 6 0 4 1 6 0" />
          <circle cx="16" cy="6" r="2" />
          <path d="M6 13l4-2 3 3 5-3" />
        </svg>
      ),
    };
  }

  if (sport.includes("kho")) {
    return {
      subBadge: null,
      iconSvg: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2">
          <circle cx="14" cy="4" r="2" />
          <path d="m14 8-4 4 3 3-2 6" />
          <path d="M9 13l-4-1" />
          <path d="M15 10l3 3-1 4" />
        </svg>
      ),
    };
  }

  if (sport.includes("badminton")) {
    return {
      subBadge: null,
      iconSvg: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2">
          <circle cx="12" cy="19" r="2" />
          <path d="M7 6l10 0l-2 9l-6 0z" />
          <path d="M10 6v9" />
          <path d="M14 6v9" />
        </svg>
      ),
    };
  }

  return { subBadge: "ATH", iconSvg: null };
}

export default function AthleteFifaCard({ athlete, className }) {
  if (!athlete) return null;

  const rating = athlete.rating || athlete.overall_rating || 80;
  const sportStats = getSportStats(athlete);
  const { subBadge, iconSvg } = getSportBadge(athlete);
  const themeStyles = getCardThemeStyles(athlete);

  const sportLabel =
    athlete.sport_label ||
    (athlete.primary_sport
      ? athlete.primary_sport.charAt(0).toUpperCase() + athlete.primary_sport.slice(1)
      : athlete.sport || "Football");

  const ageCategory = athlete.age_category || athlete.category || "U16";
  const profileUrl = `/player/${athlete.id || "1"}`;

  return (
    <Link
      href={profileUrl}
      className={cn(
        "group relative block select-none cursor-pointer transition-all duration-300 transform hover:-translate-y-2 hover:scale-[1.02] focus:outline-none",
        className
      )}
    >
      {/* Outer Glow Halo on Hover */}
      <div
        className={cn(
          "absolute -inset-1 rounded-[30px] bg-gradient-to-b opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-500 pointer-events-none",
          themeStyles.glow,
          "to-transparent"
        )}
      />

      {/* Card Shield Container */}
      <div
        className={cn(
          "relative overflow-hidden rounded-[26px] border-[2px] bg-gradient-to-b shadow-2xl p-4 sm:p-4.5 flex flex-col justify-between aspect-[1/1.42] transition-all",
          themeStyles.gradient,
          themeStyles.border,
          "shadow-black/70"
        )}
      >
        {/* TOP ROW: Overall Rating & Position Badge */}
        <div className="relative z-10 flex justify-between items-start">
          <div className="flex flex-col items-center">
            <span className="text-3xl sm:text-4xl font-black tracking-tighter text-white leading-none drop-shadow-md">
              {rating}
            </span>
            {subBadge && (
              <span className="text-xs sm:text-sm font-black tracking-wider text-white/95 uppercase mt-0.5">
                {subBadge}
              </span>
            )}
            <div className="mt-1 text-white/95 drop-shadow-sm">
              {iconSvg}
            </div>
          </div>
        </div>

        {/* CENTER: Athlete Cutout Portrait */}
        <div className="relative z-10 my-auto flex items-center justify-center -mt-6">
          <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center">
            {athlete.photo_url ? (
              <img
                src={athlete.photo_url}
                alt={athlete.name}
                className="w-full h-full object-cover object-top drop-shadow-[0_12px_20px_rgba(0,0,0,0.7)] group-hover:scale-105 transition-transform duration-300"
                style={{
                  maskImage: "linear-gradient(to bottom, black 80%, transparent 100%)",
                  WebkitMaskImage: "linear-gradient(to bottom, black 80%, transparent 100%)",
                }}
              />
            ) : (
              <div className="w-28 h-28 rounded-full bg-slate-900/80 border-2 border-white/20 flex items-center justify-center text-4xl shadow-inner text-white">
                ⚽
              </div>
            )}
          </div>
        </div>

        {/* LOWER CRADLE: Name, Sport Category & 5-Column Stats */}
        <div className="relative z-10 rounded-2xl bg-[#04121d]/95 backdrop-blur-md p-3 text-center border border-white/10 shadow-lg">
          {/* Athlete Name */}
          <h3 className="text-sm sm:text-base font-black tracking-tight text-white leading-tight truncate px-1">
            {athlete.name}
          </h3>

          {/* Sport & Category */}
          <div className="text-[10px] sm:text-[11px] font-bold text-slate-300 tracking-wide uppercase mt-0.5">
            <span>{sportLabel}</span>
            <span className="mx-1.5 opacity-60">|</span>
            <span>{ageCategory}</span>
          </div>

          {/* Thin Divider Line */}
          <div className="w-full h-[1px] bg-slate-700/60 my-2" />

          {/* 5-Column FIFA Stat Matrix */}
          <div className="grid grid-cols-5 gap-0.5 text-center">
            {sportStats.map((stat, idx) => (
              <div key={idx} className="flex flex-col items-center">
                <span className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-tighter">
                  {stat.label}
                </span>
                <span className="text-xs sm:text-sm font-black text-white leading-tight">
                  {stat.value}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </Link>
  );
}
