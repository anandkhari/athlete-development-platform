import React from "react";
import Link from "next/link";
import {
  Users,
  Activity,
  Calendar,
  Coins,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function OverviewStrip({ overview, isRefreshing }) {
  if (!overview) return null;

  const { overallAttendance, activeStudents, sessionsHeld, stillToCollect } =
    overview;

  const totalAthletes = activeStudents?.total ?? 0;
  const footballCount = activeStudents?.football ?? 0;
  const khokhoCount = activeStudents?.khokho ?? 0;
  const swimmingCount = activeStudents?.swimming ?? 0;

  const attRate = overallAttendance?.rate ?? 0;
  const hasAttendanceRecords =
    (overallAttendance?.totalRecords ?? 0) > 0;
  const presentRecords = overallAttendance?.presentRecords ?? 0;
  const totalRecords = overallAttendance?.totalRecords ?? 0;

  const totalSessions = sessionsHeld?.total ?? 0;
  const targetSessions = sessionsHeld?.target ?? 36;
  const sessionProgress = targetSessions > 0
    ? Math.min(Math.round((totalSessions / targetSessions) * 100), 100)
    : 0;

  const collectedAmount = stillToCollect?.collected ?? 0;
  const pendingAmount =
    stillToCollect?.pending ?? (stillToCollect?.stillToCollect ?? 0);

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 mb-6 relative">
      {isRefreshing && (
        <div className="absolute top-3 right-4 flex items-center gap-1.5 text-[11px] font-semibold text-[#258cf4] animate-pulse">
          <span className="w-2 h-2 rounded-full bg-[#258cf4]" />
          Updating live data...
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 divide-y sm:divide-y-0 lg:divide-x divide-slate-100">
        
        {/* 1. Active Students */}
        <Link
          href="/admin/players"
          className="group block pt-2 sm:pt-0 lg:pr-6 transition-all"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-[#258cf4] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Users className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <span className="text-lg font-bold text-slate-800 tracking-tight">
                Active Students
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-4xl font-bold text-slate-950 tracking-tight">
              {totalAthletes}
            </span>
            <span className="text-lg font-semibold text-slate-500">
              athletes
            </span>
          </div>

          <div className="inline-flex items-center rounded-full bg-slate-50 border border-slate-200/70 px-3 py-1 text-[11px] font-medium text-slate-600 group-hover:border-blue-200 transition-colors">
            Football {footballCount} · Kho Kho {khokhoCount} · Swimming {swimmingCount}
          </div>
        </Link>

        {/* 2. Attendance */}
        <Link
          href="/admin/sessions"
          className="group block pt-4 sm:pt-0 sm:pl-4 lg:pl-6 lg:pr-6 transition-all"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Activity className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <span className="text-lg font-bold text-slate-800 tracking-tight">
                Attendance
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 mb-2">
            {hasAttendanceRecords ? (
              <span className="text-4xl font-black text-slate-950 tracking-tight">
                {attRate}%
              </span>
            ) : (
              <>
                <span className="text-3xl font-black text-slate-950 tracking-tight">
                  —
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                  No records
                </span>
              </>
            )}
          </div>

          <div className="text-xs font-medium text-slate-500">
            {presentRecords} / {totalRecords} present
          </div>
        </Link>

        {/* 3. Sessions */}
        <Link
          href="/admin/sessions"
          className="group block pt-4 sm:pt-4 lg:pt-0 lg:pl-6 lg:pr-6 transition-all"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12  rounded-full bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Calendar className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <span className="text-lg font-bold text-slate-800 tracking-tight">
                Sessions
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-1.5 mb-1.5">
            <span className="text-3xl font-black text-slate-950 tracking-tight">
              {totalSessions}
            </span>
            <span className="text-lg font-bold text-slate-400">
              / {targetSessions}
            </span>
          </div>

          <div className="text-xs font-medium text-slate-500 mb-2">
            Target: 12 per sport × 3 sports
          </div>

          {/* Clean progress bar */}
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-purple-500 rounded-full transition-all duration-500"
              style={{ width: `${sessionProgress}%` }}
            />
          </div>
        </Link>

        {/* 4. Fees */}
        <Link
          href="/admin/fees"
          className="group block pt-4 sm:pt-4 lg:pt-0 lg:pl-6 transition-all"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12  rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Coins className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <span className="text-lg font-bold text-slate-800 tracking-tight">
                Fees
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-2 mb-2 flex-wrap">
            <span className="text-2xl font-black text-slate-950 tracking-tight">
              ₹{collectedAmount.toLocaleString("en-IN")}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              collected
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-2xl font-black text-slate-950 tracking-tight">
              ₹{pendingAmount.toLocaleString("en-IN")}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              pending
            </span>
          </div>

          <div className="text-xs font-medium text-[#258cf4] group-hover:underline flex items-center gap-1">
            <span>View Fee Details</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </div>
        </Link>

      </div>
    </div>
  );
}

export default OverviewStrip;
