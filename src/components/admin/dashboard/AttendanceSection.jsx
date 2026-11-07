import React from "react";
import Link from "next/link";
import { Calendar, Users, AlertTriangle, ChevronRight, Activity } from "lucide-react";
import { cn } from "@/lib/utils";

export function AttendanceSection({ data, selectedMonth }) {
  const sessionsPerSport = data?.sessionsPerSport || {};
  const avgStudents = data?.avgStudentsPerSession ?? 0;
  const lowestAttendance = data?.lowestAttendance || [];

  const sportsList = [
    { key: "football", label: "Football", icon: "⚽", bar: "bg-emerald-500", track: "bg-emerald-100/60" },
    { key: "khokho", label: "Kho Kho", icon: "🏃", bar: "bg-amber-500", track: "bg-amber-100/60" },
    { key: "swimming", label: "Swimming", icon: "🏊", bar: "bg-cyan-500", track: "bg-cyan-100/60" },
  ];

  return (
    <section id="attendance" className="scroll-mt-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-6 sm:p-7 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <Calendar className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Section 2: Attendance
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Training delivery versus targets, student density per session, and lowest attendance records
          </p>
        </div>

        <Link
          href="/admin/sessions"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-700 px-3 py-1.5 rounded-xl bg-emerald-50/60 hover:bg-emerald-50 transition-colors self-start sm:self-auto"
        >
          <span>Training Calendar</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Left 2 Cols: Sessions Held vs 12 Target per Sport */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-slate-50/70 border border-slate-200/70">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Sessions Held vs 12 Target
              </h3>
              <p className="text-[11px] text-slate-500">
                Monthly curricular target is 12 sessions per sport
              </p>
            </div>
            <span className="text-[11px] font-mono font-bold text-slate-500 bg-slate-200/60 px-2 py-0.5 rounded">
              Target: 12 / sport
            </span>
          </div>

          <div className="space-y-4">
            {sportsList.map((sp) => {
              const stat = sessionsPerSport[sp.key] || { held: 0, target: 12, percentage: 0 };
              const isTargetReached = stat.held >= stat.target;

              return (
                <div key={sp.key} className="bg-white p-3.5 rounded-xl border border-slate-200/60 shadow-2xs">
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base">{sp.icon}</span>
                      <span className="text-xs font-bold text-slate-900">{sp.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-slate-800">
                        {stat.held} / {stat.target}
                      </span>
                      <span
                        className={cn(
                          "text-[10px] font-bold px-1.5 py-0.2 rounded",
                          isTargetReached
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-600"
                        )}
                      >
                        {stat.percentage}%
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={cn("h-full rounded-full transition-all duration-500", sp.bar)}
                      style={{ width: `${Math.min(100, Math.max(stat.percentage, stat.held > 0 ? 5 : 0))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Col: Average students per session */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-850 text-white flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Session Density
              </span>
              <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                <Activity className="w-4 h-4" />
              </div>
            </div>

            <h3 className="text-sm font-semibold text-slate-300">
              Average Students per Session
            </h3>
            <div className="flex items-baseline gap-2 my-3">
              <span className="text-4xl font-black text-white tracking-tight">
                {avgStudents}
              </span>
              <span className="text-xs text-slate-400 font-medium">athletes / session</span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-400 leading-relaxed">
            Computed as total present attendance marks divided by total sessions conducted in {selectedMonth}.
          </div>
        </div>
      </div>

      {/* Lowest Attendance (10 Active Students) */}
      <div className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/70">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1 rounded-md bg-rose-50 text-rose-600">
              <AlertTriangle className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Lowest Attendance (Top 10 Active Students)
              </h3>
              <p className="text-[11px] text-slate-500">
                Active students requiring follow-up. Attendance % = attended ÷ held in their sport this month
              </p>
            </div>
          </div>
        </div>

        {lowestAttendance.length === 0 ? (
          <div className="py-6 text-center bg-white rounded-xl border border-slate-200/60">
            <p className="text-xs text-slate-500">
              No attendance data or sessions held for active sports in this month.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Class</th>
                  <th className="py-2.5 px-3">Sport</th>
                  <th className="py-2.5 px-3 text-center">Attended / Held</th>
                  <th className="py-2.5 px-3 text-right">Attendance %</th>
                  <th className="py-2.5 px-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {lowestAttendance.map((student) => {
                  const isLow = student.percentage < 50;
                  const isModerate = student.percentage >= 50 && student.percentage < 75;

                  return (
                    <tr key={student.id} className="hover:bg-white/80 transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {student.name}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                        {student.grade_class || "—"}
                      </td>
                      <td className="py-2.5 px-3 capitalize text-slate-700">
                        {student.sport === "football"
                          ? "⚽ Football"
                          : student.sport === "khokho"
                          ? "🏃 Kho Kho"
                          : "🏊 Swimming"}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-800">
                        {student.attended} / {student.held}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <span
                          className={cn(
                            "inline-block font-mono font-bold px-2 py-0.5 rounded text-[11px]",
                            isLow
                              ? "bg-rose-100 text-rose-800"
                              : isModerate
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                          )}
                        >
                          {student.percentage}%
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <Link
                          href={`/admin/players/${student.id}`}
                          className="text-emerald-600 hover:text-emerald-700 font-bold text-[11px] inline-flex items-center gap-0.5"
                        >
                          View <ChevronRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default AttendanceSection;
