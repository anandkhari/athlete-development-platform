"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  AlertCircle,
} from "lucide-react";
import LivePassportPreview from "@/components/register/LivePassportPreview";
import { generateAndShareStoryPoster } from "@/lib/storyCardGenerator";
import { cn } from "@/lib/utils";

const SPORT_OPTIONS = [
  {
    key: "football",
    label: "Football",
    detail: "Artificial turf drills, conditioning & match play",
  },
  {
    key: "swimming",
    label: "Swimming",
    detail: "25m dedicated lanes, stroke form & endurance",
  },
  {
    key: "badminton",
    label: "Badminton",
    detail: "Marked courts, footwork & rally control",
  },
  {
    key: "khokho",
    label: "Kho Kho",
    detail: "Regulation court, sprint speed & team reflexes",
  },
];

const FOOTBALL_POSITIONS = [
  { value: "", label: "Coach will assign" },
  { value: "FW", label: "Forward (FW)" },
  { value: "MID", label: "Midfielder (MID)" },
  { value: "DEF", label: "Defender (DEF)" },
  { value: "GK", label: "Goalkeeper (GK)" },
];

const GRADE_OPTIONS = [
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
  "Grade 9",
  "Grade 10",
  "Grade 11",
  "Grade 12",
];

const FAQS = [
  {
    q: "What happens right after I submit this form?",
    a: "Our campus sports coordinator reviews your child's registration, confirms their batch timing on WhatsApp, and activates their Official Digital Athlete Passport.",
  },
  {
    q: "Do I need a photo or height/weight right now?",
    a: "No — Step 3 is completely optional. Coaches can also record your child's photo and physical measurements during their first campus session.",
  },
  {
    q: "Can beginners join without prior experience?",
    a: "Yes. Students are grouped by age category (U10, U12, U14, U16) and guided step-by-step by dedicated coaches for each sport.",
  },
];

function computeAgeFromDob(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age >= 3 && age <= 25 ? age : null;
}

function deriveCategory(dob, grade) {
  const age = computeAgeFromDob(dob);
  if (age !== null) {
    if (age <= 10) return "U10";
    if (age <= 12) return "U12";
    if (age <= 14) return "U14";
    return "U16";
  }
  const num = parseInt(String(grade || "").replace(/\D/g, ""), 10);
  if (!Number.isNaN(num)) {
    if (num <= 4) return "U10";
    if (num <= 6) return "U12";
    if (num <= 8) return "U14";
  }
  return "U14";
}

export default function AcademyRegistrationPage() {
  const [step, setStep] = useState(1); // 1 | 2 | 3
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [completedReg, setCompletedReg] = useState(null);
  const [posterBusy, setPosterBusy] = useState(false);

  const [form, setForm] = useState({
    primary_sport: "football",
    name: "",
    date_of_birth: "",
    gender: "male",
    grade_class: "Grade 6",
    position: "",
    guardian_name: "",
    guardian_relation: "Father",
    guardian_phone: "",
    guardian_email: "",
    medical_notes: "",
    height_cm: "",
    weight_kg: "",
    website_url: "", // hidden honeypot
  });

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState(null);

  const ageYears = useMemo(() => computeAgeFromDob(form.date_of_birth), [form.date_of_birth]);
  const ageCategory = useMemo(
    () => deriveCategory(form.date_of_birth, form.grade_class),
    [form.date_of_birth, form.grade_class]
  );

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError("");
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please choose a JPG, PNG, or WEBP photo.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Photo must be under 4 MB.");
      return;
    }
    setError("");
    setPhotoFile(file);
    const url = URL.createObjectURL(file);
    setPhotoPreviewUrl(url);
  };

  const validateStep1 = () => {
    if (form.name.trim().length < 2) {
      setError("Please enter your child's full name.");
      return false;
    }
    if (!form.date_of_birth || ageYears === null) {
      setError("Please enter a valid date of birth (ages 3 to 25).");
      return false;
    }
    if (!form.grade_class) {
      setError("Please select your child's grade.");
      return false;
    }
    setError("");
    return true;
  };

  const validateStep2 = () => {
    if (form.guardian_name.trim().length < 2) {
      setError("Please enter the parent or guardian's full name.");
      return false;
    }
    const digits = form.guardian_phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setError("Please enter a valid 10-digit WhatsApp / mobile number.");
      return false;
    }
    setError("");
    return true;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) setStep(3);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep1() || !validateStep2()) return;

    setSubmitting(true);
    setError("");

    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== null && v !== undefined) {
          fd.append(k, String(v));
        }
      });
      if (photoFile) {
        fd.append("photo", photoFile);
      }

      const res = await fetch("/api/register", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Could not complete registration.");
      }

      setCompletedReg(json.registration);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPoster = async () => {
    if (!completedReg || posterBusy) return;
    setPosterBusy(true);
    try {
      await generateAndShareStoryPoster({
        athlete: {
          name: completedReg.name,
          institution_name: "Little India Public School",
          sport_label: completedReg.sport_label,
          position: completedReg.position,
          age_years: completedReg.age_years,
          age_category: completedReg.age_category,
          photo_url: completedReg.photo_url || photoPreviewUrl,
        },
        physical: {
          height_cm: completedReg.height_cm,
          weight_kg: completedReg.weight_kg,
          bmi: completedReg.bmi,
        },
        performance: { has_ratings: false },
      });
    } finally {
      setPosterBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-[#061523] font-sans flex flex-col">
      {/* Minimal Distraction-Free Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/academy" className="flex items-center gap-2.5 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/lips-sports-academy-logo.png"
              alt="LIPS Sports Academy"
              className="w-9 h-9 object-contain shrink-0"
            />
            <div className="leading-tight truncate">
              <div className="text-sm sm:text-base font-black tracking-tight text-[#061523]">
                LIPS Sports Academy
              </div>
              <div className="text-[11px] font-medium text-slate-500 truncate">
                Little India Public School · Malappuram
              </div>
            </div>
          </Link>

          <Link
            href="/academy"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Academy</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative flex-1 overflow-hidden">
        {/* Subtle Architectural Radial & Grid Backdrop (frontend-design skill) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_12%,rgba(5,178,146,0.1),transparent_42%),radial-gradient(circle_at_90%_80%,rgba(6,21,35,0.06),transparent_45%)]"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
          {completedReg ? (
            /* =============================================================== */
            /* CELEBRATION & REFERRAL SUCCESS SCREEN                           */
            /* =============================================================== */
            <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200/90 ring-1 ring-inset ring-white/80 shadow-[0_20px_50px_-15px_rgba(6,21,35,0.14)] p-6 sm:p-9 space-y-7">
              <div className="text-center space-y-2.5">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-extrabold text-amber-800">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Registration Received · Pending Campus Verification</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#061523]">
                  Welcome to LIPS, {completedReg.name}!
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                  Our Little India Public School sports coordinator has received your
                  details and will reach out on WhatsApp to confirm your batch
                  schedule and activate your live Athlete Passport.
                </p>
              </div>

              {/* Completed Live Passport Preview */}
              <div className="max-w-md mx-auto">
                <LivePassportPreview
                  name={completedReg.name}
                  sport={completedReg.sport_key}
                  position={completedReg.position || ""}
                  ageYears={completedReg.age_years}
                  ageCategory={completedReg.age_category}
                  heightCm={completedReg.height_cm ?? ""}
                  weightKg={completedReg.weight_kg ?? ""}
                  photoPreviewUrl={completedReg.photo_url || photoPreviewUrl}
                  statusLabel="Registered"
                />
              </div>

              {/* Action Buttons (Viral Referral Poster + WhatsApp Confirm) */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
                <a
                  href={`https://wa.me/917994921304?text=${encodeURIComponent(
                    `Hi! I just registered ${completedReg.name} for ${completedReg.sport_label} (${completedReg.age_category}) at Little India Public School Sports Academy. Please confirm our batch timing.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#061523] hover:bg-[#0d2840] text-white text-xs sm:text-sm font-black shadow-md transition-all"
                >
                  <MessageCircle className="w-4 h-4 text-[#05bfa5]" />
                  <span>Confirm Batch on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleDownloadPoster}
                  disabled={posterBusy}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#05b292] hover:bg-[#049c80] text-[#061523] text-xs sm:text-sm font-black shadow-md transition-all cursor-pointer disabled:opacity-60"
                >
                  {posterBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>Download 9:16 Story Poster</span>
                </button>
              </div>

              <div className="text-center pt-2 border-t border-slate-100">
                <Link
                  href="/academy"
                  className="text-xs font-bold text-slate-500 hover:text-[#05b292] transition-colors"
                >
                  ← Return to LIPS Sports Academy
                </Link>
              </div>
            </div>
          ) : (
            /* =============================================================== */
            /* SPLIT-SCREEN HIGH-CONVERSION REGISTRATION HERO                  */
            /* =============================================================== */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* LEFT COLUMN (5 cols): Aspirational Promise + Live Passport Preview */}
              <div className="lg:col-span-5 space-y-6">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200/90 shadow-xs">
                    <span className="w-2 h-2 rounded-full bg-[#05b292]" />
                    <span className="text-[11px] font-black uppercase tracking-[0.16em] text-[#061523]">
                      Takes Under 60 Seconds
                    </span>
                  </div>

                  <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-black tracking-[-0.03em] text-[#061523] leading-[1.06]">
                    Start your child&apos;s sporting journey at LIPS.
                  </h1>

                  <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed">
                    Choose a sport and watch your child&apos;s official{" "}
                    <strong className="text-[#061523]">Athlete Passport</strong>{" "}
                    come to life as you register.
                  </p>
                </div>

                {/* Live Updating Passport Preview (Endowment Effect!) */}
                <LivePassportPreview
                  name={form.name}
                  sport={form.primary_sport}
                  position={form.position}
                  ageYears={ageYears}
                  ageCategory={ageCategory}
                  heightCm={form.height_cm}
                  weightKg={form.weight_kg}
                  photoPreviewUrl={photoPreviewUrl}
                  statusLabel="Live Preview"
                />

                {/* Campus Trust & Proof Strip */}
                <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#061523]">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#05b292]" />
                      <span>Why 90+ Families Train at LIPS</span>
                    </span>
                    <span className="text-[11px] font-bold text-[#059669]">
                      5+ Years Expertise
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
                    {[
                      "25m Swimming Pool",
                      "Artificial Football Turf",
                      "Dedicated Badminton Courts",
                      "Regulation Kho Kho Ground",
                    ].map((facility) => (
                      <div key={facility} className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#05b292] shrink-0" />
                        <span>{facility}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN (7 cols): Frictionless 3-Step Registration Card */}
              <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 ring-1 ring-inset ring-white/80 shadow-[0_16px_44px_-14px_rgba(6,21,35,0.12)] p-5 sm:p-8">
                {/* 3-Step Progress Header */}
                <div className="flex items-center justify-between pb-5 mb-6 border-b border-slate-100">
                  {[
                    { n: 1, title: "Sport & Student" },
                    { n: 2, title: "Parent Details" },
                    { n: 3, title: "Photo (Optional)" },
                  ].map((s) => {
                    const isActive = step === s.n;
                    const isDone = step > s.n;
                    return (
                      <button
                        key={s.n}
                        type="button"
                        onClick={() => {
                          if (s.n < step) setStep(s.n);
                        }}
                        className={cn(
                          "flex items-center gap-2 text-xs font-bold transition-colors",
                          isActive
                            ? "text-[#061523]"
                            : isDone
                            ? "text-[#059669] cursor-pointer"
                            : "text-slate-400 cursor-default"
                        )}
                      >
                        <span
                          className={cn(
                            "w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black tabular-nums",
                            isActive
                              ? "bg-[#061523] text-white"
                              : isDone
                              ? "bg-[#05b292] text-white"
                              : "bg-slate-100 text-slate-400"
                          )}
                        >
                          {isDone ? <Check className="w-3.5 h-3.5" /> : s.n}
                        </span>
                        <span className="hidden sm:inline">{s.title}</span>
                      </button>
                    );
                  })}
                </div>

                {error && (
                  <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Hidden Honeypot Anti-Spam Field */}
                  <input
                    type="text"
                    name="website_url"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website_url}
                    onChange={(e) => updateField("website_url", e.target.value)}
                    className="hidden"
                    aria-hidden="true"
                  />

                  {/* STEP 1: SPORT & STUDENT */}
                  {step === 1 && (
                    <div className="space-y-5">
                      <div>
                        <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2.5">
                          1. Choose Primary Sport *
                        </label>
                        <div className="grid grid-cols-2 gap-2.5">
                          {SPORT_OPTIONS.map((sp) => {
                            const selected = form.primary_sport === sp.key;
                            return (
                              <button
                                key={sp.key}
                                type="button"
                                onClick={() => updateField("primary_sport", sp.key)}
                                className={cn(
                                  "text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer",
                                  selected
                                    ? "border-[#05b292] bg-emerald-50/50 shadow-xs"
                                    : "border-slate-200 bg-white hover:border-slate-300"
                                )}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-black text-[#061523]">
                                    {sp.label}
                                  </span>
                                  {selected && (
                                    <span className="w-5 h-5 rounded-full bg-[#05b292] text-white flex items-center justify-center">
                                      <Check className="w-3 h-3 stroke-[3]" />
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-500 font-medium mt-1 leading-snug">
                                  {sp.detail}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Student Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g., Rayan V"
                          value={form.name}
                          onChange={(e) => updateField("name", e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Date of Birth *
                          </label>
                          <input
                            type="date"
                            required
                            value={form.date_of_birth}
                            onChange={(e) => updateField("date_of_birth", e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                          />
                          {ageYears !== null && (
                            <p className="text-[11px] font-bold text-[#059669] mt-1">
                              Age: {ageYears} yrs · Auto-assigned {ageCategory} group
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Grade / Class *
                          </label>
                          <select
                            value={form.grade_class}
                            onChange={(e) => updateField("grade_class", e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                          >
                            {GRADE_OPTIONS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Gender *
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            {[
                              { value: "male", label: "Boy" },
                              { value: "female", label: "Girl" },
                            ].map((g) => (
                              <button
                                key={g.value}
                                type="button"
                                onClick={() => updateField("gender", g.value)}
                                className={cn(
                                  "py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                                  form.gender === g.value
                                    ? "bg-[#061523] text-white border-[#061523]"
                                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                                )}
                              >
                                {g.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {form.primary_sport === "football" && (
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                              Preferred Position{" "}
                              <span className="text-slate-400 font-normal">(Optional)</span>
                            </label>
                            <select
                              value={form.position}
                              onChange={(e) => updateField("position", e.target.value)}
                              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                            >
                              {FOOTBALL_POSITIONS.map((pos) => (
                                <option key={pos.value} value={pos.value}>
                                  {pos.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleNext}
                        className="w-full py-3.5 px-6 rounded-xl bg-[#061523] hover:bg-[#0d2840] text-white text-sm font-black flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                      >
                        <span>Continue to Parent Details</span>
                        <ArrowRight className="w-4 h-4 text-[#05bfa5]" />
                      </button>
                    </div>
                  )}

                  {/* STEP 2: PARENT / GUARDIAN DETAILS */}
                  {step === 2 && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Parent / Guardian Name *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g., Abdul Rahman"
                            value={form.guardian_name}
                            onChange={(e) => updateField("guardian_name", e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Relation
                          </label>
                          <select
                            value={form.guardian_relation}
                            onChange={(e) => updateField("guardian_relation", e.target.value)}
                            className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900"
                          >
                            <option value="Father">Father</option>
                            <option value="Mother">Mother</option>
                            <option value="Guardian">Guardian</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            WhatsApp / Mobile Number *
                          </label>
                          <input
                            type="tel"
                            required
                            placeholder="10-digit mobile number"
                            value={form.guardian_phone}
                            onChange={(e) => updateField("guardian_phone", e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                          />
                          <p className="text-[11px] text-slate-400 mt-1">
                            Used only to confirm batch timings &amp; academy updates.
                          </p>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Email Address{" "}
                            <span className="text-slate-400 font-normal">(Optional)</span>
                          </label>
                          <input
                            type="email"
                            placeholder="parent@email.com"
                            value={form.guardian_email}
                            onChange={(e) => updateField("guardian_email", e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Medical / Allergy Notes{" "}
                          <span className="text-slate-400 font-normal">(Optional)</span>
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Any asthma, allergies, or health notes our coaches should know..."
                          value={form.medical_notes}
                          onChange={(e) => updateField("medical_notes", e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 resize-none focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                        />
                      </div>

                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="px-4 py-3.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          ← Back
                        </button>
                        <button
                          type="button"
                          onClick={handleNext}
                          className="flex-1 py-3.5 px-6 rounded-xl bg-[#061523] hover:bg-[#0d2840] text-white text-sm font-black flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                        >
                          <span>Final Step: Photo &amp; Confirm</span>
                          <ArrowRight className="w-4 h-4 text-[#05bfa5]" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: OPTIONAL PHOTO & PHYSICALS + SUBMIT */}
                  {step === 3 && (
                    <div className="space-y-5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-2">
                          Student Photo for Athlete Passport{" "}
                          <span className="text-slate-400 font-normal">(Optional)</span>
                        </label>
                        <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#05b292] bg-slate-50/70 hover:bg-emerald-50/30 transition-colors cursor-pointer text-center">
                          <UploadCloud className="w-7 h-7 text-[#05b292]" />
                          <div className="text-xs font-bold text-slate-800">
                            {photoFile ? photoFile.name : "Tap to upload a clear front photo"}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            JPG, PNG, or WEBP · Max 4 MB (updates live preview instantly)
                          </div>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handlePhotoSelect}
                            className="hidden"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Height (cm){" "}
                            <span className="text-slate-400 font-normal">(Optional)</span>
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            min="50"
                            max="230"
                            placeholder="e.g. 145"
                            value={form.height_cm}
                            onChange={(e) => updateField("height_cm", e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold tabular-nums"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Weight (kg){" "}
                            <span className="text-slate-400 font-normal">(Optional)</span>
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            min="10"
                            max="150"
                            placeholder="e.g. 34"
                            value={form.weight_kg}
                            onChange={(e) => updateField("weight_kg", e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold tabular-nums"
                          />
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#f3f8f6] border border-emerald-200/70 p-3.5 text-xs text-slate-700 flex items-start gap-2.5">
                        <Sparkles className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                        <span>
                          Your registration is reviewed by our campus team before activation.
                          No online payment is required today.
                        </span>
                      </div>

                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          disabled={submitting}
                          className="px-4 py-3.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          ← Back
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="flex-1 py-3.5 px-6 rounded-xl bg-[#05b292] hover:bg-[#049c80] text-[#061523] text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-[#05b292]/25 transition-all cursor-pointer disabled:opacity-60"
                        >
                          {submitting ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Creating Profile…</span>
                            </>
                          ) : (
                            <>
                              <span>Complete Registration &amp; Reserve Passport</span>
                              <ArrowRight className="w-4 h-4" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </form>

                {/* Direct Campus Help Line */}
                <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>Questions before registering?</span>
                  <a
                    href="tel:7994921304"
                    className="inline-flex items-center gap-1.5 font-bold text-[#061523] hover:text-[#05b292]"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#05b292]" />
                    <span>Call Campus: 7994 921 304</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Compact Parent FAQs (CRO Objection Handling) */}
          <section className="pt-4 border-t border-slate-200/80">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {FAQS.map((item) => (
                <div
                  key={item.q}
                  className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs space-y-2"
                >
                  <h3 className="text-sm font-black text-[#061523] leading-snug">
                    {item.q}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
