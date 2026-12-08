"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Search,
  Users,
  TrendingUp,
  TrendingDown,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { exportAttendanceXlsx } from "@/lib/exportAttendanceXlsx";

const SPORTS = [
  { value: "football", label: "Football" },
  { value: "khokho", label: "Kho Kho" },
  { value: "swimming", label: "Swimming" },
];
const BATCHES = [
  { value: "all", label: "All Batches" },
  { value: "standard", label: "Standard Batch" },
  { value: "scholarship", label: "Scholarship Batch" },
];

function monthLabel(ym) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}
function shiftMonth(ym, delta) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function pctColor(p) {
  if (p >= 80) return "text-emerald-700 bg-emerald-50";
  if (p >= 60) return "text-amber-700 bg-amber-50";
  return "text-red-700 bg-red-50";
}

export default function AttendanceRegisterPage() {
  const now = new Date();
  const [sport, setSport] = useState("football");
  const [batch, setBatch] = useState("standard");
  const [month, setMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  );
  const [data, setData] = useState({ dates: [], students: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async (s, b, m) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/admin/attendance?sport=${s}&programme=${b}&month=${m}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load attendance");
      setData({ dates: json.dates || [], students: json.students || [] });
    } catch (e) {
      setError(e.message);
      setData({ dates: [], students: [] });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(sport, batch, month);
  }, [sport, batch, month, load]);

  const changeSport = (v) => {
    setSport(v);
    // Kho Kho sessions are recorded as one combined squad
    if (v === "khokho") setBatch("all");
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.students.filter((s) => !q || s.name.toLowerCase().includes(q));
    if (sortBy === "pct-desc") list.sort((a, b) => b.pct - a.pct || a.name.localeCompare(b.name));
    else if (sortBy === "pct-asc") list.sort((a, b) => a.pct - b.pct || a.name.localeCompare(b.name));
    else list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [data.students, query, sortBy]);

  const summary = useMemo(() => {
    const st = data.students.filter((s) => s.present + s.absent > 0);
    if (!st.length) return null;
    const avg = Math.round(st.reduce((t, s) => t + s.pct, 0) / st.length);
    const sorted = [...st].sort((a, b) => a.pct - b.pct);
    return { avg, low: sorted[0], high: sorted[sorted.length - 1] };
  }, [data.students]);

  const sportLabel = SPORTS.find((s) => s.value === sport)?.label;
  const batchLabel = BATCHES.find((b) => b.value === batch)?.label;

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportAttendanceXlsx({
        title: `LIPS ${sportLabel} – ${batchLabel} | ${monthLabel(month)} Attendance`,
        fileName: `${sportLabel}_${batchLabel}_${month}_Attendance.xlsx`.replace(/\s+/g, "_"),
        dates: data.dates,
        students: rows,
      });
    } finally {
      setExporting(false);
    }
  };

  const fmtDay = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "2-digit" });
  const fmtWk = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short" });

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center gap-3">
            <span className="p-2 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/20">
              <CalendarCheck className="w-6 h-6" />
            </span>
            Attendance Register
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            View-only monthly register. Absences are highlighted in red.
          </p>
        </div>
        <button
          id="export-attendance-btn"
          onClick={handleExport}
          disabled={exporting || loading || !data.dates.length}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-lg shadow-emerald-600/20 transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
        >
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          Export Excel
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="flex gap-1 p-1 bg-slate-100 rounded-xl">
          {SPORTS.map((s) => (
            <button
              key={s.value}
              id={`sport-${s.value}`}
              onClick={() => changeSport(s.value)}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-semibold transition-all",
                sport === s.value ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
        <select
          id="batch-select"
          value={batch}
          onChange={(e) => setBatch(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          {BATCHES.map((b) => (
            <option key={b.value} value={b.value}>{b.label}</option>
          ))}
        </select>
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white">
          <button id="prev-month" onClick={() => setMonth((m) => shiftMonth(m, -1))} className="p-2.5 hover:bg-slate-50 rounded-l-xl" aria-label="Previous month">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 text-sm font-semibold text-slate-800 min-w-[130px] text-center">{monthLabel(month)}</span>
          <button id="next-month" onClick={() => setMonth((m) => shiftMonth(m, 1))} className="p-2.5 hover:bg-slate-50 rounded-r-xl" aria-label="Next month">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="relative flex-1 lg:max-w-xs lg:ml-auto">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="student-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student…"
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          id="sort-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="name">Sort: Name</option>
          <option value="pct-desc">Sort: Highest %</option>
          <option value="pct-asc">Sort: Lowest %</option>
        </select>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={Users} label="Students" value={data.students.length} />
        <StatCard icon={CalendarCheck} label="Sessions" value={data.dates.length} />
        <StatCard icon={TrendingUp} label="Highest" value={summary ? `${summary.high.pct}%` : "–"} sub={summary?.high.name} tone="emerald" />
        <StatCard icon={TrendingDown} label="Lowest" value={summary ? `${summary.low.pct}%` : "–"} sub={summary?.low.name} tone="red" />
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="flex items-center gap-1.5"><span className="w-5 h-5 rounded bg-emerald-100 text-emerald-700 font-bold grid place-items-center">P</span> Present</span>
        <span className="flex items-center gap-1.5"><span className="w-5 h-5 rounded bg-red-500 text-white font-bold grid place-items-center">A</span> Absent</span>
        <span className="flex items-center gap-1.5"><span className="w-5 h-5 rounded bg-slate-100 text-slate-400 font-bold grid place-items-center">–</span> Not marked</span>
        {summary && <span className="ml-auto font-medium">Average attendance: <b className="text-slate-900">{summary.avg}%</b></span>}
      </div>

      {/* Register */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-24 flex flex-col items-center gap-3 text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            Loading register…
          </div>
        ) : error ? (
          <div className="py-16 flex flex-col items-center gap-2 text-red-600">
            <AlertCircle className="w-8 h-8" />
            {error}
          </div>
        ) : !data.dates.length ? (
          <div className="py-20 text-center text-slate-500">
            No attendance recorded for {sportLabel} – {batchLabel} in {monthLabel(month)}.
          </div>
        ) : (
          <div className="overflow-auto max-h-[70vh]">
            <table className="w-full text-sm border-separate border-spacing-0">
              <thead className="sticky top-0 z-20">
                <tr className="bg-slate-50">
                  <th className="sticky left-0 z-30 bg-slate-50 text-left px-4 py-3 font-semibold text-slate-700 border-b border-r border-slate-200 min-w-[220px]">
                    Student
                  </th>
                  {data.dates.map((c) => (
                    <th key={c.id} className="px-1 py-2 border-b border-slate-200 text-center min-w-[46px]">
                      <Link
                        href={`/admin/sessions/${c.id}`}
                        title={`Open session (${c.type})`}
                        className="inline-flex flex-col items-center rounded-lg px-1.5 py-1 hover:bg-emerald-50 transition-colors"
                      >
                        <span className="text-[10px] uppercase text-slate-400">{fmtWk(c.date)}</span>
                        <span className="font-bold text-slate-800">{fmtDay(c.date)}</span>
                        {c.type !== "training" && (
                          <span className="text-[9px] text-amber-600 font-semibold capitalize">{c.type}</span>
                        )}
                      </Link>
                    </th>
                  ))}
                  <th className="px-3 py-3 border-b border-l border-slate-200 text-center font-semibold text-emerald-700">P</th>
                  <th className="px-3 py-3 border-b border-slate-200 text-center font-semibold text-red-600">A</th>
                  <th className="px-3 py-3 border-b border-slate-200 text-center font-semibold text-slate-700">%</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id} className="group hover:bg-slate-50/70">
                    <td className="sticky left-0 z-10 bg-white group-hover:bg-slate-50 px-4 py-2.5 border-b border-r border-slate-100 font-medium text-slate-800">
                      <Link href={`/admin/players/${s.id}`} className="hover:text-emerald-700">{s.name}</Link>
                      {s.inactive && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">inactive</span>}
                    </td>
                    {data.dates.map((c) => {
                      const v = s.marks[c.id];
                      return (
                        <td key={c.id} className="px-1 py-1.5 border-b border-slate-100 text-center">
                          <span
                            className={cn(
                              "inline-grid place-items-center w-8 h-8 rounded-lg text-xs font-bold",
                              v === "P" && "bg-emerald-100 text-emerald-700",
                              v === "A" && "bg-red-500 text-white shadow-sm shadow-red-500/30",
                              !v && "bg-slate-50 text-slate-300"
                            )}
                          >
                            {v || "–"}
                          </span>
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 border-b border-l border-slate-100 text-center font-semibold text-emerald-700">{s.present}</td>
                    <td className={cn("px-3 py-2 border-b border-slate-100 text-center font-semibold", s.absent ? "text-red-600" : "text-slate-400")}>{s.absent}</td>
                    <td className="px-3 py-2 border-b border-slate-100 text-center">
                      <span className={cn("px-2 py-1 rounded-md text-xs font-bold", pctColor(s.pct))}>{s.pct}%</span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="sticky bottom-0 z-20">
                <tr className="bg-slate-100">
                  <td className="sticky left-0 z-30 bg-slate-100 px-4 py-2.5 font-semibold text-slate-700 border-t border-r border-slate-200">Present per day</td>
                  {data.dates.map((c) => (
                    <td key={c.id} className="text-center font-bold text-slate-700 border-t border-slate-200">
                      {rows.filter((s) => s.marks[c.id] === "P").length}
                    </td>
                  ))}
                  <td colSpan={3} className="border-t border-l border-slate-200" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, tone = "slate" }) {
  const tones = {
    slate: "from-slate-50 to-white text-slate-700",
    emerald: "from-emerald-50 to-white text-emerald-700",
    red: "from-red-50 to-white text-red-700",
  };
  return (
    <div className={cn("rounded-2xl border border-slate-200 bg-gradient-to-br p-4 shadow-sm", tones[tone])}>
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide opacity-80">
        <Icon className="w-4 h-4" /> {label}
      </div>
      <div className="text-2xl font-bold mt-1 text-slate-900">{value}</div>
      {sub && <div className="text-xs truncate mt-0.5">{sub}</div>}
    </div>
  );
}
