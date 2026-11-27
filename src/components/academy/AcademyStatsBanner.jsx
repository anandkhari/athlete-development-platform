"use client";

import React, { useEffect, useRef, useState } from "react";

function useCountUp(target, duration = 1200, active = false) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return;

    let frameId;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic for snappy, confident athletic counter motion
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration, active]);

  return active ? value : target;
}

function StatTile({ tile, animate }) {
  const count = useCountUp(tile.value, tile.duration || 1100, animate);

  if (tile.variant === "solid") {
    return (
      <div className="group relative overflow-hidden bg-[#061523] aspect-[4/3] sm:aspect-[16/11] flex flex-col justify-end p-6 sm:p-7 lg:p-8 border border-slate-900 transition-transform duration-300 hover:-translate-y-0.5">
        {/* Subtle top-left LIPS teal geometric accent bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#05b292] via-[#05bfa5] to-transparent" />

        {/* Subtle architectural corner triangle */}
        <div
          className="pointer-events-none absolute top-0 right-0 w-14 h-14 bg-[#05b292]/15 transition-colors duration-300 group-hover:bg-[#05b292]/25"
          style={{ clipPath: "polygon(100% 0, 0 0, 100% 100%)" }}
        />

        <div className="relative z-10">
          <div className="font-heading text-5xl sm:text-6xl lg:text-[4.25rem] font-black tracking-[-0.04em] leading-none text-white tabular-nums">
            {count}
            {tile.suffix && <span>{tile.suffix}</span>}
          </div>
          <p className="mt-3 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-slate-300">
            {tile.label}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="group relative overflow-hidden bg-[#f1f4f6] aspect-[4/3] sm:aspect-[16/11] flex flex-col justify-end p-6 sm:p-7 lg:p-8 border border-slate-200/90 transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_12px_32px_-12px_rgba(6,21,35,0.12)]">
      {/* Subtle greyscale photography backdrop matching reference aesthetic */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={tile.imageUrl}
        alt={tile.imageAlt}
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center grayscale opacity-[0.16] group-hover:opacity-[0.22] group-hover:scale-105 transition-all duration-500"
      />

      {/* Soft light scrim so heavy typography stays razor-sharp */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#f4f7f8]/85 via-[#f4f7f8]/35 to-white/25" />

      {/* Bottom hover accent line */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#05b292] scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" />

      <div className="relative z-10">
        <div className="font-heading text-5xl sm:text-6xl lg:text-[4.25rem] font-black tracking-[-0.04em] leading-none text-[#061523] tabular-nums">
          {count}
          {tile.suffix && <span>{tile.suffix}</span>}
        </div>
        <p className="mt-3 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.18em] text-slate-600">
          {tile.label}
        </p>
      </div>
    </div>
  );
}

export default function AcademyStatsBanner({ totalAthletes = 90 }) {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const athleteMilestone = Math.max(90, totalAthletes || 90);

  const tiles = [
    {
      id: "sports",
      variant: "solid",
      value: 4,
      suffix: "",
      label: "Sports Offered",
      duration: 700,
    },
    {
      id: "athletes",
      variant: "photo",
      value: athleteMilestone,
      suffix: "+",
      label: "Active Athletes",
      imageUrl: "/hero-athletes.jpg",
      imageAlt: "Little India Public School active student athletes",
      duration: 1200,
    },
    {
      id: "expertise",
      variant: "photo",
      value: 5,
      suffix: "",
      label: "Years of Expertise",
      imageUrl: "/FootballCoach.png",
      imageAlt: "LIPS Sports Academy coaching expertise",
      duration: 850,
    },
    {
      id: "pool",
      variant: "photo",
      value: 25,
      suffix: "m",
      label: "Swimming Pool",
      imageUrl:
        "https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&q=80&w=900",
      imageAlt: "25-metre swimming pool training lanes",
      duration: 1000,
    },
  ];

  return (
    <section
      ref={sectionRef}
      aria-label="Little India Sports Academy Highlights"
      className="relative bg-white py-12 sm:py-16 lg:py-20 border-b border-slate-200 overflow-hidden"
    >
      {/* Subtle architectural grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:48px_48px] opacity-[0.28] [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_80%)]"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Compact Eyebrow Strip */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7 sm:mb-9">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200/80">
              <span className="w-2 h-2 rounded-full bg-[#05b292]" />
              <span className="text-[11px] font-black uppercase tracking-[0.16em] text-[#061523]">
                World-Class Sports Facilities
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-950 leading-tight">
              Built for young champions at Little India Public School.
            </h2>
          </div>

          <a
            href="#facilities"
            className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#05b292] hover:text-[#048f75] transition-colors shrink-0"
          >
            Explore Our Amenities ↓
          </a>
        </div>

        {/* 4-Tile Reference-Inspired Impact Banner */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {tiles.map((tile) => (
            <StatTile key={tile.id} tile={tile} animate={inView} />
          ))}
        </div>
      </div>
    </section>
  );
}
