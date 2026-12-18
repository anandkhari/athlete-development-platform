"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Clock, Loader2, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ADULT_SPORT_OPTIONS,
  PhoneInputField,
  RegisterHeader,
  RegisterHelpStrip,
  RegistrationConfirmation,
  TIME_SLOTS,
  cleanTenDigits,
} from "@/components/register/RegisterShell";

function AdultsRegisterFormContent() {
  const searchParams = useSearchParams();
  const rawSportParam = (searchParams.get("sport") || "")
    .toLowerCase()
    .replace(/[\s-]/g, "");
  const initialSport = ADULT_SPORT_OPTIONS.some((s) => s.key === rawSportParam)
    ? rawSportParam
    : "swimming";

  const [form, setForm] = useState({
    primary_sport: initialSport,
    name: "",
    age: "",
    phone: "",
    preferred_time: "4:00 – 5:30 PM",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(null);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const phoneDigits = cleanTenDigits(form.phone);
    const parsedAge = parseInt(form.age, 10);
    if (!form.name.trim()) return setError("Please enter your full name.");
    if (!parsedAge || Number.isNaN(parsedAge) || parsedAge < 14 || parsedAge > 90) {
      return setError("Please enter a valid age (14 – 90 years).");
    }
    if (phoneDigits.length !== 10) {
      return setError("Please enter a valid 10-digit phone / WhatsApp number.");
    }
    if (!form.preferred_time) return setError("Please select your preferred training time.");

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("applicant_type", "adult");
      fd.append("name", form.name.trim());
      fd.append("age", String(parsedAge));
      fd.append("primary_sport", form.primary_sport);
      fd.append("guardian_phone", phoneDigits);
      fd.append("whatsapp_phone", phoneDigits);
      fd.append("preferred_time", form.preferred_time);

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
      age: "",
      phone: "",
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
              isAdult={true}
              onReset={resetForm}
              resetLabel="Register Another Adult"
            />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="text-center space-y-2.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-xs font-extrabold">
                  <UserRound className="w-3.5 h-3.5" />
                  <span>Adults &amp; Parents · Swimming &amp; Badminton</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#061523]">
                  Adults Registration
                </h1>
                <p className="text-sm text-slate-500">
                  5 quick details — takes under 15 seconds.
                </p>
                <RegisterHelpStrip whatsappTopic="adults swimming or badminton registration" />
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-8 space-y-6">
                {/* 1. Full Name + Age */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      autoComplete="name"
                      value={form.name}
                      onChange={(e) => setField("name", e.target.value)}
                      placeholder="e.g. Rajesh Kumar"
                      className="w-full px-4 py-3.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Age (Years) *
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      required
                      min="14"
                      max="90"
                      value={form.age}
                      onChange={(e) => setField("age", e.target.value)}
                      placeholder="e.g. 32"
                      className="w-full px-4 py-3.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm font-semibold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                    />
                  </div>
                </div>

                {/* 2. Phone / WhatsApp */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Phone / WhatsApp Number *
                  </label>
                  <PhoneInputField
                    value={form.phone}
                    onChange={(digits) => setField("phone", digits)}
                  />
                </div>

                {/* 3. Interested Sport (Swimming & Badminton only) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2.5">
                    Interested Sport *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {ADULT_SPORT_OPTIONS.map((sp) => {
                      const active = form.primary_sport === sp.key;
                      return (
                        <button
                          key={sp.key}
                          type="button"
                          onClick={() => setField("primary_sport", sp.key)}
                          className={cn(
                            "py-3.5 px-4 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer",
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

                {/* 4. Preferred Time */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2.5 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#059669]" />
                    <span>Preferred Time *</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {TIME_SLOTS.map((slot) => {
                      const active = form.preferred_time === slot.value;
                      return (
                        <button
                          key={slot.value}
                          type="button"
                          onClick={() => setField("preferred_time", slot.value)}
                          className={cn(
                            "px-3.5 py-3 rounded-xl border text-left transition-all cursor-pointer",
                            active
                              ? "bg-[#061523] text-white border-[#061523] shadow-xs"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          )}
                        >
                          <div className="text-xs font-bold leading-tight">{slot.tag}</div>
                          <div
                            className={cn(
                              "text-[11px] mt-0.5",
                              active ? "text-slate-300" : "text-slate-500"
                            )}
                          >
                            {slot.short}
                          </div>
                        </button>
                      );
                    })}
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
                    <span>Submit Adult Registration</span>
                  )}
                </button>
              </div>

              <p className="text-center text-xs text-slate-500">
                Registering a child / school student?{" "}
                <Link href="/register/kids" className="font-bold text-[#059669] hover:underline">
                  Open Kids Registration →
                </Link>
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export default function AdultsRegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Loading registration form…
        </div>
      }
    >
      <AdultsRegisterFormContent />
    </Suspense>
  );
}
