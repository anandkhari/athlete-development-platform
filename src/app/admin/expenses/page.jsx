"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Wallet,
  Calendar,
  Users,
  Coffee,
  Award,
  Save,
  RotateCcw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Filter,
  Sliders,
  Layers,
  GraduationCap,
  ShieldCheck,
  TrendingUp,
  ArrowRight,
  Search,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SPORT_LABELS = {
  football: { label: "Football", icon: "⚽", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  khokho: { label: "Kho Kho", icon: "🏃", badge: "bg-purple-50 text-purple-700 border-purple-200" },
  swimming: { label: "Swimming", icon: "🏊", badge: "bg-blue-50 text-blue-700 border-blue-200" },
};

function formatINR(amount) {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString("en-IN")}`;
}

export default function ExpensesPage() {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState(null);

  // Editable Rate States (live preview + DB persistence)
  const [coachSessionFee, setCoachSessionFee] = useState(1500);
  const [refreshmentPerStudent, setRefreshmentPerStudent] = useState(20);
  const [useCustomSportRates, setUseCustomSportRates] = useState(false);
  const [sportCoachFees, setSportCoachFees] = useState({
    football: 1500,
    khokho: 1500,
    swimming: 1500,
  });
  const [sportRefreshmentFees, setSportRefreshmentFees] = useState({
    football: 20,
    khokho: 20,
    swimming: 20,
  });

  // View & Filter Controls
  const [selectedPeriod, setSelectedPeriod] = useState("2026-11"); // 'lifetime' or 'YYYY-MM'
  const [sportFilter, setSportFilter] = useState("all"); // 'all' | 'football' | 'khokho' | 'swimming'
  const [batchFilter, setBatchFilter] = useState("all"); // 'all' | 'scholarship' | 'standard' | 'combined'
  const [coachFilter, setCoachFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("overview"); // 'overview' | 'monthly' | 'coaches' | 'sessions'

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const res = await fetch("/api/admin/expenses", { cache: "no-store" });
        if (res.ok && mounted) {
          const json = await res.json();
          setData(json);

          if (json.rates) {
            setCoachSessionFee(Number(json.rates.coachSessionFee ?? 1500));
            setRefreshmentPerStudent(Number(json.rates.refreshmentPerStudent ?? 20));
            setUseCustomSportRates(Boolean(json.rates.useCustomSportRates));
            if (json.rates.sportCoachFees) {
              setSportCoachFees({
                football: Number(json.rates.sportCoachFees.football ?? 1500),
                khokho: Number(json.rates.sportCoachFees.khokho ?? 1500),
                swimming: Number(json.rates.sportCoachFees.swimming ?? 1500),
              });
            }
            if (json.rates.sportRefreshmentFees) {
              setSportRefreshmentFees({
                football: Number(json.rates.sportRefreshmentFees.football ?? 20),
                khokho: Number(json.rates.sportRefreshmentFees.khokho ?? 20),
                swimming: Number(json.rates.sportRefreshmentFees.swimming ?? 20),
              });
            }
          }

          if (json.monthlyBreakdown?.length > 0) {
            const hasNov = json.monthlyBreakdown.some((m) => m.month === "2026-11");
            if (!hasNov) {
              setSelectedPeriod(json.monthlyBreakdown[0].month);
            }
          }
        }
      } catch (err) {
        console.error("Failed to fetch expenses:", err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSaveRates = async (e) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    try {
      const payload = {
        coachSessionFee: Number(coachSessionFee) || 0,
        refreshmentPerStudent: Number(refreshmentPerStudent) || 0,
        useCustomSportRates,
        sportCoachFees: useCustomSportRates
          ? {
              football: Number(sportCoachFees.football) || 0,
              khokho: Number(sportCoachFees.khokho) || 0,
              swimming: Number(sportCoachFees.swimming) || 0,
            }
          : {
              football: Number(coachSessionFee) || 0,
              khokho: Number(coachSessionFee) || 0,
              swimming: Number(coachSessionFee) || 0,
            },
        sportRefreshmentFees: useCustomSportRates
          ? {
              football: Number(sportRefreshmentFees.football) || 0,
              khokho: Number(sportRefreshmentFees.khokho) || 0,
              swimming: Number(sportRefreshmentFees.swimming) || 0,
            }
          : {
              football: Number(refreshmentPerStudent) || 0,
              khokho: Number(refreshmentPerStudent) || 0,
              swimming: Number(refreshmentPerStudent) || 0,
            },
      };

      const res = await fetch("/api/admin/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to save expense rates.");
      }

      setNotification({
        type: "success",
        message: "Training fee & student refreshment rates saved successfully.",
      });
    } catch (err) {
      console.error("Failed to save rates:", err);
      setNotification({
        type: "error",
        message: err.message || "Could not save rates.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Real-time client-side recalculation of all sessions whenever user edits the inputs!
  const computedData = useMemo(() => {
    const rawSessions = data?.sessions || [];

    const getCoachRateForSport = (sport) => {
      if (useCustomSportRates) {
        return Number(sportCoachFees[sport] ?? coachSessionFee) || 0;
      }
      return Number(coachSessionFee) || 0;
    };

    const getRefreshmentRateForSport = (sport) => {
      if (useCustomSportRates) {
        return Number(sportRefreshmentFees[sport] ?? refreshmentPerStudent) || 0;
      }
      return Number(refreshmentPerStudent) || 0;
    };

    const recalculatedSessions = rawSessions.map((s) => {
      const cRate = getCoachRateForSport(s.sport);
      const rRate = getRefreshmentRateForSport(s.sport);
      const cFee = cRate;
      const rCost = s.batchStudentCount * rRate;
      const total = cFee + rCost;
      return {
        ...s,
        coachRate: cRate,
        refreshmentRate: rRate,
        coachFee: cFee,
        refreshmentCost: rCost,
        totalExpense: total,
      };
    });

    // Apply active sport, batch, and coach filters for the filtered view
    const filteredSessions = recalculatedSessions.filter((s) => {
      if (sportFilter !== "all" && s.sport !== sportFilter) return false;
      if (batchFilter !== "all" && s.batchType !== batchFilter) return false;
      if (coachFilter !== "all") {
        if (coachFilter === "unassigned" && s.coach_id !== null) return false;
        if (coachFilter !== "unassigned" && s.coach_id !== coachFilter) return false;
      }
      return true;
    });

    // Helper to aggregate a list of sessions into summary metrics
    const aggregateSessions = (sessionList) => {
      const summary = {
        totalSessions: 0,
        totalBatchStudentSlots: 0,
        totalPresentStudents: 0,
        totalAbsentStudents: 0,
        totalCoachFees: 0,
        totalRefreshmentCost: 0,
        totalExpense: 0,
        bySport: {
          football: {
            sport: "football",
            sessions: 0,
            scholarshipSessions: 0,
            standardSessions: 0,
            combinedSessions: 0,
            batchStudents: 0,
            presentStudents: 0,
            coachFees: 0,
            refreshmentCost: 0,
            totalExpense: 0,
          },
          khokho: {
            sport: "khokho",
            sessions: 0,
            scholarshipSessions: 0,
            standardSessions: 0,
            combinedSessions: 0,
            batchStudents: 0,
            presentStudents: 0,
            coachFees: 0,
            refreshmentCost: 0,
            totalExpense: 0,
          },
          swimming: {
            sport: "swimming",
            sessions: 0,
            scholarshipSessions: 0,
            standardSessions: 0,
            combinedSessions: 0,
            batchStudents: 0,
            presentStudents: 0,
            coachFees: 0,
            refreshmentCost: 0,
            totalExpense: 0,
          },
        },
        byBatch: {
          scholarship: { label: "Scholarship Batch", sessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
          standard: { label: "Standard (Paid) Batch", sessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
          combined: { label: "Combined Squad", sessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
        },
        byCoachMap: {},
      };

      sessionList.forEach((s) => {
        summary.totalSessions += 1;
        summary.totalBatchStudentSlots += s.batchStudentCount;
        summary.totalPresentStudents += s.presentCount;
        summary.totalAbsentStudents += s.absentCount;
        summary.totalCoachFees += s.coachFee;
        summary.totalRefreshmentCost += s.refreshmentCost;
        summary.totalExpense += s.totalExpense;

        const sp = summary.bySport[s.sport];
        if (sp) {
          sp.sessions += 1;
          if (s.batchType === "scholarship") sp.scholarshipSessions += 1;
          else if (s.batchType === "standard") sp.standardSessions += 1;
          else sp.combinedSessions += 1;
          sp.batchStudents += s.batchStudentCount;
          sp.presentStudents += s.presentCount;
          sp.coachFees += s.coachFee;
          sp.refreshmentCost += s.refreshmentCost;
          sp.totalExpense += s.totalExpense;
        }

        const bt = summary.byBatch[s.batchType];
        if (bt) {
          bt.sessions += 1;
          bt.batchStudents += s.batchStudentCount;
          bt.presentStudents += s.presentCount;
          bt.coachFees += s.coachFee;
          bt.refreshmentCost += s.refreshmentCost;
          bt.totalExpense += s.totalExpense;
        }

        const coachKey = s.coach_id || "unassigned";
        if (!summary.byCoachMap[coachKey]) {
          summary.byCoachMap[coachKey] = {
            coach_id: s.coach_id,
            coach_name: s.coach_name,
            sessions: 0,
            scholarshipSessions: 0,
            standardSessions: 0,
            combinedSessions: 0,
            batchStudents: 0,
            presentStudents: 0,
            coachFees: 0,
            refreshmentCost: 0,
            totalExpense: 0,
            sports: new Set(),
          };
        }
        const cm = summary.byCoachMap[coachKey];
        cm.sessions += 1;
        if (s.batchType === "scholarship") cm.scholarshipSessions += 1;
        else if (s.batchType === "standard") cm.standardSessions += 1;
        else cm.combinedSessions += 1;
        cm.batchStudents += s.batchStudentCount;
        cm.presentStudents += s.presentCount;
        cm.coachFees += s.coachFee;
        cm.refreshmentCost += s.refreshmentCost;
        cm.totalExpense += s.totalExpense;
        if (s.sport) cm.sports.add(s.sport);
      });

      summary.byCoachList = Object.values(summary.byCoachMap)
        .map((c) => ({ ...c, sports: Array.from(c.sports) }))
        .sort((a, b) => b.totalExpense - a.totalExpense);

      return summary;
    };

    // Group filtered sessions by month
    const monthsMap = {};
    filteredSessions.forEach((s) => {
      if (!monthsMap[s.month]) {
        monthsMap[s.month] = [];
      }
      monthsMap[s.month].push(s);
    });

    const monthlySummaries = Object.keys(monthsMap)
      .sort((a, b) => b.localeCompare(a))
      .map((m) => {
        const [y, mo] = m.split("-");
        const dateObj = y && mo ? new Date(parseInt(y, 10), parseInt(mo, 10) - 1, 1) : null;
        const label = dateObj
          ? dateObj.toLocaleDateString("en-US", { month: "long", year: "numeric" })
          : m;
        const shortLabel = dateObj
          ? dateObj.toLocaleDateString("en-US", { month: "short", year: "numeric" })
          : m;
        return {
          month: m,
          label,
          shortLabel,
          ...aggregateSessions(monthsMap[m]),
          sessionsList: monthsMap[m],
        };
      });

    const lifetimeSummary = aggregateSessions(filteredSessions);

    const activePeriodSessions =
      selectedPeriod === "lifetime"
        ? filteredSessions
        : filteredSessions.filter((s) => s.month === selectedPeriod);

    const activePeriodSummary = aggregateSessions(activePeriodSessions);

    return {
      allMonths: monthlySummaries,
      lifetime: lifetimeSummary,
      activePeriod: activePeriodSummary,
      activeSessions: activePeriodSessions,
    };
  }, [
    data,
    coachSessionFee,
    refreshmentPerStudent,
    useCustomSportRates,
    sportCoachFees,
    sportRefreshmentFees,
    sportFilter,
    batchFilter,
    coachFilter,
    selectedPeriod,
  ]);

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center h-screen bg-[#f4f7fc]">
        <Loader2 className="w-8 h-8 animate-spin text-[#1677F2] mb-3" />
        <p className="text-xs font-bold text-slate-500">Loading Academy Expense Calculator & Ledger...</p>
      </div>
    );
  }

  const activeSummary = computedData.activePeriod;
  const lifetimeSummary = computedData.lifetime;
  const rosterCounts = data?.rosterCounts || {
    football: { total: 46, scholarship: 19, standard: 27 },
    khokho: { total: 24, scholarship: 16, standard: 8 },
    swimming: { total: 15, scholarship: 8, standard: 7 },
  };

  const activePeriodLabel =
    selectedPeriod === "lifetime"
      ? "Lifetime (All Months)"
      : computedData.allMonths.find((m) => m.month === selectedPeriod)?.label || selectedPeriod;

  return (
    <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 bg-[#f4f7fc] min-h-screen font-sans overflow-y-auto pb-20">
      {/* ========================================================================= */}
      {/* 1. PAGE HEADER                                                            */}
      {/* ========================================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-6 border-b border-slate-200/70 gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/80">
              Expense Tracker
            </span>
            <span className="text-xs font-semibold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200/80 shadow-2xs">
              Batch-Size Refreshment & Coach Session Cost Engine
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight leading-tight">
            Academy Expenses & Cost Calculator
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm font-medium mt-1">
            Configure coach training fees per session and refreshment cost per student in batch, and inspect monthly &amp; lifetime expenses.
          </p>
        </div>

        {/* Period Switcher Pills */}
        <div className="flex items-center gap-2 flex-wrap bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-2xs self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setSelectedPeriod("lifetime")}
            className={cn(
              "px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
              selectedPeriod === "lifetime"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100"
            )}
          >
            Lifetime ({lifetimeSummary.totalSessions})
          </button>

          {computedData.allMonths.map((m) => (
            <button
              key={m.month}
              type="button"
              onClick={() => setSelectedPeriod(m.month)}
              className={cn(
                "px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                selectedPeriod === m.month
                  ? "bg-[#1677F2] text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              )}
            >
              {m.shortLabel} ({m.totalSessions})
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. EDITABLE EXPENSE RATE CONFIGURATION PANEL                              */}
      {/* ========================================================================= */}
      <form
        onSubmit={handleSaveRates}
        className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs mb-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1677F2] shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 tracking-tight">
                Expense Rate Configuration (Live Calculator)
              </h2>
              <p className="text-xs text-slate-500">
                Formula: <strong className="text-slate-700">Session Cost = Coach Session Fee + (Total Students in Batch × Refreshment per Student)</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setCoachSessionFee(1500);
                setRefreshmentPerStudent(20);
                setUseCustomSportRates(false);
                setSportCoachFees({ football: 1500, khokho: 1500, swimming: 1500 });
                setSportRefreshmentFees({ football: 20, khokho: 20, swimming: 20 });
              }}
              className="h-9 px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset (₹1,500 / ₹20)</span>
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="h-9 px-4 rounded-xl bg-[#1677F2] hover:bg-[#1264cb] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-60"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Default Rates</span>
            </button>
          </div>
        </div>

        {/* Primary Rate Inputs + Fixed Cost Per Batch Reference Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Rate Inputs (5 cols) */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Coach Fee Per Session (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={coachSessionFee}
                  onChange={(e) => setCoachSessionFee(e.target.value === "" ? "" : Number(e.target.value))}
                  className="w-full pl-8 pr-3 py-2.5 bg-white rounded-xl border border-slate-300 text-base font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1677F2] focus:border-transparent"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Paid per training session conducted
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                Refreshment Per Student (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={refreshmentPerStudent}
                  onChange={(e) => setRefreshmentPerStudent(e.target.value === "" ? "" : Number(e.target.value))}
                  className="w-full pl-8 pr-3 py-2.5 bg-white rounded-xl border border-slate-300 text-base font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1677F2] focus:border-transparent"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Ordered for total students in batch
              </p>
            </div>
          </div>

          {/* Live Per-Session Batch Cost Preview (7 cols) */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Football Batch Reference */}
            <div className="p-3.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/40">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-emerald-900 flex items-center gap-1">
                  ⚽ Football Cost / Sess
                </span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between bg-white/90 px-2.5 py-1.5 rounded-lg border border-emerald-100">
                  <span className="text-slate-600 font-semibold">
                    🎓 Scholarship ({rosterCounts.football?.scholarship || 19})
                  </span>
                  <span className="font-black text-slate-900">
                    {formatINR(
                      (Number(coachSessionFee) || 0) +
                        (rosterCounts.football?.scholarship || 19) * (Number(refreshmentPerStudent) || 0)
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between bg-white/90 px-2.5 py-1.5 rounded-lg border border-emerald-100">
                  <span className="text-slate-600 font-semibold">
                    🏅 Standard ({rosterCounts.football?.standard || 27})
                  </span>
                  <span className="font-black text-slate-900">
                    {formatINR(
                      (Number(coachSessionFee) || 0) +
                        (rosterCounts.football?.standard || 27) * (Number(refreshmentPerStudent) || 0)
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Kho Kho Batch Reference (Full Squad — same coach for Scholarship & Standard) */}
            <div className="p-3.5 rounded-2xl border border-purple-200/80 bg-purple-50/40">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-purple-900 flex items-center gap-1">
                  🏃 Kho Kho Cost / Sess
                </span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between bg-white/90 px-2.5 py-1.5 rounded-lg border border-purple-100">
                  <span className="text-slate-600 font-semibold">
                    👥 Full Squad ({rosterCounts.khokho?.total || 24})
                  </span>
                  <span className="font-black text-slate-900">
                    {formatINR(
                      (useCustomSportRates
                        ? Number(sportCoachFees.khokho ?? coachSessionFee) || 0
                        : Number(coachSessionFee) || 0) +
                        (rosterCounts.khokho?.total || 24) *
                          (useCustomSportRates
                            ? Number(sportRefreshmentFees.khokho ?? refreshmentPerStudent) || 0
                            : Number(refreshmentPerStudent) || 0)
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between bg-white/90 px-2.5 py-1.5 rounded-lg border border-purple-100">
                  <span className="text-slate-600 font-semibold">
                    🎓 Schol ({rosterCounts.khokho?.scholarship || 16}) / Std ({rosterCounts.khokho?.standard || 8})
                  </span>
                  <span className="font-bold text-slate-600">
                    {formatINR(
                      (rosterCounts.khokho?.total || 24) *
                        (useCustomSportRates
                          ? Number(sportRefreshmentFees.khokho ?? refreshmentPerStudent) || 0
                          : Number(refreshmentPerStudent) || 0)
                    )}{" "}
                    ref
                  </span>
                </div>
              </div>
            </div>

            {/* Swimming Batch Reference */}
            <div className="p-3.5 rounded-2xl border border-blue-200/80 bg-blue-50/40">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-blue-900 flex items-center gap-1">
                  🏊 Swimming Cost / Sess
                </span>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between bg-white/90 px-2.5 py-1.5 rounded-lg border border-blue-100">
                  <span className="text-slate-600 font-semibold">
                    👥 Full Squad ({rosterCounts.swimming?.total || 15})
                  </span>
                  <span className="font-black text-slate-900">
                    {formatINR(
                      (Number(coachSessionFee) || 0) +
                        (rosterCounts.swimming?.total || 15) * (Number(refreshmentPerStudent) || 0)
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between bg-white/90 px-2.5 py-1.5 rounded-lg border border-blue-100">
                  <span className="text-slate-600 font-semibold">
                    🎓 Schol ({rosterCounts.swimming?.scholarship || 8}) / Std ({rosterCounts.swimming?.standard || 7})
                  </span>
                  <span className="font-bold text-slate-600">
                    {formatINR((rosterCounts.swimming?.total || 15) * (Number(refreshmentPerStudent) || 0))} ref
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* ========================================================================= */}
      {/* 3. TOP SUMMARY KPI CARDS (Selected Month vs Lifetime)                     */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-8">
        {/* Card 1: Total Expense for Selected Period */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Total Expense ({selectedPeriod === "lifetime" ? "Lifetime" : activePeriodLabel})
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
              {formatINR(activeSummary.totalExpense)}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100">
              <span>Avg per session:</span>
              <strong className="text-slate-800">
                {activeSummary.totalSessions > 0
                  ? formatINR(Math.round(activeSummary.totalExpense / activeSummary.totalSessions))
                  : "₹0"}
              </strong>
            </div>
          </div>
        </div>

        {/* Card 2: Coach Session Fees */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Coach Training Fees
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1677F2] flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-[#1677F2] tracking-tight">
              {formatINR(activeSummary.totalCoachFees)}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100">
              <span>Total sessions held:</span>
              <strong className="text-slate-800">
                {activeSummary.totalSessions} × {formatINR(coachSessionFee)}
              </strong>
            </div>
          </div>
        </div>

        {/* Card 3: Student Refreshments (Batch-Based) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Student Refreshments
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Coffee className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-amber-600 tracking-tight">
              {formatINR(activeSummary.totalRefreshmentCost)}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100">
              <span>Batch student slots:</span>
              <strong className="text-slate-800">
                {activeSummary.totalBatchStudentSlots} × {formatINR(refreshmentPerStudent)}
              </strong>
            </div>
          </div>
        </div>

        {/* Card 4: Lifetime Cumulative Expense */}
        <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 p-5 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Lifetime Total Expense
            </span>
            <div className="w-9 h-9 rounded-xl bg-white/10 text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {formatINR(lifetimeSummary.totalExpense)}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-300 mt-2 pt-2 border-t border-white/10">
              <span>{lifetimeSummary.totalSessions} Sessions</span>
              <span>
                Coach: {formatINR(lifetimeSummary.totalCoachFees)} · Ref: {formatINR(lifetimeSummary.totalRefreshmentCost)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. FILTER BAR & SUB-NAVIGATION TABS                                       */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        {/* View Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start">
          {[
            { id: "overview", label: "Month & Lifetime Breakdown" },
            { id: "coaches", label: `Coach Payouts (${activeSummary.byCoachList.length})` },
            { id: "sessions", label: `Session Expense Ledger (${computedData.activeSessions.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
                activeTab === tab.id
                  ? "bg-white text-slate-950 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Sport, Batch & Coach Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Sport Filter */}
          <select
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1677F2]"
          >
            <option value="all">All Sports</option>
            <option value="football">⚽ Football</option>
            <option value="khokho">🏃 Kho Kho</option>
            <option value="swimming">🏊 Swimming</option>
          </select>

          {/* Batch Filter */}
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1677F2]"
          >
            <option value="all">All Batches (Scholarship + Standard)</option>
            <option value="scholarship">🎓 Scholarship Batch Only</option>
            <option value="standard">🏅 Standard (Paid) Batch Only</option>
            <option value="combined">👥 Combined Squad Only</option>
          </select>

          {/* Coach Filter */}
          <select
            value={coachFilter}
            onChange={(e) => setCoachFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1677F2]"
          >
            <option value="all">All Coaches</option>
            {(data?.coaches || []).map((c) => (
              <option key={c.id} value={c.id}>
                Coach: {c.name}
              </option>
            ))}
            <option value="unassigned">Unassigned Coach</option>
          </select>

          {(sportFilter !== "all" || batchFilter !== "all" || coachFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSportFilter("all");
                setBatchFilter("all");
                setCoachFilter("all");
              }}
              className="text-xs font-bold text-rose-600 hover:underline px-2 cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: MONTH-BY-MONTH & LIFETIME BREAKDOWN                                */}
      {/* ========================================================================= */}
      {activeTab === "overview" && (
        <div className="space-y-8">
          {/* A. Month-by-Month & Lifetime Comparison Table */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Month-by-Month &amp; Lifetime Expense Summary
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click any month row to inspect that month&apos;s detailed sport, batch, and coach calculations.
                </p>
              </div>
              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                Coach Rate: {formatINR(coachSessionFee)}/session · Refreshment: {formatINR(refreshmentPerStudent)}/student
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Month</th>
                    <th className="py-3.5 px-4 text-center">Total Sessions</th>
                    <th className="py-3.5 px-4 text-center">Football (Schol / Std)</th>
                    <th className="py-3.5 px-4 text-center">Kho Kho</th>
                    <th className="py-3.5 px-4 text-center">Swimming</th>
                    <th className="py-3.5 px-4 text-center">Batch Student Slots</th>
                    <th className="py-3.5 px-4 text-right">Coach Fees</th>
                    <th className="py-3.5 px-4 text-right">Refreshments</th>
                    <th className="py-3.5 px-5 text-right">Total Expense</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {computedData.allMonths.map((m) => {
                    const isSelected = selectedPeriod === m.month;
                    return (
                      <tr
                        key={m.month}
                        onClick={() => setSelectedPeriod(m.month)}
                        className={cn(
                          "transition-colors cursor-pointer",
                          isSelected ? "bg-blue-50/50 font-semibold" : "hover:bg-slate-50/80"
                        )}
                      >
                        <td className="py-4 px-5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-slate-900 text-sm">{m.label}</span>
                            {isSelected && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#1677F2] text-white">
                                Selected
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-center font-mono font-black text-slate-900">
                          {m.totalSessions}
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className="font-bold text-emerald-700">
                            {m.bySport.football.sessions}
                          </span>
                          <span className="text-[11px] text-slate-400 ml-1">
                            ({m.bySport.football.scholarshipSessions} Sch / {m.bySport.football.standardSessions} Std)
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center font-bold text-purple-700">
                          {m.bySport.khokho.sessions}
                        </td>
                        <td className="py-4 px-4 text-center font-bold text-blue-600">
                          {m.bySport.swimming.sessions}
                        </td>
                        <td className="py-4 px-4 text-center font-mono">
                          <span className="font-bold text-slate-800">{m.totalBatchStudentSlots}</span>
                          <span className="text-[11px] text-slate-400 ml-1">
                            ({m.totalPresentStudents}P / {m.totalAbsentStudents}A)
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right font-mono font-bold text-[#1677F2]">
                          {formatINR(m.totalCoachFees)}
                        </td>
                        <td className="py-4 px-4 text-right font-mono font-bold text-amber-600">
                          {formatINR(m.totalRefreshmentCost)}
                        </td>
                        <td className="py-4 px-5 text-right font-mono font-black text-slate-950 text-sm">
                          {formatINR(m.totalExpense)}
                        </td>
                      </tr>
                    );
                  })}

                  {/* LIFETIME TOTAL FOOTER ROW */}
                  <tr
                    onClick={() => setSelectedPeriod("lifetime")}
                    className="bg-slate-900 text-white font-bold cursor-pointer hover:bg-slate-800 transition-colors"
                  >
                    <td className="py-4 px-5 whitespace-nowrap text-sm font-black">
                      LIFETIME TOTAL (All Months)
                    </td>
                    <td className="py-4 px-4 text-center font-mono text-sm font-black">
                      {lifetimeSummary.totalSessions}
                    </td>
                    <td className="py-4 px-4 text-center text-emerald-300">
                      {lifetimeSummary.bySport.football.sessions}{" "}
                      <span className="text-[11px] text-slate-300">
                        ({lifetimeSummary.bySport.football.scholarshipSessions} Sch /{" "}
                        {lifetimeSummary.bySport.football.standardSessions} Std)
                      </span>
                    </td>
                    <td className="py-4 px-4 text-center text-purple-300">
                      {lifetimeSummary.bySport.khokho.sessions}
                    </td>
                    <td className="py-4 px-4 text-center text-blue-300">
                      {lifetimeSummary.bySport.swimming.sessions}
                    </td>
                    <td className="py-4 px-4 text-center font-mono">
                      {lifetimeSummary.totalBatchStudentSlots}{" "}
                      <span className="text-[11px] text-slate-400">
                        ({lifetimeSummary.totalPresentStudents}P)
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-blue-300">
                      {formatINR(lifetimeSummary.totalCoachFees)}
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-amber-300">
                      {formatINR(lifetimeSummary.totalRefreshmentCost)}
                    </td>
                    <td className="py-4 px-5 text-right font-mono text-base font-black text-emerald-400">
                      {formatINR(lifetimeSummary.totalExpense)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* B. Sport & Batch Breakdown for Active Period */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* By Sport Breakdown (7 cols) */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Expense by Sport ({activePeriodLabel})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Separated Scholarship vs Standard sessions and batch refreshment totals
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {["football", "khokho", "swimming"].map((spKey) => {
                  const sp = activeSummary.bySport[spKey];
                  const meta = SPORT_LABELS[spKey];
                  return (
                    <div
                      key={spKey}
                      className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={cn("text-xs font-bold px-2.5 py-1 rounded-full border", meta.badge)}>
                            {meta.icon} {meta.label}
                          </span>
                          <span className="text-xs font-black text-slate-900">
                            {sp.sessions} {sp.sessions === 1 ? "Session" : "Sessions"}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-slate-500">
                          <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-bold">
                            🎓 Scholarship: {sp.scholarshipSessions} sess
                          </span>
                          <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 font-bold">
                            🏅 Standard: {sp.standardSessions} sess
                          </span>
                          {sp.combinedSessions > 0 && (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-bold">
                              👥 Combined: {sp.combinedSessions} sess
                            </span>
                          )}
                          <span>• {sp.batchStudents} batch student slots</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-5 sm:text-right shrink-0">
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-400">Coach Fee</div>
                          <div className="text-xs font-extrabold text-[#1677F2]">{formatINR(sp.coachFees)}</div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-400">Refreshment</div>
                          <div className="text-xs font-extrabold text-amber-600">{formatINR(sp.refreshmentCost)}</div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-400">Total</div>
                          <div className="text-base font-black text-slate-950">{formatINR(sp.totalExpense)}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* By Coach Summary Card (5 cols) */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      Coach Sessions &amp; Fees ({activePeriodLabel})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Actual sessions taken by each coach
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("coaches")}
                    className="text-xs font-bold text-[#1677F2] hover:underline cursor-pointer"
                  >
                    Full Table →
                  </button>
                </div>

                <div className="space-y-3">
                  {activeSummary.byCoachList.map((c) => (
                    <div
                      key={c.coach_id || "unassigned"}
                      className="p-3.5 rounded-2xl border border-slate-200/80 hover:border-slate-300 transition-all flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-slate-900 text-xs sm:text-sm">
                          {c.coach_name}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          <strong>{c.sessions} sessions</strong> ({c.scholarshipSessions} Schol · {c.standardSessions} Std
                          {c.combinedSessions > 0 ? ` · ${c.combinedSessions} Comb` : ""})
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-black text-[#1677F2]">
                          {formatINR(c.coachFees)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          +{formatINR(c.refreshmentCost)} refreshment
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Total Coach Payout ({activePeriodLabel}):</span>
                <strong className="text-sm font-black text-slate-900">
                  {formatINR(activeSummary.totalCoachFees)}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: COACH PAYOUTS & BATCH BREAKDOWN                                    */}
      {/* ========================================================================= */}
      {activeTab === "coaches" && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-black text-slate-900">
                Coach Session Counts &amp; Expense Breakdown — {activePeriodLabel}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Shows separate Scholarship vs. Standard batch sessions conducted by each coach.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Coach Name</th>
                  <th className="py-3.5 px-4 text-center">Total Sessions</th>
                  <th className="py-3.5 px-4 text-center">🎓 Scholarship Sessions</th>
                  <th className="py-3.5 px-4 text-center">🏅 Standard Sessions</th>
                  <th className="py-3.5 px-4 text-center">👥 Combined Sessions</th>
                  <th className="py-3.5 px-4 text-center">Batch Student Slots</th>
                  <th className="py-3.5 px-4 text-right">Coach Fee ({formatINR(coachSessionFee)}/sess)</th>
                  <th className="py-3.5 px-4 text-right">Refreshments ({formatINR(refreshmentPerStudent)}/student)</th>
                  <th className="py-3.5 px-5 text-right">Total Session Expense</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {activeSummary.byCoachList.map((c) => (
                  <tr key={c.coach_id || "unassigned"} className="hover:bg-slate-50/80">
                    <td className="py-4 px-5 font-black text-slate-900 text-sm">
                      {c.coach_name}
                    </td>
                    <td className="py-4 px-4 text-center font-mono font-black text-slate-900 text-sm">
                      {c.sessions}
                    </td>
                    <td className="py-4 px-4 text-center font-bold text-purple-700">
                      {c.scholarshipSessions}
                    </td>
                    <td className="py-4 px-4 text-center font-bold text-teal-700">
                      {c.standardSessions}
                    </td>
                    <td className="py-4 px-4 text-center font-semibold text-slate-600">
                      {c.combinedSessions}
                    </td>
                    <td className="py-4 px-4 text-center font-mono">
                      <strong>{c.batchStudents}</strong>{" "}
                      <span className="text-[11px] text-slate-400">({c.presentStudents}P)</span>
                    </td>
                    <td className="py-4 px-4 text-right font-mono font-black text-[#1677F2]">
                      {formatINR(c.coachFees)}
                    </td>
                    <td className="py-4 px-4 text-right font-mono font-bold text-amber-600">
                      {formatINR(c.refreshmentCost)}
                    </td>
                    <td className="py-4 px-5 text-right font-mono font-black text-slate-950 text-sm">
                      {formatINR(c.totalExpense)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: SESSION-BY-SESSION EXPENSE LEDGER                                  */}
      {/* ========================================================================= */}
      {activeTab === "sessions" && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-black text-slate-900">
                Session-by-Session Expense Ledger — {activePeriodLabel}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Refreshment cost is calculated on the <strong>Total Batch Size</strong> (since refreshments are arranged before attendance is taken).
              </p>
            </div>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-slate-900 text-white">
              {computedData.activeSessions.length} Sessions
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-4">Sport &amp; Batch</th>
                  <th className="py-3.5 px-4">Coach</th>
                  <th className="py-3.5 px-4 text-center">Batch Size (For Refreshment)</th>
                  <th className="py-3.5 px-4 text-center">Actual Attendance</th>
                  <th className="py-3.5 px-4 text-right">Coach Fee</th>
                  <th className="py-3.5 px-4 text-right">Refreshment Cost</th>
                  <th className="py-3.5 px-5 text-right">Total Session Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {computedData.activeSessions.map((s) => {
                  const meta = SPORT_LABELS[s.sport] || SPORT_LABELS.football;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-5 whitespace-nowrap font-mono font-bold text-slate-900">
                        {s.session_date}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className={cn("text-xs font-bold px-2.5 py-0.5 rounded-full border", meta.badge)}>
                            {meta.icon} {meta.label}
                          </span>
                          {s.batchType === "scholarship" && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                              🎓 Scholarship Batch
                            </span>
                          )}
                          {s.batchType === "standard" && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                              🏅 Standard Batch
                            </span>
                          )}
                          {s.batchType === "combined" && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                              👥 Combined Squad
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-slate-800">
                        {s.coach_name}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono font-black text-slate-900">
                        {s.batchStudentCount} students
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono text-slate-500">
                        {s.presentCount}P / {s.absentCount}A
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-[#1677F2]">
                        {formatINR(s.coachFee)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-amber-600">
                        {formatINR(s.refreshmentCost)}
                        <span className="block text-[10px] text-slate-400 font-normal">
                          ({s.batchStudentCount} × {formatINR(s.refreshmentRate)})
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono font-black text-slate-950 text-sm">
                        {formatINR(s.totalExpense)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {notification && (
        <div
          className={cn(
            "fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-xs font-bold border",
            notification.type === "success"
              ? "bg-slate-900 text-white border-slate-800"
              : "bg-rose-900 text-white border-rose-800"
          )}
        >
          {notification.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}
    </div>
  );
}
