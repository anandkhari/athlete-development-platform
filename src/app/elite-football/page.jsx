"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Film,
  Activity,
  Waves,
  Trophy,
  BarChart3,
  Brain,
  Utensils,
  MessageCircle,
  Printer,
  ShieldCheck,
  Sparkles,
  Calendar,
} from "lucide-react";
import AthleteNavbar from "@/components/athletes/AthleteNavbar";
import AthleteFooter from "@/components/athletes/AthleteFooter";

const CURRICULUM_MODULES = [
  {
    count: "7",
    unit: "Sessions / Mo",
    title: "Technical & Tactical Turf Mastery",
    desc: "Age-banded drills (U10–U16): first touch, weak-foot control, 1v1 duels, rondos, passing lanes, and high-tempo small-sided games on artificial turf.",
    icon: Trophy,
    accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    count: "3",
    unit: "Matches / Mo",
    title: "Filmed & Analyzed Match Days",
    desc: "Refereed 7v7 / 9v9 competitive matches filmed on-pitch, paired with tactical game analysis and individual performance tracking.",
    icon: Film,
    accent: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    count: "2",
    unit: "Sessions / Mo",
    title: "Speed, Agility & Injury-Prevention S&C",
    desc: "Kid-safe bodyweight conditioning: agility ladders, deceleration mechanics, core stability, balance, and ankle/knee pre-hab.",
    icon: Activity,
    accent: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    count: "2",
    unit: "Sessions / Mo",
    title: "25m Pool Hydro-Recovery",
    desc: "Guided low-impact aquatic recovery and lung-capacity conditioning in our campus 25-metre swimming pool — an exclusive LIPS advantage.",
    icon: Waves,
    accent: "bg-cyan-50 text-cyan-700 border-cyan-200",
  },
  {
    count: "1",
    unit: "Session / Mo",
    title: "Monthly Assessment & Passport Update",
    desc: "Standardized height, weight, speed, agility, and 1–10 coach evaluations that update your child's live Digital Athlete Passport.",
    icon: BarChart3,
    accent: "bg-purple-50 text-purple-700 border-purple-200",
  },
  {
    count: "1",
    unit: "Session / Mo",
    title: "Film Review & Mindset Huddle",
    desc: "Guided video debrief reviewing match clips to build scanning habits, decision-making, teamwork, sleep, and home nutrition discipline.",
    icon: Brain,
    accent: "bg-rose-50 text-rose-700 border-rose-200",
  },
];

const RECOVERY_FUEL_ROTATION = [
  {
    day: "Every Session",
    item: "Electrolyte & Hydration Drink",
    detail: "Chilled lemon-salt-jaggery electrolyte or ORS hydration for warm-weather training.",
  },
  {
    day: "Day A",
    item: "Boiled Egg / Roasted Chana + Banana",
    detail: "Fast-absorbing carbs + lean protein for post-turf muscle repair.",
  },
  {
    day: "Day B",
    item: "Peanut / Sesame Chikki + Dates",
    detail: "Natural energy replenishment, iron, and healthy fats.",
  },
  {
    day: "Day C",
    item: "Steamed Sprouts / Sundal + Fresh Fruit",
    detail: "Plant protein, micronutrients, and clean recovery fiber.",
  },
  {
    day: "Day D",
    item: "Ragi Malt / Milk + Banana",
    detail: "Calcium-rich growth support tailored for active school athletes.",
  },
];

const COMPARISON_ROWS = [
  { feature: "Monthly Training Sessions", standard: "12 Sessions", elite: "16 Structured Sessions" },
  { feature: "Turf Coaching & Ball Mastery", standard: true, elite: true },
  { feature: "Refereed Match Days", standard: "Practice games", elite: "3 Filmed Match Days / mo" },
  { feature: "Tactical Match Video Analysis", standard: false, elite: "All 3 Matches Analyzed" },
  { feature: "Speed, Agility & Core S&C", standard: false, elite: "2 Dedicated Sessions / mo" },
  { feature: "25m Pool Hydro-Recovery", standard: false, elite: "2 Guided Sessions / mo" },
  { feature: "Post-Session Nutrition", standard: "Simple fruit snack", elite: "Pro Recovery Fuel + Electrolytes" },
  { feature: "Digital Athlete Passport & Ratings", standard: "Periodic", elite: "Monthly Assessment & Update" },
  { feature: "Film Review & Mindset Huddle", standard: false, elite: "Monthly Classroom Debrief" },
];

export default function EliteFootballPackagePage() {
  return (
    <div className="min-h-screen bg-[#f4f7f5] text-[#061523] font-sans flex flex-col print:bg-white">
      <div className="print:hidden">
        <AthleteNavbar />
      </div>

      <main className="flex-1">
        {/* 1. HERO PACKAGE BANNER */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#031926] via-[#062332] to-[#083a3e] text-white border-b border-slate-800">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-0 w-96 h-96 rounded-full bg-[#05b292]/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 w-24 h-24 sm:w-36 sm:h-36 bg-[#f1b719]"
            style={{ clipPath: "polygon(100% 0, 0 0, 100% 100%)" }}
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              {/* Left Pitch */}
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15">
                  <Sparkles className="w-3.5 h-3.5 text-[#f1b719]" />
                  <span className="text-[11px] font-black uppercase tracking-[0.16em] text-[#05bfa5]">
                    LIPS Sports Academy · Flagship Programme
                  </span>
                </div>

                <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-black tracking-[-0.03em] leading-[1.03] text-white">
                  Elite Football &amp; Match Analysis Package
                </h1>

                <p className="text-sm sm:text-lg text-slate-200 font-medium leading-relaxed max-w-2xl">
                  A complete 16-session monthly athlete development programme built on
                  professional academy standards — combining turf mastery, 3 filmed &amp;
                  analyzed matches, 25m pool recovery, S&amp;C agility, and Pro Recovery Fuel.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2 print:hidden">
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#05bfa5] hover:bg-[#00d4b7] text-[#061523] text-xs sm:text-sm font-black shadow-lg shadow-[#05bfa5]/25 transition-all"
                  >
                    <span>Enroll in Elite Football</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </Link>

                  <a
                    href={`https://wa.me/917994921304?text=${encodeURIComponent(
                      "Hi! I would like to know more about the ₹5,000/month Elite Football & Match Analysis Package at Little India Public School."
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-white/25 bg-white/8 hover:bg-white/15 text-white text-xs sm:text-sm font-bold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#05bfa5]" />
                    <span>Enquire on WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-xl border border-white/20 bg-white/5 hover:bg-white/12 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Brochure</span>
                  </button>
                </div>
              </div>

              {/* Right Pricing & Snapshot Card */}
              <div className="lg:col-span-5">
                <div className="rounded-3xl bg-white text-[#061523] p-6 sm:p-7 shadow-2xl border border-white/80 space-y-5">
                  <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-[0.14em] text-[#059669]">
                        All-Inclusive Monthly Plan
                      </span>
                      <div className="mt-1 flex items-baseline gap-1.5">
                        <span className="text-4xl sm:text-5xl font-black tracking-tight tabular-nums">
                          ₹5,000
                        </span>
                        <span className="text-sm font-bold text-slate-500">/ month</span>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#061523] text-[#fae18c] text-[11px] font-black uppercase tracking-wider">
                      16 Sessions
                    </span>
                  </div>

                  <ul className="space-y-2.5 text-xs sm:text-sm font-semibold text-slate-700">
                    {[
                      "7 Technical & Tactical Turf Sessions",
                      "3 Filmed & Professionally Analyzed Matches",
                      "2 Speed, Agility & Injury-Prevention S&C Sessions",
                      "2 Guided 25m Pool Hydro-Recovery Sessions",
                      "1 Monthly Assessment + Live Athlete Passport Update",
                      "1 Film Review & Athlete Mindset Huddle",
                      "Pro Recovery Fuel + Electrolytes Every Session",
                    ].map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#059669]" />
                      <span>4 Days / Week · Age Groups U10–U16</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. THE 16-SESSION MONTHLY CURRICULUM */}
        <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-[#05b292]" />
              <span className="text-[11px] font-black uppercase tracking-[0.16em] text-[#061523]">
                Monthly Training Architecture
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-[-0.03em] text-[#061523] leading-tight">
              16 purposeful sessions every single month.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 font-medium">
              Modeled on international youth football microcycles — balancing on-ball
              technique, real match analysis, physical conditioning, and aquatic recovery.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CURRICULUM_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  className="rounded-3xl bg-white border border-slate-200/80 ring-1 ring-inset ring-white/80 p-6 shadow-[0_12px_32px_-14px_rgba(6,21,35,0.08)] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${mod.accent}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-black text-[#061523] tabular-nums leading-none">
                          {mod.count}
                        </div>
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mt-0.5">
                          {mod.unit}
                        </div>
                      </div>
                    </div>

                    <h3 className="text-base font-black text-[#061523] leading-snug">
                      {mod.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {mod.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. PRO RECOVERY FUEL NUTRITION STRIP */}
        <section className="py-14 sm:py-16 bg-white border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.14em] text-[#059669]">
                  <Utensils className="w-4 h-4" />
                  <span>Included Every Session</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#061523]">
                  Pro Recovery Fuel &amp; Hydration Rotation
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 font-medium">
                  Growing athletes need real post-training recovery, not just a single snack.
                  Every Elite session includes clean hydration plus a rotating protein &amp;
                  energy pack.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {RECOVERY_FUEL_ROTATION.map((fuel) => (
                <div
                  key={fuel.day}
                  className="rounded-2xl bg-[#f4f7f5] border border-slate-200/80 p-4 space-y-1.5"
                >
                  <span className="inline-block px-2 py-0.5 rounded-md bg-[#061523] text-[#05bfa5] text-[10px] font-black uppercase tracking-wider">
                    {fuel.day}
                  </span>
                  <h3 className="text-xs sm:text-sm font-black text-[#061523] leading-snug pt-1">
                    {fuel.item}
                  </h3>
                  <p className="text-[11.5px] text-slate-600 leading-relaxed">
                    {fuel.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. STANDARD VS ELITE COMPARISON */}
        <section className="py-16 sm:py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#061523]">
              Standard Training vs. Elite Football Package
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-medium">
              Built for families who want match analysis, sports science, and measurable
              monthly progression.
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#061523] text-white text-xs font-extrabold uppercase tracking-wider">
                    <th className="py-4 px-5">Programme Feature</th>
                    <th className="py-4 px-5 text-center text-slate-300">Standard</th>
                    <th className="py-4 px-5 text-center text-[#05bfa5]">
                      Elite Package (₹5,000/mo)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-bold text-slate-800">{row.feature}</td>
                      <td className="py-3.5 px-5 text-center text-slate-500 font-medium">
                        {row.standard === true ? (
                          <Check className="w-4 h-4 text-slate-500 mx-auto" />
                        ) : row.standard === false ? (
                          <span className="text-slate-300">—</span>
                        ) : (
                          row.standard
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-center font-black text-[#061523] bg-emerald-50/35">
                        {row.elite === true ? (
                          <Check className="w-4 h-4 text-[#059669] stroke-[3] mx-auto" />
                        ) : (
                          <span className="text-[#059669]">{row.elite}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom Conversion Strip */}
          <div className="rounded-3xl bg-[#061523] text-white p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl print:hidden">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#05bfa5]">
                <ShieldCheck className="w-4 h-4" />
                <span>Limited Batch Size for Personal Attention</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black tracking-tight">
                Ready to elevate your child&apos;s game?
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                Reserve a spot in our Elite Football &amp; Match Analysis batch at Little
                India Public School, Malappuram.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#05bfa5] hover:bg-[#00d4b7] text-[#061523] text-xs sm:text-sm font-black shadow-lg transition-all"
              >
                <span>Register Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="tel:7994921304"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-white/25 bg-white/8 hover:bg-white/15 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <span>Call: 7994 921 304</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <div className="print:hidden">
        <AthleteFooter />
      </div>
    </div>
  );
}
