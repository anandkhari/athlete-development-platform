"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SPORT_OPTIONS = [
  { key: "football", label: "Football" },
  { key: "swimming", label: "Swimming" },
  { key: "badminton", label: "Badminton" },
  { key: "khokho", label: "Kho Kho" },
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

const INITIAL_FORM = {
  primary_sport: "football",
  name: "",
  date_of_birth: "",
  gender: "male",
  grade_class: "Grade 6",
  guardian_name: "",
  guardian_phone: "",
  website_url: "", // hidden anti-spam honeypot
};

export default function AcademyRegistrationPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [completedReg, setCompletedReg] = useState(null);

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

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.name.trim().length < 2) {
      setError("Please enter the student's full name.");
      return;
    }
    if (!form.date_of_birth || ageYears === null) {
      setError("Please enter a valid date of birth (ages 3 to 25).");
      return;
    }
    if (form.guardian_name.trim().length < 2) {
      setError("Please enter the parent or guardian's name.");
      return;
    }
    const digits = form.guardian_phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setError("Please enter a valid 10-digit WhatsApp / mobile number.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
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
    setForm(INITIAL_FORM);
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
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>
        </div>
      </header>

      {/* Centered Single-Column Main */}
      <main className="flex-1 flex items-start justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div className="w-full max-w-xl">
          {completedReg ? (
            /* =============================================================== */
            /* SIMPLE CONFIRMATION SCREEN                                      */
            /* =============================================================== */
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-9 text-center space-y-6">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#061523]">
                  Registration Received!
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                  Thank you for registering{" "}
                  <strong className="text-[#061523]">{completedReg.name}</strong>{" "}
                  for{" "}
                  <strong className="text-[#061523]">
                    {completedReg.sport_label} ({completedReg.age_category})
                  </strong>
                  . Our campus coordinator will contact you on WhatsApp to
                  confirm the batch timing.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
                <a
                  href={`https://wa.me/917994921304?text=${encodeURIComponent(
                    `Hi! I just registered ${completedReg.name} for ${completedReg.sport_label} (${completedReg.age_category}) at LIPS Sports Academy. Please confirm our batch timing.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#05b292] hover:bg-[#049c80] text-[#061523] text-sm font-black shadow-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Confirm on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center px-5 py-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-bold text-slate-700 transition-colors cursor-pointer"
                >
                  Register Another Child
                </button>
              </div>

              <div className="pt-3 border-t border-slate-100">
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
            /* SIMPLE SINGLE-PAGE REGISTRATION FORM                            */
            /* =============================================================== */
            <div className="space-y-5">
              <div className="text-center space-y-1.5">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#061523]">
                  Academy Registration
                </h1>
                <p className="text-sm text-slate-600">
                  Fill in the details below — takes less than 30 seconds.
                </p>
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-8">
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

                  {/* 1. Sport */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Select Sport *
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {SPORT_OPTIONS.map((sp) => {
                        const selected = form.primary_sport === sp.key;
                        return (
                          <button
                            key={sp.key}
                            type="button"
                            onClick={() => updateField("primary_sport", sp.key)}
                            className={cn(
                              "py-2.5 px-3 rounded-xl border-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                              selected
                                ? "border-[#05b292] bg-emerald-50/70 text-[#061523]"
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
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Student Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Enter student's full name"
                      value={form.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                    />
                  </div>

                  {/* 3. Date of Birth & Grade */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Date of Birth *
                      </label>
                      <input
                        type="date"
                        required
                        value={form.date_of_birth}
                        onChange={(e) =>
                          updateField("date_of_birth", e.target.value)
                        }
                        className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                      />
                      {ageYears !== null && (
                        <p className="text-[11px] font-bold text-[#059669] mt-1">
                          Age {ageYears} · {ageCategory} Group
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Grade / Class *
                      </label>
                      <select
                        value={form.grade_class}
                        onChange={(e) =>
                          updateField("grade_class", e.target.value)
                        }
                        className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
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
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Gender *
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { value: "male", label: "Boy" },
                        { value: "female", label: "Girl" },
                      ].map((g) => (
                        <button
                          key={g.value}
                          type="button"
                          onClick={() => updateField("gender", g.value)}
                          className={cn(
                            "py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer",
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

                  <hr className="border-slate-100" />

                  {/* 5. Parent Name & WhatsApp Number */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Parent / Guardian Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Parent's full name"
                        value={form.guardian_name}
                        onChange={(e) =>
                          updateField("guardian_name", e.target.value)
                        }
                        className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        WhatsApp / Mobile Number *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="10-digit mobile number"
                        value={form.guardian_phone}
                        onChange={(e) =>
                          updateField("guardian_phone", e.target.value)
                        }
                        className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                      />
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 px-6 rounded-xl bg-[#05b292] hover:bg-[#049c80] text-[#061523] text-sm font-black flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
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
                </form>
              </div>

              {/* Simple Campus Help Line */}
              <div className="text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#05b292]" />
                <span>Need help? Call or WhatsApp</span>
                <a
                  href="tel:+917994921304"
                  className="font-bold text-[#061523] hover:text-[#05b292]"
                >
                  7994 921 304
                </a>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
