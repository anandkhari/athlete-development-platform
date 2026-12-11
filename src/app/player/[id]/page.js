"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Download,
  Heart,
  Loader2,
  Menu,
  MessageCircle,
  Phone,
  Printer,
  Ruler,
  Scale,
  Share2,
  Sparkles,
  Timer,
  TrendingUp,
  Trophy,
  User,
  Users,
  X,
  Activity,
  Dumbbell,
} from "lucide-react";
import { generateAndShareStoryPoster } from "@/lib/storyCardGenerator";
import { getPlayerProfileUrl } from "@/lib/playerSlug";
import {
  buildSwimmingCardSummary,
  formatSwimSec,
  formatSwimMeters,
} from "@/lib/swimmingMetrics";

function SportBadgeIcon({ sportKey, className = "w-3.5 h-3.5" }) {
  if (sportKey === "swimming") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className={className}>
        <path d="M2 12c2.5-1.5 5.5-1.5 8 0s5.5 1.5 8 0 3.5-1 4-1.2" strokeLinecap="round" />
        <path d="M2 17c2.5-1.5 5.5-1.5 8 0s5.5 1.5 8 0 3.5-1 4-1.2" strokeLinecap="round" />
        <circle cx="12" cy="6" r="2.2" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (sportKey === "badminton") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
        <circle cx="12" cy="18" r="2.8" fill="currentColor" stroke="none" />
        <path d="M9.5 16L6 5h12l-3.5 11z" strokeLinejoin="round" />
      </svg>
    );
  }
  if (sportKey === "khokho") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className={className}>
        <circle cx="16" cy="4.5" r="2.2" fill="currentColor" stroke="none" />
        <path d="M7 20l3-5.5 4 2 2-5-4-2.5-3 2-3-2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className}>
      <circle cx="12" cy="12" r="9.5" />
      <polygon points="12,7.5 15.2,9.8 14,13.6 10,13.6 8.8,9.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function SixPillarRadar({ pillars }) {
  const cx = 135;
  const cy = 128;
  const maxR = 76;
  const levels = [0.25, 0.5, 0.75, 1];
  const count = pillars.length;

  const getPoint = (idx, ratio) => {
    const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const dataPoints = pillars.map((p, idx) => {
    const val = typeof p.value === "number" ? Math.min(100, Math.max(0, p.value)) : 0;
    return getPoint(idx, val / 100);
  });

  const polygonStr = dataPoints.map((pt) => pt.join(",")).join(" ");

  return (
    <svg viewBox="0 0 270 256" className="w-full max-w-[235px] sm:max-w-[260px] h-auto mx-auto">
      {/* Concentric Hex Grids */}
      {levels.map((lvl) => {
        const pts = pillars.map((_, idx) => getPoint(idx, lvl).join(",")).join(" ");
        return (
          <polygon
            key={lvl}
            points={pts}
            fill={lvl === 1 ? "#f8fafc" : "none"}
            stroke="#cbd5e1"
            strokeWidth={lvl === 1 ? "1.1" : "0.85"}
          />
        );
      })}

      {/* Radial Spokes */}
      {pillars.map((_, idx) => {
        const [x, y] = getPoint(idx, 1);
        return (
          <line
            key={idx}
            x1={cx}
            y1={cy}
            x2={x}
            y2={y}
            stroke="#e2e8f0"
            strokeWidth="0.9"
          />
        );
      })}

      {/* Filled Teal Data Polygon */}
      <polygon
        points={polygonStr}
        fill="rgba(16, 185, 129, 0.24)"
        stroke="#05b292"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Vertex Dots */}
      {dataPoints.map(([x, y], idx) => (
        <circle
          key={idx}
          cx={x}
          cy={y}
          r="3.8"
          fill="#05b292"
          stroke="#ffffff"
          strokeWidth="1.6"
        />
      ))}

      {/* Pillar Labels + Bold Scores */}
      {pillars.map((p, idx) => {
        const [lx, ly] = getPoint(idx, 1.32);
        const yOffset = idx === 0 ? -4 : idx === 3 ? 6 : 0;
        return (
          <g key={p.code} transform={`translate(${lx}, ${ly + yOffset})`}>
            <text
              x="0"
              y="-4"
              textAnchor="middle"
              className="fill-[#061523] text-[10.5px] font-extrabold tracking-wide"
            >
              {p.code}
            </text>
            <text
              x="0"
              y="10"
              textAnchor="middle"
              className="fill-[#061523] text-[11.5px] font-black tabular-nums"
            >
              {p.value ?? "—"}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function AthletePassportPage() {
  const params = useParams();
  const playerId = params?.id;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [copied, setCopied] = useState(false);
  const [posterBusy, setPosterBusy] = useState(false);
  const [posterSaved, setPosterSaved] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!playerId) return;
    let cancelled = false;

    async function loadPassport() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/athletes/${playerId}`);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json?.error || "Athlete passport not found.");
        }
        if (!cancelled) {
          setData(json);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load athlete passport.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadPassport();
    return () => {
      cancelled = true;
    };
  }, [playerId]);

  const handleShare = async () => {
    const canonicalPath = data?.athlete
      ? getPlayerProfileUrl(data.athlete)
      : "";
    const url =
      typeof window !== "undefined"
        ? canonicalPath
          ? `${window.location.origin}${canonicalPath}`
          : window.location.href
        : "";
    const playerName = data?.athlete?.name || "our student athlete";
    const sportLabel = data?.athlete?.sport_label || "Sports";
    const title = `${playerName} — Athlete Passport | LIPS Sports Academy`;
    const shareText = `Check out ${playerName}'s Official ${sportLabel} Athlete Passport at Little India Public School Sports Academy! 🏅`;

    try {
      if (navigator.share) {
        await navigator.share({ title, text: shareText, url });
      } else {
        await navigator.clipboard.writeText(`${shareText}\n${url}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2400);
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const handleDownloadStoryPoster = async () => {
    if (!data || posterBusy) return;
    setPosterBusy(true);
    try {
      const outcome = await generateAndShareStoryPoster(data);
      if (outcome === "downloaded" || outcome === "shared") {
        setPosterSaved(true);
        setTimeout(() => setPosterSaved(false), 2500);
      }
    } finally {
      setPosterBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f7f6] flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-8 h-8 animate-spin text-[#05b292]" />
        <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
          Loading Athlete Passport…
        </p>
      </div>
    );
  }

  if (error || !data?.athlete) {
    return (
      <div className="min-h-screen bg-[#f4f7f6] flex flex-col items-center justify-center px-6 text-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-[#061523] text-[#05b292] flex items-center justify-center font-black text-xl">
          L
        </div>
        <h1 className="text-xl font-black text-[#061523]">Athlete Passport Not Found</h1>
        <p className="text-sm text-slate-500 max-w-sm">
          {error || "This athlete profile could not be located."}
        </p>
        <Link
          href="/athletes"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#061523] text-white text-xs font-bold hover:bg-[#0d2840] transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-[#05b292]" />
          Back to Athletes
        </Link>
      </div>
    );
  }

  const { athlete, physical, performance, fitness_benchmarks: benchmarks } = data;
  const hasHeightDelta =
    typeof physical.height_delta_cm === "number" && physical.height_delta_cm !== 0;

  return (
    <div className="min-h-screen bg-[#f2f6f5] text-[#061523] font-sans pb-14 print:bg-white print:pb-0">
      {/* 1. CLEAN TOP HEADER BAR (Matches Approved Mobile Design) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 print:border-b-0">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/academy" className="flex items-center gap-2.5 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/lips-sports-academy-logo.png"
              alt="LIPS Sports Academy"
              className="w-9 h-9 object-contain shrink-0"
            />
            <div className="leading-tight truncate">
              <div className="text-sm sm:text-base font-black tracking-tight text-[#061523]">
                LIPS <span className="font-extrabold">Sports Academy</span>
              </div>
              <div className="text-[11px] font-medium text-slate-500 truncate">
                {athlete.institution_name}
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2 print:hidden">
            <Link
              href="/athletes"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Athletes
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print passport"
              title="Print Report"
              className="p-2 rounded-xl text-slate-600 hover:text-[#061523] hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-xl text-[#061523] hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Slide-Down Quick Nav Drawer */}
        {menuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 shadow-lg print:hidden">
            <div className="max-w-3xl mx-auto flex flex-col sm:flex-row sm:items-center gap-2 text-sm font-bold text-slate-800">
              <Link
                href="/academy"
                onClick={() => setMenuOpen(false)}
                className="px-3 py-2 rounded-xl hover:bg-slate-100"
              >
                Academy Home
              </Link>
              <Link
                href="/academy#facilities"
                onClick={() => setMenuOpen(false)}
                className="px-3 py-2 rounded-xl hover:bg-slate-100"
              >
                World-Class Facilities
              </Link>
              <Link
                href="/athletes"
                onClick={() => setMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-[#05b292] hover:bg-emerald-50"
              >
                Discover Athletes
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* MAIN PASSPORT CONTAINER */}
      <main className="max-w-3xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-6 space-y-4 sm:space-y-5">
        {/* 2. HERO ATHLETE PASSPORT BANNER + OVERLAPPING 4-COL CARD + SHARE CTA */}
        <section className="relative">
          {/* Dark Navy-to-Emerald Cutout Hero Card */}
          <div className="relative rounded-[26px] overflow-hidden bg-gradient-to-br from-[#031926] via-[#052330] to-[#07373c] shadow-[0_18px_40px_-16px_rgba(6,21,35,0.35)]">
            {/* Vibrant Emerald Radial Glow Behind Player Cutout */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 right-0 w-56 h-56 sm:w-72 sm:h-72 rounded-full bg-[#05b292]/35 blur-3xl"
            />
            {/* Subtle Diagonal Teal Light Beam Matching Approved Mockup */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                background:
                  "linear-gradient(155deg, transparent 48%, rgba(5,178,146,0.32) 68%, transparent 86%)",
              }}
            />

            {/* Top Split: Left Identity + Right Cutout Portrait */}
            <div className="relative z-10 grid grid-cols-12 items-end px-4 sm:px-7 pt-5 sm:pt-7 pb-14 sm:pb-16 gap-2 sm:gap-4">
              {/* Left Column: Identity */}
              <div className="col-span-7 sm:col-span-7 pb-2 space-y-2.5 sm:space-y-3">
                {/* Eyebrow Pill */}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/12">
                  <span className="w-2 h-2 rounded-full bg-[#10b981]" />
                  <span className="text-[11px] sm:text-xs font-bold text-white tracking-wide">
                    Athlete Passport
                  </span>
                </div>

                {/* Player Name & Academy */}
                <div>
                  <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white leading-[1.06] break-words">
                    {athlete.name}
                  </h1>
                  <p className="text-xs sm:text-sm font-medium text-slate-300 mt-1">
                    {athlete.academy_label}
                  </p>
                  {/* Signature Teal Accent Bar */}
                  <div className="w-7 h-1 rounded-full bg-[#10b981] mt-2.5" />
                </div>

                {/* Sport / Position / Age Category Pills */}
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-0.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#05b292]/15 border border-[#10b981]/60 text-[11px] sm:text-xs font-semibold text-white">
                    <SportBadgeIcon sportKey={athlete.sport_key} className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>{athlete.sport_label}</span>
                  </span>

                  {athlete.position && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/5 border border-white/20 text-[11px] sm:text-xs font-semibold text-slate-100">
                      {athlete.position}
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 border border-white/20 text-[11px] sm:text-xs font-semibold text-slate-100">
                    <Users className="w-3 h-3 text-[#10b981]" />
                    <span>{athlete.age_category}</span>
                  </span>
                </div>
              </div>

              {/* Right Column: Bright Unobstructed Athlete Cutout Standing Above Floating Card */}
              <div className="col-span-5 sm:col-span-5 flex items-end justify-end -mb-14 sm:-mb-16">
                {athlete.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={athlete.photo_url}
                    alt={athlete.name}
                    className="w-full max-w-[165px] sm:max-w-[225px] h-[195px] sm:h-[255px] object-contain object-bottom drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)] select-none"
                  />
                ) : (
                  <div className="w-28 h-36 sm:w-40 sm:h-48 mb-14 sm:mb-16 rounded-2xl bg-[#0a2b38]/80 border border-white/15 flex items-center justify-center text-4xl sm:text-5xl font-black text-[#05bfa5]">
                    {athlete.name?.charAt(0) || "A"}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Overlapping Floating White 4-Column Bio Card with Teal Icons */}
          <div className="relative z-20 -mt-11 sm:-mt-12 mx-3 sm:mx-6 rounded-2xl bg-white text-[#061523] shadow-[0_14px_34px_-10px_rgba(6,21,35,0.16)] border border-slate-100 grid grid-cols-4 divide-x divide-slate-200/80 py-3.5 sm:py-4">
            {/* Age */}
            <div className="px-1.5 sm:px-4 text-center flex flex-col items-center">
              <User className="w-4 h-4 sm:w-5 sm:h-5 text-[#059669] stroke-[2] mb-1.5" />
              <div className="text-sm sm:text-xl font-black tracking-tight tabular-nums leading-tight">
                {athlete.age_years !== null ? `${athlete.age_years} yrs` : "—"}
              </div>
              <div className="text-[10px] sm:text-xs font-medium text-slate-500 mt-0.5 truncate max-w-full">
                Age ({athlete.age_category})
              </div>
            </div>

            {/* Height */}
            <div className="px-1.5 sm:px-4 text-center flex flex-col items-center">
              <Ruler className="w-4 h-4 sm:w-5 sm:h-5 text-[#059669] stroke-[2] mb-1.5" />
              <div className="text-sm sm:text-xl font-black tracking-tight tabular-nums leading-tight">
                {physical.height_cm !== null ? `${physical.height_cm} cm` : "—"}
              </div>
              <div
                className={`text-[10px] sm:text-xs mt-0.5 truncate max-w-full ${
                  hasHeightDelta && physical.height_delta_cm > 0
                    ? "text-[#059669] font-semibold"
                    : "text-slate-500 font-medium"
                }`}
              >
                {hasHeightDelta
                  ? `${physical.height_delta_cm > 0 ? "+" : ""}${physical.height_delta_cm} cm`
                  : "Height"}
              </div>
            </div>

            {/* Weight */}
            <div className="px-1.5 sm:px-4 text-center flex flex-col items-center">
              <Scale className="w-4 h-4 sm:w-5 sm:h-5 text-[#059669] stroke-[2] mb-1.5" />
              <div className="text-sm sm:text-xl font-black tracking-tight tabular-nums leading-tight">
                {physical.weight_kg !== null ? `${physical.weight_kg} kg` : "—"}
              </div>
              <div className="text-[10px] sm:text-xs font-medium text-slate-500 mt-0.5">
                Weight
              </div>
            </div>

            {/* BMI */}
            <div className="px-1.5 sm:px-4 text-center flex flex-col items-center">
              <Heart className="w-4 h-4 sm:w-5 sm:h-5 text-[#059669] stroke-[2] mb-1.5" />
              <div className="text-sm sm:text-xl font-black tracking-tight tabular-nums leading-tight">
                {physical.bmi !== null ? physical.bmi : "—"}
              </div>
              <div className="text-[10px] sm:text-xs font-medium text-slate-500 mt-0.5">
                BMI
              </div>
            </div>
          </div>

          {/* Action Row: Share Passport + 9:16 Story Poster */}
          <div className="mt-4 px-3 sm:px-6 grid grid-cols-12 gap-2.5 print:hidden">
            <button
              type="button"
              onClick={handleShare}
              className="col-span-7 sm:col-span-7 inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-full bg-[#0d3740] hover:bg-[#092930] active:scale-[0.99] text-white text-xs sm:text-sm font-bold shadow-[0_10px_24px_-10px_rgba(13,55,64,0.55)] transition-all cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#10b981]" />
                  <span>Link Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-slate-200" />
                  <span>Share Passport</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadStoryPoster}
              disabled={posterBusy}
              className="col-span-5 sm:col-span-5 inline-flex items-center justify-center gap-1.5 py-3.5 px-3.5 rounded-full bg-white hover:bg-emerald-50 active:scale-[0.99] text-[#061523] border border-slate-200 hover:border-[#05b292]/50 text-xs sm:text-sm font-extrabold shadow-xs transition-all cursor-pointer disabled:opacity-60"
            >
              {posterBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#05b292]" />
                  <span>Creating…</span>
                </>
              ) : posterSaved ? (
                <>
                  <Check className="w-4 h-4 text-[#059669]" />
                  <span>Saved!</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 text-[#059669]" />
                  <span>Story Poster</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* 3. PERFORMANCE OVERVIEW CARD (Radar + Top Strengths + Growth Focus) */}
        {performance.has_ratings && (
          <section className="rounded-[22px] bg-white border border-slate-200/80 shadow-[0_8px_28px_-12px_rgba(6,21,35,0.08)] p-4 sm:p-6">
            {/* Header Row */}
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-base sm:text-lg font-black tracking-tight text-[#061523]">
                Performance Overview
              </h2>
              {performance.overall_rating !== null && (
                <div className="inline-flex items-baseline gap-1 px-3 py-1 rounded-xl bg-[#072030] text-white shadow-xs">
                  <span className="text-base sm:text-lg font-black tabular-nums leading-none">
                    {performance.overall_rating}
                  </span>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
                    OVR
                  </span>
                </div>
              )}
            </div>

            {/* 2-Column Split (Kept side-by-side on mobile just like approved mockup) */}
            <div className="grid grid-cols-12 gap-3 sm:gap-6 items-center">
              {/* Left: Hexagonal 6-Pillar Radar */}
              <div className="col-span-6 sm:col-span-6 pr-1 sm:pr-4 border-r border-slate-100">
                <SixPillarRadar pillars={performance.pillars} />
              </div>

              {/* Right: Top Strengths & Growth Focus */}
              <div className="col-span-6 sm:col-span-6 pl-1 sm:pl-2 space-y-4 sm:space-y-5">
                {/* Top Strengths */}
                <div className="space-y-1.5 sm:space-y-2">
                  <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#047857]">
                    <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#05b292] shrink-0" />
                    <span>Top Strengths</span>
                  </div>
                  <div className="space-y-1.5">
                    {performance.top_strengths.map((item) => (
                      <div
                        key={item.code}
                        className="flex items-center justify-between text-xs sm:text-sm"
                      >
                        <span className="font-medium text-slate-700 truncate pr-2">
                          {item.name}
                        </span>
                        <span className="font-black text-[#061523] tabular-nums">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Growth Focus */}
                <div className="space-y-1.5 sm:space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#b45309]">
                    <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0" />
                    <span>Growth Focus</span>
                  </div>
                  <div className="space-y-1.5">
                    {performance.growth_focus.map((item) => (
                      <div
                        key={item.code}
                        className="flex items-center justify-between text-xs sm:text-sm"
                      >
                        <span className="font-medium text-slate-700 truncate pr-2">
                          {item.name}
                        </span>
                        <span className="font-black text-[#061523] tabular-nums">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 3B. SWIMMING OLD RECORD VS NEW RECORD PROGRESS CARD */}
        {athlete.sport_key === "swimming" && (() => {
          const swimSummary = buildSwimmingCardSummary(performance.swim_records);
          if (!swimSummary) return null;
          return (
            <section className="rounded-[20px] bg-gradient-to-br from-[#082f49] via-[#075985] to-[#0c4a6e] text-white border border-cyan-400/30 shadow-[0_12px_30px_-12px_rgba(8,47,73,0.45)] p-4 sm:p-6 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm sm:text-base font-black tracking-tight text-white">
                    Swimming Progress · Old Record vs New Record
                  </h3>
                  <p className="text-[11px] sm:text-xs text-sky-200/80">
                    Measured pool timings &amp; maximum continuous distance
                  </p>
                </div>
                {swimSummary.ovr !== null && (
                  <span className="px-2.5 py-1 rounded-xl bg-white/15 border border-sky-300/30 text-xs font-black tabular-nums">
                    {swimSummary.ovr} OVR
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-12 items-center px-3 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-sky-200">
                  <span className="col-span-5">Metric</span>
                  <span className="col-span-3 text-center">Old Record</span>
                  <span className="col-span-4 text-right">New Record</span>
                </div>
                {swimSummary.rows.map((row) => (
                  <div
                    key={row.key}
                    className="grid grid-cols-12 items-center rounded-xl bg-[#062033]/65 border border-sky-300/20 px-3 py-2.5"
                  >
                    <div className="col-span-5">
                      <div className="text-xs sm:text-sm font-bold text-white">{row.label}</div>
                      <div className="text-[10px] text-sky-200/75">{row.unitLabel}</div>
                    </div>
                    <div className="col-span-3 text-center text-xs sm:text-sm font-semibold text-sky-200/85 tabular-nums">
                      {row.oldFormatted}
                    </div>
                    <div className="col-span-4 text-right flex items-center justify-end gap-1.5 tabular-nums">
                      <span className="text-sm sm:text-base font-black text-white">
                        {row.newFormatted}
                      </span>
                      {row.deltaLabel && (
                        <span
                          className={`text-[10px] sm:text-xs font-extrabold px-1.5 py-0.5 rounded-md ${
                            row.improved
                              ? "bg-emerald-400/20 text-emerald-300"
                              : "bg-white/10 text-sky-200"
                          }`}
                        >
                          {row.deltaLabel}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {Array.isArray(performance.swim_history) && performance.swim_history.length > 1 && (
                <div className="pt-3 border-t border-sky-300/20 space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-sky-200">
                    Yearly Test History ({performance.swim_history.length} Dates)
                  </div>
                  <div className="overflow-x-auto rounded-xl bg-[#062033]/55 border border-sky-300/15">
                    <table className="w-full text-xs text-left">
                      <thead className="text-[10px] uppercase text-sky-200/80 border-b border-sky-300/15">
                        <tr>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2 text-center">Speed</th>
                          <th className="px-3 py-2 text-center">Stamina</th>
                          <th className="px-3 py-2 text-right">Breath</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sky-300/10 tabular-nums">
                        {performance.swim_history.map((h) => (
                          <tr key={h.date}>
                            <td className="px-3 py-2 font-semibold text-sky-100 whitespace-nowrap">
                              {new Date(`${h.date}T00:00:00`).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </td>
                            <td className="px-3 py-2 text-center font-bold text-white">
                              {formatSwimSec(h.speed)}
                            </td>
                            <td className="px-3 py-2 text-center font-bold text-white">
                              {formatSwimMeters(h.stamina)}
                            </td>
                            <td className="px-3 py-2 text-right font-bold text-white">
                              {formatSwimSec(h.breath_hold)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          );
        })()}

        {/* 4. ATHLETIC RATINGS & TECHNICAL RATINGS */}
        {(performance.athletic_ratings.length > 0 ||
          performance.technical_ratings.length > 0) && (
          <section
            className={`grid gap-3 sm:gap-5 ${
              performance.athletic_ratings.length > 0 &&
              performance.technical_ratings.length > 0
                ? "grid-cols-2"
                : "grid-cols-1"
            }`}
          >
            {/* Athletic / Swimming Ratings */}
            {performance.athletic_ratings.length > 0 && (
              <div className="rounded-[20px] bg-white border border-slate-200/80 shadow-[0_8px_24px_-12px_rgba(6,21,35,0.08)] p-3.5 sm:p-5 space-y-3 sm:space-y-4">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-[#05b292] shrink-0" />
                  <h3 className="text-xs sm:text-base font-black tracking-tight text-[#061523]">
                    {athlete.sport_key === "swimming" ? "Swimming Ratings" : "Athletic Ratings"}
                  </h3>
                </div>

                <div className="space-y-2.5 sm:space-y-3">
                  {performance.athletic_ratings.map((item) => {
                    const pct = Math.min(100, Math.max(0, Math.round(item.score * 10)));
                    return (
                      <div
                        key={item.key}
                        className="grid grid-cols-12 items-center gap-1.5 sm:gap-2.5"
                      >
                        <span className="col-span-5 text-[11px] sm:text-xs font-semibold text-slate-700 truncate">
                          {item.name}
                        </span>
                        <div className="col-span-4 h-1.5 sm:h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#05b292] to-[#10b981]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="col-span-3 text-right text-[10.5px] sm:text-xs font-extrabold text-[#061523] tabular-nums whitespace-nowrap">
                          {Number(item.score).toFixed(1)}
                          <span className="text-slate-400 font-medium">/10</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Technical Ratings */}
            {performance.technical_ratings.length > 0 && (
              <div className="rounded-[20px] bg-white border border-slate-200/80 shadow-[0_8px_24px_-12px_rgba(6,21,35,0.08)] p-3.5 sm:p-5 space-y-3 sm:space-y-4">
                <div className="flex items-center gap-2">
                  <SportBadgeIcon
                    sportKey={athlete.sport_key}
                    className="w-4 h-4 sm:w-5 sm:h-5 text-[#05b292] shrink-0"
                  />
                  <h3 className="text-xs sm:text-base font-black tracking-tight text-[#061523]">
                    Technical Ratings
                  </h3>
                </div>

                <div className="space-y-2.5 sm:space-y-3">
                  {performance.technical_ratings.map((item) => {
                    const pct = Math.min(100, Math.max(0, Math.round(item.score * 10)));
                    return (
                      <div
                        key={item.key}
                        className="grid grid-cols-12 items-center gap-1.5 sm:gap-2.5"
                      >
                        <span className="col-span-5 text-[11px] sm:text-xs font-semibold text-slate-700 truncate">
                          {item.name}
                        </span>
                        <div className="col-span-4 h-1.5 sm:h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#05b292] to-[#10b981]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="col-span-3 text-right text-[10.5px] sm:text-xs font-extrabold text-[#061523] tabular-nums whitespace-nowrap">
                          {Number(item.score).toFixed(1)}
                          <span className="text-slate-400 font-medium">/10</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 5. FITNESS BENCHMARKS STRIP (Only Rendered When Recorded) */}
        {benchmarks && benchmarks.length > 0 && (
          <section className="rounded-[20px] bg-[#e9f6f2] border border-[#cdece3] px-4 py-3.5 sm:px-6 sm:py-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 pr-4 sm:border-r sm:border-[#b7e2d5]">
                <div className="w-9 h-9 rounded-full bg-white/80 border border-[#b7e2d5] flex items-center justify-center text-[#059669] shrink-0">
                  <Timer className="w-4 h-4 stroke-[2.2]" />
                </div>
                <div className="leading-tight">
                  <div className="text-xs sm:text-sm font-black text-[#061523]">
                    Fitness
                  </div>
                  <div className="text-xs sm:text-sm font-black text-[#061523]">
                    Benchmarks
                  </div>
                </div>
              </div>

              <div className="flex-1 grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-around gap-3 sm:gap-6">
                {benchmarks.map((b) => (
                  <div key={b.key} className="flex items-center gap-2.5">
                    <Dumbbell className="w-4 h-4 text-[#05b292] shrink-0" />
                    <div className="leading-tight">
                      <div className="text-[11px] font-semibold text-slate-600">
                        {b.label}
                      </div>
                      <div className="text-sm sm:text-base font-black text-[#061523] tabular-nums">
                        {b.value}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 6. ADMISSIONS & FREE TRIAL GROWTH BANNER (Inverted Clean Light Card) */}
        <section className="relative overflow-hidden rounded-[24px] bg-white text-[#061523] border border-slate-200/90 shadow-[0_14px_34px_-12px_rgba(6,21,35,0.1)] p-5 sm:p-7 print:hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 w-20 h-20 bg-[#f1b719]/90"
            style={{ clipPath: "polygon(100% 0, 0 0, 100% 100%)" }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-[#05b292]/10 blur-3xl"
          />

          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#05b292]/10 border border-[#05b292]/25">
              <Sparkles className="w-3.5 h-3.5 text-[#059669]" />
              <span className="text-[10.5px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-[#059669]">
                {athlete.academy_label} · {athlete.institution_name}
              </span>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-2xl font-black tracking-tight text-[#061523] leading-snug">
                Every young athlete deserves a stage like this.
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-xl">
                From dedicated coaching on our 25m pool and football turf to a
                verified digital passport that celebrates every milestone — this
                is where student potential turns into pride.
              </p>
            </div>

            {/* Facility Proof Chips */}
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {[
                "25m Swimming Pool",
                "Football Turf",
                "Badminton Courts",
                "Kho Kho Ground",
              ].map((item) => (
                <span
                  key={item}
                  className="px-2.5 py-1 rounded-lg bg-[#f3f8f6] border border-slate-200/80 text-[11px] font-semibold text-slate-700"
                >
                  {item}
                </span>
              ))}
            </div>

            {/* Primary Registration CTA + WhatsApp & Campus Links */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#061523] hover:bg-[#0d2840] text-white text-xs sm:text-sm font-black shadow-md shadow-[#061523]/20 transition-all"
              >
                <Sparkles className="w-4 h-4 text-[#05bfa5]" />
                <span>Create Your Child&apos;s Passport</span>
              </Link>

              <div className="grid grid-cols-2 sm:flex items-center gap-2">
                <a
                  href={`https://wa.me/917994921304?text=${encodeURIComponent(
                    `Hi! I saw ${athlete.name}'s Athlete Passport (${athlete.sport_label}) and would love to know more about the sports programme at Little India Public School.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[#061523] text-xs font-bold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#059669]" />
                  <span>WhatsApp Us</span>
                </a>

                <Link
                  href="/academy#facilities"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[#061523] text-xs font-bold transition-colors"
                >
                  <span>Explore Academy</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#059669]" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
