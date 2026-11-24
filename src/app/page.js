"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Play,
  Users,
  Calendar,
  BarChart3,
  User,
  CreditCard,
  CheckCircle2,
  ChevronDown,
  Menu,
  X,
  Check,
  Bell,
  Layers,
  UserPlus,
} from "lucide-react";
import { useUser, UserButton } from "@clerk/nextjs";
import { cn } from "@/lib/utils";

/**
 * Exact LIPS Sports Tracker Brand Mark from Reference Design
 */
function SaasBrandMark({ size = "md" }) {
  const isSm = size === "sm";
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Dual diagonal blue forward bars with bottom-left notch */}
      <svg
        width={isSm ? "24" : "34"}
        height={isSm ? "22" : "30"}
        viewBox="0 0 36 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        {/* Left diagonal bar with bottom-left foot */}
        <path
          d="M2 27.5H7.5L18.5 3H12.5L4.5 21H2V27.5Z"
          fill="#1152d4"
        />
        {/* Right parallel diagonal bar */}
        <path
          d="M14.5 27.5H20.5L31.5 3H25.5L14.5 27.5Z"
          fill="#1d63eb"
        />
      </svg>
      <div className="leading-none">
        <div
          className={cn(
            "font-black italic tracking-tight text-[#0a1120]",
            isSm ? "text-[15px]" : "text-[22px]"
          )}
        >
          LIPS
        </div>
        <div
          className={cn(
            "font-bold text-[#0a1120] tracking-tight",
            isSm ? "text-[8.5px] -mt-0.5" : "text-[11.5px] -mt-0.5"
          )}
        >
          Sports Tracker
        </div>
      </div>
    </div>
  );
}

/**
 * Custom Whistle Outline Icon matching "For Coaches" in Hero
 */
function WhistleIcon({ className = "w-6 h-6" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M11 6h9a1 1 0 0 1 1 1v3a2 2 0 0 1-2 2h-4.5" />
      <circle cx="8.5" cy="13.5" r="5.5" />
      <circle cx="8.5" cy="13.5" r="2" />
      <path d="M5 4.5 6.5 6" />
      <path d="M9 3v2" />
    </svg>
  );
}

export default function SaasLandingPage() {
  const { isSignedIn, isLoaded } = useUser();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoSubmitted, setDemoSubmitted] = useState(false);
  const [mockAttendance, setMockAttendance] = useState([
    { id: 1, init: "AF", name: "A. Fathima", present: true },
    { id: 2, init: "MR", name: "M. Riawan", present: true },
    { id: 3, init: "SN", name: "S. Nandhan", present: true },
    { id: 4, init: "AP", name: "A. Pranav", present: true },
  ]);

  const [demoForm, setDemoForm] = useState({
    name: "",
    schoolName: "",
    phone: "",
    email: "",
  });

  const toggleMockPlayer = (id) => {
    setMockAttendance((prev) =>
      prev.map((p) => (p.id === id ? { ...p, present: !p.present } : p))
    );
  };

  const handleDemoSubmit = (e) => {
    e.preventDefault();
    setDemoSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-white text-[#0a1120] font-sans selection:bg-[#1152d4] selection:text-white flex flex-col">
      {/* =================================================================== */}
      {/* 1. NAVBAR + HERO SECTION (SEAMLESS INTEGRATED CANVAS)               */}
      {/* =================================================================== */}
      <div className="relative overflow-hidden bg-white">
        {/* Hero Right-Side Photograph (/hero-athletes.jpg) */}
        <div className="hidden lg:block absolute right-0 top-0 bottom-0 w-[62%] pointer-events-none select-none overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/hero-athletes.jpg"
            alt="Little India Public School young athlete running in blue LIPS kit"
            className="w-full h-full object-cover object-[center_18%]"
          />

          {/* Top Navbar Soft White Blend so nav links sit cleanly */}
          <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white via-white/75 to-transparent" />

          {/* Wide Left-Edge Smooth White Gradient Fade into Headline */}
          <div className="absolute inset-y-0 left-0 w-[44%] bg-gradient-to-r from-white via-white/95 to-transparent" />

          {/* Bottom-Left Soft Blend behind "For Athletes" pillar */}
          <div className="absolute left-0 bottom-0 w-[55%] h-28 bg-gradient-to-tr from-white via-white/85 to-transparent" />

          {/* Diagonal Royal-Blue Translucent Geometric Ribbons on Right Edge */}
          <div
            className="absolute inset-y-0 right-0 w-[46%] bg-[#1d63eb]/65"
            style={{
              clipPath: "polygon(100% 18%, 34% 100%, 100% 100%)",
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-[40%] bg-[#1152d4]/85"
            style={{
              clipPath: "polygon(100% 34%, 46% 100%, 100% 100%)",
            }}
          />
        </div>

        {/* TOP NAVIGATION BAR */}
        <header className="relative z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
            {/* Left Brand */}
            <Link href="/" className="hover:opacity-95 transition-opacity">
              <SaasBrandMark />
            </Link>

            {/* Center Nav Links */}
            <nav className="hidden md:flex items-center gap-8 text-[13.5px] font-semibold text-[#0a1120]">
              <a
                href="#platform"
                className="inline-flex items-center gap-1 hover:text-[#1152d4] transition-colors"
              >
                <span>Product</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-600 stroke-[2.2]" />
              </a>
              <a
                href="#for-schools"
                className="hover:text-[#1152d4] transition-colors"
              >
                For Schools
              </a>
              <a
                href="#product-in-action"
                className="hover:text-[#1152d4] transition-colors"
              >
                For Coaches
              </a>
              <a
                href="#vision"
                className="hover:text-[#1152d4] transition-colors"
              >
                Our Vision
              </a>
              <a
                href="#starting-at-lips"
                className="hover:text-[#1152d4] transition-colors"
              >
                About
              </a>
            </nav>

            {/* Right CTA Buttons */}
            <div className="hidden sm:flex items-center gap-2.5">
              {isLoaded && isSignedIn ? (
                <div className="flex items-center gap-3">
                  <Link
                    href="/admin"
                    className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-[13px] font-bold text-[#0a1120] hover:bg-slate-50 transition-colors"
                  >
                    Dashboard
                  </Link>
                  <UserButton afterSignOutUrl="/" />
                </div>
              ) : (
                <>
                  <Link
                    href="/sign-in"
                    className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-[13px] font-bold text-[#0a1120] hover:bg-slate-50 transition-colors"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/sign-up"
                    className="px-3.5 py-2 rounded-lg border border-[#1152d4]/30 bg-blue-50/90 hover:bg-blue-100 text-[#1152d4] text-[13px] font-bold transition-colors"
                  >
                    Sign Up
                  </Link>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  setDemoSubmitted(false);
                  setDemoModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1152d4] hover:bg-[#0d43b3] text-white text-[13px] font-bold shadow-xs transition-all cursor-pointer"
              >
                <span>Request a Demo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg border border-slate-200 bg-white text-slate-800"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="md:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-5 space-y-2.5 shadow-lg">
              <a
                href="#platform"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-bold text-slate-900 hover:bg-slate-50"
              >
                Product
              </a>
              <a
                href="#for-schools"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-bold text-slate-900 hover:bg-slate-50"
              >
                For Schools
              </a>
              <a
                href="#product-in-action"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-bold text-slate-900 hover:bg-slate-50"
              >
                For Coaches
              </a>
              <a
                href="#vision"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-bold text-slate-900 hover:bg-slate-50"
              >
                Our Vision
              </a>
              <a
                href="#starting-at-lips"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-bold text-slate-900 hover:bg-slate-50"
              >
                About
              </a>
              <Link
                href="/academy"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-bold text-[#1152d4] bg-blue-50"
              >
                LIPS Sports Academy Portal →
              </Link>
              <div className="pt-2 grid grid-cols-3 gap-2">
                <Link
                  href="/sign-in"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 text-center rounded-lg border border-slate-300 text-xs font-bold"
                >
                  Log in
                </Link>
                <Link
                  href="/sign-up"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 text-center rounded-lg border border-[#1152d4]/30 bg-blue-50 text-[#1152d4] text-xs font-bold"
                >
                  Sign Up
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setDemoSubmitted(false);
                    setDemoModalOpen(true);
                  }}
                  className="py-2.5 rounded-lg bg-[#1152d4] text-white text-xs font-bold"
                >
                  Demo →
                </button>
              </div>
            </div>
          )}
        </header>

        {/* HERO CONTENT */}
        <section className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10 lg:pt-10 lg:pb-12">
          <div className="max-w-[540px]">
            {/* Eyebrow */}
            <div className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] text-[#0a1120] mb-3.5">
              SPORTS MANAGEMENT &amp; ATHLETE DEVELOPMENT
            </div>

            {/* 3-Line Bold Headline */}
            <h1 className="text-[2.4rem] sm:text-[3.1rem] lg:text-[3.5rem] font-extrabold tracking-[-0.025em] text-[#0a1120] leading-[1.06] mb-5">
              <span className="block">Every athlete has</span>
              <span className="block">potential. Make</span>
              <span className="block">
                their <span className="text-[#1152d4]">progress visible.</span>
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-sm sm:text-[15.5px] text-slate-700 leading-[1.55] font-normal max-w-[475px] mb-6">
              A sports management and athlete development platform for schools
              and academies — to run programmes, track participation and build
              long-term sporting records.
            </p>

            {/* Hero CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3.5 mb-10">
              <button
                type="button"
                onClick={() => {
                  setDemoSubmitted(false);
                  setDemoModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1152d4] hover:bg-[#0d43b3] text-white text-[13.5px] font-bold shadow-sm transition-all cursor-pointer"
              >
                <span>Request a Demo</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href="#product-in-action"
                className="inline-flex items-center gap-2.5 px-5 py-3 rounded-lg bg-white hover:bg-slate-50 text-[#0a1120] border border-slate-300 text-[13.5px] font-bold transition-all"
              >
                <span className="w-5 h-5 rounded-full border-[1.5px] border-[#0a1120] flex items-center justify-center">
                  <Play className="w-2.5 h-2.5 fill-[#0a1120] text-[#0a1120] ml-0.5" />
                </span>
                <span>See How it Works</span>
              </a>
            </div>

            {/* Mobile Hero Photo */}
            <div className="lg:hidden relative rounded-2xl overflow-hidden border border-slate-200 aspect-[16/10] mb-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/hero-athletes.jpg"
                alt="Young LIPS athlete running"
                className="w-full h-full object-cover object-[center_20%]"
              />
              <div
                className="absolute inset-y-0 right-0 w-[40%] bg-[#1152d4]/80"
                style={{ clipPath: "polygon(100% 25%, 35% 100%, 100% 100%)" }}
              />
            </div>
          </div>

          {/* Bottom 3-Pillar Strip with Diagonal Slash Dividers */}
          <div className="max-w-[650px] grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-0 items-center pt-2">
            {/* Pillar 1: For Schools */}
            <div className="flex items-start gap-3 pr-4">
              <Users className="w-6 h-6 text-[#1152d4] stroke-[1.8] shrink-0 mt-0.5" />
              <div>
                <div className="text-[13px] font-extrabold text-[#0a1120] leading-tight">
                  For Schools
                </div>
                <div className="text-[11.5px] text-slate-600 leading-snug mt-0.5">
                  Manage programmes
                  <span className="block">across sports</span>
                </div>
              </div>
            </div>

            {/* Pillar 2: For Coaches (with left diagonal divider) */}
            <div className="relative flex items-start gap-3 sm:pl-6 pr-4">
              <span className="hidden sm:block absolute left-0 top-1 bottom-1 w-[1.5px] bg-slate-300/90 rotate-[18deg]" />
              <WhistleIcon className="w-6 h-6 text-[#1152d4] shrink-0 mt-0.5" />
              <div>
                <div className="text-[13px] font-extrabold text-[#0a1120] leading-tight">
                  For Coaches
                </div>
                <div className="text-[11.5px] text-slate-600 leading-snug mt-0.5">
                  Run training, track
                  <span className="block">attendance &amp; progress</span>
                </div>
              </div>
            </div>

            {/* Pillar 3: For Athletes (with left diagonal divider) */}
            <div className="relative flex items-start gap-3 sm:pl-6">
              <span className="hidden sm:block absolute left-0 top-1 bottom-1 w-[1.5px] bg-slate-300/90 rotate-[18deg]" />
              <BarChart3 className="w-6 h-6 text-[#1152d4] stroke-[1.8] shrink-0 mt-0.5" />
              <div>
                <div className="text-[13px] font-extrabold text-[#0a1120] leading-tight">
                  For Athletes
                </div>
                <div className="text-[11.5px] text-slate-600 leading-snug mt-0.5">
                  Build a lasting
                  <span className="block">sporting profile</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <main className="flex-1">
        {/* =================================================================== */}
        {/* 2. "THE PROBLEM" SECTION                                            */}
        {/* =================================================================== */}
        <section id="for-schools" className="py-6 sm:py-8 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl bg-[#eef4ff] px-6 py-7 sm:px-9 sm:py-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Left Column */}
                <div className="lg:col-span-4 lg:border-r lg:border-slate-300/80 lg:pr-8 space-y-1.5">
                  <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#1d63eb]">
                    THE PROBLEM
                  </div>
                  <h2 className="text-[22px] sm:text-[25px] font-extrabold text-[#0a1120] leading-[1.2] tracking-tight">
                    Talent exists, but
                    <span className="block">development often</span>
                    <span className="block">goes undocumented.</span>
                  </h2>
                </div>

                {/* Right 3 Columns (Icons directly on #eef4ff background) */}
                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-7 lg:pl-4">
                  <div className="space-y-2.5">
                    <Calendar className="w-6 h-6 text-[#1152d4] stroke-[1.8]" />
                    <p className="text-[13.5px] text-[#0a1120] leading-snug font-normal">
                      Training and participation
                      <span className="block">records are often</span>
                      <span className="block">incomplete.</span>
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <BarChart3 className="w-6 h-6 text-[#1152d4] stroke-[1.8]" />
                    <p className="text-[13.5px] text-[#0a1120] leading-snug font-normal">
                      It&apos;s difficult to track
                      <span className="block">an athlete&apos;s progress</span>
                      <span className="block">over time.</span>
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <User className="w-6 h-6 text-[#1152d4] stroke-[1.8]" />
                    <p className="text-[13.5px] text-[#0a1120] leading-snug font-normal">
                      Students&apos; achievements
                      <span className="block">rarely follow them when</span>
                      <span className="block">they move to new programmes.</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* 3. "THE PLATFORM" (5 CLEAN MODULE CARDS)                            */}
        {/* =================================================================== */}
        <section id="platform" className="py-10 sm:py-12 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto space-y-2 mb-8">
              <div className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#1d63eb]">
                THE PLATFORM
              </div>
              <h2 className="text-2xl sm:text-[32px] font-extrabold text-[#0a1120] tracking-tight">
                A practical platform for sports programmes
              </h2>
              <p className="text-xs sm:text-[14.5px] text-slate-600 font-normal">
                Everything schools and academies need to manage and grow their
                sports programmes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Card 1 */}
              <div className="rounded-2xl bg-[#eef4ff] p-6 space-y-3">
                <Users className="w-7 h-7 text-[#1152d4] stroke-[1.8]" />
                <h3 className="text-[16px] font-extrabold text-[#0a1120] leading-snug pt-1">
                  Student
                  <span className="block">Management</span>
                </h3>
                <p className="text-[12.5px] text-slate-700 leading-relaxed">
                  Maintain student profiles and programme details.
                </p>
              </div>

              {/* Card 2 */}
              <div className="rounded-2xl bg-[#eef4ff] p-6 space-y-3">
                <Calendar className="w-7 h-7 text-[#1152d4] stroke-[1.8]" />
                <h3 className="text-[16px] font-extrabold text-[#0a1120] leading-snug pt-1">
                  Attendance
                  <span className="block">Tracking</span>
                </h3>
                <p className="text-[12.5px] text-slate-700 leading-relaxed">
                  Record and monitor training attendance digitally.
                </p>
              </div>

              {/* Card 3 */}
              <div className="rounded-2xl bg-[#eef4ff] p-6 space-y-3">
                <CreditCard className="w-7 h-7 text-[#1152d4] stroke-[1.8]" />
                <h3 className="text-[16px] font-extrabold text-[#0a1120] leading-snug pt-1">
                  Fee
                  <span className="block">Management</span>
                </h3>
                <p className="text-[12.5px] text-slate-700 leading-relaxed">
                  Manage sports programme fees in one place.
                </p>
              </div>

              {/* Card 4 */}
              <div className="rounded-2xl bg-[#eef4ff] p-6 space-y-3">
                <User className="w-7 h-7 text-[#1152d4] stroke-[1.8]" />
                <h3 className="text-[16px] font-extrabold text-[#0a1120] leading-snug pt-1">
                  Coach Portal
                </h3>
                <p className="text-[12.5px] text-slate-700 leading-relaxed">
                  A dedicated space for coaches to manage their sessions and
                  students.
                </p>
              </div>

              {/* Card 5 */}
              <div className="relative rounded-2xl bg-[#eef4ff] p-6 space-y-3">
                <span className="absolute top-5 right-5 px-2.5 py-0.5 rounded-md bg-[#d8e6ff] text-[#1152d4] text-[11px] font-bold">
                  Next
                </span>
                <BarChart3 className="w-7 h-7 text-[#1152d4] stroke-[1.8]" />
                <h3 className="text-[16px] font-extrabold text-[#0a1120] leading-snug pt-1">
                  Athlete
                <span className="block">Development</span>
                </h3>
                <p className="text-[12.5px] text-slate-700 leading-relaxed">
                  Record fitness assessments and track progress over time.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* 4. "THE PRODUCT IN ACTION" (LAPTOP + MOBILE MOCKUP)                 */}
        {/* =================================================================== */}
        <section id="product-in-action" className="py-12 sm:py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              {/* Left Column */}
              <div className="lg:col-span-5 space-y-4">
                <div className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#1d63eb]">
                  THE PRODUCT IN ACTION
                </div>
                <h2 className="text-2xl sm:text-[32px] font-extrabold text-[#0a1120] tracking-tight leading-[1.15]">
                  Built for the way
                  <span className="block">schools and coaches</span>
                  <span className="block">actually work.</span>
                </h2>
                <p className="text-[13.5px] text-slate-700 leading-relaxed max-w-md">
                  A simple, focused system that brings programme management,
                  training operations and student records together.
                </p>

                <ul className="space-y-3 pt-2">
                  {[
                    "Admin dashboard for overall management",
                    "Coach portal for day-to-day training operations",
                    "Student management and programme records",
                    "Attendance and fee management",
                  ].map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-3 text-[13.5px] font-medium text-[#0a1120]"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#dbe8ff] text-[#1152d4] flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right Column: Laptop + Overlapping Phone Mockup */}
              <div className="lg:col-span-7 relative">
                <div className="relative mx-auto max-w-[660px] pr-0 sm:pr-8 pb-4">
                  {/* Laptop Screen Frame */}
                  <div className="rounded-t-[20px] bg-[#1e2430] p-2.5 sm:p-3 shadow-2xl border border-slate-700">
                    <div className="rounded-[12px] bg-[#f4f7fc] overflow-hidden border border-slate-200">
                      <div className="grid grid-cols-12 min-h-[300px] sm:min-h-[340px]">
                        {/* Sidebar inside Laptop */}
                        <div className="col-span-3 bg-white border-r border-slate-200/90 p-3.5 flex flex-col justify-between">
                          <div className="space-y-4">
                            <div className="scale-90 origin-left">
                              <SaasBrandMark size="sm" />
                            </div>
                            <div className="space-y-1 text-[11px] font-semibold">
                              <div className="px-2.5 py-1.5 rounded-lg bg-[#1152d4] text-white font-bold flex items-center gap-2">
                                <span>⌂</span>
                                <span>Dashboard</span>
                              </div>
                              {[
                                { label: "Students", icon: "👥" },
                                { label: "Coaches", icon: "👤" },
                                { label: "Attendance", icon: "📅" },
                                { label: "Fees", icon: "💳" },
                                { label: "Programmes", icon: "❖" },
                                { label: "Reports", icon: "📊" },
                              ].map((nav) => (
                                <div
                                  key={nav.label}
                                  className="px-2.5 py-1.5 rounded-lg text-slate-600 flex items-center gap-2"
                                >
                                  <span className="text-[10px] opacity-70">
                                    {nav.icon}
                                  </span>
                                  <span>{nav.label}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Main Dashboard inside Laptop */}
                        <div className="col-span-9 p-4 sm:p-5 space-y-3.5 bg-[#f3f7fd] pr-6 sm:pr-20">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-sm font-extrabold text-[#0a1120]">
                                Good morning, Admin
                              </div>
                              <div className="text-[10.5px] text-slate-500 font-medium">
                                Little India Public School
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Bell className="w-4 h-4 text-slate-400" />
                              <div className="w-7 h-7 rounded-full bg-[#1152d4] text-white text-[11px] font-bold flex items-center justify-center">
                                A
                              </div>
                            </div>
                          </div>

                          {/* 3 KPI Cards */}
                          <div className="grid grid-cols-3 gap-2.5">
                            <div className="bg-white rounded-xl p-3 border border-slate-200/70 shadow-2xs flex items-center justify-between">
                              <div>
                                <div className="text-[10px] text-slate-500 font-semibold">
                                  Students
                                </div>
                                <div className="text-xl font-extrabold text-[#0a1120] mt-0.5 tabular-nums">
                                  248
                                </div>
                              </div>
                              <Users className="w-4 h-4 text-[#1152d4]" />
                            </div>

                            <div className="bg-white rounded-xl p-3 border border-slate-200/70 shadow-2xs flex items-center justify-between">
                              <div>
                                <div className="text-[10px] text-slate-500 font-semibold">
                                  Coaches
                                </div>
                                <div className="text-xl font-extrabold text-[#0a1120] mt-0.5 tabular-nums">
                                  8
                                </div>
                              </div>
                              <User className="w-4 h-4 text-[#1152d4]" />
                            </div>

                            <div className="bg-white rounded-xl p-3 border border-slate-200/70 shadow-2xs flex items-center justify-between">
                              <div>
                                <div className="text-[10px] text-slate-500 font-semibold">
                                  Programmes
                                </div>
                                <div className="text-xl font-extrabold text-[#0a1120] mt-0.5 tabular-nums">
                                  4
                                </div>
                              </div>
                              <Layers className="w-4 h-4 text-[#1152d4]" />
                            </div>
                          </div>

                          {/* Bottom 2 Cards */}
                          <div className="grid grid-cols-12 gap-2.5">
                            {/* Training Attendance Donut Card */}
                            <div className="col-span-6 bg-white rounded-xl p-3.5 border border-slate-200/70 flex flex-col items-center justify-center">
                              <div className="text-[10px] font-bold text-[#0a1120] self-start mb-2">
                                Training Attendance{" "}
                                <span className="font-normal text-slate-400">
                                  (This Month)
                                </span>
                              </div>
                              <div className="relative w-20 h-20 flex items-center justify-center">
                                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 36 36">
                                  <path
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke="#e2e8f0"
                                    strokeWidth="3.4"
                                  />
                                  <path
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke="#1152d4"
                                    strokeWidth="3.4"
                                    strokeDasharray="92, 100"
                                    strokeLinecap="round"
                                  />
                                </svg>
                                <span className="absolute text-base font-extrabold text-[#0a1120] tabular-nums">
                                  92%
                                </span>
                              </div>
                              <div className="text-[9.5px] text-slate-600 font-semibold mt-1">
                                Average Attendance
                              </div>
                            </div>

                            {/* Programme Overview Card */}
                            <div className="col-span-6 bg-white rounded-xl p-3.5 border border-slate-200/70 space-y-2.5">
                              <div className="text-[10px] font-bold text-[#0a1120]">
                                Programme Overview
                              </div>
                              {[
                                { icon: "⚽", name: "Football", count: 126 },
                                { icon: "🏃", name: "Athletics", count: 48 },
                                { icon: "🏸", name: "Badminton", count: 38 },
                                { icon: "🏅", name: "Other Sports", count: 36 },
                              ].map((row) => (
                                <div
                                  key={row.name}
                                  className="flex items-center justify-between text-[10px] font-semibold text-slate-700 pb-1 border-b border-slate-100 last:border-none"
                                >
                                  <div className="flex items-center gap-1.5">
                                    <span>{row.icon}</span>
                                    <span>{row.name}</span>
                                  </div>
                                  <span className="font-bold text-[#0a1120] tabular-nums">
                                    {row.count}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Silver Laptop Base Lip */}
                  <div className="h-3.5 bg-gradient-to-b from-slate-200 to-slate-300 rounded-b-xl -mx-3 shadow-md flex items-center justify-center">
                    <div className="w-16 h-1 bg-slate-400 rounded-full" />
                  </div>

                  {/* Overlapping Coach Mobile Phone on Right */}
                  <div className="hidden sm:block absolute right-0 -bottom-1 w-[190px] rounded-[26px] bg-[#1e2430] p-2 shadow-2xl border border-slate-700">
                    <div className="rounded-[20px] bg-white p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="scale-75 origin-left">
                          <SaasBrandMark size="sm" />
                        </div>
                        <span className="text-[10px] text-slate-400 font-bold">
                          ✕
                        </span>
                      </div>

                      <div>
                        <div className="text-[11px] font-extrabold text-[#0a1120]">
                          Mark Attendance
                        </div>
                        <div className="mt-1 flex items-center justify-between px-2 py-1 rounded-md bg-slate-50 border border-slate-200 text-[9.5px] font-semibold text-slate-600">
                          <span>Tue, 14 Jan</span>
                          <ChevronDown className="w-3 h-3 text-slate-400" />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        {mockAttendance.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => toggleMockPlayer(st.id)}
                            className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg bg-slate-50/80 hover:bg-blue-50/50 border border-slate-100 text-[10px] font-semibold text-[#0a1120] cursor-pointer"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="w-4 h-4 rounded-full bg-slate-200/80 text-slate-700 text-[8px] font-bold flex items-center justify-center">
                                {st.init}
                              </span>
                              <span>{st.name}</span>
                            </div>
                            <span
                              className={cn(
                                "w-3.5 h-3.5 rounded-[3px] flex items-center justify-center text-[8px]",
                                st.present
                                  ? "bg-[#1152d4] text-white"
                                  : "border border-slate-300 bg-white text-transparent"
                              )}
                            >
                              ✓
                            </span>
                          </button>
                        ))}
                      </div>

                      <div className="w-full py-2 rounded-lg bg-[#1152d4] text-white text-center text-[10px] font-bold">
                        Save Attendance
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* 5. "STARTING AT LIPS" SECTION                                       */}
        {/* =================================================================== */}
        <section id="starting-at-lips" className="py-10 sm:py-14 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Photo */}
              <div className="lg:col-span-4">
                <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm aspect-[16/10]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/FootballCoach.png"
                    alt="LIPS Coach and athletes at Little India Public School"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {/* Center Text */}
              <div className="lg:col-span-5 space-y-2.5">
                <div className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#1d63eb]">
                  STARTING AT LIPS
                </div>
                <h2 className="text-2xl sm:text-[28px] font-extrabold text-[#0a1120] tracking-tight leading-[1.18]">
                  Beginning at
                  <span className="block">Little India Public School</span>
                </h2>
                <p className="text-[13px] text-slate-700 leading-relaxed">
                  We&apos;re building and testing LIPS Sports Tracker at Little
                  India Public School in Malappuram, Kerala — working closely
                  with coaches and the school team to solve real operational
                  needs and improve the sports programme.
                </p>
                <div className="pt-1.5 flex flex-wrap items-center gap-3">
                  <Link
                    href="/academy"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1152d4] hover:underline"
                  >
                    <span>Explore LIPS Academy Showcase</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <span className="text-slate-300">•</span>
                  <Link
                    href="/athletes"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1152d4] hover:underline"
                  >
                    <span>Discover LIPS Athletes</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Right Checkmarks */}
              <div className="lg:col-span-3 space-y-3.5">
                {[
                  "Live implementation at the school",
                  "Used by administrators and coaches",
                  "Managing students, attendance and programme fees",
                ].map((pt) => (
                  <div
                    key={pt}
                    className="flex items-start gap-2.5 text-[13px] font-medium text-[#0a1120]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#1152d4] shrink-0 mt-0.5" />
                    <span className="leading-snug">{pt}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* 6. "THE BIGGER VISION" ROYAL BLUE BANNER WITH GOALPOST & FOOTBALL   */}
        {/* =================================================================== */}
        <section id="vision" className="py-6 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#0e3c96] via-[#1352c8] to-[#0a2f7a] text-white px-7 py-8 sm:px-10 sm:py-10 shadow-lg">
              {/* Right-Side Goalpost Net, Turf & Soccer Ball Illustration matching Reference */}
              <div className="hidden md:block pointer-events-none absolute right-0 top-0 bottom-0 w-72 overflow-hidden">
                {/* Soft stadium light flare */}
                <div className="absolute -top-8 right-12 w-40 h-40 rounded-full bg-sky-300/20 blur-2xl" />
                {/* Green turf strip at bottom right */}
                <div className="absolute bottom-0 right-0 left-0 h-5 bg-gradient-to-r from-transparent via-emerald-700/60 to-emerald-600/80" />
                {/* Goalpost & Net SVG */}
                <svg
                  viewBox="0 0 220 140"
                  fill="none"
                  className="absolute bottom-2 right-3 w-52 h-32 opacity-80"
                >
                  {/* Net mesh lines */}
                  <g stroke="rgba(255,255,255,0.22)" strokeWidth="0.8">
                    <line x1="65" y1="22" x2="205" y2="12" />
                    <line x1="65" y1="42" x2="205" y2="32" />
                    <line x1="65" y1="62" x2="205" y2="52" />
                    <line x1="65" y1="82" x2="205" y2="72" />
                    <line x1="65" y1="102" x2="205" y2="92" />
                    <line x1="85" y1="20" x2="95" y2="125" />
                    <line x1="110" y1="18" x2="120" y2="125" />
                    <line x1="135" y1="16" x2="145" y2="125" />
                    <line x1="160" y1="14" x2="170" y2="125" />
                    <line x1="185" y1="12" x2="195" y2="125" />
                  </g>
                  {/* Goalpost Frame */}
                  <path
                    d="M60 128V22L200 10V128"
                    stroke="rgba(255,255,255,0.85)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M200 10L215 22V128"
                    stroke="rgba(255,255,255,0.45)"
                    strokeWidth="2"
                  />
                </svg>

                {/* Realistic Classic Pentagonal Football on Foreground Turf */}
                <svg
                  viewBox="0 0 64 64"
                  className="absolute bottom-1.5 right-32 w-14 h-14 drop-shadow-lg"
                >
                  <circle cx="32" cy="32" r="28" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
                  <polygon points="32,18 41,25 37,36 27,36 23,25" fill="#0f172a" />
                  <polygon points="32,4 39,9 32,18 25,9" fill="#0f172a" />
                  <polygon points="56,22 52,32 41,25 46,14" fill="#0f172a" />
                  <polygon points="8,22 18,14 23,25 12,32" fill="#0f172a" />
                  <polygon points="18,52 14,41 27,36 29,48" fill="#0f172a" />
                  <polygon points="46,52 35,48 37,36 50,41" fill="#0f172a" />
                </svg>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center relative z-10">
                {/* Left Headline */}
                <div className="lg:col-span-5 lg:border-r lg:border-white/25 lg:pr-8 space-y-1">
                  <div className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-blue-200">
                    THE BIGGER VISION
                  </div>
                  <h2 className="text-2xl sm:text-[28px] font-extrabold tracking-tight leading-[1.18]">
                    A trusted sporting record
                    <span className="block">
                      for <span className="text-[#8ab4f8]">every athlete.</span>
                    </span>
                  </h2>
                </div>

                {/* Middle Description */}
                <div className="lg:col-span-5">
                  <p className="text-xs sm:text-[13.5px] text-blue-50/95 leading-relaxed font-normal">
                    A long-term, portable record of an athlete&apos;s training,
                    fitness, performance and achievements — creating more
                    opportunities as they grow.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* 7. BOTTOM CALL TO ACTION STRIP                                      */}
        {/* =================================================================== */}
        <section className="py-10 sm:py-12 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <h2 className="text-2xl sm:text-[28px] font-extrabold text-[#0a1120] tracking-tight max-w-md leading-[1.18]">
                Let&apos;s build the next generation
                <span className="block">of sports development together.</span>
              </h2>

              <p className="text-xs sm:text-[13.5px] text-slate-700 max-w-sm leading-relaxed">
                Are you a school, academy, coach or organisation interested in
                implementing LIPS Sports Tracker?
              </p>

              <div>
                <button
                  type="button"
                  onClick={() => {
                    setDemoSubmitted(false);
                    setDemoModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1152d4] hover:bg-[#0d43b3] text-white text-[13.5px] font-bold shadow-sm transition-all cursor-pointer"
                >
                  <span>Get in Touch</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* =================================================================== */}
      {/* REQUEST A DEMO / GET IN TOUCH MODAL                                 */}
      {/* =================================================================== */}
      {demoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#0a1120] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold">
                  Request a Demo — LIPS Sports Tracker
                </h3>
                <p className="text-xs text-slate-400">
                  Bring structured sports management to your school or academy
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDemoModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {demoSubmitted ? (
              <div className="p-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-lg font-extrabold text-slate-900">
                  Thank you, {demoForm.name || "Partner"}!
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  We have received your demo enquiry for{" "}
                  <span className="font-bold text-slate-900">
                    {demoForm.schoolName || "your institution"}
                  </span>
                  . Our team will reach out to you shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setDemoModalOpen(false)}
                  className="w-full py-2.5 rounded-lg bg-[#1152d4] text-white text-xs font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleDemoSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Principal / Sports Director"
                    value={demoForm.name}
                    onChange={(e) =>
                      setDemoForm({ ...demoForm, name: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#1152d4]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    School / Academy Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Little India Public School"
                    value={demoForm.schoolName}
                    onChange={(e) =>
                      setDemoForm({ ...demoForm, schoolName: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#1152d4]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Phone / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={demoForm.phone}
                      onChange={(e) =>
                        setDemoForm({ ...demoForm, phone: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#1152d4]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="name@school.edu"
                      value={demoForm.email}
                      onChange={(e) =>
                        setDemoForm({ ...demoForm, email: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-xs font-medium focus:outline-none focus:border-[#1152d4]"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDemoModalOpen(false)}
                    className="px-4 py-2.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#1152d4] hover:bg-[#0d43b3] text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <span>Submit Demo Request</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
