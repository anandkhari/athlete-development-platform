"use client";

import React, { useState, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  MessageCircle,
  Phone,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SPORT_OPTIONS = [
  { key: "football", label: "Football" },
  { key: "swimming", label: "Swimming" },
  { key: "badminton", label: "Badminton" },
  { key: "khokho", label: "Kho Kho" },
];

const ADULT_SPORT_OPTIONS = [
  { key: "swimming", label: "Swimming" },
  { key: "badminton", label: "Badminton" },
];

const PREFERRED_TIME_SLOTS = [
  { key: "Early Morning (6:00 – 8:00 AM)", short: "6 – 8 AM", label: "Early Morning" },
  { key: "Morning (8:00 – 10:00 AM)", short: "8 – 10 AM", label: "Morning" },
  { key: "Evening (4:00 – 6:00 PM)", short: "4 – 6 PM", label: "Evening" },
  { key: "Night (6:00 – 8:00 PM)", short: "6 – 8 PM", label: "Night" },
  { key: "Flexible / Any Time", short: "Any Slot", label: "Flexible" },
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

function cleanTenDigits(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }
  return digits.slice(0, 10);
}

function PhoneInput({
  value,
  onChange,
  placeholder = "10-digit mobile number",
  required = false,
  id,
}) {
  const isComplete = value.length === 10;
  return (
    <div className="relative flex items-center">
      <span className="absolute left-3.5 text-xs font-extrabold text-slate-400 select-none pointer-events-none">
        +91
      </span>
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        required={required}
        maxLength={10}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(cleanTenDigits(e.target.value))}
        className="w-full pl-12 pr-10 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/40 focus:bg-white text-base sm:text-sm font-semibold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292] transition-colors"
      />
      {isComplete && (
        <span className="absolute right-3.5 w-5 h-5 rounded-full bg-emerald-50 text-[#059669] flex items-center justify-center pointer-events-none">
          <Check className="w-3.5 h-3.5 stroke-[3]" />
        </span>
      )}
    </div>
  );
}

function RegistrationFormContent() {
  const searchParams = useSearchParams();
  const initialType =
    (searchParams.get("type") || "").toLowerCase() === "adult" ? "adult" : "child";
  const rawSportParam = (searchParams.get("sport") || "")
    .toLowerCase()
    .replace(/[\s-]/g, "");
  const initialSport =
    initialType === "adult"
      ? ADULT_SPORT_OPTIONS.some((s) => s.key === rawSportParam)
        ? rawSportParam
        : "swimming"
      : SPORT_OPTIONS.some((s) => s.key === rawSportParam)
      ? rawSportParam
      : "football";

  const [applicantType, setApplicantType] = useState(initialType); // "child" | "adult"
  const [form, setForm] = useState({
    primary_sport: initialSport,
    name: "",
    date_of_birth: "",
    gender: "male",
    grade_class: "Grade 6",
    guardian_name: "",
    guardian_phone: "",
    preferred_time: initialType === "adult" ? "Early Morning (6:00 – 8:00 AM)" : "",
    website_url: "", // hidden anti-spam honeypot
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [completedReg, setCompletedReg] = useState(null);

  const isAdult = applicantType === "adult";

  const ageYears = useMemo(
    () => computeAgeFromDob(form.date_of_birth),
    [form.date_of_birth]
  );
  const ageCategory = useMemo(
    () => deriveCategory(form.date_of_birth, form.grade_class),
    [form.date_of_birth, form.grade_class]
  );

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError("");
  };

  const handleModeSwitch = (nextType) => {
    setApplicantType(nextType);
    setError("");
    if (nextType === "adult") {
      setForm((prev) => ({
        ...prev,
        primary_sport: ADULT_SPORT_OPTIONS.some((s) => s.key === prev.primary_sport)
          ? prev.primary_sport
          : "swimming",
        preferred_time: prev.preferred_time || "Early Morning (6:00 – 8:00 AM)",
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.name.trim().length < 2) {
      setError(
        isAdult ? "Please enter your full name." : "Please enter the student's full name."
      );
      return;
    }

    if (form.guardian_phone.length < 10) {
      setError("Please enter a valid 10-digit phone / WhatsApp number.");
      return;
    }

    if (isAdult) {
      if (!form.preferred_time) {
        setError("Please choose your preferred time slot.");
        return;
      }
    } else {
      if (!form.date_of_birth || ageYears === null) {
        setError("Please enter a valid date of birth (ages 3 to 25).");
        return;
      }
      if (form.guardian_name.trim().length < 2) {
        setError("Please enter the parent or guardian's name.");
        return;
      }
    }

    setSubmitting(true);
    setError("");

    try {
      const payload = {
        applicant_type: applicantType,
        primary_sport: form.primary_sport,
        name: form.name.trim(),
        guardian_phone: form.guardian_phone,
        whatsapp_phone: form.guardian_phone,
        preferred_time: form.preferred_time || "",
        website_url: form.website_url,
        ...(isAdult
          ? {}
          : {
              date_of_birth: form.date_of_birth,
              gender: form.gender,
              grade_class: form.grade_class,
              guardian_name: form.guardian_name.trim(),
            }),
      };

      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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

  const handleReset = () => {
    setForm({
      primary_sport: isAdult ? "swimming" : "football",
      name: "",
      date_of_birth: "",
      gender: "male",
      grade_class: "Grade 6",
      guardian_name: "",
      guardian_phone: "",
      preferred_time: isAdult ? "Early Morning (6:00 – 8:00 AM)" : "",
      website_url: "",
    });
    setCompletedReg(null);
    setError("");
  };

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-[#061523] font-sans flex flex-col">
      {/* Clean Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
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
            <span>Back</span>
          </Link>
        </div>
      </header>

      {/* Centered Single-Column Main with Generous Mobile Breathing Room */}
      <main className="flex-1 flex items-start justify-center px-4 sm:px-6 pt-8 pb-14 sm:py-12">
        <div className="w-full max-w-xl">
          {completedReg ? (
            /* =============================================================== */
            /* CONFIRMATION SCREEN                                             */
            /* =============================================================== */
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_12px_36px_-14px_rgba(6,21,35,0.1)] p-6 sm:p-10 text-center space-y-6">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-3">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#061523]">
                  Registration Received!
                </h1>

                <div className="inline-flex flex-wrap items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                  <span>{completedReg.sport_label}</span>
                  <span>·</span>
                  <span>
                    {completedReg.applicant_type === "adult"
                      ? "Adult Batch"
                      : completedReg.age_category}
                  </span>
                  {completedReg.preferred_time && (
                    <>
                      <span>·</span>
                      <span>{completedReg.preferred_time}</span>
                    </>
                  )}
                </div>

                <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                  {completedReg.applicant_type === "adult" ? (
                    <>
                      Thank you,{" "}
                      <strong className="text-[#061523]">{completedReg.name}</strong>!
                      Our sports coordinator will contact you on WhatsApp to
                      confirm your preferred slot.
                    </>
                  ) : (
                    <>
                      Thank you for registering{" "}
                      <strong className="text-[#061523]">{completedReg.name}</strong>!
                      Our campus coordinator will reach out on WhatsApp to confirm
                      the batch timing.
                    </>
                  )}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
                <a
                  href={`https://wa.me/917994921304?text=${encodeURIComponent(
                    completedReg.applicant_type === "adult"
                      ? `Hi! I just registered (${completedReg.name}) for Adult ${completedReg.sport_label}${
                          completedReg.preferred_time
                            ? ` · Preferred Time: ${completedReg.preferred_time}`
                            : ""
                        } at LIPS Sports Academy.`
                      : `Hi! I just registered ${completedReg.name} for ${completedReg.sport_label} (${completedReg.age_category})${
                          completedReg.preferred_time
                            ? ` · Preferred Time: ${completedReg.preferred_time}`
                            : ""
                        } at LIPS Sports Academy. Please confirm our batch timing.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-4 rounded-2xl bg-[#05b292] hover:bg-[#049c80] text-[#061523] text-sm font-black shadow-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Confirm on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center px-5 py-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-bold text-slate-700 transition-colors cursor-pointer"
                >
                  Register Another
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100">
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
            /* DUAL-MODE HIGH-EFFICIENCY REGISTRATION FORM                     */
            /* =============================================================== */
            <div className="space-y-6 sm:space-y-7">
              <div className="text-center space-y-2.5 px-1">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#061523]">
                  Academy Registration
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {isAdult
                    ? "Quick 4-field signup — takes under 15 seconds."
                    : "Fill in the details below — takes under 30 seconds."}
                </p>

                {/* Quick Help Strip: 1-Tap Call & WhatsApp */}
                <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                  <a
                    href="tel:+917994921304"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-slate-200/90 hover:border-slate-300 shadow-2xs text-xs font-bold text-[#061523] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#05b292]" />
                    <span className="tabular-nums">Call 7994 921 304</span>
                  </a>
                  <a
                    href={`https://wa.me/917994921304?text=${encodeURIComponent(
                      "Hi! I have a question about registering at LIPS Sports Academy."
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-emerald-50 border border-emerald-200/90 hover:bg-emerald-100 text-xs font-bold text-emerald-800 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#059669]" />
                    <span>WhatsApp Help</span>
                  </a>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_12px_36px_-14px_rgba(6,21,35,0.08)] p-5 sm:p-8 space-y-7">
                {/* Audience Mode Selector: 1 Column on Mobile, 2 Columns on Tablet/Desktop */}
                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">
                    Who is registering?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleModeSwitch("child")}
                      className={cn(
                        "w-full p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-3",
                        !isAdult
                          ? "border-[#05b292] bg-emerald-50/50 shadow-2xs"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      )}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                            !isAdult
                              ? "bg-[#05b292] text-white"
                              : "bg-slate-100 text-slate-500"
                          )}
                        >
                          <GraduationCap className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-black text-[#061523] leading-tight">
                            Kids &amp; Students
                          </div>
                          <div className="text-xs font-medium text-slate-500 mt-1">
                            Ages 4 – 17
                          </div>
                        </div>
                      </div>
                      {!isAdult && (
                        <span className="w-6 h-6 rounded-full bg-[#05b292] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleModeSwitch("adult")}
                      className={cn(
                        "w-full p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-3",
                        isAdult
                          ? "border-[#05b292] bg-emerald-50/50 shadow-2xs"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      )}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                            isAdult
                              ? "bg-[#05b292] text-white"
                              : "bg-slate-100 text-slate-500"
                          )}
                        >
                          <User className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-black text-[#061523] leading-tight">
                            Parents &amp; Adults
                          </div>
                          <div className="text-xs font-medium text-slate-500 mt-1">
                            Swimming &amp; Badminton
                          </div>
                        </div>
                      </div>
                      {isAdult && (
                        <span className="w-6 h-6 rounded-full bg-[#05b292] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                <hr className="border-slate-100" />

                {error && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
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

                  {isAdult ? (
                    /* ======================================================= */
                    /* ADULT / OLDER MODE — ULTRA-FAST 4 FIELDS                */
                    /* ======================================================= */
                    <>
                      {/* 1. Name */}
                      <div>
                        <label
                          htmlFor="adult-name"
                          className="block text-xs font-bold text-slate-700 mb-2"
                        >
                          Full Name *
                        </label>
                        <input
                          id="adult-name"
                          type="text"
                          required
                          autoComplete="name"
                          placeholder="Enter your full name"
                          value={form.name}
                          onChange={(e) => updateField("name", e.target.value)}
                          className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/40 focus:bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292] transition-colors"
                        />
                      </div>

                      {/* 2. Phone / WhatsApp Number */}
                      <div>
                        <label
                          htmlFor="adult-phone"
                          className="block text-xs font-bold text-slate-700 mb-2"
                        >
                          Phone / WhatsApp Number *
                        </label>
                        <PhoneInput
                          id="adult-phone"
                          required
                          value={form.guardian_phone}
                          onChange={(v) => updateField("guardian_phone", v)}
                        />
                      </div>

                      {/* 3. Interested Sport (Parents & Adults: Swimming & Badminton only) */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-2.5">
                          Interested Sport *
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          {ADULT_SPORT_OPTIONS.map((sp) => {
                            const selected = form.primary_sport === sp.key;
                            return (
                              <button
                                key={sp.key}
                                type="button"
                                onClick={() => updateField("primary_sport", sp.key)}
                                className={cn(
                                  "py-3.5 px-4 rounded-2xl border-2 text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer",
                                  selected
                                    ? "border-[#05b292] bg-emerald-50/60 text-[#061523]"
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                                )}
                              >
                                {selected && (
                                  <Check className="w-4 h-4 text-[#05b292] stroke-[3] shrink-0" />
                                )}
                                <span>{sp.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 4. Preferred Time */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-2.5 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#05b292]" />
                          <span>Preferred Time *</span>
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {PREFERRED_TIME_SLOTS.map((slot) => {
                            const selected = form.preferred_time === slot.key;
                            return (
                              <button
                                key={slot.key}
                                type="button"
                                onClick={() => updateField("preferred_time", slot.key)}
                                className={cn(
                                  "px-3.5 py-3 rounded-2xl border-2 text-left transition-all cursor-pointer",
                                  selected
                                    ? "border-[#05b292] bg-emerald-50/60 text-[#061523]"
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                                )}
                              >
                                <div className="text-xs font-extrabold leading-tight">
                                  {slot.label}
                                </div>
                                <div className="text-[11px] font-medium text-slate-500 mt-1">
                                  {slot.short}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  ) : (
                    /* ======================================================= */
                    /* KIDS & STUDENTS MODE                                    */
                    /* ======================================================= */
                    <>
                      {/* 1. Sport */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-2.5">
                          Select Sport *
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {SPORT_OPTIONS.map((sp) => {
                            const selected = form.primary_sport === sp.key;
                            return (
                              <button
                                key={sp.key}
                                type="button"
                                onClick={() => updateField("primary_sport", sp.key)}
                                className={cn(
                                  "py-3 px-3 rounded-2xl border-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                                  selected
                                    ? "border-[#05b292] bg-emerald-50/60 text-[#061523]"
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                                )}
                              >
                                {selected && (
                                  <Check className="w-3.5 h-3.5 text-[#05b292] stroke-[3] shrink-0" />
                                )}
                                <span>{sp.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 2. Student Name */}
                      <div>
                        <label
                          htmlFor="student-name"
                          className="block text-xs font-bold text-slate-700 mb-2"
                        >
                          Child / Student Full Name *
                        </label>
                        <input
                          id="student-name"
                          type="text"
                          required
                          placeholder="Enter child's full name"
                          value={form.name}
                          onChange={(e) => updateField("name", e.target.value)}
                          className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/40 focus:bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292] transition-colors"
                        />
                      </div>

                      {/* 3. Date of Birth & Grade */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label
                            htmlFor="student-dob"
                            className="block text-xs font-bold text-slate-700 mb-2"
                          >
                            Date of Birth *
                          </label>
                          <input
                            id="student-dob"
                            type="date"
                            required
                            value={form.date_of_birth}
                            onChange={(e) =>
                              updateField("date_of_birth", e.target.value)
                            }
                            className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/40 focus:bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292] transition-colors"
                          />
                          {ageYears !== null && (
                            <p className="text-xs font-bold text-[#059669] mt-1.5">
                              Age {ageYears} · {ageCategory} Group
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="student-grade"
                            className="block text-xs font-bold text-slate-700 mb-2"
                          >
                            Grade / Class *
                          </label>
                          <select
                            id="student-grade"
                            value={form.grade_class}
                            onChange={(e) =>
                              updateField("grade_class", e.target.value)
                            }
                            className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/40 focus:bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292] transition-colors"
                          >
                            {GRADE_OPTIONS.map((g) => (
                              <option key={g} value={g}>
                                {g}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* 4. Gender */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-2">
                          Gender *
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          {[
                            { value: "male", label: "Boy" },
                            { value: "female", label: "Girl" },
                          ].map((g) => (
                            <button
                              key={g.value}
                              type="button"
                              onClick={() => updateField("gender", g.value)}
                              className={cn(
                                "py-3 rounded-2xl border text-sm font-bold transition-all cursor-pointer",
                                form.gender === g.value
                                  ? "bg-[#061523] text-white border-[#061523]"
                                  : "bg-slate-50/70 text-slate-700 border-slate-200 hover:bg-slate-100"
                              )}
                            >
                              {g.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <hr className="border-slate-100" />

                      {/* 5. Parent Name & Single Phone/WhatsApp Number */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label
                            htmlFor="parent-name"
                            className="block text-xs font-bold text-slate-700 mb-2"
                          >
                            Parent / Guardian Name *
                          </label>
                          <input
                            id="parent-name"
                            type="text"
                            required
                            autoComplete="name"
                            placeholder="Parent's full name"
                            value={form.guardian_name}
                            onChange={(e) =>
                              updateField("guardian_name", e.target.value)
                            }
                            className="w-full px-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50/40 focus:bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292] transition-colors"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="parent-phone"
                            className="block text-xs font-bold text-slate-700 mb-2"
                          >
                            Parent Phone / WhatsApp *
                          </label>
                          <PhoneInput
                            id="parent-phone"
                            required
                            value={form.guardian_phone}
                            onChange={(v) => updateField("guardian_phone", v)}
                          />
                        </div>
                      </div>

                      {/* 6. Optional Preferred Time for Kids */}
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-2.5 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#05b292]" />
                          <span>
                            Preferred Time{" "}
                            <span className="text-slate-400 font-normal">(Optional)</span>
                          </span>
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {PREFERRED_TIME_SLOTS.map((slot) => {
                            const selected = form.preferred_time === slot.key;
                            return (
                              <button
                                key={slot.key}
                                type="button"
                                onClick={() =>
                                  updateField(
                                    "preferred_time",
                                    selected ? "" : slot.key
                                  )
                                }
                                className={cn(
                                  "px-3.5 py-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer",
                                  selected
                                    ? "border-[#05b292] bg-emerald-50/60 text-[#061523]"
                                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                                )}
                              >
                                <div className="text-xs font-extrabold leading-tight">
                                  {slot.label}
                                </div>
                                <div className="text-[11px] font-medium text-slate-500 mt-0.5">
                                  {slot.short}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-4 px-6 rounded-2xl bg-[#05b292] hover:bg-[#049c80] active:scale-[0.99] text-[#061523] text-[15px] font-black flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <span>Submit Registration</span>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function AcademyRegistrationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f4f7f5] flex items-center justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#05b292]" />
        </div>
      }
    >
      <RegistrationFormContent />
    </Suspense>
  );
}
