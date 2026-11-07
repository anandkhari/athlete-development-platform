import React from "react";
import Link from "next/link";
import { UserPlus, TrendingUp, Calendar, AlertCircle, CheckCircle2, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function JoiningSection({ data }) {
  const newThisWeek = data?.newThisWeek || { count: 0, names: [] };
  const newThisMonth = data?.newThisMonth || { count: 0, changeVsLastMonth: 0 };
  const totalEnrolled = data?.totalEnrolledOverTime || [];
  const unAttended = data?.unAttendedStudents || [];

  // Prepare SVG line chart coordinates for cumulative enrolment
  const chartWidth = 560;
  const chartHeight = 140;
  const paddingX = 40;
  const paddingY = 25;

  const points = totalEnrolled.map((item, index) => {
    const x =
      totalEnrolled.length === 1
        ? chartWidth / 2
        : paddingX + (index / (totalEnrolled.length - 1)) * (chartWidth - 2 * paddingX);

    const maxVal = Math.max(...totalEnrolled.map((d) => d.cumulative), 1);
    const minVal = 0;
    const y =
      chartHeight -
      paddingY -
      ((item.cumulative - minVal) / (maxVal - minVal || 1)) * (chartHeight - 2 * paddingY);

    return { ...item, x, y };
  });

  // Build SVG path
  let pathD = "";
  let areaD = "";
  if (points.length === 1) {
    const pt = points[0];
    pathD = `M ${paddingX} ${pt.y} L ${chartWidth - paddingX} ${pt.y}`;
    areaD = `M ${paddingX} ${pt.y} L ${chartWidth - paddingX} ${pt.y} L ${chartWidth - paddingX} ${chartHeight - paddingY} L ${paddingX} ${chartHeight - paddingY} Z`;
  } else if (points.length > 1) {
    pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    areaD = `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${chartHeight - paddingY} L ${points[0].x.toFixed(1)} ${chartHeight - paddingY} Z`;
  }

  return (
    <section id="joining" className="scroll-mt-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-6 sm:p-7 mb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <UserPlus className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Section 4: Latest Joining
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Intake velocity, cumulative roster growth, and new athletes requiring onboarding
          </p>
        </div>

        <Link
          href="/admin/players"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-700 px-3 py-1.5 rounded-xl bg-emerald-50/60 hover:bg-emerald-50 transition-colors self-start sm:self-auto"
        >
          <span>Student Directory</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Grid: 2 Metric Cards + Cumulative Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Metric Cards Col */}
        <div className="space-y-4">
          {/* New this week */}
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                New This Week
              </span>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100/70 px-1.5 py-0.5 rounded">
                Last 7 days
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900 tracking-tight">
                {newThisWeek.count}
              </span>
              <span className="text-xs text-slate-500 font-semibold">new athlete{newThisWeek.count !== 1 ? "s" : ""}</span>
            </div>

            {newThisWeek.names && newThisWeek.names.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-200/60">
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1.5">
                  Recent Additions
                </span>
                <div className="flex flex-wrap gap-1">
                  {newThisWeek.names.slice(0, 5).map((name, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-medium"
                    >
                      {name}
                    </span>
                  ))}
                  {newThisWeek.names.length > 5 && (
                    <span className="text-[11px] text-slate-400 font-medium self-center pl-1">
                      +{newThisWeek.names.length - 5} more
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* New this month */}
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                New This Month
              </span>
              <div className="p-1 rounded-md bg-emerald-500/10 text-emerald-600">
                <Calendar className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-slate-900 tracking-tight">
                {newThisMonth.count}
              </span>
              <span className="text-xs font-semibold text-slate-500">enrolled</span>
            </div>

            <div className="mt-2 text-[11px] text-slate-500 flex items-center gap-1 font-medium">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                {newThisMonth.changeVsLastMonth >= 0
                  ? `+${newThisMonth.changeVsLastMonth} vs last month`
                  : `${newThisMonth.changeVsLastMonth} vs last month`}
              </span>
            </div>
          </div>
        </div>

        {/* SVG Cumulative Enrolment Line Chart */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Total Enrolled Over Time
                </h3>
              </div>
              <span className="text-[11px] font-mono text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded font-bold">
                Cumulative Roster
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mb-2">
              Cumulative student intake trends based on registration timestamps
            </p>
          </div>

          {/* SVG Chart Container */}
          <div className="w-full bg-white rounded-xl p-3 border border-slate-200/60 overflow-hidden">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-36 overflow-visible"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="enrollmentGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line
                x1={paddingX}
                y1={chartHeight - paddingY}
                x2={chartWidth - paddingX}
                y2={chartHeight - paddingY}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <line
                x1={paddingX}
                y1={paddingY}
                x2={chartWidth - paddingX}
                y2={paddingY}
                stroke="#f1f5f9"
                strokeDasharray="4 4"
                strokeWidth="1"
              />

              {/* Area Fill */}
              {areaD && <path d={areaD} fill="url(#enrollmentGrad)" />}

              {/* Polyline */}
              {pathD && (
                <path
                  d={pathD}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data Points and Labels */}
              {points.map((pt, i) => (
                <g key={i}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4.5"
                    className="fill-white stroke-emerald-600 stroke-2"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 8}
                    textAnchor="middle"
                    className="text-[11px] font-mono font-bold fill-slate-800"
                  >
                    {pt.cumulative}
                  </text>
                  <text
                    x={pt.x}
                    y={chartHeight - 6}
                    textAnchor="middle"
                    className="text-[10px] fill-slate-400 font-medium"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>
      </div>

      {/* New Students Who Haven't Attended a Session Yet */}
      <div className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/70">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="p-1 rounded-md bg-amber-50 text-amber-700">
              <AlertCircle className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                New Students Awaiting First Session
              </h3>
              <p className="text-[11px] text-slate-500">
                Active players enrolled in the last 30 days who have zero recorded attendance sessions
              </p>
            </div>
          </div>
        </div>

        {unAttended.length === 0 ? (
          <div className="py-4 px-4 bg-white rounded-xl border border-emerald-200/60 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <p className="text-xs text-slate-600 font-medium">
              All active students registered in the last 30 days have attended at least one session. No athletes currently pending onboarding.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/60 bg-white rounded-xl border border-slate-200/60 overflow-hidden">
            {unAttended.map((student) => (
              <div
                key={student.id}
                className="p-3 flex items-center justify-between hover:bg-slate-50/80 transition-colors"
              >
                <div>
                  <span className="text-xs font-bold text-slate-900 block">
                    {student.name}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {student.grade_class || "Class unassigned"} • {student.sport || "General"}
                  </span>
                </div>
                <Link
                  href={`/admin/players/${student.id}`}
                  className="text-xs font-bold text-emerald-600 hover:text-emerald-700"
                >
                  View Profile →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default JoiningSection;
