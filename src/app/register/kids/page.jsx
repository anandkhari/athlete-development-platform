"use client";

import React, { useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, GraduationCap, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  GRADE_OPTIONS,
  KIDS_SPORT_OPTIONS,
  PhoneInputField,
  RegisterHeader,
  RegisterHelpStrip,
  RegistrationConfirmation,
  cleanTenDigits,
  computeAgeInfo,
} from "@/components/register/RegisterShell";

function KidsRegisterFormContent() {
  const searchParams = useSearchParams();
  const rawSportParam = (searchParams.get("sport") || "")
    .toLowerCase()
    .replace(/[\s-]/g, "");
  const initialSport = KIDS_SPORT_OPTIONS.some((s) => s.key === rawSportParam)
    ? rawSportParam
    : "football";

  const [form, setForm] = useState({
    primary_sport: initialSport,
    name: "",
    date_of_birth: "",
    grade_class: "",
    gender: "male",
    guardian_name: "",
    guardian_phone: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(null);

  const ageInfo = useMemo(() => computeAgeInfo(form.date_of_birth), [form.date_of_birth]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const phoneDigits = cleanTenDigits(form.guardian_phone);
    if (!form.name.trim()) return setError("Please enter the student's full name.");
    if (!form.date_of_birth) return setError("Please select the student's date of birth.");
    if (!form.grade_class) return setError("Please select the student's grade / class.");
    if (!form.guardian_name.trim()) return setError("Please enter the parent / guardian name.");
    if (phoneDigits.length !== 10) {
      return setError("Please enter a valid 10-digit parent mobile / WhatsApp number.");
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("applicant_type", "child");
      fd.append("name", form.name.trim());
      fd.append("primary_sport", form.primary_sport);
      fd.append("date_of_birth", form.date_of_birth);
      fd.append("grade_class", form.grade_class);
      fd.append("gender", form.gender);
      fd.append("guardian_name", form.guardian_name.trim());
      fd.append("guardian_phone", phoneDigits);
      fd.append("whatsapp_phone", phoneDigits);

      const res = await fetch("/api/register", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Registration failed. Please try again.");
      setSubmitted(json.registration);
    } catch (err) {
      setError(err.message || "Could not submit registration. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(null);
    setError("");
    setForm((prev) => ({
      ...prev,
      name: "",
      date_of_birth: "",
      grade_class: "",
      guardian_name: "",
      guardian_phone: "",
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <RegisterHeader backHref="/register" backLabel="All Forms" />

      <main className="flex-1 flex items-start justify-center px-4 sm:px-6 pt-8 pb-14 sm:py-11">
        <div className="w-full max-w-xl">
          {submitted ? (
            <RegistrationConfirmation
              submitted={submitted}
              isAdult={false}
              onReset={resetForm}
              resetLabel="Register Another Child"
            />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="text-center space-y-2.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold">
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Kids &amp; Students · Ages 4 – 17</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#061523]">
                  Student Registration
                </h1>
                <p className="text-sm text-slate-500">
                  Fill in your child&apos;s details below — takes under 30 seconds.
                </p>
                <RegisterHelpStrip whatsappTopic="kids sports academy registration" />
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-8 space-y-6">
                {/* 1. Sport */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2.5">
                    Select Sport *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {KIDS_SPORT_OPTIONS.map((sp) => {
                      const active = form.primary_sport === sp.key;
                      return (
                        <button
                          key={sp.key}
                          type="button"
                          onClick={() => setField("primary_sport", sp.key)}
                          className={cn(
                            "py-3 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                            active
                              ? "bg-[#061523] text-white border-[#061523] shadow-xs"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          )}
                        >
                          {sp.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Child Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Child / Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setField("name", e.target.value)}
                    placeholder="e.g. Muhammed Rayan"
                    className="w-full px-4 py-3.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                  />
                </div>

                {/* 3. DOB + Grade */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold text-slate-700">Date of Birth *</label>
                      {ageInfo && (
                        <span className="text-[11px] font-bold text-[#059669]">
                          {ageInfo.age} yrs · {ageInfo.group}
                        </span>
                      )}
                    </div>
                    <input
                      type="date"
                      required
                      value={form.date_of_birth}
                      onChange={(e) => setField("date_of_birth", e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Grade / Class *
                    </label>
                    <select
                      required
                      value={form.grade_class}
                      onChange={(e) => setField("grade_class", e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                    >
                      <option value="">Select Class</option>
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
                  <label className="block text-xs font-bold text-slate-700 mb-2.5">
                    Gender *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { val: "male", label: "Boy" },
                      { val: "female", label: "Girl" },
                    ].map((g) => {
                      const active = form.gender === g.val;
                      return (
                        <button
                          key={g.val}
                          type="button"
                          onClick={() => setField("gender", g.val)}
                          className={cn(
                            "py-3 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                            active
                              ? "bg-[#061523] text-white border-[#061523]"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          )}
                        >
                          {g.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 5. Parent Name & Phone/WhatsApp */}
                <div className="pt-5 border-t border-slate-100 space-y-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Parent / Guardian Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.guardian_name}
                      onChange={(e) => setField("guardian_name", e.target.value)}
                      placeholder="e.g. Abdul Rasheed"
                      className="w-full px-4 py-3.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Parent Phone / WhatsApp *
                    </label>
                    <PhoneInputField
                      value={form.guardian_phone}
                      onChange={(digits) => setField("guardian_phone", digits)}
                    />
                  </div>
                </div>

                {error && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2 text-xs font-semibold text-rose-700">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 px-5 rounded-2xl bg-[#05b292] hover:bg-[#049c80] text-white font-black text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting…</span>
                    </>
                  ) : (
                    <span>Submit Student Registration</span>
                  )}
                </button>
              </div>

              <p className="text-center text-xs text-slate-500">
                Registering for an adult (18+) instead?{" "}
                <Link href="/register/adults" className="font-bold text-[#0284c7] hover:underline">
                  Open Adults Registration →
                </Link>
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export default function KidsRegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Loading registration form…
        </div>
      }
    >
      <KidsRegisterFormContent />
    </Suspense>
  );
}
