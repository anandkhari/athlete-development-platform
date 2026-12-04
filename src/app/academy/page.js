"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  User,
  BarChart3,
  Trophy,
  CheckCircle2,
  Phone,
  Sparkles,
  ChevronDown,
} from "lucide-react";
import AthleteNavbar from "@/components/athletes/AthleteNavbar";
import AthleteFooter from "@/components/athletes/AthleteFooter";
import AthleteFifaCard from "@/components/athletes/AthleteFifaCard";
import AcademyStatsBanner from "@/components/academy/AcademyStatsBanner";
import WorldClassFacilities from "@/components/academy/WorldClassFacilities";

function SportIcon({ sport, className = "w-4 h-4" }) {
  if (sport === "swimming") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" className={className}>
        <path d="M2 12c2.5-1.5 5.5-1.5 8 0s5.5 1.5 8 0 3.5-1 4-1.2" strokeLinecap="round" />
        <path d="M2 17c2.5-1.5 5.5-1.5 8 0s5.5 1.5 8 0 3.5-1 4-1.2" strokeLinecap="round" />
        <circle cx="12" cy="6" r="2.2" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (sport === "badminton") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
        <circle cx="12" cy="18" r="2.8" fill="currentColor" stroke="none" />
        <path d="M9.5 16L6 5h12l-3.5 11z" strokeLinejoin="round" />
      </svg>
    );
  }
  if (sport === "khokho") {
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

export default function LipsAcademyLandingPage() {
  const [featuredAthletes, setFeaturedAthletes] = useState([]);
  const [programmeTab, setProgrammeTab] = useState("all"); // 'all' | 'scholarship' | 'standard'
  const [programmeCounts, setProgrammeCounts] = useState({
    all: 0,
    scholarship: 0,
    standard: 0,
  });
  const [sportCounts, setSportCounts] = useState({
    football: 0,
    swimming: 0,
    khokho: 0,
    badminton: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadFeatured() {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/athletes?limit=6&programme=${encodeURIComponent(programmeTab)}`
        );
        if (res.ok && !cancelled) {
          const json = await res.json();
          setFeaturedAthletes(json.athletes || []);
          if (json.filterCounts?.sport) {
            setSportCounts(json.filterCounts.sport);
          }
          if (json.filterCounts?.programme) {
            setProgrammeCounts(json.filterCounts.programme);
          }
        }
      } catch (err) {
        console.error("Failed to load featured athletes:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadFeatured();
    return () => {
      cancelled = true;
    };
  }, [programmeTab]);

  const sportsShowcase = [
    {
      sport: "football",
      title: "Football",
      subtitle: "Turf drills, conditioning & match intelligence",
      athletesCount: sportCounts.football || 0,
      imageUrl:
        "https://images.unsplash.com/photo-1769348193442-6d3b1655266d?auto=format&fit=crop&q=80&w=700",
    },
    {
      sport: "swimming",
      title: "Swimming",
      subtitle: "25m lap training, stroke form & endurance",
      athletesCount: sportCounts.swimming || 0,
      imageUrl:
        "https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&q=80&w=700",
    },
    {
      sport: "khokho",
      title: "Kho Kho",
      subtitle: "Explosive sprints, agility & team reflexes",
      athletesCount: sportCounts.khokho || 0,
      imageUrl:
        "https://assamtribune.com/h-upload/2023/03/21/1482058-img-20230321-wa0073.jpg",
    },
    {
      sport: "badminton",
      title: "Badminton",
      subtitle: "Court footwork, precision & rally mastery",
      athletesCount: sportCounts.badminton || 0,
      imageUrl:
        "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&q=80&w=700",
    },
  ];

  const totalAthletes =
    (sportCounts.football || 0) +
    (sportCounts.swimming || 0) +
    (sportCounts.khokho || 0) +
    (sportCounts.badminton || 0);

  return (
    <div className="min-h-screen bg-[#061523] text-slate-100 font-sans selection:bg-[#05b292] selection:text-slate-950 flex flex-col">
      {/* 1. HEADER NAVBAR */}
      <AthleteNavbar />

      <main className="flex-1">
        {/* 2. CINEMATIC HERO SECTION */}
        <section className="relative isolate min-h-[calc(100vh-80px)] w-full flex items-center overflow-hidden bg-[#061523] border-b border-slate-800">
          {/* Full-screen background video */}
          <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden">
            <video
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              poster="/hero-athletes.jpg"
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover object-center z-[1] scale-[1.02]"
            >
              <source src="/hero.mp4" type="video/mp4" />
            </video>

            {/* Uniform dark overlay for text legibility */}
            <div className="absolute inset-0 bg-black/65 z-[2]" />

            {/* Signature Red Geometric Triangle in Top Right */}
            <div
              className="absolute top-0 right-0 w-24 h-24 sm:w-32 sm:h-32 lg:w-40 lg:h-40 bg-[#ef3340] z-[3]"
              style={{
                clipPath: "polygon(100% 0, 0 0, 100% 100%)",
              }}
            />
          </div>

          {/* Hero Content */}
          <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 md:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
              <div className="lg:col-span-8 space-y-6 sm:space-y-7">
                {/* Tactile Eyebrow Pill */}
                <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 shadow-lg">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#05bfa5] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#05bfa5]" />
                  </span>
                  <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.16em] text-white/95">
                    Little India Public School · Malappuram
                  </span>
                </div>

                {/* Main Display Heading */}
                <h1 className="text-[2.75rem] sm:text-6xl md:text-7xl font-black uppercase tracking-[-0.04em] text-white leading-[0.94] select-none">
                  <span className="block">EVERY TALENT</span>
                  <span className="block mt-1 sm:mt-1.5">
                    <span>DESERVES </span>
                    <span
                      className="inline-block"
                      style={{
                        color: "transparent",
                        WebkitTextStroke: "2.5px #ffffff",
                      }}
                    >
                      TO BE SEEN.
                    </span>
                  </span>
                </h1>

                {/* Lead Copy */}
                <p className="text-base sm:text-xl text-slate-200 font-medium tracking-tight leading-relaxed max-w-2xl">
                  World-class sports facilities, structured coaching, and verified
                  digital athlete passports — built to nurture every student&apos;s
                  sporting journey from day one.
                </p>

                {/* CTA Buttons */}
                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  <Link
                    href="/athletes"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#05bfa5] hover:bg-[#00d4b7] text-[#061523] text-xs sm:text-sm font-black shadow-lg shadow-[#05bfa5]/25 transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
                  >
                    <span>Discover Our Athletes</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </Link>

                  <a
                    href="#facilities"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/30 bg-white/8 backdrop-blur-md text-white text-xs sm:text-sm font-bold hover:bg-white hover:text-[#061523] transition-all duration-200"
                  >
                    <span>Explore Facilities</span>
                  </a>
                </div>
              </div>

             
              
            </div>
          </div>

          {/* Scroll Cue */}
          <a
            href="#about"
            aria-label="Scroll down"
            className="hidden sm:inline-flex items-center gap-1.5 absolute bottom-6 left-1/2 -translate-x-1/2 z-10 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-300/80 hover:text-white transition-colors"
          >
            <span>Scroll</span>
            <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
          </a>
        </section>

        {/* 2B. ACADEMY IMPACT STATS BANNER (4-TILE REFERENCE STYLE) */}
        <AcademyStatsBanner totalAthletes={totalAthletes} />

        {/* 3. "OUR BELIEF" SECTION */}
        <section
          id="about"
          className="relative py-20 sm:py-24 bg-white text-slate-900 overflow-hidden border-b border-slate-200"
        >
          {/* Subtle architectural radial mesh */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_8%_20%,rgba(5,178,146,0.06),transparent_40%),radial-gradient(circle_at_90%_80%,rgba(241,183,25,0.06),transparent_40%)]"
          />

          {/* Top-Right Yellow/Amber Geometric Triangle */}
          <div
            className="pointer-events-none absolute top-0 right-0 w-28 h-28 sm:w-40 sm:h-40 bg-[#f1b719]"
            style={{ clipPath: "polygon(100% 0, 0 0, 100% 100%)" }}
          />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
              {/* Left Column: Coach & Athletes Photography + Floating Glassmorphic Badge */}
              <div className="lg:col-span-6 relative">
                <div className="relative rounded-3xl overflow-hidden border border-slate-200/90 ring-1 ring-inset ring-white/80 shadow-[0_20px_50px_-15px_rgba(6,21,35,0.18)] aspect-[4/3] group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/FootballCoach.png"
                    alt="LIPS Coach with Athletes"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#061523]/70 via-transparent to-transparent" />

                  {/* Floating Glassmorphic Telemetry Badge */}
                  <div className="absolute bottom-4 left-4 right-4 sm:right-auto rounded-2xl bg-white/92 backdrop-blur-md border border-white/70 px-4 py-3 shadow-xl flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#061523] text-[#05bfa5] flex items-center justify-center font-black text-base tabular-nums shrink-0">
                      5+
                    </div>
                    <div className="leading-tight">
                      <div className="text-xs font-black text-[#061523]">
                        Years of Coaching Expertise
                      </div>
                      <div className="text-[11px] font-medium text-slate-600">
                        Structured mentorship across 4 sports
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Narrative */}
              <div className="lg:col-span-6 space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200/80">
                  <span className="w-2 h-2 rounded-full bg-[#05b292]" />
                  <span className="text-[11px] font-black uppercase tracking-[0.16em] text-[#061523]">
                    Our Belief
                  </span>
                </div>

                <h2 className="text-3xl sm:text-4xl lg:text-[2.85rem] font-black tracking-[-0.03em] text-slate-950 leading-[1.06]">
                  Beyond the classroom, a world of potential.
                </h2>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-medium">
                  At Little India Public School, we believe education extends
                  beyond the classroom. Sports build discipline, teamwork,
                  confidence and resilience. Every student has a unique sporting
                  journey — and we give them the facilities, coaching, and
                  digital recognition to grow with pride.
                </p>

                {/* Proof Pills */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {[
                    "Dedicated Sport Coaches",
                    "Digital Athlete Passports",
                    "Character & Discipline",
                  ].map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#f4f7f5] border border-slate-200/80 text-xs font-bold text-slate-800"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#05b292]" />
                      <span>{item}</span>
                    </span>
                  ))}
                </div>

                <div className="pt-2">
                  <Link
                    href="/athletes"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#061523] hover:bg-[#0d273e] text-white text-xs sm:text-sm font-bold shadow-md transition-all group"
                  >
                    <span>View All Student Athletes</span>
                    <ArrowRight className="w-4 h-4 text-[#05bfa5] group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3B. WORLD-CLASS SPORTS FACILITIES & AMENITIES */}
        <WorldClassFacilities sportCounts={sportCounts} />

        {/* 4. "MEET OUR YOUNG ATHLETES" SHOWCASE */}
        <section className="py-20 sm:py-24 bg-[#04121d] border-b border-slate-800 relative overflow-hidden">
          {/* Stadium floodlight glow & subtle architectural grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(5,178,146,0.14),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(241,183,25,0.08),transparent_50%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:48px_48px]"
          />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            {/* Header Row + Quick Batch Switcher */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 sm:mb-10">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/8 border border-white/12">
                  <Sparkles className="w-3.5 h-3.5 text-[#f1b719]" />
                  <span className="text-[11px] font-black uppercase tracking-[0.16em] text-[#05bfa5]">
                    Official Athlete Passports
                  </span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-black tracking-[-0.03em] text-white leading-tight">
                  Meet our young athletes
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 font-medium max-w-xl">
                  Tap any player card to open their full Athlete Passport with
                  ratings, radar profile, and physical metrics.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {/* Batch Filter Switcher: All / Scholarship / Standard Batch */}
                <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/8 border border-white/12 w-fit">
                  {[
                    { key: "all", label: "All", count: programmeCounts.all },
                    { key: "scholarship", label: "Scholarship", count: programmeCounts.scholarship },
                    { key: "standard", label: "Standard", count: programmeCounts.standard },
                  ].map((tab) => {
                    const active = programmeTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setProgrammeTab(tab.key)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          active
                            ? "bg-[#05b292] text-[#061523] font-black shadow-sm"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {tab.label}
                        {tab.count > 0 ? ` (${tab.count})` : ""}
                      </button>
                    );
                  })}
                </div>

                <Link
                  href={`/athletes${programmeTab !== "all" ? `?programme=${programmeTab}` : ""}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/15 hover:border-[#05b292] bg-white/5 hover:bg-[#05b292]/15 text-white text-xs font-bold transition-all shadow-sm w-fit"
                >
                  <span>Explore All Athletes</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#05bfa5]" />
                </Link>
              </div>
            </div>

            {/* 6 FIFA Cards Grid with Shimmer Loading Skeletons */}
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="aspect-[360/560] rounded-3xl bg-white/5 border border-white/10 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
                {featuredAthletes.map((athlete, idx) => (
                  <AthleteFifaCard
                    key={athlete.id || idx}
                    athlete={athlete}
                    className="w-full"
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 5. "DIFFERENT SPORTS, ONE COMMUNITY" */}
        <section
          id="sports"
          className="relative py-20 sm:py-24 bg-white text-slate-900 border-b border-slate-200 overflow-hidden"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              {/* Left Headline */}
              <div className="lg:col-span-4 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200/80">
                  <span className="w-2 h-2 rounded-full bg-[#05b292]" />
                  <span className="text-[11px] font-black uppercase tracking-[0.16em] text-[#061523]">
                    Explore Sports
                  </span>
                </div>

                <h2 className="text-3xl sm:text-4xl font-black tracking-[-0.03em] text-slate-950 leading-[1.08]">
                  Different sports. Different strengths. One community.
                </h2>

                <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
                  Discover the 4 sports programmes at Little India Public School
                  and explore the student-athletes training in each discipline.
                </p>

                <Link
                  href="/athletes"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-[#05b292] hover:text-[#048f75] transition-colors pt-1"
                >
                  <span>Browse Full Roster</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Right: 4 Elevated Sport Pathway Cards */}
              <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {sportsShowcase.map((sp) => (
                  <Link
                    key={sp.sport}
                    href={`/athletes?sport=${sp.sport}`}
                    className="group relative rounded-3xl overflow-hidden aspect-[3/4.1] border border-slate-200 shadow-[0_12px_30px_-12px_rgba(6,21,35,0.2)] hover:shadow-[0_20px_40px_-14px_rgba(5,178,146,0.35)] hover:border-[#05b292]/60 transition-all duration-300 flex flex-col justify-between p-4 hover:-translate-y-1.5"
                  >
                    {/* Background photo */}
                    <div
                      className="absolute inset-0 bg-cover bg-center group-hover:scale-105 transition-transform duration-500"
                      style={{ backgroundImage: `url('${sp.imageUrl}')` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#061523]/92 via-[#061523]/45 to-[#061523]/20" />

                    {/* Top Custom SVG Sport Badge */}
                    <div className="relative z-10 flex items-center justify-between">
                      <div className="w-9 h-9 rounded-2xl bg-white/15 border border-white/25 backdrop-blur-md flex items-center justify-center text-[#05bfa5] shadow-sm">
                        <SportIcon sport={sp.sport} className="w-4 h-4" />
                      </div>
                      {sp.athletesCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#061523]/70 backdrop-blur-md border border-white/15 text-[10px] font-bold text-white tabular-nums">
                          {sp.athletesCount}
                        </span>
                      )}
                    </div>

                    {/* Bottom Title, Subtitle & Arrow */}
                    <div className="relative z-10 space-y-2">
                      <div>
                        <h3 className="text-base sm:text-lg font-black text-white group-hover:text-[#05bfa5] transition-colors leading-tight">
                          {sp.title}
                        </h3>
                        <p className="text-[11px] font-medium text-slate-300 leading-snug mt-1 line-clamp-2">
                          {sp.subtitle}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-white/15">
                        <span className="text-[10.5px] font-bold text-slate-200 tabular-nums">
                          View Squad
                        </span>
                        <div className="w-6 h-6 rounded-full bg-white/20 group-hover:bg-[#05b292] group-hover:text-[#061523] flex items-center justify-center text-white transition-colors">
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6. "MORE THAN A NAME, MORE THAN A SCORE" (BENTO CARDS WITH MINI-UI PREVIEWS) */}
        <section className="relative py-20 sm:py-24 bg-[#f4f7f5] text-slate-900 border-b border-slate-200 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(5,178,146,0.08),transparent_40%)]"
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3 mb-12">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200/90 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-[#05b292]" />
                <span className="text-[11px] font-black uppercase tracking-[0.16em] text-[#061523]">
                  Every Athlete Has An Identity
                </span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-[-0.03em] text-slate-950 leading-[1.06]">
                More than a name. More than a score.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 font-medium">
                Every student receives a structured digital sporting passport
                that captures their physical growth, skill progression, and
                strengths.
              </p>
            </div>

            {/* 3 High-Craft Bento Cards with Tactile Mini-UI Previews */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Pillar 1: Digital Athlete Passport */}
              <div className="rounded-3xl border border-slate-200/80 ring-1 ring-inset ring-white/80 bg-white p-6 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.08)] flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#05b292]/15 text-[#05b292] flex items-center justify-center">
                    <User className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <h3 className="text-base font-black text-slate-950">
                    Digital Athlete Passports
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    A verified sporting identity showcasing each student&apos;s
                    sport, age group, physical metrics, and playing profile.
                  </p>
                </div>

                {/* Tactile Mini-UI Preview */}
                <div className="rounded-2xl bg-[#061523] p-3.5 text-white space-y-2.5 border border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#05b292]/25 border border-[#05bfa5]/40 text-[#05bfa5] flex items-center justify-center text-xs font-black">
                        MR
                      </div>
                      <div className="leading-tight">
                        <div className="text-xs font-bold">Student Athlete</div>
                        <div className="text-[10px] text-slate-400">
                          Football · Midfielder · U14
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-[#05b292] text-[#061523] text-[11px] font-black tabular-nums">
                      78 OVR
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 pt-1 text-center">
                    <div className="rounded-lg bg-white/8 py-1.5">
                      <div className="text-[11px] font-black tabular-nums">13 yrs</div>
                      <div className="text-[9px] text-slate-400">Age</div>
                    </div>
                    <div className="rounded-lg bg-white/8 py-1.5">
                      <div className="text-[11px] font-black tabular-nums">156 cm</div>
                      <div className="text-[9px] text-[#05bfa5]">+2.5 cm</div>
                    </div>
                    <div className="rounded-lg bg-white/8 py-1.5">
                      <div className="text-[11px] font-black tabular-nums">44 kg</div>
                      <div className="text-[9px] text-slate-400">Weight</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pillar 2: 6-Pillar Skill Analytics */}
              <div className="rounded-3xl border border-slate-200/80 ring-1 ring-inset ring-white/80 bg-white p-6 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.08)] flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#05b292]/15 text-[#05b292] flex items-center justify-center">
                    <BarChart3 className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <h3 className="text-base font-black text-slate-950">
                    Structured Skill Assessments
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Coach-evaluated athletic and technical ratings that reveal
                    strengths and guide focused development.
                  </p>
                </div>

                {/* Tactile Mini-UI Preview */}
                <div className="rounded-2xl bg-[#f8faf9] border border-slate-200/80 p-3.5 space-y-2.5">
                  {[
                    { label: "Pace & Speed", val: 82 },
                    { label: "Dribbling & Control", val: 81 },
                    { label: "Passing Accuracy", val: 78 },
                  ].map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between text-[11px] font-bold">
                        <span className="text-slate-700">{row.label}</span>
                        <span className="text-[#061523] tabular-nums">{row.val}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#05b292]"
                          style={{ width: `${row.val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pillar 3: Recognition & Printable Reports */}
              <div className="rounded-3xl border border-slate-200/80 ring-1 ring-inset ring-white/80 bg-white p-6 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.08)] flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#05b292]/15 text-[#05b292] flex items-center justify-center">
                    <Trophy className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <h3 className="text-base font-black text-slate-950">
                    Recognition &amp; Printable Reports
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Celebrate milestones, share official passports with family,
                    and print clean performance reports anytime.
                  </p>
                </div>

                {/* Tactile Mini-UI Preview */}
                <div className="rounded-2xl bg-[#f8faf9] border border-slate-200/80 p-3.5 space-y-2">
                  <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200/80 px-3 py-2">
                    <span className="text-[11px] font-extrabold text-emerald-800">
                      Top Strength · Dribbling
                    </span>
                    <span className="text-[11px] font-black text-emerald-700 tabular-nums">
                      8.5/10
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-amber-50 border border-amber-200/80 px-3 py-2">
                    <span className="text-[11px] font-extrabold text-amber-800">
                      ★ Scholarship Pathway
                    </span>
                    <span className="text-[10px] font-bold text-amber-700">
                      Verified
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. "FOR PARENTS" RECOGNITION & CAMPUS CTA BANNER */}
        <section className="py-16 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative rounded-3xl overflow-hidden border border-slate-800 bg-[#071d2b] shadow-2xl">
              {/* Corner Geometric Shapes */}
              <div className="pointer-events-none absolute -bottom-16 -left-16 w-44 h-44 rounded-full bg-[#05b292] z-0" />
              <div
                className="pointer-events-none absolute top-0 right-0 w-32 h-32 sm:w-40 sm:h-40 bg-[#f1b719] z-0"
                style={{ clipPath: "polygon(100% 0, 0 0, 100% 100%)" }}
              />

              <div className="grid grid-cols-1 lg:grid-cols-12 items-center relative z-10">
                {/* Left Text & Actions */}
                <div className="lg:col-span-7 p-8 sm:p-12 space-y-5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15">
                    <span className="w-2 h-2 rounded-full bg-[#05bfa5]" />
                    <span className="text-[11px] font-black uppercase tracking-[0.16em] text-[#05bfa5]">
                      For Parents &amp; Families
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white leading-tight">
                    Every child&apos;s journey deserves recognition.
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal max-w-xl">
                    Behind every young athlete is a story of effort, practice,
                    encouragement and growth. Give your child a space where
                    their sporting identity is nurtured with world-class
                    facilities and celebrated every step of the way.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href="/athletes"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#05bfa5] hover:bg-[#00d4b7] text-[#061523] text-xs sm:text-sm font-black shadow-lg shadow-[#05bfa5]/20 transition-all"
                    >
                      <span>Explore Athlete Passports</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>

                    <a
                      href="tel:7994921304"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 bg-white/8 hover:bg-white/15 text-white text-xs sm:text-sm font-bold transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#05bfa5]" />
                      <span>Call Campus: 7994 921 304</span>
                    </a>
                  </div>
                </div>

                {/* Right Image: Supportive Clapping Parents */}
                <div className="lg:col-span-5 h-64 lg:h-full relative overflow-hidden min-h-[280px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/parents.png"
                    alt="Parents clapping and cheering"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#071d2b] via-transparent to-transparent lg:block hidden" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071d2b] via-transparent to-transparent lg:hidden block" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 8. INSTITUTIONAL FOOTER */}
      <AthleteFooter />
    </div>
  );
}
