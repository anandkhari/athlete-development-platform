"use client";

import React, { useState, useMemo } from "react";
import {
  Calculator,
  Calendar,
  Coffee,
  IndianRupee,
  RotateCcw,
  Target,
  AlertTriangle,
  Users,
  Wallet,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

const STUDENT_TIERS = [10, 15, 20, 25, 30];

function formatINR(amount) {
  const num = Number(amount) || 0;
  const absFormatted = Math.abs(Math.round(num)).toLocaleString("en-IN");
  return num < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

export default function BatchBreakEvenCalculator() {
  const [monthlyFee, setMonthlyFee] = useState(2000);
  const [sessions, setSessions] = useState(12);
  const [coachFeePerSession, setCoachFeePerSession] = useState(1500);
  const [refreshmentPerStudent, setRefreshmentPerStudent] = useState(20);

  const handleReset = () => {
    setMonthlyFee(2000);
    setSessions(12);
    setCoachFeePerSession(1500);
    setRefreshmentPerStudent(20);
  };

  const calc = useMemo(() => {
    const fee = Math.max(0, Number(monthlyFee) || 0);
    const s = Math.max(0, Number(sessions) || 0);
    const cFee = Math.max(0, Number(coachFeePerSession) || 0);
    const rRate = Math.max(0, Number(refreshmentPerStudent) || 0);

    const monthlyCoachCost = s * cFee;
    const refreshmentPerStudentPerMonth = s * rRate;
    const profitPerStudent = fee - refreshmentPerStudentPerMonth;
    const canBreakEven = profitPerStudent > 0;

    const breakEvenStudents = canBreakEven
      ? Math.ceil(monthlyCoachCost / profitPerStudent)
      : null;

    const rows = STUDENT_TIERS.map((count) => {
      const revenue = count * fee;
      const refreshmentTotal = count * refreshmentPerStudentPerMonth;
      const totalCost = monthlyCoachCost + refreshmentTotal;
      const netProfit = revenue - totalCost;
      return {
        count,
        revenue,
        totalCost,
        netProfit,
        isProfitable: netProfit >= 0,
      };
    });

    return {
      fee,
      s,
      cFee,
      rRate,
      monthlyCoachCost,
      refreshmentPerStudentPerMonth,
      profitPerStudent,
      canBreakEven,
      breakEvenStudents,
      rows,
    };
  }, [monthlyFee, sessions, coachFeePerSession, refreshmentPerStudent]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT PANEL (5 cols): Strictly 4 Essential Inputs */}
      <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Calculator className="w-4 h-4 stroke-[2.4]" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 tracking-tight">
                Batch Break-Even Planner
              </h2>
              <p className="text-[11px] font-medium text-slate-500">
                Enter 4 numbers to calculate break-even students
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset defaults"
            className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* 1. Monthly Fee per Student */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1.5">
              <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
              <span>Monthly Fee per Student (₹)</span>
            </label>
            <input
              type="number"
              min="0"
              step="100"
              value={monthlyFee}
              onChange={(e) => setMonthlyFee(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-black text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          {/* 2. Sessions / Month */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span>Sessions per Month</span>
            </label>
            <input
              type="number"
              min="1"
              max="31"
              step="1"
              value={sessions}
              onChange={(e) => setSessions(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-black text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          {/* 3. Coach Fee / Session */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1.5">
              <Wallet className="w-3.5 h-3.5 text-purple-600" />
              <span>Coach Fee per Session (₹)</span>
            </label>
            <input
              type="number"
              min="0"
              step="100"
              value={coachFeePerSession}
              onChange={(e) => setCoachFeePerSession(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-black text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          {/* 4. Refreshment / Student / Session */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1.5">
              <Coffee className="w-3.5 h-3.5 text-amber-600" />
              <span>Refreshment per Student / Session (₹)</span>
            </label>
            <input
              type="number"
              min="0"
              step="5"
              value={refreshmentPerStudent}
              onChange={(e) => setRefreshmentPerStudent(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-black text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
            <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
              {calc.s} sessions × ₹{calc.rRate} ={" "}
              <strong className="text-slate-600">
                {formatINR(calc.refreshmentPerStudentPerMonth)}/student/month
              </strong>
            </p>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL (7 cols): Break-Even Hero + Key Math + Profit Table */}
      <div className="lg:col-span-7 space-y-5">
        {/* 1. Big Break-Even Students Hero Card */}
        <div className="relative overflow-hidden rounded-3xl bg-[#061523] text-white p-6 sm:p-7 shadow-xl border border-slate-800">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 -right-14 w-48 h-48 rounded-full bg-[#05b292]/25 blur-3xl"
          />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.16em] text-[#05bfa5]">
                <Target className="w-3.5 h-3.5" />
                <span>Minimum to Break Even</span>
              </div>

              {calc.canBreakEven ? (
                <>
                  <div className="text-4xl sm:text-5xl font-black tracking-tight tabular-nums leading-none">
                    {calc.breakEvenStudents}{" "}
                    <span className="text-lg sm:text-xl font-bold text-slate-300">
                      Paying Students
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 pt-1">
                    Every paying student beyond{" "}
                    <strong className="text-white">{calc.breakEvenStudents}</strong> adds{" "}
                    <strong className="text-[#05bfa5] tabular-nums">
                      {formatINR(calc.profitPerStudent)}
                    </strong>{" "}
                    net profit per month.
                  </p>
                </>
              ) : (
                <div className="flex items-start gap-2.5 pt-1 text-amber-300">
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                  <p className="text-xs sm:text-sm font-semibold leading-snug">
                    Monthly fee ({formatINR(calc.fee)}) must be higher than monthly
                    refreshment cost ({formatINR(calc.refreshmentPerStudentPerMonth)}) to
                    break even.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 2 Compact Key Math Chips */}
          <div className="relative z-10 grid grid-cols-2 gap-3 mt-5 pt-5 border-t border-white/10">
            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
              <div className="text-[11px] font-semibold text-slate-400">
                Monthly Coach Cost
              </div>
              <div className="text-xl font-black text-white tabular-nums mt-0.5">
                {formatINR(calc.monthlyCoachCost)}
              </div>
              <div className="text-[10.5px] text-slate-400 mt-0.5 tabular-nums">
                {calc.s} sess × {formatINR(calc.cFee)}
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
              <div className="text-[11px] font-semibold text-slate-400">
                Net Profit / Student
              </div>
              <div
                className={cn(
                  "text-xl font-black tabular-nums mt-0.5",
                  calc.profitPerStudent > 0 ? "text-[#05bfa5]" : "text-rose-400"
                )}
              >
                {formatINR(calc.profitPerStudent)}
              </div>
              <div className="text-[10.5px] text-slate-400 mt-0.5 tabular-nums">
                {formatINR(calc.fee)} fee − {formatINR(calc.refreshmentPerStudentPerMonth)} ref
              </div>
            </div>
          </div>
        </div>

        {/* 2. Compact Profit Projection Table (10, 15, 20, 25, 30 Students) */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-black text-slate-900">
                Monthly Profit by Batch Size
              </h3>
            </div>
            <span className="text-[11px] font-bold text-slate-400">
              Paying Students Scenario
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Students</th>
                  <th className="py-3 px-4 text-right">Revenue</th>
                  <th className="py-3 px-4 text-right">Total Cost</th>
                  <th className="py-3 px-5 text-right">Net Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {calc.rows.map((row) => (
                  <tr
                    key={row.count}
                    className={cn(
                      "transition-colors",
                      row.isProfitable ? "hover:bg-emerald-50/30" : "hover:bg-rose-50/30"
                    )}
                  >
                    <td className="py-3.5 px-5 font-black text-slate-900 tabular-nums">
                      <div className="inline-flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>{row.count} students</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-700 tabular-nums">
                      {formatINR(row.revenue)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-500 tabular-nums">
                      {formatINR(row.totalCost)}
                    </td>
                    <td className="py-3.5 px-5 text-right tabular-nums">
                      <span
                        className={cn(
                          "inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-black",
                          row.isProfitable
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                            : "bg-rose-50 text-rose-700 border border-rose-200/80"
                        )}
                      >
                        {row.netProfit > 0 ? `+${formatINR(row.netProfit)}` : formatINR(row.netProfit)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
