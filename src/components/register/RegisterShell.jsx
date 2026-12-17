"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  MessageCircle,
  Phone,
} from "lucide-react";

export const ACADEMY_WHATSAPP = "917994921304";
export const ACADEMY_PHONE_DISPLAY = "7994 921 304";

export const KIDS_SPORT_OPTIONS = [
  { key: "football", label: "Football" },
  { key: "swimming", label: "Swimming" },
  { key: "badminton", label: "Badminton" },
  { key: "khokho", label: "Kho Kho" },
];

export const ADULT_SPORT_OPTIONS = [
  { key: "swimming", label: "Swimming" },
  { key: "badminton", label: "Badminton" },
];

export const TIME_SLOTS = [
  { value: "Early Morning (6:00 – 8:00 AM)", short: "6:00 – 8:00 AM", tag: "Early Morning" },
  { value: "Morning (8:00 – 10:00 AM)", short: "8:00 – 10:00 AM", tag: "Morning" },
  { value: "Evening (4:00 – 6:00 PM)", short: "4:00 – 6:00 PM", tag: "Evening" },
  { value: "Night (6:00 – 8:00 PM)", short: "6:00 – 8:00 PM", tag: "Night" },
  { value: "Flexible", short: "Any Batch", tag: "Flexible" },
];

export const GRADE_OPTIONS = [
  "LKG",
  "UKG",
  "Class 1",
  "Class 2",
  "Class 3",
  "Class 4",
  "Class 5",
  "Class 6",
  "Class 7",
  "Class 8",
  "Class 9",
  "Class 10",
  "Class 11",
  "Class 12",
];

export function computeAgeInfo(dob) {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age -= 1;
  if (age < 3 || age > 25) return null;
  let group = "U16";
  if (age <= 10) group = "U10";
  else if (age <= 12) group = "U12";
  else if (age <= 14) group = "U14";
  return { age, group };
}

export function cleanTenDigits(raw) {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.length > 10 && d.startsWith("91")) d = d.slice(2);
  if (d.length > 10 && d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 10);
}

export function formatPhoneDisplay(digits) {
  const d = cleanTenDigits(digits);
  if (d.length <= 5) return d;
  return `${d.slice(0, 5)} ${d.slice(5)}`;
}

export function PhoneInputField({ value, onChange, placeholder = "98765 43210", required = true }) {
  const digits = cleanTenDigits(value);
  const isValid = digits.length === 10;

  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400 select-none pointer-events-none">
        +91
      </span>
      <input
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        required={required}
        value={formatPhoneDisplay(digits)}
        onChange={(e) => onChange(cleanTenDigits(e.target.value))}
        placeholder={placeholder}
        className="w-full pl-11 pr-9 py-3.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm font-semibold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
      />
      {isValid && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center pointer-events-none">
          <Check className="w-3 h-3 stroke-[3]" />
        </span>
      )}
    </div>
  );
}

export function RegisterHeader({ backHref = "/", backLabel = "Back" }) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/lips-logo.png"
            alt="LIPS Sports Academy"
            className="w-9 h-9 object-contain"
          />
          <div>
            <div className="text-sm font-black text-[#061523] leading-tight">
              LIPS Sports Academy
            </div>
            <div className="text-[10px] font-semibold text-slate-500">
              Little India Public School · Malappuram
            </div>
          </div>
        </Link>

        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{backLabel}</span>
        </Link>
      </div>
    </header>
  );
}

export function RegisterHelpStrip({ whatsappTopic = "academy registration" }) {
  return (
    <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
      <a
        href="tel:+917994921304"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-xs font-bold text-slate-700 shadow-2xs transition-colors"
      >
        <Phone className="w-3.5 h-3.5 text-[#061523]" />
        <span>Call {ACADEMY_PHONE_DISPLAY}</span>
      </a>
      <a
        href={`https://wa.me/${ACADEMY_WHATSAPP}?text=${encodeURIComponent(
          `Hello LIPS Sports Academy, I have a quick doubt regarding ${whatsappTopic}.`
        )}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-xs font-bold text-emerald-800 shadow-2xs transition-colors"
      >
        <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
        <span>WhatsApp Help</span>
      </a>
    </div>
  );
}

export function RegistrationConfirmation({
  submitted,
  isAdult,
  onReset,
  resetLabel = "Register Another",
}) {
  const whatsappText = isAdult
    ? `Hello LIPS Sports Academy! I just submitted my Parents & Adults registration for ${submitted.name} (${submitted.sport_label}${
        submitted.preferred_time ? `, Preferred Time: ${submitted.preferred_time}` : ""
      }). Please confirm my slot.`
    : `Hello LIPS Sports Academy! I just registered ${submitted.name} for ${submitted.sport_label} (${submitted.grade_class}${
        submitted.preferred_time ? `, Preferred Time: ${submitted.preferred_time}` : ""
      }). Please confirm our batch timing.`;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-9 text-center space-y-6">
      <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-8 h-8" />
      </div>

      <div className="space-y-1.5">
        <h1 className="text-2xl font-black text-[#061523]">Registration Received!</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Thank you!{" "}
          <strong className="text-[#061523]">{submitted.name}</strong> has been registered for{" "}
          <strong className="text-[#059669]">{submitted.sport_label}</strong>
          {submitted.preferred_time ? ` (${submitted.preferred_time})` : ""}. Our sports
          coordinator will contact you shortly.
        </p>
      </div>

      <div className="flex flex-col gap-3 pt-1">
        <a
          href={`https://wa.me/${ACADEMY_WHATSAPP}?text=${encodeURIComponent(whatsappText)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-4 px-5 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-black text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Confirm on WhatsApp ({ACADEMY_PHONE_DISPLAY})</span>
        </a>

        <button
          type="button"
          onClick={onReset}
          className="w-full py-3.5 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition-colors cursor-pointer"
        >
          {resetLabel}
        </button>
      </div>
    </div>
  );
}
