import React from "react";
import Link from "next/link";
import {
  Users,
  Activity,
  Calendar,
  Coins,
  ArrowUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function OverviewStrip({ overview, sessionsPerSport, isRefreshing, isAllTime = false, feeMonthLabel = "" }) {
  if (!overview) return null;

  const { overallAttendance, activeStudents, sessionsHeld, stillToCollect } = overview;

  // 1. Active Students
  const totalAthletes = activeStudents?.total ?? 0;
  const footballStudents = activeStudents?.football ?? 0;
  const khokhoStudents = activeStudents?.khokho ?? 0;
  const swimmingStudents = activeStudents?.swimming ?? 0;

  // 2. Attendance
  const attRate = overallAttendance?.rate ?? 0;
  const hasAttendanceRecords = (overallAttendance?.totalRecords ?? 0) > 0;
  const presentRecords = overallAttendance?.presentRecords ?? 0;
  const totalRecords = overallAttendance?.totalRecords ?? 0;

  // 3. Training Sessions by Sport
  const targetPerSport = 12;

  const footballHeld =
    sessionsPerSport?.football?.held ??
    overview?.sessionsHeld?.bySport?.football ??
    0;
  const khokhoHeld =
    sessionsPerSport?.khokho?.held ??
    overview?.sessionsHeld?.bySport?.khokho ??
    0;
  const swimmingHeld =
    sessionsPerSport?.swimming?.held ??
    overview?.sessionsHeld?.bySport?.swimming ??
    0;

  const footballTarget = sessionsPerSport?.football?.target ?? targetPerSport;
  const khokhoTarget = sessionsPerSport?.khokho?.target ?? targetPerSport;
  const swimmingTarget = sessionsPerSport?.swimming?.target ?? targetPerSport;

  const footballProgress = Math.min(100, Math.round((footballHeld / footballTarget) * 100));
  const khokhoProgress = Math.min(100, Math.round((khokhoHeld / khokhoTarget) * 100));
  const swimmingProgress = Math.min(100, Math.round((swimmingHeld / swimmingTarget) * 100));

  // 4. Fees
  const collectedAmount = stillToCollect?.collected ?? 0;
  const pendingAmount = stillToCollect?.pending ?? (stillToCollect?.stillToCollect ?? 0);

  return (
    <div className="relative mb-6">
      {isRefreshing && (
        <div className="absolute -top-6 right-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#258cf4] animate-pulse">
          <span className="w-2 h-2 rounded-full bg-[#258cf4]" />
          Updating live data...
        </div>
      )}

      {/* 4 Overview Sections matching reference design */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:flex lg:flex-row gap-5 items-stretch">
        
        {/* 1. Active Students */}
        <Link
          href="/admin/players"
          className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between hover:shadow-md transition-all group shrink-0 lg:w-[220px] xl:w-[240px]"
        >
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#258cf4] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Users className="w-5 h-5 stroke-[2.2]" />
              </div>
              <span className="text-sm sm:text-base font-bold text-slate-800 tracking-tight">
                Active Students
              </span>
            </div>

            <div className="flex items-baseline gap-1.5 mb-3">
              <span className="text-3xl font-black text-slate-950 tracking-tight leading-none">
                {totalAthletes}
              </span>
              <span className="text-sm font-semibold text-slate-500">
                athletes
              </span>
            </div>
          </div>

          <div className="inline-flex items-center rounded-full bg-slate-50 border border-slate-200/70 px-3 py-1 text-[11px] font-medium text-slate-600 group-hover:border-blue-200 transition-colors w-fit">
            Football {footballStudents} · Kho Kho {khokhoStudents} · Swimming {swimmingStudents}
          </div>
        </Link>

        {/* 2. Attendance */}
        <Link
          href="/admin/sessions"
          className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between hover:shadow-md transition-all group shrink-0 lg:w-[180px] xl:w-[200px]"
        >
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Activity className="w-5 h-5 stroke-[2.2]" />
              </div>
              <span className="text-sm sm:text-base font-bold text-slate-800 tracking-tight">
                Attendance
              </span>
            </div>

            <div className="flex items-center gap-2 mb-3">
              {hasAttendanceRecords ? (
                <span className="text-3xl font-black text-slate-950 tracking-tight leading-none">
                  {attRate}%
                </span>
              ) : (
                <>
                  <span className="text-3xl font-black text-slate-950 tracking-tight leading-none">
                    —
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    No records
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="text-xs font-medium text-slate-500">
            {presentRecords} / {totalRecords} present {isAllTime ? "(All Time)" : ""}
          </div>
        </Link>

        {/* 3. Training Sessions by Sport */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between flex-1 min-w-0 md:col-span-2 lg:col-span-auto">
          {/* Header row */}
          <div className="flex items-center justify-between gap-3 mb-3.5 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4 stroke-[2.2]" />
              </div>
              <span className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                Training Sessions by Sport
              </span>
            </div>

            <span className="rounded-full bg-purple-50 text-purple-700 border border-purple-200/60 px-2.5 py-0.5 text-[11px] font-semibold">
              {isAllTime ? "All-Time Sessions Conducted" : "Target: 12 sessions per sport"}
            </span>
          </div>

          {/* 3 Sport Progress Cards side by side */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            
            {/* Football */}
            <Link
              href="/admin/sessions"
              className="bg-[#eef8f2] border border-[#d2edd9] hover:border-[#b8e2c2] rounded-2xl p-3 flex flex-col justify-between transition-all group/sport shadow-2xs"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-base leading-none">⚽</span>
                <span className="text-xs sm:text-sm font-bold text-slate-800 group-hover/sport:text-emerald-700 transition-colors">
                  Football
                </span>
              </div>

              <div className="flex items-baseline gap-1 my-1">
                <span className="text-2xl font-black text-slate-950 tracking-tight leading-none">
                  {footballHeld}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {isAllTime ? "sessions held" : `/ ${footballTarget}`}
                </span>
              </div>

              {!isAllTime && (
                <div className="h-1.5 w-full bg-emerald-200/60 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: `${footballProgress}%` }}
                  />
                </div>
              )}
            </Link>

            {/* Kho Kho */}
            <Link
              href="/admin/sessions"
              className="bg-[#fef8ed] border border-[#fde7bf] hover:border-[#fadba3] rounded-2xl p-3 flex flex-col justify-between transition-all group/sport shadow-2xs"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-base leading-none">🏃</span>
                <span className="text-xs sm:text-sm font-bold text-slate-800 group-hover/sport:text-amber-700 transition-colors">
                  Kho Kho
                </span>
              </div>

              <div className="flex items-baseline gap-1 my-1">
                <span className="text-2xl font-black text-slate-950 tracking-tight leading-none">
                  {khokhoHeld}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {isAllTime ? "sessions held" : `/ ${khokhoTarget}`}
                </span>
              </div>

              {!isAllTime && (
                <div className="h-1.5 w-full bg-amber-200/60 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all duration-500"
                    style={{ width: `${khokhoProgress}%` }}
                  />
                </div>
              )}
            </Link>

            {/* Swimming */}
            <Link
              href="/admin/sessions"
              className="bg-[#eef5fe] border border-[#d3e5fe] hover:border-[#b8d7fe] rounded-2xl p-3 flex flex-col justify-between transition-all group/sport shadow-2xs"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-base leading-none">🏊</span>
                <span className="text-xs sm:text-sm font-bold text-slate-800 group-hover/sport:text-[#258cf4] transition-colors">
                  Swimming
                </span>
              </div>

              <div className="flex items-baseline gap-1 my-1">
                <span className="text-2xl font-black text-slate-950 tracking-tight leading-none">
                  {swimmingHeld}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {isAllTime ? "sessions held" : `/ ${swimmingTarget}`}
                </span>
              </div>

              {!isAllTime && (
                <div className="h-1.5 w-full bg-blue-200/60 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full bg-[#258cf4] rounded-full transition-all duration-500"
                    style={{ width: `${swimmingProgress}%` }}
                  />
                </div>
              )}
            </Link>

          </div>
        </div>

        {/* 4. Fees */}
        <Link
          href="/admin/fees"
          className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between hover:shadow-md transition-all group shrink-0 lg:w-[240px] xl:w-[270px]"
        >
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Coins className="w-5 h-5 stroke-[2.2]" />
              </div>
              <span className="text-sm sm:text-base font-bold text-slate-800 tracking-tight">
                Fees
              </span>
            </div>

            <div className="flex items-baseline gap-1.5 mb-3 flex-wrap">
              <span className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight">
                ₹{collectedAmount.toLocaleString("en-IN")}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                collected
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight">
                ₹{pendingAmount.toLocaleString("en-IN")}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                pending
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-1 flex-wrap">
            <div className="text-xs font-semibold text-[#258cf4] group-hover:underline flex items-center gap-1">
              <span>View Fee Details</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
            {isAllTime && (
              <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200/80 rounded-full px-2 py-0.5">
                Current cycle ({feeMonthLabel || "This Month"})
              </span>
            )}
          </div>
        </Link>

      </div>
    </div>
  );
}

export default OverviewStrip;
