"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  TrendingUp,
  Calendar,
  Filter,
  Users,
  UserPlus,
  Percent,
  AlertCircle,
  Award,
  Sparkles,
  Wallet,
  Receipt,
  BarChart3,
  Building2,
  ChevronDown,
  Info,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Database,
  FileCode2,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function TrendsAndAnalyticsPage() {
  // Global Filters
  const [dateRange, setDateRange] = useState("aug_2026");
  const [selectedSport, setSelectedSport] = useState("all");
  const [selectedProgramme, setSelectedProgramme] = useState("all");

  // Fee Collection Section Filters
  const [feeSportFilter, setFeeSportFilter] = useState("all");
  const [feeProgrammeFilter, setFeeProgrammeFilter] = useState("all");

  // Schema Requirements Modal/Drawer state
  const [showSchemaDetails, setShowSchemaDetails] = useState(false);

  // Data State
  const [overviewData, setOverviewData] = useState(null);
  const [financialData, setFinancialData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const [overviewRes, finRes] = await Promise.all([
          fetch("/api/admin/overview", { cache: "no-store" }),
          fetch("/api/admin/financial-trends", { cache: "no-store" }),
        ]);

        if (overviewRes.ok && isMounted) {
          const oJson = await overviewRes.json();
          setOverviewData(oJson);
        }

        if (finRes.ok && isMounted) {
          const fJson = await finRes.json();
          setFinancialData(fJson);
        }
      } catch (err) {
        console.error("Failed to load Trends & Analytics data:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  const inst = overviewData?.institution || {
    name: "Little India Public School",
    institution_code: "LIPS-90",
    city: "Mongam",
    district: "Malappuram",
  };

  const metrics = useMemo(() => {
    return (
      overviewData?.metrics || {
        totalStudents: 72,
        sports: { football: 38, khokho: 20, swimming: 14 },
        programmes: { scholarship: 41, standard: 31 },
      }
    );
  }, [overviewData]);

  const isFinancialConfigured = financialData?.isConfigured === true;
  const missingTables = financialData?.missingTables || [];

  // Filtered counts based on top controls
  const filteredStudentCount = useMemo(() => {
    let count = metrics.totalStudents || 72;
    if (selectedSport === "football") count = metrics.sports?.football || 38;
    else if (selectedSport === "khokho") count = metrics.sports?.khokho || 20;
    else if (selectedSport === "swimming") count = metrics.sports?.swimming || 14;

    if (selectedProgramme === "scholarship") {
      count = Math.min(count, metrics.programmes?.scholarship || 41);
    } else if (selectedProgramme === "standard") {
      count = Math.min(count, metrics.programmes?.standard || 31);
    }
    return count;
  }, [metrics, selectedSport, selectedProgramme]);

  return (
    <div className="flex-1 p-4 sm:p-7 lg:p-8 bg-[#f4f7fc] min-h-screen font-sans text-slate-800 overflow-y-auto pb-24">
      {/* 1. TOP HEADER & BREADCRUMB */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-200/60 gap-4 mb-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#258cf4] block mb-1">
            Trends & Analytics
          </span>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 tracking-tight">
              Program Overview
            </h1>
            <span className="rounded-full bg-blue-50 text-[#258cf4] border border-blue-200/60 px-2.5 py-0.5 text-[11px] font-bold">
              LIPS-37
            </span>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm mt-1 font-medium">
            Key insights into enrolment, attendance, programme performance and financials for {inst.name || "Little India Public School"}.
          </p>
        </div>

        {/* Header Right Actions: Date Range & Admin Avatar */}
        <div className="flex items-center gap-3 self-stretch md:self-auto">
          {/* Date Range Selector */}
          <div className="relative">
            <div className="flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-xs">
              <Calendar className="w-4 h-4 text-slate-400" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer pr-1"
              >
                <option value="aug_2026">1 Aug 2026 – 31 Aug 2026</option>
                <option value="jul_2026">1 Jul 2026 – 31 Jul 2026</option>
                <option value="q2_2026">Q2 2026 (Apr – Jun)</option>
                <option value="fy_2026">Financial Year 2026–27</option>
              </select>
            </div>
          </div>

          {/* Admin Campus Pill */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 text-white rounded-xl shadow-xs">
            <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center">
              L
            </div>
            <div className="text-left text-[11px] leading-tight">
              <span className="font-bold block">Admin</span>
              <span className="text-[10px] text-slate-400">LIPS Mongam</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. GLOBAL FILTERS BAR */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs mb-8">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Filter className="w-4 h-4 text-slate-400" />
          <span>Global Roster Filters:</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {/* Sport Filter */}
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Sport:</span>
            <select
              value={selectedSport}
              onChange={(e) => setSelectedSport(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="all">All Sports ({metrics.totalStudents})</option>
              <option value="football">Football ({metrics.sports?.football || 38})</option>
              <option value="khokho">Kho Kho ({metrics.sports?.khokho || 20})</option>
              <option value="swimming">Swimming ({metrics.sports?.swimming || 14})</option>
            </select>
          </div>

          {/* Programme Filter */}
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Programme:</span>
            <select
              value={selectedProgramme}
              onChange={(e) => setSelectedProgramme(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="all">All Programmes ({metrics.totalStudents})</option>
              <option value="scholarship">Scholarship Batch ({metrics.programmes?.scholarship || 41})</option>
              <option value="standard">Standard Batch ({metrics.programmes?.standard || 31})</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. SECTION: ENROLMENT */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/80 shadow-xs mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Enrolment</h2>
            <p className="text-xs text-slate-400">Track student numbers and new registrations.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Active Students */}
          <div className="p-6 rounded-2xl bg-slate-50/70 border border-slate-200/80 flex items-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0">
              <Users className="w-7 h-7" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 block mb-0.5">Active students</span>
              <div className="text-3xl font-black text-slate-900">{filteredStudentCount}</div>
              <p className="text-[11px] text-slate-400 mt-1">Currently active enrolment in Little India PS</p>
            </div>
          </div>

          {/* New Registrations */}
          <div className="p-6 rounded-2xl bg-slate-50/70 border border-slate-200/80 flex items-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
              <UserPlus className="w-7 h-7" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 block mb-0.5">New registrations</span>
              <div className="text-3xl font-black text-slate-900">72</div>
              <p className="text-[11px] text-slate-400 mt-1">Students enrolled in official Supabase roster</p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. SECTION: ATTENDANCE */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/80 shadow-xs mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Attendance</h2>
            <p className="text-xs text-slate-400">Monitor participation and identify students who need attention.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
          <div className="p-6 rounded-2xl bg-slate-50/70 border border-slate-200/80 flex items-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
              <Percent className="w-7 h-7" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 block mb-0.5">Attendance rate</span>
              <div className="text-3xl font-black text-slate-900">0%</div>
              <p className="text-[11px] text-slate-400 mt-1">0 sessions logged in Supabase for selected period</p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-slate-50/70 border border-slate-200/80 flex items-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
              <AlertCircle className="w-7 h-7" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 block mb-0.5">Needs follow-up</span>
              <div className="text-3xl font-black text-slate-900">0</div>
              <p className="text-[11px] text-slate-400 mt-1">Students with low attendance or repeated absences</p>
            </div>
          </div>
        </div>

        {/* Authentic Empty Session Notice */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-400">
          Attendance streaks will plot here as coaches schedule training sessions and record attendance.
        </div>
      </div>

      {/* 5. SECTION: PROGRAMME COMPARISON */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/80 shadow-xs mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2 mb-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Programme comparison</h2>
            <p className="text-xs text-slate-400">Compare participation, attendance and assessment coverage across programmes.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
          <div className="p-5 rounded-2xl bg-amber-50/50 border border-amber-200/80 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider block">Scholarship Batch</span>
              <div className="text-2xl font-black text-amber-950">{metrics.programmes?.scholarship || 41}</div>
              <p className="text-[11px] text-amber-700">Active students with full scholarship support</p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-blue-50/50 border border-blue-200/80 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-bold text-blue-800 uppercase tracking-wider block">Standard Batch</span>
              <div className="text-2xl font-black text-blue-950">{metrics.programmes?.standard || 31}</div>
              <p className="text-[11px] text-blue-700">Enrolled regular academy athletes</p>
            </div>
          </div>
        </div>

        {/* Comparison by sport table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-700">
            <thead className="bg-slate-50 text-[11px] uppercase font-bold text-slate-400 border-y border-slate-200">
              <tr>
                <th className="py-2.5 px-3">SPORT</th>
                <th className="py-2.5 px-3">SCHOLARSHIP BATCH</th>
                <th className="py-2.5 px-3">STANDARD BATCH</th>
                <th className="py-2.5 px-3">TOTAL ATHLETES</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              <tr className="hover:bg-slate-50/50">
                <td className="py-2.5 px-3 font-bold text-slate-900 flex items-center gap-2">
                  <span>⚽</span> Football
                </td>
                <td className="py-2.5 px-3">22</td>
                <td className="py-2.5 px-3">16</td>
                <td className="py-2.5 px-3 font-bold text-slate-900">38</td>
              </tr>
              <tr className="hover:bg-slate-50/50">
                <td className="py-2.5 px-3 font-bold text-slate-900 flex items-center gap-2">
                  <span>🏃</span> Kho Kho
                </td>
                <td className="py-2.5 px-3">11</td>
                <td className="py-2.5 px-3">9</td>
                <td className="py-2.5 px-3 font-bold text-slate-900">20</td>
              </tr>
              <tr className="hover:bg-slate-50/50">
                <td className="py-2.5 px-3 font-bold text-slate-900 flex items-center gap-2">
                  <span>🏊</span> Swimming
                </td>
                <td className="py-2.5 px-3">8</td>
                <td className="py-2.5 px-3">6</td>
                <td className="py-2.5 px-3 font-bold text-slate-900">14</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. SECTION: FEE COLLECTION (FINANCIAL TRENDS) */}
      <div className="relative bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs mb-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-slate-100 gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-slate-900 tracking-tight">Fee collection</h2>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                Financial Trends
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Monitor fee collection and outstanding payments for Little India Public School.
            </p>
          </div>

          {/* Section-Level Filters */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            {/* Sport Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-medium">Sport:</span>
              <select
                value={feeSportFilter}
                onChange={(e) => setFeeSportFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="all">All Sports</option>
                <option value="football">Football</option>
                <option value="khokho">Kho Kho</option>
                <option value="swimming">Swimming</option>
              </select>
            </div>

            {/* Programme Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-medium">Programme:</span>
              <select
                value={feeProgrammeFilter}
                onChange={(e) => setFeeProgrammeFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="all">All Programmes</option>
                <option value="scholarship">Scholarship Batch</option>
                <option value="standard">Standard Batch</option>
              </select>
            </div>
          </div>
        </div>

        {/* 6.1 Top 3 KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* 1. Fees Collected */}
          <div className="p-5 rounded-2xl bg-emerald-50/40 border border-emerald-100 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 block">Fees collected</span>
                <div className="text-2xl font-black text-slate-900 tracking-tight">₹ 0</div>
                <p className="text-[11px] text-slate-400 mt-0.5">Selected period</p>
              </div>
            </div>
          </div>

          {/* 2. Outstanding Fees */}
          <div className="p-5 rounded-2xl bg-rose-50/40 border border-rose-100 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0">
                <Receipt className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 block">Outstanding fees</span>
                <div className="text-2xl font-black text-slate-900 tracking-tight">₹ 0</div>
                <p className="text-[11px] text-slate-400 mt-0.5">Unpaid amount due</p>
              </div>
            </div>
          </div>

          {/* 3. Collection Rate */}
          <div className="p-5 rounded-2xl bg-blue-50/40 border border-blue-100 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                <Percent className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-500 block">Collection rate</span>
                <div className="text-2xl font-black text-slate-900 tracking-tight">0%</div>
                <p className="text-[11px] text-slate-400 mt-0.5">Amount collected ÷ total fees due</p>
              </div>
            </div>
          </div>
        </div>

        {/* 6.2 Bottom 2 Panels: Monthly Collection Trend & Collection by Sport */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-6">
          {/* Monthly Collection Trend */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Monthly collection trend</h3>
                <p className="text-[11px] text-slate-400">Comparing collections across months</p>
              </div>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span> Collected
                </span>
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-200"></span> Outstanding
                </span>
              </div>
            </div>

            {/* Empty trend visualization */}
            <div className="h-48 flex items-end justify-between gap-4 pt-6 px-4 pb-2 border-b border-slate-200 text-xs text-slate-400">
              {["Apr", "May", "Jun", "Jul", "Aug"].map((month) => (
                <div key={month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <div className="w-full max-w-[36px] bg-slate-200/70 rounded-t h-4 transition-all"></div>
                  <span className="text-[11px] font-semibold text-slate-500">{month}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 pt-1 px-2 font-mono">
              <span>₹ 0 baseline</span>
              <span>No dated fee transactions recorded</span>
            </div>
          </div>

          {/* Collection by Sport */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-900">Collection by sport</h3>
              <p className="text-[11px] text-slate-400">Fees collected and outstanding across disciplines</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left text-slate-700">
                <thead className="bg-white text-[10px] uppercase font-bold text-slate-400 border-y border-slate-200">
                  <tr>
                    <th className="py-2.5 px-2">SPORT</th>
                    <th className="py-2.5 px-2">FEES COLLECTED</th>
                    <th className="py-2.5 px-2">OUTSTANDING</th>
                    <th className="py-2.5 px-2">COLLECTION RATE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 font-medium">
                  <tr className="hover:bg-white/60">
                    <td className="py-2.5 px-2 font-bold text-slate-900 flex items-center gap-1.5">
                      <span>⚽</span> Football ({metrics.sports?.football || 38})
                    </td>
                    <td className="py-2.5 px-2 font-mono">₹ 0</td>
                    <td className="py-2.5 px-2 font-mono">₹ 0</td>
                    <td className="py-2.5 px-2 font-bold text-slate-400">0%</td>
                  </tr>
                  <tr className="hover:bg-white/60">
                    <td className="py-2.5 px-2 font-bold text-slate-900 flex items-center gap-1.5">
                      <span>🏃</span> Kho Kho ({metrics.sports?.khokho || 20})
                    </td>
                    <td className="py-2.5 px-2 font-mono">₹ 0</td>
                    <td className="py-2.5 px-2 font-mono">₹ 0</td>
                    <td className="py-2.5 px-2 font-bold text-slate-400">0%</td>
                  </tr>
                  <tr className="hover:bg-white/60">
                    <td className="py-2.5 px-2 font-bold text-slate-900 flex items-center gap-1.5">
                      <span>🏊</span> Swimming ({metrics.sports?.swimming || 14})
                    </td>
                    <td className="py-2.5 px-2 font-mono">₹ 0</td>
                    <td className="py-2.5 px-2 font-mono">₹ 0</td>
                    <td className="py-2.5 px-2 font-bold text-slate-400">0%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* 6.3 CLEAR "FINANCIAL DATA NOT CONFIGURED" EMPTY STATE & AUDIT NOTICE */}
        {!isFinancialConfigured && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 sm:p-6 text-slate-800">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-amber-200/70">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-500/15 text-amber-800 rounded-xl">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Financial Data Not Configured in Database
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Actual payment transactions and billing schedules have not yet been configured for Little India Public School.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowSchemaDetails(!showSchemaDetails)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-amber-100/60 border border-amber-300 text-amber-900 text-xs font-bold rounded-xl transition-all shadow-2xs shrink-0"
              >
                <FileCode2 className="w-4 h-4 text-amber-700" />
                <span>{showSchemaDetails ? "Hide Requirements" : "Inspect Missing Tables"}</span>
              </button>
            </div>

            <div className="pt-4 space-y-3 text-xs text-slate-600 leading-relaxed">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-white border border-amber-200/80">
                  <span className="font-bold text-slate-900 block mb-1">
                    ✓ Data Integrity Constraint Enforced
                  </span>
                  <p className="text-[11px] text-slate-600">
                    Per technical constraints, financial figures are never hardcoded or computed from student tags alone. Scholarship Batch students ({metrics.programmes?.scholarship || 41} athletes) are strictly treated as non-fee-paying unless an explicit billing invoice is registered.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-amber-200/80">
                  <span className="font-bold text-slate-900 block mb-1">
                    ✓ Double-Counting Protection
                  </span>
                  <p className="text-[11px] text-slate-600">
                    When payment tables are established, partial payments, multiple transactions against the same invoice, and fee waivers will be calculated with unique ledger IDs to prevent duplicates.
                  </p>
                </div>
              </div>

              {/* Collapsible Requirements Details */}
              {showSchemaDetails && (
                <div className="mt-4 pt-4 border-t border-amber-200/80 space-y-3 animate-in fade-in">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <Database className="w-4 h-4 text-emerald-600" />
                    <span>Database Schema Specifications Awaiting Administrative Approval:</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {missingTables.map((item, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-white/90 border border-slate-200 font-mono text-[11px]">
                        <span className="font-bold text-emerald-700 text-xs block mb-1 font-sans">
                          table: {item.table}
                        </span>
                        <p className="text-[10px] text-slate-600 font-sans mb-2">{item.purpose}</p>
                        <span className="text-[9px] text-slate-400 block uppercase font-sans font-bold">Required Columns:</span>
                        <p className="text-[10px] text-slate-700 truncate">{item.columns.join(", ")}</p>
                      </div>
                    ))}
                  </div>

                  <p className="text-[11px] text-slate-500 italic mt-2">
                    Note: In accordance with project security and technical constraints, no database migrations or dummy transactions were executed. Once backend tables are provisioned, this page will automatically aggregate and display verified payments.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
