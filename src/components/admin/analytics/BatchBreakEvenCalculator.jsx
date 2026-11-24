"use client";

import React, { useState, useMemo } from "react";
import {
  Calculator,
  Sparkles,
  Users,
  Calendar,
  Coffee,
  Award,
  TrendingUp,
  TrendingDown,
  Target,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Layers,
  IndianRupee,
} from "lucide-react";
import { cn } from "@/lib/utils";

const PRESETS = [
  {
    id: "kiddies",
    label: "Kiddies Batch",
    badge: "⚽ New Batch",
    values: {
      batchName: "Kiddies Football Batch",
      sessions: 12,
      coachFeePerSession: 1500,
      refreshmentPerStudent: 20,
      extraFixedCost: 0,
      freeStudents: 0,
      monthlyFee: 1500,
      expectedPayingStudents: 20,
      targetProfit: 10000,
    },
  },
  {
    id: "weekend_camp",
    label: "Weekend Camp / Event",
    badge: "🏆 Event",
    values: {
      batchName: "Weekend Football Camp (4 Days)",
      sessions: 4,
      coachFeePerSession: 1500,
      refreshmentPerStudent: 40,
      extraFixedCost: 3000,
      freeStudents: 0,
      monthlyFee: 800,
      expectedPayingStudents: 25,
      targetProfit: 5000,
    },
  },
  {
    id: "standard_sport",
    label: "New Standard Batch",
    badge: "🏅 Standard",
    values: {
      batchName: "New Standard Sports Batch",
      sessions: 12,
      coachFeePerSession: 1500,
      refreshmentPerStudent: 20,
      extraFixedCost: 0,
      freeStudents: 5,
      monthlyFee: 2000,
      expectedPayingStudents: 15,
      targetProfit: 10000,
    },
  },
  {
    id: "tournament",
    label: "1-Day Tournament / Trial",
    badge: "🎯 1-Day",
    values: {
      batchName: "Inter-School Selection Event",
      sessions: 1,
      coachFeePerSession: 2000,
      refreshmentPerStudent: 50,
      extraFixedCost: 5000,
      freeStudents: 0,
      monthlyFee: 300,
      expectedPayingStudents: 40,
      targetProfit: 3000,
    },
  },
];

function formatINR(amount) {
  const num = Number(amount) || 0;
  const absFormatted = Math.abs(Math.round(num)).toLocaleString("en-IN");
  return num < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

export default function BatchBreakEvenCalculator() {
  const [activePreset, setActivePreset] = useState("kiddies");
  const [batchName, setBatchName] = useState("Kiddies Football Batch");
  const [sessions, setSessions] = useState(12);
  const [coachFeePerSession, setCoachFeePerSession] = useState(1500);
  const [refreshmentPerStudent, setRefreshmentPerStudent] = useState(20);
  const [extraFixedCost, setExtraFixedCost] = useState(0);
  const [freeStudents, setFreeStudents] = useState(0);
  const [monthlyFee, setMonthlyFee] = useState(1500);
  const [expectedPayingStudents, setExpectedPayingStudents] = useState(20);
  const [targetProfit, setTargetProfit] = useState(10000);

  const applyPreset = (preset) => {
    setActivePreset(preset.id);
    setBatchName(preset.values.batchName);
    setSessions(preset.values.sessions);
    setCoachFeePerSession(preset.values.coachFeePerSession);
    setRefreshmentPerStudent(preset.values.refreshmentPerStudent);
    setExtraFixedCost(preset.values.extraFixedCost);
    setFreeStudents(preset.values.freeStudents);
    setMonthlyFee(preset.values.monthlyFee);
    setExpectedPayingStudents(preset.values.expectedPayingStudents);
    setTargetProfit(preset.values.targetProfit);
  };

  const calc = useMemo(() => {
    const s = Math.max(0, Number(sessions) || 0);
    const cFee = Math.max(0, Number(coachFeePerSession) || 0);
    const rRate = Math.max(0, Number(refreshmentPerStudent) || 0);
    const extra = Math.max(0, Number(extraFixedCost) || 0);
    const free = Math.max(0, Number(freeStudents) || 0);
    const fee = Math.max(0, Number(monthlyFee) || 0);
    const paying = Math.max(0, Number(expectedPayingStudents) || 0);
    const desiredProfit = Math.max(0, Number(targetProfit) || 0);

    const totalCoachCost = s * cFee;
    const refreshmentPerStudentPerMonth = s * rRate;
    const freeStudentsRefreshmentCost = free * refreshmentPerStudentPerMonth;

    // Total Fixed Cost that must be covered by paying students
    const totalFixedCost = totalCoachCost + extra + freeStudentsRefreshmentCost;

    // Contribution per paying student = Fee - Monthly Refreshment Cost per student
    const contributionPerStudent = fee - refreshmentPerStudentPerMonth;
    const canBreakEven = contributionPerStudent > 0;

    // Minimum paying students required to reach ₹0 profit (Break-Even)
    const breakEvenStudents = canBreakEven
      ? Math.ceil(totalFixedCost / contributionPerStudent)
      : null;

    // Paying students required to achieve Target Profit
    const targetProfitStudents = canBreakEven
      ? Math.ceil((totalFixedCost + desiredProfit) / contributionPerStudent)
      : null;

    // Minimum fee required if we keep expectedPayingStudents fixed
    const breakEvenFeeForExpected =
      paying > 0 ? Math.ceil(totalFixedCost / paying + refreshmentPerStudentPerMonth) : null;

    // Projection at current Expected Paying Students
    const totalBatchSize = paying + free;
    const totalRefreshmentCost = totalBatchSize * refreshmentPerStudentPerMonth;
    const totalCost = totalCoachCost + extra + totalRefreshmentCost;
    const projectedRevenue = paying * fee;
    const projectedProfit = projectedRevenue - totalCost;
    const profitMarginPct =
      projectedRevenue > 0 ? Math.round((projectedProfit / projectedRevenue) * 100) : 0;

    // Cost per session (with current total batch size)
    const costPerSession =
      s > 0 ? Math.round(cFee + totalBatchSize * rRate + extra / s) : 0;

    // Build dynamic fee comparison matrix around the current fee
    const baseTiers = new Set([1000, 1500, 2000, 2500]);
    if (fee > 0) baseTiers.add(fee);
    const sortedTiers = Array.from(baseTiers)
      .sort((a, b) => a - b)
      .slice(0, 5);

    const feeMatrix = sortedTiers.map((tierFee) => {
      const tierContrib = tierFee - refreshmentPerStudentPerMonth;
      const tierBreakEven =
        tierContrib > 0 ? Math.ceil(totalFixedCost / tierContrib) : null;
      const tierTarget =
        tierContrib > 0
          ? Math.ceil((totalFixedCost + desiredProfit) / tierContrib)
          : null;
      const tierRevenue = paying * tierFee;
      const tierProfit = tierRevenue - totalCost;

      return {
        fee: tierFee,
        isCurrent: tierFee === fee,
        contribution: tierContrib,
        breakEvenStudents: tierBreakEven,
        targetProfitStudents: tierTarget,
        projectedProfit: tierProfit,
      };
    });

    return {
      totalCoachCost,
      refreshmentPerStudentPerMonth,
      freeStudentsRefreshmentCost,
      totalFixedCost,
      contributionPerStudent,
      canBreakEven,
      breakEvenStudents,
      targetProfitStudents,
      breakEvenFeeForExpected,
      totalBatchSize,
      totalRefreshmentCost,
      totalCost,
      projectedRevenue,
      projectedProfit,
      profitMarginPct,
      costPerSession,
      feeMatrix,
    };
  }, [
    sessions,
    coachFeePerSession,
    refreshmentPerStudent,
    extraFixedCost,
    freeStudents,
    monthlyFee,
    expectedPayingStudents,
    targetProfit,
  ]);

  const isProfitable = calc.projectedProfit >= 0;
  const studentsGap =
    calc.breakEvenStudents !== null
      ? Math.max(0, calc.breakEvenStudents - (Number(expectedPayingStudents) || 0))
      : null;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden mb-8">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-100 bg-gradient-to-r from-slate-900 via-slate-900 to-[#0f294a] text-white">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#258cf4]/20 border border-[#258cf4]/40 flex items-center justify-center text-[#60a5fa] shrink-0">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Break-Even Planner
                </span>
                <span className="text-[11px] font-medium text-slate-300">
                  Batch &amp; Event Pricing Simulator
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
                Batch &amp; Event Break-Even Calculator
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Plan a new batch (e.g., Kiddies Batch) or event to see the exact minimum paying students and fee required to break even.
              </p>
            </div>
          </div>

          {/* Preset Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                  activePreset === preset.id
                    ? "bg-[#258cf4] text-white border-[#258cf4] shadow-xs"
                    : "bg-white/10 text-slate-200 border-white/15 hover:bg-white/20"
                )}
              >
                {preset.badge} {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="p-5 sm:p-6 grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Editable Inputs (5 cols) */}
        <div className="xl:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              1. Configure Batch / Event Parameters
            </h3>
            <button
              type="button"
              onClick={() => applyPreset(PRESETS[0])}
              className="text-[11px] font-bold text-slate-500 hover:text-[#258cf4] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset Kiddies
            </button>
          </div>

          {/* Batch Name */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Batch / Event Name
            </label>
            <input
              type="text"
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#258cf4] focus:bg-white"
              placeholder="e.g., Kiddies Football Batch"
            />
          </div>

          {/* Sessions + Coach Fee */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                Sessions / Month
              </label>
              <input
                type="number"
                min="1"
                max="60"
                value={sessions}
                onChange={(e) => setSessions(e.target.value === "" ? "" : Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#258cf4]"
              />
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                Coach Fee / Session (₹)
              </label>
              <input
                type="number"
                min="0"
                step="50"
                value={coachFeePerSession}
                onChange={(e) =>
                  setCoachFeePerSession(e.target.value === "" ? "" : Number(e.target.value))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#258cf4]"
              />
            </div>
          </div>

          {/* Refreshment + Extra Fixed Cost */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                Refreshment / Student (₹)
              </label>
              <input
                type="number"
                min="0"
                step="5"
                value={refreshmentPerStudent}
                onChange={(e) =>
                  setRefreshmentPerStudent(e.target.value === "" ? "" : Number(e.target.value))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#258cf4]"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                {formatINR(calc.refreshmentPerStudentPerMonth)} / student total
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                Extra Fixed Cost (₹)
              </label>
              <input
                type="number"
                min="0"
                step="500"
                value={extraFixedCost}
                onChange={(e) =>
                  setExtraFixedCost(e.target.value === "" ? "" : Number(e.target.value))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#258cf4]"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Cones, balls, ground, kits
              </p>
            </div>
          </div>

          {/* Proposed Fee + Expected Paying Students */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-200/80">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-blue-700 mb-1">
                Fee Per Paying Student (₹)
              </label>
              <input
                type="number"
                min="0"
                step="100"
                value={monthlyFee}
                onChange={(e) =>
                  setMonthlyFee(e.target.value === "" ? "" : Number(e.target.value))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-blue-300 bg-white text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#258cf4]"
              />
            </div>

            <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-200/80">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-blue-700 mb-1">
                Expected Paying Kids
              </label>
              <input
                type="number"
                min="0"
                max="200"
                value={expectedPayingStudents}
                onChange={(e) =>
                  setExpectedPayingStudents(e.target.value === "" ? "" : Number(e.target.value))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-blue-300 bg-white text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#258cf4]"
              />
            </div>
          </div>

          {/* Free/Scholarship Students + Target Profit */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                Free / Scholarship Kids
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={freeStudents}
                onChange={(e) =>
                  setFreeStudents(e.target.value === "" ? "" : Number(e.target.value))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#258cf4]"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Pay ₹0, still get refreshments
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50/60 border border-emerald-200/80">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 mb-1">
                Target Profit Goal (₹)
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={targetProfit}
                onChange={(e) =>
                  setTargetProfit(e.target.value === "" ? "" : Number(e.target.value))
                }
                className="w-full px-3 py-1.5 rounded-lg border border-emerald-300 bg-white text-sm font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <p className="text-[10px] text-emerald-700/80 mt-1">
                Optional monthly profit target
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Break-Even Results & Pricing Matrix (7 cols) */}
        <div className="xl:col-span-7 flex flex-col justify-between space-y-5">
          {/* Top 3 Result Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Card 1: Break-Even Students */}
            <div className="p-4 rounded-2xl border-2 border-[#258cf4]/30 bg-blue-50/40 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                  Break-Even Point
                </span>
                <Target className="w-4 h-4 text-[#258cf4]" />
              </div>
              {calc.canBreakEven ? (
                <>
                  <div className="text-3xl font-black text-slate-950 tracking-tight">
                    {calc.breakEvenStudents}{" "}
                    <span className="text-sm font-bold text-slate-500">kids</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1.5 leading-snug">
                    Min paying students at <strong>{formatINR(monthlyFee)}</strong> to cover{" "}
                    <strong>{formatINR(calc.totalFixedCost)}</strong> fixed cost
                  </p>
                </>
              ) : (
                <div className="text-xs font-bold text-rose-600 mt-1">
                  Fee ({formatINR(monthlyFee)}) is lower than refreshment cost (
                  {formatINR(calc.refreshmentPerStudentPerMonth)}/kid)!
                </div>
              )}
            </div>

            {/* Card 2: Break-Even Fee for Expected Students */}
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/80 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  Min Fee for {expectedPayingStudents || 0} Kids
                </span>
                <IndianRupee className="w-4 h-4 text-slate-500" />
              </div>
              <div className="text-3xl font-black text-slate-950 tracking-tight">
                {calc.breakEvenFeeForExpected !== null
                  ? formatINR(calc.breakEvenFeeForExpected)
                  : "—"}
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5 leading-snug">
                Minimum fee per student to break even with{" "}
                <strong>{expectedPayingStudents || 0} paying students</strong>
              </p>
            </div>

            {/* Card 3: Target Profit Students */}
            <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                  For {formatINR(targetProfit)} Profit
                </span>
                <Sparkles className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-3xl font-black text-emerald-800 tracking-tight">
                {calc.targetProfitStudents !== null ? (
                  <>
                    {calc.targetProfitStudents}{" "}
                    <span className="text-sm font-bold text-emerald-600">kids</span>
                  </>
                ) : (
                  "—"
                )}
              </div>
              <p className="text-[11px] text-emerald-800/80 mt-1.5 leading-snug">
                Paying students needed at <strong>{formatINR(monthlyFee)}</strong> to earn{" "}
                <strong>{formatINR(targetProfit)}</strong> net profit
              </p>
            </div>
          </div>

          {/* Projection Status Banner */}
          <div
            className={cn(
              "p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4",
              isProfitable
                ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                : "bg-rose-50/70 border-rose-200 text-rose-950"
            )}
          >
            <div className="flex items-start gap-3">
              {isProfitable ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="text-sm font-black">
                  {batchName || "Batch"} Forecast ({expectedPayingStudents || 0} Paying
                  {freeStudents > 0 ? ` + ${freeStudents} Free` : ""} Kids)
                </div>
                <p className="text-xs opacity-85 mt-0.5">
                  {isProfitable
                    ? `Breaks even! Projected net profit of ${formatINR(calc.projectedProfit)} (${calc.profitMarginPct}% margin).`
                    : studentsGap !== null && studentsGap > 0
                    ? `Currently at a loss of ${formatINR(calc.projectedProfit)}. Enroll ${studentsGap} more paying ${
                        studentsGap === 1 ? "kid" : "kids"
                      } or raise fee to ${formatINR(calc.breakEvenFeeForExpected)} to break even.`
                    : `Currently at a loss of ${formatINR(calc.projectedProfit)}. Increase fee above refreshment cost.`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0 text-right">
              <div>
                <div className="text-[10px] font-bold uppercase opacity-70">Revenue</div>
                <div className="text-sm font-black">{formatINR(calc.projectedRevenue)}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase opacity-70">Total Cost</div>
                <div className="text-sm font-black">{formatINR(calc.totalCost)}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase opacity-70">Net Profit</div>
                <div
                  className={cn(
                    "text-base font-black",
                    isProfitable ? "text-emerald-700" : "text-rose-700"
                  )}
                >
                  {calc.projectedProfit > 0 ? `+${formatINR(calc.projectedProfit)}` : formatINR(calc.projectedProfit)}
                </div>
              </div>
            </div>
          </div>

          {/* Cost Breakdown Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Coach Cost</div>
              <div className="font-black text-slate-900 mt-0.5">{formatINR(calc.totalCoachCost)}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] font-bold text-slate-400 uppercase">All Refreshments</div>
              <div className="font-black text-amber-600 mt-0.5">
                {formatINR(calc.totalRefreshmentCost)}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Cost / Session</div>
              <div className="font-black text-[#258cf4] mt-0.5">{formatINR(calc.costPerSession)}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Net / Paying Kid</div>
              <div
                className={cn(
                  "font-black mt-0.5",
                  calc.contributionPerStudent > 0 ? "text-emerald-600" : "text-rose-600"
                )}
              >
                {formatINR(calc.contributionPerStudent)}
              </div>
            </div>
          </div>

          {/* Pricing Comparison Matrix */}
          <div className="rounded-2xl border border-slate-200/90 overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                Fee Tier Comparison Matrix (Click any tier to apply)
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                Based on {sessions} sessions &amp; {expectedPayingStudents} paying kids
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase text-slate-400 bg-white">
                    <th className="py-2.5 px-4">Fee / Student</th>
                    <th className="py-2.5 px-3 text-right">Net / Kid</th>
                    <th className="py-2.5 px-3 text-center">Break-Even Kids</th>
                    <th className="py-2.5 px-3 text-center">For {formatINR(targetProfit)} Profit</th>
                    <th className="py-2.5 px-4 text-right">
                      Profit at {expectedPayingStudents || 0} Kids
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {calc.feeMatrix.map((row) => (
                    <tr
                      key={row.fee}
                      onClick={() => setMonthlyFee(row.fee)}
                      className={cn(
                        "cursor-pointer transition-colors",
                        row.isCurrent ? "bg-blue-50/70 font-bold" : "hover:bg-slate-50"
                      )}
                    >
                      <td className="py-2.5 px-4 font-black text-slate-900">
                        {formatINR(row.fee)}
                        {row.isCurrent && (
                          <span className="ml-2 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#258cf4] text-white">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                        {formatINR(row.contribution)}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-black text-slate-900">
                        {row.breakEvenStudents !== null ? `${row.breakEvenStudents} kids` : "N/A"}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-700">
                        {row.targetProfitStudents !== null ? `${row.targetProfitStudents} kids` : "N/A"}
                      </td>
                      <td
                        className={cn(
                          "py-2.5 px-4 text-right font-mono font-black",
                          row.projectedProfit >= 0 ? "text-emerald-600" : "text-rose-600"
                        )}
                      >
                        {row.projectedProfit > 0
                          ? `+${formatINR(row.projectedProfit)}`
                          : formatINR(row.projectedProfit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
