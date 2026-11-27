"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

const FACILITIES = [
  {
    id: "swimming-pool",
    sportKey: "swimming",
    badge: "25m • Dedicated Lanes",
    eyebrow: "Aquatics Centre",
    title: "25m Swimming Pool",
    description:
      "A full 25-metre training pool built for stroke mechanics, endurance laps and water confidence — guided under close supervision at every session.",
    imageUrl:
      "https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&q=80&w=1000",
    specs: ["25m Training Pool", "Dedicated Lanes", "Supervised Sessions"],
    metricLabel: "Pool Length",
    metricValue: "25m",
    spanClass: "lg:col-span-7",
    accent: "text-[#05b292]",
  },
  {
    id: "football-turf",
    sportKey: "football",
    badge: "All-Weather Pitch",
    eyebrow: "Field & Turf",
    title: "Football Turf",
    description:
      "High-grip artificial football turf engineered for ball control, tactical drills, conditioning and competitive inter-school match play.",
    imageUrl:
      "https://images.unsplash.com/photo-1769348193442-6d3b1655266d?auto=format&fit=crop&q=80&w=1000",
    specs: ["Artificial Turf", "Skill & Match Zones", "Daily Coaching"],
    metricLabel: "Surface",
    metricValue: "Pro Turf",
    spanClass: "lg:col-span-5",
    accent: "text-[#05b292]",
  },
  {
    id: "badminton-courts",
    sportKey: "badminton",
    badge: "Marked Courts",
    eyebrow: "Racquet Sports",
    title: "Badminton Courts",
    description:
      "Well-marked badminton courts designed to sharpen footwork, reaction speed, net control and rally consistency across all age groups.",
    imageUrl:
      "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&q=80&w=1000",
    specs: ["Regulation Markings", "Footwork & Agility", "Singles & Doubles"],
    metricLabel: "Focus",
    metricValue: "Precision",
    spanClass: "lg:col-span-6",
    accent: "text-[#05b292]",
  },
  {
    id: "kho-kho-arena",
    sportKey: "khokho",
    badge: "Regulation Court",
    eyebrow: "Traditional Athletics",
    title: "Kho Kho Ground",
    description:
      "A dedicated Kho Kho playing arena with regulation poles built for explosive sprints, rapid dodges, sharp reflexes and team coordination.",
    imageUrl:
      "https://assamtribune.com/h-upload/2023/03/21/1482058-img-20230321-wa0073.jpg",
    specs: ["Regulation Poles", "Sprint & Chase Drills", "Team Strategy"],
    metricLabel: "Focus",
    metricValue: "Speed",
    spanClass: "lg:col-span-6",
    accent: "text-[#05b292]",
  },
];

const ACADEMY_STANDARDS = [
  {
    icon: Award,
    title: "5 Years of Coaching Expertise",
    detail: "Proven school sports programme",
  },
  {
    icon: Users,
    title: "Dedicated Sport Coaches",
    detail: "Focused batch-level mentoring",
  },
  {
    icon: ShieldCheck,
    title: "Safe Campus Environment",
    detail: "Supervised training & care",
  },
  {
    icon: Sparkles,
    title: "Structured Assessments",
    detail: "Digital progress tracking",
  },
];

export default function WorldClassFacilities({ sportCounts = {} }) {
  return (
    <section
      id="facilities"
      className="relative py-20 sm:py-24 bg-[#f4f7f5] text-slate-900 border-b border-slate-200 overflow-hidden"
    >
      {/* Layered architectural backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,rgba(5,178,146,0.09),transparent_42%),radial-gradient(circle_at_88%_85%,rgba(6,21,35,0.06),transparent_45%)]"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200/90 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-[#05b292]" />
              <span className="text-[11px] font-black uppercase tracking-[0.16em] text-[#061523]">
                World-Class Amenities
              </span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-black tracking-[-0.03em] text-slate-950 leading-[1.06]">
              Dedicated spaces built to unlock every athlete&apos;s potential.
            </h2>

            <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed">
              From our 25-metre swimming pool and football turf to dedicated
              badminton courts and Kho Kho ground, Little India Public School
              gives students the infrastructure to train with purpose.
            </p>
          </div>

          <Link
            href="/athletes"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#061523] hover:bg-[#0c263d] text-white text-xs sm:text-sm font-bold shadow-md transition-all w-fit"
          >
            <span>See Athletes In Action</span>
            <ArrowUpRight className="w-4 h-4 text-[#05b292]" />
          </Link>
        </div>

        {/* Asymmetric High-Craft Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
          {FACILITIES.map((facility) => {
            const count = sportCounts?.[facility.sportKey];
            return (
              <article
                key={facility.id}
                className={`${facility.spanClass} group relative rounded-3xl overflow-hidden bg-white border border-slate-200/80 ring-1 ring-inset ring-white/80 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.08)] hover:shadow-[0_20px_48px_-14px_rgba(6,21,35,0.16)] transition-all duration-300 flex flex-col`}
              >
                {/* Visual Top Media Frame */}
                <div className="relative h-56 sm:h-64 overflow-hidden bg-[#061523]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={facility.imageUrl}
                    alt={`${facility.title} at Little India Public School`}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#061523]/75 via-[#061523]/20 to-transparent" />

                  {/* Top-Left Floating Glassmorphic Telemetry Pill */}
                  <div className="absolute top-4 left-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-white/60 shadow-lg">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#05b292]" />
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#061523] tabular-nums">
                      {facility.badge}
                    </span>
                  </div>

                  {/* Top-Right Live Squad Pill (if available) */}
                  {typeof count === "number" && count > 0 && (
                    <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full bg-[#061523]/80 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white tabular-nums">
                      {count} Athletes
                    </div>
                  )}

                  {/* Bottom-Left Eyebrow + Title Over Photo */}
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
                    <div>
                      <div className="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#05bfa5]">
                        {facility.eyebrow}
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight">
                        {facility.title}
                      </h3>
                    </div>

                    <Link
                      href={`/athletes?sport=${facility.sportKey}`}
                      aria-label={`View ${facility.title} athletes`}
                      className="shrink-0 w-9 h-9 rounded-full bg-white/15 hover:bg-[#05b292] backdrop-blur-md border border-white/25 text-white hover:text-[#061523] flex items-center justify-center transition-colors"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-5 bg-white">
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                    {facility.description}
                  </p>

                  {/* Mini Spec Chips */}
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                    {facility.specs.map((spec) => (
                      <span
                        key={spec}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px] font-semibold text-slate-700"
                      >
                        <CheckCircle2 className="w-3 h-3 text-[#05b292] shrink-0" />
                        <span>{spec}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Academy Standards Strip */}
        <div className="mt-8 rounded-2xl bg-[#061523] border border-slate-800 p-5 sm:p-6 shadow-xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {ACADEMY_STANDARDS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#05b292]/15 border border-[#05b292]/30 text-[#05bfa5] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-white leading-snug">
                      {item.title}
                    </h4>
                    <p className="text-[11.5px] text-slate-400 mt-0.5">
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
