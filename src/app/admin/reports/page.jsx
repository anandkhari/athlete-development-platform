"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { BarChart3, Users, Award, Sparkles, Building2, Download, Printer, ArrowRight, Loader2 } from "lucide-react";

export default function ReportsPage() {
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
        console.error("Failed to load report data:", err);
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

  const inst = overview?.institution || {};
  const metrics = overview?.metrics || {};
  const sports = metrics.sports || { football: 38, khokho: 20, swimming: 14 };
  const programmes = metrics.programmes || { scholarship: 41, standard: 31 };
  const total = metrics.totalStudents || 72;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex-1 p-4 sm:p-7 lg:p-8 bg-[#f4f7fc] min-h-screen font-sans overflow-y-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-200/60 gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 tracking-tight">
              Sports Analytics Report
            </h1>
            <span className="rounded-full bg-blue-50 text-[#258cf4] border border-blue-200/60 px-2.5 py-0.5 text-[11px] font-bold">
              LIPS-37
            </span>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm font-medium">
            Enrolment distributions, programme ratios, and institutional summaries for {inst.name || "Little India Public School"}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200/90 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-2xl transition-all shadow-2xs cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Print Report</span>
          </button>
          <Link
            href="/admin/players"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1b74e4] hover:bg-[#155fc0] text-white text-xs sm:text-sm font-bold rounded-2xl transition-all shadow-sm shadow-[#1b74e4]/20 active:scale-95 cursor-pointer"
          >
            <Users className="w-4 h-4 stroke-[2.5]" />
            <span>View Student Roster</span>
          </Link>
        </div>
      </div>

      {/* Institution Banner Card */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://hoynvvrpvlvzuhumxbpx.supabase.co/storage/v1/object/public/institution-logos/logo-1792492487551-littleindia.jpg"
            alt="Little India Public School"
            className="w-14 h-14 rounded-2xl object-cover border border-emerald-500/30 shadow-xs shrink-0"
          />
          <div>
            <h2 className="text-lg font-bold text-slate-900">{inst.name || "Little India Public School"}</h2>
            <p className="text-xs text-slate-500">
              {inst.address_line} {inst.city}, {inst.district}, {inst.state} {inst.postal_code}
            </p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold border border-emerald-200">
                Code: {inst.institution_code || "LIPS-90"}
              </span>
              <span className="text-[11px] text-slate-500">Phone: {inst.contact_phone || "092077 73835"}</span>
            </div>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <span className="text-xs font-semibold text-slate-400 block uppercase">Report Date</span>
          <span className="text-sm font-bold text-slate-800">
            {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </span>
        </div>
      </div>

      {/* Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Sport Distribution Breakdown */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
            <span className="text-lg">⚽</span> Sport Enrolment Distribution
          </h3>
          <p className="text-xs text-slate-500 mb-6">Athletes enrolled by primary sports classification.</p>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center text-xs font-semibold mb-1.5">
                <span className="text-slate-700 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Football
                </span>
                <span className="text-slate-900 font-bold">{sports.football} Students ({total > 0 ? ((sports.football / total) * 100).toFixed(1) : 0}%)</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all"
                  style={{ width: `${total > 0 ? (sports.football / total) * 100 : 0}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center text-xs font-semibold mb-1.5">
                <span className="text-slate-700 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Kho Kho
                </span>
                <span className="text-slate-900 font-bold">{sports.khokho} Students ({total > 0 ? ((sports.khokho / total) * 100).toFixed(1) : 0}%)</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all"
                  style={{ width: `${total > 0 ? (sports.khokho / total) * 100 : 0}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center text-xs font-semibold mb-1.5">
                <span className="text-slate-700 flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-500"></span> Swimming
                </span>
                <span className="text-slate-900 font-bold">{sports.swimming} Students ({total > 0 ? ((sports.swimming / total) * 100).toFixed(1) : 0}%)</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-cyan-500 rounded-full transition-all"
                  style={{ width: `${total > 0 ? (sports.swimming / total) * 100 : 0}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Programme Ratio Breakdown */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" /> Programme Batch Distribution
          </h3>
          <p className="text-xs text-slate-500 mb-6">Distribution between Scholarship Batch and Standard Batch.</p>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/70">
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider block mb-1">Scholarship Batch</span>
              <span className="text-2xl font-black text-amber-900">{programmes.scholarship}</span>
              <p className="text-[11px] text-amber-700 mt-1 font-semibold">
                {total > 0 ? ((programmes.scholarship / total) * 100).toFixed(1) : 0}% of student body
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200/70">
              <span className="text-xs font-bold text-blue-800 uppercase tracking-wider block mb-1">Standard Batch</span>
              <span className="text-2xl font-black text-blue-900">{programmes.standard}</span>
              <p className="text-[11px] text-blue-700 mt-1 font-semibold">
                {total > 0 ? ((programmes.standard / total) * 100).toFixed(1) : 0}% of student body
              </p>
            </div>
          </div>

          <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
            <div
              className="h-full bg-amber-500 transition-all"
              style={{ width: `${total > 0 ? (programmes.scholarship / total) * 100 : 0}%` }}
              title="Scholarship Batch"
            ></div>
            <div
              className="h-full bg-blue-500 transition-all"
              style={{ width: `${total > 0 ? (programmes.standard / total) * 100 : 0}%` }}
              title="Standard Batch"
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
}
