"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Activity, Target, Zap, Shield, Users, ArrowRight, Award, Sparkles, Loader2 } from "lucide-react";

export default function PerformanceHub() {
  const [overview, setOverview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/admin/overview");
        if (res.ok) {
          const json = await res.json();
          setOverview(json);
        }
      } catch (err) {
        console.error("Failed to load performance data:", err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  if (isLoading) {
    return (
      <div className="flex-1 flex justify-center items-center h-screen bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  const metrics = overview?.metrics || {};
  const sports = metrics.sports || { football: 38, khokho: 20, swimming: 14 };

  return (
    <div className="flex-1 p-4 sm:p-7 lg:p-8 bg-[#f4f7fc] min-h-screen font-sans overflow-y-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-200/60 gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 tracking-tight">
              Performance & Assessment Hub
            </h1>
            <span className="rounded-full bg-blue-50 text-[#258cf4] border border-blue-200/60 px-2.5 py-0.5 text-[11px] font-bold">
              LIPS-37
            </span>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm font-medium">
            Athletic development, technical matrices, and physical testing for Little India Public School.
          </p>
        </div>

        <Link
          href="/admin/players"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1b74e4] hover:bg-[#155fc0] text-white text-xs sm:text-sm font-bold rounded-2xl transition-all shadow-sm shadow-[#1b74e4]/20 active:scale-95 cursor-pointer self-start sm:self-auto"
        >
          <Users className="w-4 h-4 stroke-[2.5]" />
          <span>Open Student Roster</span>
        </Link>
      </div>

      {/* Sport Portals */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Football */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between hover:border-blue-300 transition-all">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-2xl">⚽</span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#258cf4] border border-blue-100">
                Primary Sport
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900">Football Analytics</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4 leading-relaxed">
              Technical ball control, passing accuracy, qualitative decision making, and monthly physical tests.
            </p>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between mb-4">
              <span className="text-xs text-slate-500">Enrolled Athletes</span>
              <span className="text-lg font-bold text-slate-900">{sports.football} Students</span>
            </div>
          </div>
          <Link
            href="/admin/players?sport=football"
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1.5"
          >
            Filter Football Athletes <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Kho Kho */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between hover:border-amber-500/40 transition-all">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-2xl">🏃</span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                Speed & Agility
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900">Kho Kho Roster</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4 leading-relaxed">
              Agility T-tests, quick reflex timing, chasing endurance, and squad attendance.
            </p>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between mb-4">
              <span className="text-xs text-slate-500">Enrolled Athletes</span>
              <span className="text-lg font-bold text-slate-900">{sports.khokho} Students</span>
            </div>
          </div>
          <Link
            href="/admin/players?sport=khokho"
            className="text-xs font-bold text-amber-600 hover:text-amber-700 inline-flex items-center gap-1.5"
          >
            Filter Kho Kho Athletes <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Swimming */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between hover:border-cyan-500/40 transition-all">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-2xl">🏊</span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200">
                Aquatic Fitness
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900">Swimming Division</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4 leading-relaxed">
              Aerobic stamina, stroke endurance, core strength hold, and attendance monitoring.
            </p>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between mb-4">
              <span className="text-xs text-slate-500">Enrolled Athletes</span>
              <span className="text-lg font-bold text-slate-900">{sports.swimming} Students</span>
            </div>
          </div>
          <Link
            href="/admin/players?sport=swimming"
            className="text-xs font-bold text-cyan-600 hover:text-cyan-700 inline-flex items-center gap-1.5"
          >
            Filter Swimming Athletes <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Assessment Framework Info */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-2">Supabase Assessment Architecture</h3>
        <p className="text-xs text-slate-500 mb-6">
          Every athlete evaluation is persisted directly into normalized Supabase tables scoped to Little India Public School.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
            <div className="flex items-center gap-2 font-bold text-emerald-900 mb-1">
              <Zap className="w-4 h-4 text-emerald-600" /> Technical Skills
            </div>
            <p className="text-slate-600">
              Evaluates ball control rating, defending, reception %, passing accuracy, shooting, header, tackle success, and foot balance.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100">
            <div className="flex items-center gap-2 font-bold text-amber-900 mb-1">
              <Target className="w-4 h-4 text-amber-600" /> Qualitative Ratings
            </div>
            <p className="text-slate-600">
              Coordinative metrics covering balance & core stability, motor reaction agility, tactical positioning sense, and pressure management.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100">
            <div className="flex items-center gap-2 font-bold text-blue-900 mb-1">
              <Activity className="w-4 h-4 text-blue-600" /> Monthly Physical Tests
            </div>
            <p className="text-slate-600">
              Conditioning assessments measuring 20m sprint time, agility T-test, endurance level/distance, push-ups count, and core plank hold.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
