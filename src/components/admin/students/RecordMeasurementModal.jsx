"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  Activity,
  Scale,
  Calendar,
  Save,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Timer,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function RecordMeasurementModal({
  isOpen,
  onClose,
  player,
  initialHeight = null,
  initialWeight = null,
  onSuccess,
}) {
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [measurementDate, setMeasurementDate] = useState("");
  const [notes, setNotes] = useState("");

  // Optional fitness metrics
  const [sprint20m, setSprint20m] = useState("");
  const [agilityTTest, setAgilityTTest] = useState("");
  const [enduranceLevel, setEnduranceLevel] = useState("");
  const [enduranceDistance, setEnduranceDistance] = useState("");
  const [pushups, setPushups] = useState("");
  const [coreHold, setCoreHold] = useState("");

  const [showAdvancedTests, setShowAdvancedTests] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (isOpen) {
      setHeight(initialHeight?.value ? String(initialHeight.value) : "");
      setWeight(initialWeight?.value ? String(initialWeight.value) : "");
      setMeasurementDate(new Date().toISOString().split("T")[0]);
      setNotes("");
      setSprint20m("");
      setAgilityTTest("");
      setEnduranceLevel("");
      setEnduranceDistance("");
      setPushups("");
      setCoreHold("");
      setError("");
      setSuccessMsg("");
    }
  }, [isOpen, initialHeight, initialWeight]);

  // Live BMI calculation
  const computedBMI = useMemo(() => {
    const h = parseFloat(height);
    const w = parseFloat(weight);
    if (!h || !w || h <= 0 || w <= 0) return null;
    const heightM = h / 100;
    const val = parseFloat((w / (heightM * heightM)).toFixed(1));
    let status = "Normal";
    let colorClass = "bg-emerald-100 text-emerald-800 border-emerald-200";
    if (val < 18.5) {
      status = "Underweight";
      colorClass = "bg-amber-100 text-amber-800 border-amber-200";
    } else if (val < 25) {
      status = "Normal";
      colorClass = "bg-emerald-100 text-emerald-800 border-emerald-200";
    } else if (val < 30) {
      status = "Overweight";
      colorClass = "bg-orange-100 text-orange-800 border-orange-200";
    } else {
      status = "Obese";
      colorClass = "bg-rose-100 text-rose-800 border-rose-200";
    }
    return { val, status, colorClass };
  }, [height, weight]);

  if (!isOpen || !player) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const parsedH = height ? parseFloat(height) : null;
    const parsedW = weight ? parseFloat(weight) : null;

    if (parsedH !== null && (isNaN(parsedH) || parsedH < 50 || parsedH > 250)) {
      setError("Please enter a realistic height between 50 cm and 250 cm.");
      return;
    }

    if (parsedW !== null && (isNaN(parsedW) || parsedW < 10 || parsedW > 180)) {
      setError("Please enter a realistic weight between 10 kg and 180 kg.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        player_id: player.id,
        height_cm: parsedH,
        weight_kg: parsedW,
        measurement_date: measurementDate,
        notes: notes.trim() || undefined,
        sprint_20m: sprint20m || undefined,
        agility_t_test: agilityTTest || undefined,
        endurance_level: enduranceLevel || undefined,
        endurance_distance: enduranceDistance || undefined,
        strength_pushups: pushups || undefined,
        strength_core_hold: coreHold || undefined,
      };

      const res = await fetch("/api/admin/players/measurements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to save measurements");
      }

      setSuccessMsg("Measurements updated successfully!");
      if (onSuccess) {
        onSuccess();
      }
      setTimeout(() => {
        onClose();
      }, 700);
    } catch (err) {
      setError(err.message || "Failed to record measurements");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-7 my-8 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 text-emerald-600 rounded-xl">
              <Activity className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Record Physical Measurements</h2>
              <p className="text-xs text-slate-500">
                Updating height, weight & fitness metrics for <span className="font-semibold text-slate-700">{player.name}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error / Success Banners */}
        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Section 1: Core Anthropometric Metrics */}
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
              <Scale className="w-4 h-4 text-blue-600" />
              <span>Core Body Measurements</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Height */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Height <span className="text-slate-400 font-normal">(in cm)</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="40"
                    max="250"
                    placeholder="e.g. 140"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all pr-12"
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs font-bold text-slate-400 pointer-events-none">
                    cm
                  </span>
                </div>
              </div>

              {/* Weight */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Weight <span className="text-slate-400 font-normal">(in kg)</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="10"
                    max="200"
                    placeholder="e.g. 28.5"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all pr-12"
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs font-bold text-slate-400 pointer-events-none">
                    kg
                  </span>
                </div>
              </div>
            </div>

            {/* Live BMI Preview Card */}
            <div className="p-3.5 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">
                  BMI
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">Calculated Body Mass Index</div>
                  <div className="text-sm font-black text-slate-900">
                    {computedBMI ? `${computedBMI.val} kg/m²` : "— Enter Height & Weight —"}
                  </div>
                </div>
              </div>

              {computedBMI && (
                <span
                  className={cn(
                    "text-xs font-bold px-3 py-1 rounded-full border shadow-2xs",
                    computedBMI.colorClass
                  )}
                >
                  {computedBMI.status}
                </span>
              )}
            </div>

            {/* Date */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Measurement Recorded Date</span>
              </label>
              <input
                type="date"
                value={measurementDate}
                onChange={(e) => setMeasurementDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
              />
            </div>
          </div>

          {/* Section 2: Expandable Athletic & Physical Capacity Tests */}
          <div className="rounded-2xl border border-slate-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAdvancedTests(!showAdvancedTests)}
              className="w-full p-4 bg-slate-50/60 hover:bg-slate-100/70 text-left flex items-center justify-between text-xs font-bold text-slate-700 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-emerald-600" />
                <span>Athletic & Physical Capacity Tests (Sprint, Agility, Core, Strength)</span>
              </div>
              {showAdvancedTests ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>

            {showAdvancedTests && (
              <div className="p-4 space-y-4 bg-white border-t border-slate-200 animate-in fade-in">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* 20m Sprint */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Timer className="w-3.5 h-3.5 text-blue-500" />
                      <span>20m Sprint Time (seconds)</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="e.g. 3.42"
                      value={sprint20m}
                      onChange={(e) => setSprint20m(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>

                  {/* Agility T-Test */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      <span>Agility T-Test (seconds)</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="e.g. 10.85"
                      value={agilityTTest}
                      onChange={(e) => setAgilityTTest(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>

                  {/* Push-ups count */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Push-ups (reps in 1 min)
                    </label>
                    <input
                      type="number"
                      step="1"
                      placeholder="e.g. 25"
                      value={pushups}
                      onChange={(e) => setPushups(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>

                  {/* Core hold */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Core Plank Hold (seconds)
                    </label>
                    <input
                      type="number"
                      step="1"
                      placeholder="e.g. 60"
                      value={coreHold}
                      onChange={(e) => setCoreHold(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>

                  {/* Endurance distance */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Endurance Distance (meters)
                    </label>
                    <input
                      type="number"
                      step="1"
                      placeholder="e.g. 1200"
                      value={enduranceDistance}
                      onChange={(e) => setEnduranceDistance(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>

                  {/* Endurance level */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Endurance Shuttle Level
                    </label>
                    <input
                      type="number"
                      step="1"
                      placeholder="e.g. 8"
                      value={enduranceLevel}
                      onChange={(e) => setEnduranceLevel(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Screening & Coach Notes <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Good physical posture, steady growth trajectory..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs resize-none"
            />
          </div>

          {/* Footer buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-md shadow-blue-600/20 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Measurements...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Measurements</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
