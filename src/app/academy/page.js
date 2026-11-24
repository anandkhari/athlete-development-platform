"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, User, BarChart3, Trophy } from "lucide-react";
import AthleteNavbar from "@/components/athletes/AthleteNavbar";
import AthleteFooter from "@/components/athletes/AthleteFooter";
import AthleteFifaCard from "@/components/athletes/AthleteFifaCard";

export default function LipsAcademyLandingPage() {
  const [featuredAthletes, setFeaturedAthletes] = useState([]);
  const [sportCounts, setSportCounts] = useState({
    football: 0,
    swimming: 0,
    khokho: 0,
    badminton: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFeatured() {
      try {
        const res = await fetch("/api/athletes?limit=6");
        if (res.ok) {
          const json = await res.json();
          setFeaturedAthletes(json.athletes || []);
          if (json.filterCounts?.sport) {
            setSportCounts(json.filterCounts.sport);
          }
        }
      } catch (err) {
        console.error("Failed to load featured athletes:", err);
      } finally {
        setLoading(false);
      }
    }
    loadFeatured();
  }, []);

  const sportsShowcase = [
    {
      sport: "football",
      title: "Football",
      athletesCount: `${sportCounts.football || 0} Athletes`,
      iconSvg: "⚽",
      imageUrl:
        "https://images.unsplash.com/photo-1769348193442-6d3b1655266d?auto=format&fit=crop&q=80&w=600",
    },
    {
      sport: "swimming",
      title: "Swimming",
      athletesCount: `${sportCounts.swimming || 0} Athletes`,
      iconSvg: "🏊",
      imageUrl:
        "https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&q=80&w=600",
    },
    {
      sport: "khokho",
      title: "Kho Kho",
      athletesCount: `${sportCounts.khokho || 0} Athletes`,
      iconSvg: "🏃",
      imageUrl:
        "https://assamtribune.com/h-upload/2023/03/21/1482058-img-20230321-wa0073.jpg",
    },
    {
      sport: "badminton",
      title: "Badminton",
      athletesCount: `${sportCounts.badminton || 0} Athletes`,
      iconSvg: "🏸",
      imageUrl:
        "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&q=80&w=600",
    },
  ];

  return (
    <div className="min-h-screen bg-[#061523] text-slate-100 font-sans selection:bg-[#05b292] selection:text-slate-950 flex flex-col">
      {/* 1. Header Navbar with New LIPS Brandmark */}
      <AthleteNavbar />

      <main className="flex-1">
        {/* 2. HERO SECTION */}
        <section className="relative isolate min-h-[560px] md:min-h-[600px] lg:min-h-[640px] flex items-center overflow-hidden bg-[#061523] border-b border-slate-800">
          {/* Athlete imagery & brand shapes container */}
          <div className="absolute right-0 top-0 bottom-0 w-full sm:w-[65%] lg:w-[58%] pointer-events-none overflow-hidden">
            {/* Yellow brand circle behind athletes */}
            <div className="absolute top-[8%] right-[16%] w-48 h-48 md:w-60 md:h-60 lg:w-72 lg:h-72 rounded-full bg-[#ffca28] opacity-95 z-0" />

            {/* Teal brand circle */}
            <div className="absolute -bottom-16 left-[5%] md:left-[8%] w-48 h-48 md:w-64 md:h-64 lg:w-72 lg:h-72 rounded-full bg-[#05bfa5] opacity-95 z-0" />

            {/* Athlete photograph - high clarity, unobstructed focus */}
            <img
              src="/hero-athletes.jpg"
              alt="Little India Public School young athletes training"
              className="absolute inset-0 w-full h-full object-cover object-[center_20%] z-[1]"
            />

            {/* Left-edge smooth fade into dark navy text section: ONLY on the left boundary! */}
            <div className="hidden sm:block absolute inset-y-0 left-0 w-32 md:w-48 lg:w-64 bg-gradient-to-r from-[#061523] via-[#061523]/70 to-transparent z-[2]" />

            {/* Mobile overlay: soft gradient so text is readable over image */}
            <div className="sm:hidden absolute inset-0 bg-gradient-to-t from-[#061523] via-[#061523]/80 to-[#061523]/40 z-[2]" />

            {/* Top edge soft blend */}
            <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#061523]/60 to-transparent z-[2]" />

            {/* Bottom edge soft blend */}
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#061523]/60 to-transparent z-[2]" />

            {/* Red geometric triangle in top right */}
            <div
              className="absolute top-0 right-0 w-24 h-24 sm:w-32 sm:h-32 lg:w-40 lg:h-40 bg-[#ef3340] z-[3]"
              style={{
                clipPath: "polygon(100% 0, 0 0, 100% 100%)",
              }}
            />
          </div>

          {/* Hero content */}
          <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-16 md:py-10 lg:py-12">
            <div className="max-w-[490px] space-y-3 sm:space-y-4">
              {/* Eyebrow */}
              <div className="inline-flex items-center gap-2">
                <span className="w-3.5 h-1 bg-[#05bfa5] rounded-full" />

                <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-widest text-white">
                  Little India Public School – Sports
                </span>
              </div>

              {/* Main heading */}
              <h1
                className="
        text-[2.15rem]
        sm:text-4xl
        lg:text-[3.35rem]
        font-black
        tracking-tight
        text-white
        leading-[1.02]
      "
              >
                Every athlete has a story.
                <span className="block">Every talent deserves</span>
                <span className="block text-[#ffca28]">to be seen.</span>
              </h1>

              {/* Description */}
              <p
                className="
        max-w-[450px]
        text-xs sm:text-[13px]
        text-slate-200
        font-normal
        leading-[1.45]
      "
              >
                Discover the young sporting talents of Little India Public
                School. Explore their profiles, celebrate their achievements and
                get to know the students behind every sporting journey.
              </p>

              {/* Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/athletes"
                  className="
            inline-flex items-center gap-2
            px-4 sm:px-5 py-2.5
            rounded-[10px]
            bg-[#05bfa5]
            hover:bg-[#00d0b3]
            text-[#061523]
            text-xs sm:text-[13px]
            font-extrabold
            shadow-lg shadow-[#05bfa5]/20
            transition-all duration-200
            hover:-translate-y-0.5
            active:scale-95
          "
                >
                  Discover Our Athletes
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <a
                  href="#sports"
                  className="
            inline-flex items-center gap-2
            px-4 sm:px-5 py-2.5
            rounded-[10px]
            border border-white/80
            text-white
            text-xs sm:text-[13px]
            font-bold
            hover:bg-white hover:text-[#061523]
            transition-all duration-200
          "
                >
                  Explore Sports
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 3. "OUR BELIEF" SECTION */}
        <section
          id="about"
          className="relative py-20 sm:py-24 bg-white text-slate-900 overflow-hidden border-b border-slate-200"
        >
          {/* Top-Right Yellow/Amber Geometric Triangle */}
          <div
            className="pointer-events-none absolute top-0 right-0 w-32 h-32 sm:w-44 sm:h-44 bg-[#f1b719]"
            style={{ clipPath: "polygon(100% 0, 0 0, 100% 100%)" }}
          />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
              {/* Left Column: Coach & Athletes Photography */}
              <div className="lg:col-span-6 relative">
                <div className="relative rounded-3xl overflow-hidden border border-slate-200 shadow-xl aspect-[4/3] group">
                  <img
                    src="/FootballCoach.png"
                    alt="LIPS Coach with Athletes"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                </div>
              </div>

              {/* Right Column: Narrative */}
              <div className="lg:col-span-6 space-y-5">
                <div className="inline-flex items-center gap-2">
                  <span className="w-3.5 h-0.5 bg-[#05b292] rounded-full" />
                  <span className="text-xs font-black uppercase tracking-widest text-[#05b292]">
                    Our Belief
                  </span>
                </div>

                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-950 leading-tight">
                  Beyond the classroom, a world of potential.
                </h2>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
                  At Little India Public School, we believe education extends
                  beyond the classroom. Sports teach discipline, teamwork,
                  confidence and resilience. Every student has a unique sporting
                  journey, and we believe that journey deserves to be
                  recognised.
                </p>

                <div className="pt-2">
                  <Link
                    href="/athletes"
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#05b292] hover:text-[#00c49f] transition-colors group"
                  >
                    <span>View all student athletes</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. "MEET OUR YOUNG ATHLETES" SHOWCASE (MULTI-COLOURED CARDS) */}
        <section className="py-20 sm:py-24 bg-[#04121d] border-b border-slate-800 relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            {/* Header Row */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2">
                  <span className="w-3.5 h-0.5 bg-[#05b292] rounded-full" />
                  <span className="text-xs font-black uppercase tracking-widest text-[#05b292]">
                    Meet Our Young Athletes
                  </span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
                  Meet our young athletes
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 font-medium max-w-xl">
                  Get to know the students representing Little India Public
                  School across different sports.
                </p>
              </div>

              <Link
                href="/athletes"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-slate-700 hover:border-[#05b292] bg-[#071d2b]/80 text-slate-200 hover:text-white text-xs font-bold transition-all shadow-sm w-fit"
              >
                <span>Explore All Athletes</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#05b292]" />
              </Link>
            </div>

            {/* 6 Multi-Coloured Cards Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
              {featuredAthletes.map((athlete, idx) => (
                <AthleteFifaCard
                  key={athlete.id || idx}
                  athlete={athlete}
                  className="w-full"
                />
              ))}
            </div>
          </div>
        </section>

        {/* 5. "DIFFERENT SPORTS, ONE COMMUNITY" */}
        <section
          id="sports"
          className="py-20 sm:py-24 bg-white text-slate-900 border-b border-slate-200"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              {/* Left Headline */}
              <div className="lg:col-span-4 space-y-4">
                <div className="inline-flex items-center gap-2">
                  <span className="w-3.5 h-0.5 bg-[#05b292] rounded-full" />
                  <span className="text-xs font-black uppercase tracking-widest text-[#05b292]">
                    Explore Sports
                  </span>
                </div>

                <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950 leading-tight">
                  Different sports. Different strengths. One community.
                </h2>

                <p className="text-xs sm:text-sm text-slate-600 font-normal leading-relaxed">
                  Discover the sports programmes at Little India Public School
                  and explore the young talents participating in each sport.
                </p>
              </div>

              {/* Right: 4 Sport Cards Grid */}
              <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
                {sportsShowcase.map((sp) => (
                  <Link
                    key={sp.sport}
                    href={`/athletes?sport=${sp.sport}`}
                    className="group relative rounded-3xl overflow-hidden aspect-[3/4] border border-slate-200 shadow-md hover:shadow-xl transition-all duration-300 flex flex-col justify-between p-4 hover:-translate-y-1"
                  >
                    {/* Background photo */}
                    <div
                      className="absolute inset-0 bg-cover bg-center group-hover:scale-105 transition-transform duration-500"
                      style={{ backgroundImage: `url('${sp.imageUrl}')` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20" />

                    {/* Top Icon */}
                    <div className="relative z-10 w-9 h-9 rounded-2xl bg-black/50 border border-white/20 backdrop-blur-md flex items-center justify-center text-lg shadow-sm">
                      {sp.iconSvg}
                    </div>

                    {/* Bottom Title & Link */}
                    <div className="relative z-10 flex items-end justify-between">
                      <div>
                        <h3 className="text-base font-black text-white group-hover:text-[#05b292] transition-colors">
                          {sp.title}
                        </h3>
                        <p className="text-[11px] font-bold text-slate-300">
                          {sp.athletesCount}
                        </p>
                      </div>
                      <div className="w-6 h-6 rounded-full bg-white/20 group-hover:bg-[#05b292] group-hover:text-black flex items-center justify-center text-white transition-colors">
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6. "MORE THAN A NAME, MORE THAN A SCORE" (VALUE PILLARS) */}
        <section className="py-20 sm:py-24 bg-[#f4f7f5] text-slate-900 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              {/* Left Column */}
              <div className="lg:col-span-5 space-y-3">
                <div className="inline-flex items-center gap-2">
                  <span className="w-3.5 h-0.5 bg-[#05b292] rounded-full" />
                  <span className="text-xs font-black uppercase tracking-widest text-[#05b292]">
                    Every Athlete Has An Identity
                  </span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-950 leading-tight">
                  More than a name. More than a score.
                </h2>
              </div>

              {/* Right Column: 3 Feature Cards */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
                {/* Pillar 1 */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs hover:border-[#05b292] transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-[#05b292]/15 text-[#05b292] flex items-center justify-center">
                    <User className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-950">
                    Athlete Profiles
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-normal">
                    A digital sporting identity that showcases each student's
                    sport, strengths and journey.
                  </p>
                </div>

                {/* Pillar 2 */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs hover:border-[#05b292] transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-[#05b292]/15 text-[#05b292] flex items-center justify-center">
                    <BarChart3 className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-950">
                    Performance Records
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-normal">
                    Recorded assessments that help track abilities and
                    development over time.
                  </p>
                </div>

                {/* Pillar 3 */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs hover:border-[#05b292] transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-[#05b292]/15 text-[#05b292] flex items-center justify-center">
                    <Trophy className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-950">
                    Achievements & Recognition
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-normal">
                    Celebrate milestones, participation and achievements that
                    make every athlete's journey special.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. "FOR PARENTS" RECOGNITION BANNER */}
        <section className="py-16 sm:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative rounded-3xl overflow-hidden border border-slate-800 bg-[#071d2b] shadow-2xl">
              {/* Corner Geometric Shapes */}
              {/* Bottom Left Teal Circle */}
              <div className="pointer-events-none absolute -bottom-16 -left-16 w-44 h-44 rounded-full bg-[#05b292] z-0" />

              {/* Top Right Yellow Triangle */}
              <div
                className="pointer-events-none absolute top-0 right-0 w-32 h-32 sm:w-40 sm:h-40 bg-[#f1b719] z-0"
                style={{ clipPath: "polygon(100% 0, 0 0, 100% 100%)" }}
              />

              <div className="grid grid-cols-1 lg:grid-cols-12 items-center relative z-10">
                {/* Left Text */}
                <div className="lg:col-span-7 p-8 sm:p-12 space-y-4">
                  <div className="inline-flex items-center gap-2">
                    <span className="w-3.5 h-0.5 bg-[#05b292] rounded-full" />
                    <span className="text-xs font-black uppercase tracking-widest text-[#05b292]">
                      For Parents
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white leading-tight">
                    Every child's journey deserves recognition.
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal max-w-xl">
                    Behind every young athlete is a story of effort, practice,
                    encouragement and growth. We want to give students a space
                    where their sporting identity can be celebrated and their
                    achievements remembered.
                  </p>
                </div>

                {/* Right Image: Supportive Clapping Parents */}
                <div className="lg:col-span-5 h-64 lg:h-full relative overflow-hidden min-h-[260px]">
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

      {/* 8. Institutional Footer */}
      <AthleteFooter />
    </div>
  );
}
