"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  Wallet,
  BarChart3,
  Target,
  Download,
  Printer,
  Calculator,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  FileSpreadsheet,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import BatchBreakEvenCalculator from "@/components/admin/analytics/BatchBreakEvenCalculator";

const SPORT_META = {
  football: {
    label: "Football",
    icon: "⚽",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    bar: "bg-emerald-500",
  },
  khokho: {
    label: "Kho Kho",
    icon: "🏃",
    badge: "bg-purple-50 text-purple-700 border-purple-200",
    bar: "bg-purple-500",
  },
  swimming: {
    label: "Swimming",
    icon: "🏊",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
    bar: "bg-blue-500",
  },
};

function formatINR(amount, showPlus = false) {
  const num = Math.round(Number(amount) || 0);
  const absFormatted = Math.abs(num).toLocaleString("en-IN");
  if (num < 0) return `-₹${absFormatted}`;
  if (num > 0 && showPlus) return `+₹${absFormatted}`;
  return `₹${absFormatted}`;
}

export default function TrendsAndAnalyticsPage() {
  const [data, setData] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState("2026-11");
  const [activeTab, setActiveTab] = useState("overview"); // 'overview' | 'breakeven' | 'statement'
  const [matrixMode, setMatrixMode] = useState("forecast12"); // 'actual' | 'forecast12'
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function loadAnalytics() {
      setIsLoading(true);
      try {
        const res = await fetch(
          `/api/admin/analytics?month=${encodeURIComponent(selectedMonth)}`,
          { cache: "no-store" }
        );
        if (res.ok && mounted) {
          const json = await res.json();
          setData(json);
          if (json.selectedMonth && json.selectedMonth !== selectedMonth) {
            setSelectedMonth(json.selectedMonth);
          }
        }
      } catch (err) {
        console.error("Failed to load analytics:", err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    loadAnalytics();
    return () => {
      mounted = false;
    };
  }, [selectedMonth]);

  // Export Monthly P&L & Fee Collection Statement as CSV
  const handleDownloadStatementCSV = () => {
    if (!data) return;
    const summary = data.selectedMonthSummary || {};
    const sportRows = data.profitabilityMatrix?.actual || [];
    const coachRows = data.coachBreakdown || [];
    const monthLabel = data.selectedMonthLabel || selectedMonth;

    const lines = [
      [`LIPS Sports Academy — Monthly P&L & Fee Collection Statement`, monthLabel],
      [],
      ["SECTION 1: EXECUTIVE SUMMARY", "Amount (INR)"],
      ["Total Sessions Conducted", summary.totalSessions || 0],
      ["Total Batch Student Slots (Refreshments)", summary.totalBatchSlots || 0],
      ["Revenue Demanded (Billed Fees)", summary.revenueDemanded || 0],
      ["Revenue Collected (Received Payments)", summary.revenueCollected || 0],
      ["Pending Fee Dues", summary.pendingDues || 0],
      ["Coach Session Fees Expense", summary.totalCoachFees || 0],
      ["Student Refreshment Expense", summary.totalRefreshmentCost || 0],
      ["Total Operating Expense", summary.totalExpense || 0],
      ["Net Profit / Loss (Collected Basis)", summary.netProfitCollected || 0],
      ["Net Profit / Loss (Billed Basis)", summary.netProfitDemanded || 0],
      [],
      [
        "SECTION 2: SPORT-BY-SPORT BREAKDOWN",
        "Sessions",
        "Standard Students",
        "Scholarship Students",
        "Expected/Demanded Revenue",
        "Collected Revenue",
        "Coach Fees",
        "Refreshments",
        "Total Expense",
        "Net Profit (Billed)",
      ],
      ...sportRows.map((sp) => [
        SPORT_META[sp.sport]?.label || sp.sport,
        sp.sessions,
        sp.standardStudents,
        sp.scholarshipStudents,
        sp.expectedRevenue,
        sp.revenueCollected,
        sp.coachFees,
        sp.refreshmentCost,
        sp.totalExpense,
        sp.netProfitExpected,
      ]),
      [],
      [
        "SECTION 3: COACH PAYOUT BREAKDOWN",
        "Sessions Taken",
        "Coach Fee Payable",
        "Batch Refreshments",
        "Total Session Cost",
      ],
      ...coachRows.map((c) => [
        c.coach_name,
        c.sessions,
        c.coachFees,
        c.refreshmentCost,
        c.totalExpense,
      ]),
    ];

    const csvContent = lines
      .map((row) =>
        row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `LIPS_PnL_Statement_${selectedMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (isLoading && !data) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center h-screen bg-[#f4f7fc]">
        <Loader2 className="w-8 h-8 animate-spin text-[#1677F2] mb-3" />
        <p className="text-xs font-bold text-slate-500">
          Loading Live Academy P&amp;L, Pacing &amp; Break-Even Analytics...
        </p>
      </div>
    );
  }

  const inst = data?.institution || { name: "Little India Public School", institution_code: "LIPS-90" };
  const summary = data?.selectedMonthSummary || {};
  const pnlTrend = data?.pnlTrend || [];
  const matrixRows =
    matrixMode === "forecast12"
      ? data?.profitabilityMatrix?.forecast12 || []
      : data?.profitabilityMatrix?.actual || [];
  const pacing = data?.pacing || { targetSessions: 12, daysRemaining: 0, batches: [] };
  const coachBreakdown = data?.coachBreakdown || [];
  const rates = data?.rates || { coachSessionFee: 1500, refreshmentPerStudent: 20 };

  // Compute max bar value for P&L Trend Chart scaling
  const maxChartVal = Math.max(
    1,
    ...pnlTrend.map((m) =>
      Math.max(m.revenueDemanded || 0, m.revenueCollected || 0, m.totalExpense || 0)
    )
  );

  // Totals for Profitability Matrix
  const matrixTotals = matrixRows.reduce(
    (acc, r) => {
      acc.sessions += r.sessions || 0;
      acc.revenue += r.expectedRevenue || 0;
      acc.collected += r.revenueCollected || 0;
      acc.coachFees += r.coachFees || 0;
      acc.refreshments += r.refreshmentCost || 0;
      acc.expense += r.totalExpense || 0;
      return acc;
    },
    { sessions: 0, revenue: 0, collected: 0, coachFees: 0, refreshments: 0, expense: 0 }
  );
  const matrixNetProfit = matrixTotals.revenue - matrixTotals.expense;

  return (
    <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 bg-[#f4f7fc] min-h-screen font-sans text-slate-800 overflow-y-auto pb-24 print:bg-white print:p-0">
      {/* ========================================================================= */}
      {/* 1. HEADER & MONTH SELECTOR                                                */}
      {/* ========================================================================= */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-6 border-b border-slate-200/70 gap-4 mb-6 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#1677F2] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200/80">
              Academy Analytics
            </span>
            <span className="text-xs font-semibold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200/80">
              {inst.name} · {inst.institution_code}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
            P&amp;L, Pacing &amp; Break-Even Hub
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm font-medium mt-1">
            Live profitability, 12-session monthly pacing, break-even batch planning, and downloadable P&amp;L statements.
          </p>
        </div>

        {/* Month Switcher */}
        <div className="flex items-center gap-2 flex-wrap bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-2xs self-start lg:self-auto">
          {(data?.availableMonths || []).map((m) => (
            <button
              key={m.month}
              type="button"
              onClick={() => setSelectedMonth(m.month)}
              className={cn(
                "px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                selectedMonth === m.month
                  ? "bg-[#1677F2] text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              )}
            >
              {m.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. FOCUSED 3-TAB NAVIGATION                                               */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 print:hidden">
        <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-2xs">
          {[
            { id: "overview", label: "P&L & 12-Session Pacing", icon: BarChart3 },
            { id: "breakeven", label: "Batch Break-Even Calculator", icon: Calculator },
            { id: "statement", label: "Monthly P&L Statement (Export)", icon: FileSpreadsheet },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
                  activeTab === tab.id
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <Link
          href="/admin/expenses"
          className="text-xs font-bold text-[#1677F2] hover:underline inline-flex items-center gap-1"
        >
          <span>Edit Rates ({formatINR(rates.coachSessionFee)}/sess · {formatINR(rates.refreshmentPerStudent)}/student)</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: P&L TREND + SPORT PROFITABILITY + 12-SESSION PACING                */}
      {/* ========================================================================= */}
      {activeTab === "overview" && (
        <div className="space-y-8">
          {/* Top 4 Live KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Revenue Collected ({data?.selectedMonthLabel})
              </span>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 mt-2">
                {formatINR(summary.revenueCollected)}
              </div>
              <div className="text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100 flex justify-between">
                <span>Billed / Demanded:</span>
                <strong className="text-slate-800">{formatINR(summary.revenueDemanded)}</strong>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Total Expense ({summary.totalSessions || 0} Sessions)
              </span>
              <div className="text-2xl sm:text-3xl font-black text-slate-950 mt-2">
                {formatINR(summary.totalExpense)}
              </div>
              <div className="text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100 flex justify-between">
                <span>Coach: {formatINR(summary.totalCoachFees)}</span>
                <span>Ref: {formatINR(summary.totalRefreshmentCost)}</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Net Profit (Billed vs. Expense)
              </span>
              <div
                className={cn(
                  "text-2xl sm:text-3xl font-black mt-2",
                  (summary.netProfitDemanded || 0) >= 0 ? "text-emerald-600" : "text-rose-600"
                )}
              >
                {formatINR(summary.netProfitDemanded, true)}
              </div>
              <div className="text-xs text-slate-500 mt-2 pt-2 border-t border-slate-100 flex justify-between">
                <span>Cash Net (Collected):</span>
                <strong
                  className={cn(
                    (summary.netProfitCollected || 0) >= 0 ? "text-emerald-700" : "text-rose-600"
                  )}
                >
                  {formatINR(summary.netProfitCollected, true)}
                </strong>
              </div>
            </div>

            <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 p-5 shadow-2xs">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Next Month 12-Sess Forecast
              </span>
              {(() => {
                const fc = pnlTrend.find((m) => m.isForecast);
                return (
                  <>
                    <div
                      className={cn(
                        "text-2xl sm:text-3xl font-black mt-2",
                        (fc?.netProfitDemanded || 0) >= 0 ? "text-emerald-400" : "text-rose-400"
                      )}
                    >
                      {formatINR(fc?.netProfitDemanded || 0, true)}
                    </div>
                    <div className="text-xs text-slate-300 mt-2 pt-2 border-t border-white/10 flex justify-between">
                      <span>Rev: {formatINR(fc?.revenueDemanded || 0)}</span>
                      <span>Exp: {formatINR(fc?.totalExpense || 0)}</span>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>

          {/* 1. MONTHLY P&L TREND CHART (Sep → Oct → Nov → Dec Forecast) */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-100">
              <div>
                <h2 className="text-base sm:text-lg font-black text-slate-900">
                  Monthly Profit &amp; Loss (P&amp;L) Trend
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Comparing Billed/Collected Revenue vs. Total Operating Expense (Coaches + Refreshments) + Next Month 12-Session Forecast.
                </p>
              </div>
              <div className="flex items-center gap-4 text-[11px] font-bold">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" /> Billed / Expected Revenue
                </span>
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-3 h-3 rounded-sm bg-[#1677F2] inline-block" /> Cash Collected
                </span>
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-3 h-3 rounded-sm bg-rose-500 inline-block" /> Total Expense
                </span>
              </div>
            </div>

            {/* Responsive Grouped Bar Chart + Net P&L Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {pnlTrend.map((m) => {
                const revBarH = Math.max(4, Math.round(((m.revenueDemanded || 0) / maxChartVal) * 140));
                const colBarH = Math.max(4, Math.round(((m.revenueCollected || 0) / maxChartVal) * 140));
                const expBarH = Math.max(4, Math.round(((m.totalExpense || 0) / maxChartVal) * 140));
                const netVal = m.isForecast ? m.netProfitDemanded : m.netProfitDemanded;
                const isSelected = !m.isForecast && m.month === selectedMonth;

                return (
                  <div
                    key={m.month}
                    onClick={() => !m.isForecast && setSelectedMonth(m.month)}
                    className={cn(
                      "rounded-2xl border p-4 flex flex-col justify-between transition-all",
                      m.isForecast
                        ? "bg-slate-900 text-white border-slate-800"
                        : isSelected
                        ? "bg-blue-50/40 border-[#1677F2] ring-1 ring-[#1677F2]/30 cursor-pointer"
                        : "bg-slate-50/50 border-slate-200/80 hover:border-slate-300 cursor-pointer"
                    )}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className={cn("text-sm font-black", m.isForecast ? "text-white" : "text-slate-900")}>
                          {m.shortLabel}
                        </div>
                        <div className={cn("text-[11px]", m.isForecast ? "text-slate-400" : "text-slate-500")}>
                          {m.totalSessions} Sessions
                        </div>
                      </div>
                      <span
                        className={cn(
                          "text-[11px] font-black px-2.5 py-1 rounded-full border",
                          netVal >= 0
                            ? m.isForecast
                              ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : m.isForecast
                            ? "bg-rose-500/20 text-rose-300 border-rose-400/30"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        )}
                      >
                        {formatINR(netVal, true)}
                      </span>
                    </div>

                    {/* Vertical Bars */}
                    <div className="h-[160px] flex items-end justify-around gap-3 pt-4 pb-2 border-b border-slate-200/30">
                      <div className="flex flex-col items-center gap-1 flex-1">
                        <span className={cn("text-[10px] font-mono font-bold", m.isForecast ? "text-emerald-300" : "text-emerald-700")}>
                          {m.revenueDemanded > 0 ? `${Math.round(m.revenueDemanded / 1000)}k` : "0"}
                        </span>
                        <div
                          className="w-full max-w-[34px] rounded-t-lg bg-emerald-500 transition-all duration-300"
                          style={{ height: `${revBarH}px` }}
                          title={`Billed/Expected Revenue: ${formatINR(m.revenueDemanded)}`}
                        />
                        <span className={cn("text-[9px] font-bold uppercase", m.isForecast ? "text-slate-400" : "text-slate-400")}>
                          Rev
                        </span>
                      </div>

                      <div className="flex flex-col items-center gap-1 flex-1">
                        <span className={cn("text-[10px] font-mono font-bold", m.isForecast ? "text-blue-300" : "text-[#1677F2]")}>
                          {m.revenueCollected > 0 ? `${Math.round(m.revenueCollected / 1000)}k` : "0"}
                        </span>
                        <div
                          className="w-full max-w-[34px] rounded-t-lg bg-[#1677F2] transition-all duration-300"
                          style={{ height: `${colBarH}px` }}
                          title={`Cash Collected: ${formatINR(m.revenueCollected)}`}
                        />
                        <span className={cn("text-[9px] font-bold uppercase", m.isForecast ? "text-slate-400" : "text-slate-400")}>
                          Cash
                        </span>
                      </div>

                      <div className="flex flex-col items-center gap-1 flex-1">
                        <span className={cn("text-[10px] font-mono font-bold", m.isForecast ? "text-rose-300" : "text-rose-600")}>
                          {m.totalExpense > 0 ? `${Math.round(m.totalExpense / 1000)}k` : "0"}
                        </span>
                        <div
                          className="w-full max-w-[34px] rounded-t-lg bg-rose-500 transition-all duration-300"
                          style={{ height: `${expBarH}px` }}
                          title={`Total Expense: ${formatINR(m.totalExpense)}`}
                        />
                        <span className={cn("text-[9px] font-bold uppercase", m.isForecast ? "text-slate-400" : "text-slate-400")}>
                          Exp
                        </span>
                      </div>
                    </div>

                    {/* Exact Numbers Footer */}
                    <div className={cn("mt-3 space-y-1 text-[11px]", m.isForecast ? "text-slate-300" : "text-slate-600")}>
                      <div className="flex justify-between">
                        <span>Revenue:</span>
                        <strong className={m.isForecast ? "text-white" : "text-slate-900"}>
                          {formatINR(m.revenueDemanded)}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Expense:</span>
                        <strong className={m.isForecast ? "text-rose-300" : "text-rose-600"}>
                          {formatINR(m.totalExpense)}
                        </strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. SPORT-BY-SPORT PROFITABILITY MATRIX + 3. MONTHLY 12-SESSION PACING */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Sport-by-Sport Profitability Matrix (7 cols) */}
            <div className="xl:col-span-7 bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col justify-between">
              <div>
                <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-black text-slate-900">
                      Sport-by-Sport Profitability Matrix
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Live unit economics per sport — shows exact profit or paying kids needed to break even.
                    </p>
                  </div>

                  {/* Mode Toggle: 12-Session Full Month vs Actual Month */}
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl self-start">
                    <button
                      type="button"
                      onClick={() => setMatrixMode("forecast12")}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer",
                        matrixMode === "forecast12"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      )}
                    >
                      12-Session Projection
                    </button>
                    <button
                      type="button"
                      onClick={() => setMatrixMode("actual")}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer",
                        matrixMode === "actual"
                          ? "bg-white text-slate-950 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      )}
                    >
                      Actual ({data?.selectedMonthLabel})
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-5">Sport</th>
                        <th className="py-3 px-3 text-center">Sessions</th>
                        <th className="py-3 px-3 text-right">Revenue</th>
                        <th className="py-3 px-3 text-right">Expense</th>
                        <th className="py-3 px-5 text-right">Net Profit / Break-Even</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {matrixRows.map((row) => {
                        const meta = SPORT_META[row.sport] || SPORT_META.football;
                        const net =
                          matrixMode === "forecast12"
                            ? row.netProfit
                            : row.netProfitExpected;
                        const isProfit = net >= 0;

                        return (
                          <tr key={row.sport} className="hover:bg-slate-50/70">
                            <td className="py-4 px-5">
                              <span
                                className={cn(
                                  "text-xs font-bold px-2.5 py-1 rounded-full border inline-flex items-center gap-1.5",
                                  meta.badge
                                )}
                              >
                                {meta.icon} {meta.label}
                              </span>
                              <div className="text-[11px] text-slate-400 mt-1">
                                {row.standardStudents} Paid ({formatINR(row.monthlyFeeRate)}) ·{" "}
                                {row.scholarshipStudents} Schol
                              </div>
                            </td>
                            <td className="py-4 px-3 text-center font-mono font-black text-slate-900">
                              {row.sessions}
                            </td>
                            <td className="py-4 px-3 text-right font-mono font-bold text-slate-900">
                              {formatINR(row.expectedRevenue)}
                            </td>
                            <td className="py-4 px-3 text-right font-mono">
                              <div className="font-bold text-slate-800">{formatINR(row.totalExpense)}</div>
                              <div className="text-[10px] text-slate-400">
                                {formatINR(row.coachFees)} + {formatINR(row.refreshmentCost)}
                              </div>
                            </td>
                            <td className="py-4 px-5 text-right">
                              <div
                                className={cn(
                                  "font-mono font-black text-sm",
                                  isProfit ? "text-emerald-600" : "text-rose-600"
                                )}
                              >
                                {formatINR(net, true)}
                              </div>
                              {isProfit ? (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                                  Profitable
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                                  Needs +{row.extraPayingKidsNeeded} paying kids
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}

                      {/* Academy Net Total Row */}
                      <tr className="bg-slate-900 text-white font-bold">
                        <td className="py-4 px-5 text-xs font-black uppercase tracking-wider">
                          Academy Net Total
                        </td>
                        <td className="py-4 px-3 text-center font-mono font-black">
                          {matrixTotals.sessions}
                        </td>
                        <td className="py-4 px-3 text-right font-mono">
                          {formatINR(matrixTotals.revenue)}
                        </td>
                        <td className="py-4 px-3 text-right font-mono text-slate-300">
                          {formatINR(matrixTotals.expense)}
                        </td>
                        <td
                          className={cn(
                            "py-4 px-5 text-right font-mono text-sm font-black",
                            matrixNetProfit >= 0 ? "text-emerald-400" : "text-rose-400"
                          )}
                        >
                          {formatINR(matrixNetProfit, true)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Monthly Target Pacing — 12 Sessions / Month Tracker (5 cols) */}
            <div className="xl:col-span-5 bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-slate-100">
                  <div>
                    <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                      <Target className="w-4 h-4 text-[#1677F2]" />
                      Monthly Target Pacing (12 Sessions)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {data?.selectedMonthLabel} progress per coach / batch
                    </p>
                  </div>
                  <div className="text-right shrink-0 bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-xl">
                    <div className="text-sm font-black text-slate-900">
                      {pacing.daysRemaining} {pacing.daysRemaining === 1 ? "Day" : "Days"}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      Left in Month
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {pacing.batches.map((b) => {
                    const meta = SPORT_META[b.sport] || SPORT_META.football;
                    return (
                      <div
                        key={b.id}
                        className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/40"
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div>
                            <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                              <span>{meta.icon}</span>
                              <span>{b.label}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {b.coachName} · {b.batchBadge}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-sm font-black font-mono text-slate-900">
                              {b.completed} / {b.target}
                            </div>
                            <span
                              className={cn(
                                "text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border",
                                b.status === "completed"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : b.status === "behind"
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-blue-50 text-[#1677F2] border-blue-200"
                              )}
                            >
                              {b.status === "completed"
                                ? "Target Met"
                                : b.status === "behind"
                                ? `${b.remaining} left (Behind)`
                                : `${b.remaining} left`}
                            </span>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
                          <div
                            className={cn("h-full rounded-full transition-all duration-500", meta.bar)}
                            style={{ width: `${b.percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span>Expected pace by Day {pacing.currentDay}:</span>
                <strong className="text-slate-800">
                  ~{pacing.expectedSessionsByToday} / {pacing.targetSessions} sessions
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: BATCH & EVENT BREAK-EVEN CALCULATOR                                */}
      {/* ========================================================================= */}
      {activeTab === "breakeven" && <BatchBreakEvenCalculator />}

      {/* ========================================================================= */}
      {/* TAB 3: MONTHLY P&L & FEE COLLECTION STATEMENT (PDF / CSV EXPORT)          */}
      {/* ========================================================================= */}
      {activeTab === "statement" && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden print:border-none print:shadow-none">
          {/* Statement Header & Export Buttons */}
          <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/70 print:bg-white">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#1677F2]">
                Executive Financial Statement
              </span>
              <h2 className="text-xl font-black text-slate-950 mt-0.5">
                {inst.name} — {data?.selectedMonthLabel} P&amp;L Statement
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Revenue collected, pending dues, coach session fees, student refreshments, and net profit.
              </p>
            </div>

            <div className="flex items-center gap-2.5 print:hidden">
              <button
                type="button"
                onClick={handleDownloadStatementCSV}
                className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>

          <div className="p-6 space-y-8">
            {/* Summary Line Items */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Income Block */}
              <div className="p-5 rounded-2xl border border-emerald-200/80 bg-emerald-50/30 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                  1. Fee Revenue ({data?.selectedMonthLabel})
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Fee Demanded (Billed)</span>
                    <strong className="font-mono text-slate-900">{formatINR(summary.revenueDemanded)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Fee Collected (Cash Received)</span>
                    <strong className="font-mono text-emerald-700">{formatINR(summary.revenueCollected)}</strong>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-emerald-200/70">
                    <span className="text-slate-600 font-semibold">Pending Fee Dues</span>
                    <strong className="font-mono text-amber-700">{formatINR(summary.pendingDues)}</strong>
                  </div>
                </div>
              </div>

              {/* Expense Block */}
              <div className="p-5 rounded-2xl border border-rose-200/80 bg-rose-50/30 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-800">
                  2. Operating Expenses ({summary.totalSessions || 0} Sessions)
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Coach Session Fees ({summary.totalSessions || 0} × {formatINR(rates.coachSessionFee)})
                    </span>
                    <strong className="font-mono text-slate-900">{formatINR(summary.totalCoachFees)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Student Refreshments ({summary.totalBatchSlots || 0} slots × {formatINR(rates.refreshmentPerStudent)})
                    </span>
                    <strong className="font-mono text-slate-900">{formatINR(summary.totalRefreshmentCost)}</strong>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-rose-200/70">
                    <span className="text-slate-700 font-bold">Total Operating Expense</span>
                    <strong className="font-mono text-rose-700">{formatINR(summary.totalExpense)}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Net Profit Banner */}
            <div className="p-5 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Net Profit / Loss — {data?.selectedMonthLabel}
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  Calculated on both Billed Revenue basis and Actual Cash Collected basis
                </div>
              </div>
              <div className="flex items-center gap-6 text-right">
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-400">Billed Basis</div>
                  <div
                    className={cn(
                      "text-xl font-black font-mono",
                      (summary.netProfitDemanded || 0) >= 0 ? "text-emerald-400" : "text-rose-400"
                    )}
                  >
                    {formatINR(summary.netProfitDemanded, true)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-400">Cash Collected Basis</div>
                  <div
                    className={cn(
                      "text-xl font-black font-mono",
                      (summary.netProfitCollected || 0) >= 0 ? "text-emerald-400" : "text-rose-400"
                    )}
                  >
                    {formatINR(summary.netProfitCollected, true)}
                  </div>
                </div>
              </div>
            </div>

            {/* Coach Payout Schedule */}
            <div>
              <h3 className="text-sm font-black text-slate-900 mb-3">
                3. Coach Session Payout Summary ({data?.selectedMonthLabel})
              </h3>
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Coach Name</th>
                      <th className="py-3 px-4 text-center">Sessions Taken</th>
                      <th className="py-3 px-4 text-right">Coach Fee Payable</th>
                      <th className="py-3 px-4 text-right">Refreshment Cost</th>
                      <th className="py-3 px-4 text-right">Total Session Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {coachBreakdown.map((c) => (
                      <tr key={c.coach_id || "unassigned"}>
                        <td className="py-3 px-4 font-bold text-slate-900">{c.coach_name}</td>
                        <td className="py-3 px-4 text-center font-mono font-bold">{c.sessions}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-[#1677F2]">
                          {formatINR(c.coachFees)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-amber-700">
                          {formatINR(c.refreshmentCost)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-black text-slate-900">
                          {formatINR(c.totalExpense)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
