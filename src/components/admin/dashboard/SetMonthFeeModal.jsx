"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Calendar,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sliders,
  ShieldCheck,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SPORT_OPTIONS = [
  { value: "football", label: "Football Academy", defaultRate: 2500, icon: "⚽" },
  { value: "khokho", label: "Kho Kho Training", defaultRate: 1000, icon: "🏃" },
  { value: "swimming", label: "Swimming Conditioning", defaultRate: 1500, icon: "🏊" },
  { value: "all", label: "All Sports (Uniform Rate)", defaultRate: 2000, icon: "🏆" },
];

export default function SetMonthFeeModal({
  isOpen,
  onClose,
  initialMonth,
  onSuccess,
}) {
  const [month, setMonth] = useState(initialMonth || new Date().toISOString().slice(0, 7));
  const [prevInitialMonth, setPrevInitialMonth] = useState(initialMonth);
  if (initialMonth !== prevInitialMonth) {
    setPrevInitialMonth(initialMonth);
    setMonth(initialMonth || new Date().toISOString().slice(0, 7));
  }

  const [sport, setSport] = useState("football");
  const [amount, setAmount] = useState("2500");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleSportChange = (newSport) => {
    setSport(newSport);
    const selected = SPORT_OPTIONS.find((s) => s.value === newSport);
    if (selected) {
      setAmount(String(selected.defaultRate));
    }
  };

  if (!isOpen) return null;

  const monthObj = new Date(`${month}-01`);
  const monthLabel = !isNaN(monthObj.getTime())
    ? monthObj.toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : month;

  const currentSelectedSport = SPORT_OPTIONS.find((s) => s.value === sport);
  const numAmount = Number(amount) || 0;
  const isReduced = currentSelectedSport && numAmount < currentSelectedSport.defaultRate;
  const isIncreased = currentSelectedSport && numAmount > currentSelectedSport.defaultRate;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (isNaN(numAmount) || numAmount < 0) {
      setErrorMessage("Please enter a valid non-negative fee amount.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/fees/demand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          sport,
          amount: numAmount,
          reason,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to set month fee demand.");
      }

      setSuccessMessage(data.message);
      if (onSuccess) {
        onSuccess(data);
      }
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err) {
      setErrorMessage(err.message || "Failed to save fee demand.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-700 flex items-center justify-center border border-amber-500/20">
              <Sliders className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                Set Month Training Fee
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Adjust standard or reduced session dues for {monthLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notice Banner */}
        <div className="px-6 py-3 bg-amber-50/60 border-b border-amber-100 text-xs text-amber-900/90 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span>
              If a month has fewer sessions (e.g. holidays or exams), adjust the fee amount below. The system automatically bills this adjusted rate to Standard Batch students and excludes 100% funded Scholarship athletes.
            </span>
          </div>
        </div>

        {/* Notifications */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span className="font-medium">{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span className="font-medium">{successMessage}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* 1. Month Picker */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
              Billing Month <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="month"
                required
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4] transition-all cursor-pointer"
              />
            </div>
          </div>

          {/* 2. Sport Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
              Sport Discipline <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {SPORT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSportChange(opt.value)}
                  className={cn(
                    "p-2.5 rounded-xl border text-xs font-bold text-left transition-all flex items-center gap-2 cursor-pointer",
                    sport === opt.value
                      ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                      : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                  )}
                >
                  <span className="text-base">{opt.icon}</span>
                  <div>
                    <div className="line-clamp-1">{opt.label}</div>
                    <div
                      className={cn(
                        "text-[10px] font-mono",
                        sport === opt.value ? "text-slate-300" : "text-slate-400 font-medium"
                      )}
                    >
                      Std: ₹{opt.defaultRate.toLocaleString("en-IN")}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 3. Fee Amount */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Fee to Charge For {monthLabel} (₹) <span className="text-rose-500">*</span>
              </label>
              {currentSelectedSport && (
                <span className="text-[11px] font-semibold text-slate-400">
                  Standard: ₹{currentSelectedSport.defaultRate.toLocaleString("en-IN")}
                </span>
              )}
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                ₹
              </span>
              <input
                type="number"
                min="0"
                step="50"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-black text-lg focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4] transition-all"
              />
            </div>

            {/* Helper Tag */}
            {isReduced && (
              <p className="mt-1.5 text-[11px] text-amber-700 font-medium flex items-center gap-1">
                <span>📉</span>
                <span>
                  Reduced by ₹{(currentSelectedSport.defaultRate - numAmount).toLocaleString("en-IN")} due to fewer sessions.
                </span>
              </p>
            )}
            {isIncreased && (
              <p className="mt-1.5 text-[11px] text-blue-700 font-medium flex items-center gap-1">
                <span>📈</span>
                <span>
                  Increased by ₹{(numAmount - currentSelectedSport.defaultRate).toLocaleString("en-IN")} above standard rate.
                </span>
              </p>
            )}
          </div>

          {/* 4. Reason / Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
              Reason / Session Note <span className="text-slate-400 font-normal lowercase">(optional)</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Only 2 weeks of sessions due to school exams"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4] transition-all"
            />
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#1b74e4] hover:bg-[#155fc0] shadow-sm shadow-[#1b74e4]/20 transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Apply Fee For {monthLabel}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
