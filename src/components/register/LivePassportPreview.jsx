"use client";

import React from "react";
import { Heart, Ruler, Scale, User, Users } from "lucide-react";

const SPORT_LABELS = {
  football: "Football",
  swimming: "Swimming",
  khokho: "Kho Kho",
  badminton: "Badminton",
};

function SportIcon({ sportKey, className = "w-3.5 h-3.5" }) {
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

function formatPosition(rawPos) {
  if (!rawPos) return null;
  const u = String(rawPos).trim().toUpperCase();
  if (u === "FW" || u === "ST") return "Forward";
  if (u === "MID" || u === "MF") return "Midfielder";
  if (u === "DEF" || u === "DF" || u === "CB") return "Defender";
  if (u === "GK") return "Goalkeeper";
  return rawPos;
}

export default function LivePassportPreview({
  name,
  sport = "football",
  position = "",
  ageYears = null,
  ageCategory = "U14",
  heightCm = "",
  weightKg = "",
  photoPreviewUrl = null,
  statusLabel = "Live Preview",
}) {
  const displayName = (name || "").trim() || "Your Child's Name";
  const sportLabel = SPORT_LABELS[sport] || "Football";
  const formattedPos = sport === "football" ? formatPosition(position) : null;

  const h = heightCm ? Number(heightCm) : null;
  const w = weightKg ? Number(weightKg) : null;
  const bmi =
    h && w && h > 0 && w > 0 ? Number((w / ((h / 100) * (h / 100))).toFixed(1)) : null;

  return (
    <div className="relative">
      {/* Dark Navy-to-Emerald Cutout Hero Card */}
      <div className="relative rounded-[24px] overflow-hidden bg-gradient-to-br from-[#031926] via-[#052330] to-[#07373c] shadow-[0_20px_44px_-16px_rgba(6,21,35,0.45)] border border-slate-800/80">
        {/* Emerald radial glow behind cutout */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 right-0 w-48 h-48 rounded-full bg-[#05b292]/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            background:
              "linear-gradient(155deg, transparent 48%, rgba(5,178,146,0.32) 68%, transparent 86%)",
          }}
        />

        <div className="relative z-10 grid grid-cols-12 items-end px-5 pt-5 pb-12 gap-2">
          {/* Left Identity */}
          <div className="col-span-7 pb-1 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" />
              <span className="text-[10.5px] font-bold text-white tracking-wide">
                Athlete Passport · {statusLabel}
              </span>
            </div>

            <div>
              <div className="text-xl sm:text-2xl font-black tracking-tight text-white leading-tight break-words">
                {displayName}
              </div>
              <div className="text-xs font-medium text-slate-300 mt-0.5">
                LIPS Sports Academy
              </div>
              <div className="w-6 h-1 rounded-full bg-[#10b981] mt-2" />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#05b292]/15 border border-[#10b981]/60 text-[10.5px] font-semibold text-white">
                <SportIcon sportKey={sport} className="w-3 h-3 text-[#10b981]" />
                <span>{sportLabel}</span>
              </span>

              {formattedPos && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/8 border border-white/20 text-[10.5px] font-semibold text-slate-100">
                  {formattedPos}
                </span>
              )}

              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/8 border border-white/20 text-[10.5px] font-semibold text-slate-100">
                <Users className="w-2.5 h-2.5 text-[#10b981]" />
                <span>{ageCategory}</span>
              </span>
            </div>
          </div>

          {/* Right Portrait Preview */}
          <div className="col-span-5 flex items-end justify-end -mb-12">
            {photoPreviewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoPreviewUrl}
                alt={displayName}
                className="w-28 sm:w-32 h-36 sm:h-40 object-cover object-top rounded-t-2xl border-2 border-b-0 border-white/25 shadow-xl bg-[#0a2b38]"
              />
            ) : (
              <div className="w-24 sm:w-28 h-28 sm:h-32 mb-12 rounded-2xl bg-white/8 border border-white/15 flex flex-col items-center justify-center text-center p-2">
                <div className="w-10 h-10 rounded-full bg-[#05b292]/25 text-[#34d399] flex items-center justify-center font-black text-lg">
                  {displayName.charAt(0).toUpperCase()}
                </div>
                <span className="text-[9.5px] font-semibold text-slate-300 mt-1.5 leading-tight">
                  Photo appears here
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Overlapping Floating White 4-Column Card */}
      <div className="relative z-20 -mt-9 mx-3 rounded-2xl bg-white text-[#061523] shadow-[0_14px_30px_-10px_rgba(6,21,35,0.18)] border border-slate-100 grid grid-cols-4 divide-x divide-slate-200/80 py-3">
        <div className="px-1.5 text-center flex flex-col items-center">
          <User className="w-3.5 h-3.5 text-[#059669] mb-1" />
          <div className="text-xs sm:text-sm font-black tabular-nums leading-tight">
            {ageYears !== null ? `${ageYears} yrs` : "—"}
          </div>
          <div className="text-[9.5px] font-medium text-slate-500 mt-0.5">
            Age ({ageCategory})
          </div>
        </div>

        <div className="px-1.5 text-center flex flex-col items-center">
          <Ruler className="w-3.5 h-3.5 text-[#059669] mb-1" />
          <div className="text-xs sm:text-sm font-black tabular-nums leading-tight">
            {h ? `${h} cm` : "—"}
          </div>
          <div className="text-[9.5px] font-medium text-slate-500 mt-0.5">Height</div>
        </div>

        <div className="px-1.5 text-center flex flex-col items-center">
          <Scale className="w-3.5 h-3.5 text-[#059669] mb-1" />
          <div className="text-xs sm:text-sm font-black tabular-nums leading-tight">
            {w ? `${w} kg` : "—"}
          </div>
          <div className="text-[9.5px] font-medium text-slate-500 mt-0.5">Weight</div>
        </div>

        <div className="px-1.5 text-center flex flex-col items-center">
          <Heart className="w-3.5 h-3.5 text-[#059669] mb-1" />
          <div className="text-xs sm:text-sm font-black tabular-nums leading-tight">
            {bmi !== null ? bmi : "—"}
          </div>
          <div className="text-[9.5px] font-medium text-slate-500 mt-0.5">BMI</div>
        </div>
      </div>
    </div>
  );
}
