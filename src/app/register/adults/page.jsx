"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Clock, Languages, Loader2, MapPin, UserRound } from "lucide-react";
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

const COPY = {
  en: {
    badge: "Adults & Parents · Swimming & Badminton",
    title: "Adults Registration",
    subtitle: "Quick registration for evening Swimming & Badminton batches.",
    fullName: "Your Full Name *",
    fullNamePlaceholder: "e.g. Rajesh Kumar",
    age: "Age (Years) *",
    agePlaceholder: "e.g. 32",
    gender: "Gender *",
    male: "Male",
    female: "Female",
    place: "Place / Location *",
    placePlaceholder: "e.g. Mongam, Kondotty, Manjeri",
    phone: "Phone / WhatsApp Number *",
    sport: "Interested Sport *",
    sportLabels: { swimming: "Swimming", badminton: "Badminton" },
    time: "Preferred Time *",
    slotTags: { "Batch 1": "Batch 1", "Batch 2": "Batch 2" },
    submit: "Submit Adult Registration",
    submitting: "Submitting…",
    switchPrompt: "Registering a child / school student?",
    switchLink: "Open Kids Registration →",
    resetLabel: "Register Another Adult",
    errors: {
      name: "Please enter your full name.",
      age: "Please enter a valid age (14 – 90 years).",
      place: "Please enter your place / location.",
      phone: "Please enter a valid 10-digit phone / WhatsApp number.",
      time: "Please select your preferred training time.",
      generic: "Could not submit registration. Please try again.",
    },
  },
  ml: {
    badge: "മുതിർന്നവർ & രക്ഷിതാക്കൾ · നീന്തൽ & ബാഡ്മിന്റൺ",
    title: "മുതിർന്നവർക്കുള്ള രജിസ്ട്രേഷൻ",
    subtitle: "നീന്തൽ, ബാഡ്മിന്റൺ ബാച്ചുകളിലേക്ക് വേഗത്തിൽ രജിസ്റ്റർ ചെയ്യൂ.",
    fullName: "പൂർണ്ണമായ പേര് *",
    fullNamePlaceholder: "ഉദാ: രാജേഷ് കുമാർ",
    age: "വയസ്സ് *",
    agePlaceholder: "ഉദാ: 32",
    gender: "ലിംഗഭേദം (Gender) *",
    male: "പുരുഷൻ (Male)",
    female: "സ്ത്രീ (Female)",
    place: "സ്ഥലം *",
    placePlaceholder: "ഉദാ: മോങ്ങം, കൊണ്ടോട്ടി, മഞ്ചേരി",
    phone: "ഫോൺ / വാട്‌സ്ആപ്പ് നമ്പർ *",
    sport: "താൽപ്പര്യമുള്ള കായികയിനം *",
    sportLabels: { swimming: "നീന്തൽ (Swimming)", badminton: "ബാഡ്മിന്റൺ (Badminton)" },
    time: "അനുയോജ്യമായ സമയം *",
    slotTags: { "Batch 1": "ബാച്ച് 1", "Batch 2": "ബാച്ച് 2" },
    submit: "രജിസ്ട്രേഷൻ സമർപ്പിക്കുക",
    submitting: "സമർപ്പിക്കുന്നു…",
    switchPrompt: "കുട്ടികളെയാണോ രജിസ്റ്റർ ചെയ്യേണ്ടത്?",
    switchLink: "കുട്ടികളുടെ രജിസ്ട്രേഷൻ ഫോം →",
    resetLabel: "മറ്റൊരാളെ രജിസ്റ്റർ ചെയ്യുക",
    errors: {
      name: "ദയവായി നിങ്ങളുടെ പേര് നൽകുക.",
      age: "ദയവായി ശരിയായ വയസ്സ് നൽകുക (14 – 90).",
      place: "ദയവായി നിങ്ങളുടെ സ്ഥലം നൽകുക.",
      phone: "ദയവായി 10 അക്ക ഫോൺ / വാട്‌സ്ആപ്പ് നമ്പർ നൽകുക.",
      time: "ദയവായി അനുയോജ്യമായ സമയം തിരഞ്ഞെടുക്കുക.",
      generic: "രജിസ്ട്രേഷൻ സമർപ്പിക്കാൻ കഴിഞ്ഞില്ല. വീണ്ടും ശ്രമിക്കുക.",
    },
  },
};

function AdultsRegisterFormContent() {
  const searchParams = useSearchParams();
  const rawSportParam = (searchParams.get("sport") || "")
    .toLowerCase()
    .replace(/[\s-]/g, "");
  const initialSport = ADULT_SPORT_OPTIONS.some((s) => s.key === rawSportParam)
    ? rawSportParam
    : "swimming";
  const initialLang = (searchParams.get("lang") || "").toLowerCase() === "ml" ? "ml" : "en";

  const [lang, setLang] = useState(initialLang);
  const t = COPY[lang];

  const [form, setForm] = useState({
    primary_sport: initialSport,
    name: "",
    age: "",
    gender: "male",
    place: "",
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
    if (!form.name.trim()) return setError(t.errors.name);
    if (!parsedAge || Number.isNaN(parsedAge) || parsedAge < 14 || parsedAge > 90) {
      return setError(t.errors.age);
    }
    if (!form.place.trim()) return setError(t.errors.place);
    if (phoneDigits.length !== 10) return setError(t.errors.phone);
    if (!form.preferred_time) return setError(t.errors.time);

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("applicant_type", "adult");
      fd.append("name", form.name.trim());
      fd.append("age", String(parsedAge));
      fd.append("gender", form.gender);
      fd.append("place", form.place.trim());
      fd.append("primary_sport", form.primary_sport);
      fd.append("guardian_phone", phoneDigits);
      fd.append("whatsapp_phone", phoneDigits);
      fd.append("preferred_time", form.preferred_time);

      const res = await fetch("/api/register", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || t.errors.generic);
      setSubmitted(json.registration);
    } catch (err) {
      setError(err.message || t.errors.generic);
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
      place: "",
      phone: "",
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <RegisterHeader backHref="/register" backLabel="All Forms" />

      <main className="flex-1 flex items-start justify-center px-4 sm:px-6 pt-7 pb-14 sm:py-11">
        <div className="w-full max-w-xl">
          {submitted ? (
            <RegistrationConfirmation
              submitted={submitted}
              isAdult={true}
              onReset={resetForm}
              resetLabel={t.resetLabel}
            />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Language Switcher: English / മലയാളം */}
              <div className="flex justify-center">
                <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white border border-slate-200 shadow-2xs">
                  <span className="pl-2.5 pr-1 text-slate-400">
                    <Languages className="w-3.5 h-3.5" />
                  </span>
                  <button
                    type="button"
                    onClick={() => setLang("en")}
                    className={cn(
                      "px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer",
                      lang === "en"
                        ? "bg-[#061523] text-white"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang("ml")}
                    className={cn(
                      "px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer",
                      lang === "ml"
                        ? "bg-[#061523] text-white"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    മലയാളം
                  </button>
                </div>
              </div>

              <div className="text-center space-y-2.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-xs font-extrabold">
                  <UserRound className="w-3.5 h-3.5" />
                  <span>{t.badge}</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#061523]">
                  {t.title}
                </h1>
                <p className="text-sm text-slate-500">{t.subtitle}</p>
                <RegisterHelpStrip whatsappTopic="adults swimming or badminton registration" />
              </div>

              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-5 sm:p-8 space-y-6">
                {/* 1. Full Name + Age */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      {t.fullName}
                    </label>
                    <input
                      type="text"
                      required
                      autoComplete="name"
                      value={form.name}
                      onChange={(e) => setField("name", e.target.value)}
                      placeholder={t.fullNamePlaceholder}
                      className="w-full px-4 py-3.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      {t.age}
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      required
                      min="14"
                      max="90"
                      value={form.age}
                      onChange={(e) => setField("age", e.target.value)}
                      placeholder={t.agePlaceholder}
                      className="w-full px-4 py-3.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm font-semibold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                    />
                  </div>
                </div>

                {/* 2. Gender */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2.5">
                    {t.gender}
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { val: "male", label: t.male },
                      { val: "female", label: t.female },
                    ].map((g) => {
                      const active = form.gender === g.val;
                      return (
                        <button
                          key={g.val}
                          type="button"
                          onClick={() => setField("gender", g.val)}
                          className={cn(
                            "py-3.5 px-4 rounded-xl border text-xs sm:text-sm font-bold transition-all cursor-pointer",
                            active
                              ? "bg-[#061523] text-white border-[#061523] shadow-xs"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          )}
                        >
                          {g.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Place / Location */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{t.place}</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.place}
                    onChange={(e) => setField("place", e.target.value)}
                    placeholder={t.placePlaceholder}
                    className="w-full px-4 py-3.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                  />
                </div>

                {/* 4. Phone / WhatsApp */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    {t.phone}
                  </label>
                  <PhoneInputField
                    value={form.phone}
                    onChange={(digits) => setField("phone", digits)}
                  />
                </div>

                {/* 5. Interested Sport (Swimming & Badminton only) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2.5">
                    {t.sport}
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
                          {t.sportLabels[sp.key] || sp.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6. Preferred Time */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2.5 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#059669]" />
                    <span>{t.time}</span>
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
                          <div className="text-xs font-bold leading-tight">
                            {t.slotTags[slot.tag] || slot.tag}
                          </div>
                          <div
                            className={cn(
                              "text-[11px] mt-0.5 tabular-nums",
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
                      <span>{t.submitting}</span>
                    </>
                  ) : (
                    <span>{t.submit}</span>
                  )}
                </button>
              </div>

              <p className="text-center text-xs text-slate-500">
                {t.switchPrompt}{" "}
                <Link href="/register/kids" className="font-bold text-[#059669] hover:underline">
                  {t.switchLink}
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
