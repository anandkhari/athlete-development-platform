"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  Zap,
  Target,
  Award,
  Users,
  Calendar,
  CheckCircle2,
  ArrowRight,
  Shield,
  Star,
  Menu,
  X,
  Sparkles,
  BarChart3,
  UserCheck,
  Flame,
  ChevronRight,
  Disc,
  CornerUpRight,
  Lock,
  Layers,
  GraduationCap,
  Building2,
} from "lucide-react";
import TechnicalRadarChart from "@/components/TechnicalRadarChart";
import { Show, UserButton } from "@clerk/nextjs";

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Demo radar data for hero graphic preview
  const heroRadarData = [
    { skill: "Drive & Control", value: 88 },
    { skill: "Receive Ball", value: 92 },
    { skill: "Pass Accuracy", value: 85 },
    { skill: "Shooting", value: 78 },
    { skill: "Header", value: 65 },
    { skill: "Tackle Success", value: 82 },
    { skill: "Right Foot", value: 90 },
    { skill: "Left Foot", value: 72 },
  ];

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans selection:bg-emerald-500 selection:text-white flex flex-col">
      {/* 1. HEADER / NAVIGATION */}
      <header className="sticky top-0 z-50 bg-slate-900/90 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <Activity className="w-6 h-6 text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-white flex items-center gap-1.5">
                LIPS <span className="text-emerald-400 font-medium text-sm px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">TRACKER</span>
              </span>
              <p className="text-[10px] text-slate-400 font-medium tracking-wider uppercase">Youth Football Analytics</p>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-300">
            <a href="#features" className="hover:text-emerald-400 transition-colors">Features</a>
            <a href="#portals" className="hover:text-emerald-400 transition-colors">Role Portals</a>
            <a href="#testimonials" className="hover:text-emerald-400 transition-colors">Testimonials</a>
            <a href="#about" className="hover:text-emerald-400 transition-colors">About System</a>
          </nav>

          {/* Action CTAs */}
          <div className="hidden md:flex items-center gap-3">
            <Show when="signed-out">
              <Link
                href="/sign-in"
                className="text-sm font-semibold text-slate-300 hover:text-white px-4 py-2.5 rounded-xl transition-colors flex items-center gap-1.5"
              >
                <Lock className="w-4 h-4 text-emerald-400" />
                Sign In
              </Link>

              <Link
                href="/sign-up"
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold px-5 py-2.5 rounded-xl transition-all shadow-md shadow-emerald-500/20 hover:shadow-emerald-500/40 flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Get Started
              </Link>
            </Show>

            <Show when="signed-in">
              <Link
                href="/admin"
                className="text-sm font-semibold text-slate-300 hover:text-white px-4 py-2.5 rounded-xl transition-colors flex items-center gap-1.5"
              >
                <Building2 className="w-4 h-4 text-emerald-400" />
                Dashboard
              </Link>
              <UserButton afterSignOutUrl="/" />
            </Show>
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 focus:outline-none"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 pt-2 pb-6 space-y-3">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-semibold text-slate-300 hover:text-white hover:bg-slate-800"
            >
              Features
            </a>
            <a
              href="#portals"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-semibold text-slate-300 hover:text-white hover:bg-slate-800"
            >
              Role Portals
            </a>
            <a
              href="#testimonials"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-lg text-base font-semibold text-slate-300 hover:text-white hover:bg-slate-800"
            >
              Testimonials
            </a>
            <div className="pt-4 border-t border-slate-800 space-y-2">
              <Show when="signed-out">
                <Link
                  href="/sign-up"
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 rounded-xl flex items-center justify-center gap-2 text-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  Get Started
                </Link>
                <Link
                  href="/sign-in"
                  className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 text-sm"
                >
                  <Lock className="w-4 h-4 text-emerald-400" />
                  Sign In
                </Link>
              </Show>

              <Show when="signed-in">
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800/80">
                  <span className="text-xs font-semibold text-slate-300">My Account</span>
                  <UserButton afterSignOutUrl="/" />
                </div>
                <Link
                  href="/admin"
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 rounded-xl flex items-center justify-center gap-2 text-sm"
                >
                  <Building2 className="w-4 h-4" />
                  Admin Dashboard
                </Link>
              </Show>

              <Link
                href="/coach"
                className="w-full bg-slate-800/60 hover:bg-slate-700 text-slate-300 font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 text-xs"
              >
                Coach Hub Demo
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* 2. HERO SECTION */}
        <section className="relative overflow-hidden pt-12 pb-24 lg:pt-20 lg:pb-32 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950">
          {/* Subtle background glow graphics */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[140px] pointer-events-none"></div>
          <div className="absolute top-1/3 right-10 w-[400px] h-[400px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none"></div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
              
              {/* Left Column: Headline & Action Buttons */}
              <div className="lg:col-span-7 space-y-8 text-center lg:text-left">
                
                {/* Badge */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold tracking-wide uppercase">
                  <Sparkles className="w-3.5 h-3.5" />
                  Next-Gen Youth Football Performance Platform
                </div>

                {/* Headline */}
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.1]">
                  Transform Youth Football Development with{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">
                    Real-Time Analytics
                  </span>
                </h1>

                {/* Subheadline */}
                <p className="text-lg sm:text-xl text-slate-300 font-normal leading-relaxed max-w-2xl mx-auto lg:mx-0">
                  Empowering academies, coaches, and parents with 10-skill quantitative radar maps, rapid pitch-side session logging, and streak-based attendance tracking.
                </p>

                {/* CTA Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                  <Show when="signed-out">
                    <Link
                      href="/sign-up"
                      className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-8 py-4 rounded-xl text-base transition-all shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:-translate-y-0.5 flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-5 h-5" />
                      Get Started Free
                      <ArrowRight className="w-4 h-4" />
                    </Link>

                    <Link
                      href="/sign-in"
                      className="w-full sm:w-auto bg-slate-800 hover:bg-slate-700 text-white font-bold px-8 py-4 rounded-xl text-base border border-slate-700 transition-all hover:-translate-y-0.5 flex items-center justify-center gap-2"
                    >
                      <Lock className="w-5 h-5 text-emerald-400" />
                      Sign In
                    </Link>
                  </Show>

                  <Show when="signed-in">
                    <Link
                      href="/admin"
                      className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-8 py-4 rounded-xl text-base transition-all shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:-translate-y-0.5 flex items-center justify-center gap-2"
                    >
                      <Building2 className="w-5 h-5" />
                      Open Admin Dashboard
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </Show>

                  <Link
                    href="/coach"
                    className="w-full sm:w-auto text-slate-400 hover:text-white font-semibold px-5 py-4 rounded-xl text-sm transition-colors flex items-center justify-center gap-1.5"
                  >
                    Coach Hub Demo
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>

                {/* Social Proof Mini Bar */}
                <div className="pt-6 border-t border-slate-800/80 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-slate-400 text-xs font-semibold">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    10-Point Skill Standard
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Rapid Pitch-side Logging
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Parent Transparency
                  </div>
                </div>
              </div>

              {/* Right Column: Dynamic Interactive UI Mockup */}
              <div className="lg:col-span-5">
                <div className="relative mx-auto max-w-md lg:max-w-none">
                  {/* Card Container */}
                  <div className="bg-slate-800/90 border border-slate-700 rounded-3xl p-6 shadow-2xl backdrop-blur-xl relative z-10 space-y-6">
                    {/* Mock Header */}
                    <div className="flex items-center justify-between border-b border-slate-700/80 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center font-bold text-emerald-400">
                          #10
                        </div>
                        <div>
                          <h3 className="font-bold text-white text-base">Arjun Menon</h3>
                          <p className="text-xs text-slate-400">Midfielder • U-14 Academy Roster</p>
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-orange-400 fill-orange-400" />
                        8 Streak
                      </span>
                    </div>

                    {/* Radar Chart Component embedded */}
                    <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-700/60">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 text-emerald-400" />
                          10-Skill Technical Radar
                        </span>
                        <span className="text-xs text-emerald-400 font-bold">Overall: 84%</span>
                      </div>
                      <TechnicalRadarChart radarData={heroRadarData} />
                    </div>

                    {/* Metric Quick Pills */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-700/50">
                        <span className="text-[11px] font-semibold text-slate-400 block">Attendance Rate</span>
                        <span className="text-xl font-extrabold text-emerald-400">94%</span>
                        <span className="text-[10px] text-slate-500 block">16/17 Sessions</span>
                      </div>
                      <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-700/50">
                        <span className="text-[11px] font-semibold text-slate-400 block">Top Competency</span>
                        <span className="text-xl font-extrabold text-cyan-400">Receive Ball</span>
                        <span className="text-[10px] text-slate-500 block">92% Rating Score</span>
                      </div>
                    </div>
                  </div>

                  {/* Decorative glowing backdrops */}
                  <div className="absolute -inset-1.5 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-3xl blur-xl opacity-20 -z-10"></div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* 3. KEY STATS BANNER */}
        <section className="bg-slate-950 border-y border-slate-800 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              <div className="space-y-1">
                <p className="text-3xl sm:text-4xl font-black text-white tracking-tight">1,000+</p>
                <p className="text-xs sm:text-sm font-medium text-slate-400">Teams & Academies</p>
              </div>
              <div className="space-y-1">
                <p className="text-3xl sm:text-4xl font-black text-emerald-400 tracking-tight">50,000+</p>
                <p className="text-xs sm:text-sm font-medium text-slate-400">Sessions Logged</p>
              </div>
              <div className="space-y-1">
                <p className="text-3xl sm:text-4xl font-black text-cyan-400 tracking-tight">98%</p>
                <p className="text-xs sm:text-sm font-medium text-slate-400">Parent Satisfaction</p>
              </div>
              <div className="space-y-1">
                <p className="text-3xl sm:text-4xl font-black text-amber-400 tracking-tight">10-Skill</p>
                <p className="text-xs sm:text-sm font-medium text-slate-400">Quantitative Standard</p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. THREE CORE FEATURE SECTIONS */}
        <section id="features" className="py-24 bg-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
            
            {/* Feature Header */}
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                End-to-End Capabilities
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Designed for the Pitch, Built for Growth
              </h2>
              <p className="text-slate-400 text-base sm:text-lg">
                Solving the friction between on-field training evaluation, student athletic development, and parent progress updates.
              </p>
            </div>

            {/* 3 Feature Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              
              {/* Feature 1: Coach Input */}
              <div className="bg-slate-800/60 border border-slate-700/80 rounded-3xl p-8 space-y-6 hover:border-emerald-500/50 transition-all hover:-translate-y-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                    <UserCheck className="w-7 h-7" />
                  </div>
                  <h3 className="text-2xl font-extrabold text-white tracking-tight">Rapid Coach Pitch-side Input</h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Mark attendance in one tap, rate 10 quantitative technical skills, and log qualitative coordinative capacities on mobile without disrupting practice.
                  </p>
                  <ul className="space-y-2.5 pt-2 text-xs font-medium text-slate-400">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      1-Tap Roster Attendance Marking
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      10-Skill Quantitative Competency Sliders
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      Qualitative Coordinative Ratings (1-5)
                    </li>
                  </ul>
                </div>
                <Link
                  href="/coach"
                  className="inline-flex items-center text-sm font-bold text-emerald-400 hover:text-emerald-300 gap-1 pt-4"
                >
                  Explore Coach Portal <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Feature 2: Student Progress */}
              <div className="bg-slate-800/60 border border-slate-700/80 rounded-3xl p-8 space-y-6 hover:border-cyan-500/50 transition-all hover:-translate-y-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                    <Target className="w-7 h-7" />
                  </div>
                  <h3 className="text-2xl font-extrabold text-white tracking-tight">10-Skill Radar & Streaks</h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Students visualize technical proficiency across 10 core metrics, monitor streak achievements, and target focus areas to boost performance.
                  </p>
                  <ul className="space-y-2.5 pt-2 text-xs font-medium text-slate-400">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                      Interactive 10-Point Skill Polygons
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                      Attendance Streak & Record Badges
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
                      Automatic Strengths & Weaknesses Sorting
                    </li>
                  </ul>
                </div>
                <Link
                  href="/player/1"
                  className="inline-flex items-center text-sm font-bold text-cyan-400 hover:text-cyan-300 gap-1 pt-4"
                >
                  View Student View <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Feature 3: Parent Reports */}
              <div className="bg-slate-800/60 border border-slate-700/80 rounded-3xl p-8 space-y-6 hover:border-amber-500/50 transition-all hover:-translate-y-1 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                    <Award className="w-7 h-7" />
                  </div>
                  <h3 className="text-2xl font-extrabold text-white tracking-tight">Actionable Parent Reports</h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Clear progress metrics, plain-language coach notes, and attendance badges that bridge training sessions to home conversations.
                  </p>
                  <ul className="space-y-2.5 pt-2 text-xs font-medium text-slate-400">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                      Transparent Metric Status Badges
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                      Coach Qualitative Feedback & Notes
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                      Printable Progress Certificates
                    </li>
                  </ul>
                </div>
                <Link
                  href="/player/1"
                  className="inline-flex items-center text-sm font-bold text-amber-400 hover:text-amber-300 gap-1 pt-4"
                >
                  See Parent View <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

            </div>
          </div>
        </section>

        {/* 5. ROLE PORTAL GATEWAY SECTION */}
        <section id="portals" className="py-24 bg-slate-950 border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <h2 className="text-3xl font-black text-white tracking-tight">Choose Your Role Portal</h2>
              <p className="text-slate-400 text-sm">Direct access to live platform interactive views</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Coach Gateway */}
              <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 hover:border-emerald-500/40 transition-all space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Coach Access</span>
                  <UserCheck className="w-5 h-5 text-emerald-400" />
                </div>
                <h4 className="text-xl font-bold text-white">Coach Portal</h4>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Manage roster sessions, log attendance, evaluate technical skills, and review team statistics.
                </p>
                <Link
                  href="/coach"
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3 rounded-xl flex items-center justify-center gap-2 text-sm transition-all shadow-md shadow-emerald-500/10"
                >
                  Enter Coach Hub
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Student & Parent Gateway */}
              <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 hover:border-cyan-500/40 transition-all space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Student & Parent Access</span>
                  <BarChart3 className="w-5 h-5 text-cyan-400" />
                </div>
                <h4 className="text-xl font-bold text-white">Player & Parent View</h4>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Inspect 10-skill radar graphs, attendance records, personal streaks, and strength insights.
                </p>
                <Link
                  href="/player/1"
                  className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 text-sm border border-slate-700 transition-all"
                >
                  View Player Profile
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Admin Gateway */}
              <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 hover:border-slate-600 transition-all space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Management Access</span>
                  <Shield className="w-5 h-5 text-slate-400" />
                </div>
                <h4 className="text-xl font-bold text-white">Admin Dashboard</h4>
                <p className="text-slate-400 text-xs leading-relaxed">
                  School overview stats, full player registry, team attendance rates, and academy exports.
                </p>
                <Link
                  href="/admin"
                  className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-3 rounded-xl flex items-center justify-center gap-2 text-sm border border-slate-700 transition-all"
                >
                  Open Admin Hub
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 6. TESTIMONIALS SECTION */}
        <section id="testimonials" className="py-24 bg-slate-900 border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
            <div className="text-center max-w-2xl mx-auto space-y-4">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                Trusted Across Academies
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Loved by Coaches, Athletes & Parents
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Testimonial 1 */}
              <div className="bg-slate-800/80 p-8 rounded-3xl border border-slate-700/70 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-slate-200 text-sm leading-relaxed italic">
                    &ldquo;LIPS reduced our session logging time from 20 minutes to under 2 minutes. The radar charts have completely transformed how our youth players understand their weaknesses.&rdquo;
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-700/50 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center text-sm">
                    AM
                  </div>
                  <div>
                    <h5 className="font-bold text-white text-sm">Coach Arjun M.</h5>
                    <p className="text-xs text-slate-400">Head Coach, Premier Youth Academy</p>
                  </div>
                </div>
              </div>

              {/* Testimonial 2 */}
              <div className="bg-slate-800/80 p-8 rounded-3xl border border-slate-700/70 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-slate-200 text-sm leading-relaxed italic">
                    &ldquo;Parents love the transparency. Attendance has increased by 18% since introducing the streak tracker badges. Kids are genuinely excited to keep their streak alive!&rdquo;
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-700/50 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center text-sm">
                    RS
                  </div>
                  <div>
                    <h5 className="font-bold text-white text-sm">Rohan Sharma</h5>
                    <p className="text-xs text-slate-400">Academy Director</p>
                  </div>
                </div>
              </div>

              {/* Testimonial 3 */}
              <div className="bg-slate-800/80 p-8 rounded-3xl border border-slate-700/70 space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-slate-200 text-sm leading-relaxed italic">
                    &ldquo;Finally, I can see my son&apos;s real technical growth instead of guessing. The 10-skill breakdown is super clear and gives us actionable things to practice at home.&rdquo;
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-700/50 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center text-sm">
                    VP
                  </div>
                  <div>
                    <h5 className="font-bold text-white text-sm">Vikram Patel</h5>
                    <p className="text-xs text-slate-400">Parent of U-14 Midfielder</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. BOTTOM CTA HERO */}
        <section className="py-20 bg-gradient-to-tr from-emerald-950 via-slate-900 to-cyan-950 border-t border-slate-800 text-center relative overflow-hidden">
          <div className="max-w-4xl mx-auto px-4 space-y-8 relative z-10">
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Ready to Transform Your Sports Management?
            </h2>
            <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto">
              Equip your school or sports academy with automated attendance, longitudinal athletic passports, and real-time radar benchmarking.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <Link
                href="/signup"
                className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-8 py-4 rounded-xl text-base transition-all shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2"
              >
                <Building2 className="w-5 h-5" />
                Register Your Institution
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="w-full sm:w-auto bg-slate-800 hover:bg-slate-700 text-white font-bold px-8 py-4 rounded-xl text-base border border-slate-700 transition-all flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4 text-emerald-400" />
                Portal Sign In
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 8. FOOTER */}
      <footer className="bg-slate-950 border-t border-slate-800 py-12 text-slate-400 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center">
                <Activity className="w-5 h-5 text-slate-950 stroke-[2.5]" />
              </div>
              <span className="text-lg font-black text-white tracking-tight">LIPS Sports Tracker</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 font-semibold">
              <Link href="/signup" className="text-emerald-400 hover:text-emerald-300 transition-colors">Register Institution</Link>
              <Link href="/login" className="hover:text-emerald-400 transition-colors">Sign In</Link>
              <Link href="/coach" className="hover:text-emerald-400 transition-colors">Coach Portal</Link>
              <Link href="/player/1" className="hover:text-emerald-400 transition-colors">Student View</Link>
              <Link href="/admin" className="hover:text-emerald-400 transition-colors">Admin Hub</Link>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-500 text-center sm:text-left">
            <p>&copy; 2026 LIPS Sports Analytics Platform. All rights reserved.</p>
            <p className="flex items-center gap-4">
              <span>Privacy Policy</span>
              <span>•</span>
              <span>Terms of Service</span>
              <span>•</span>
              <span>Youth Sports Safety</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
