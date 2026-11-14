import React from "react";
import { Loader2 } from "lucide-react";

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* Live sync indicator pill */}
      <div className="flex items-center justify-between px-1">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/90 backdrop-blur-md rounded-full border border-blue-100 text-xs font-semibold text-[#258cf4] shadow-2xs">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#258cf4]" />
          <span>Synchronizing live athletic metrics...</span>
        </div>
      </div>

      {/* Overview Strip 4 Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:flex lg:flex-row gap-5 items-stretch">
        
        {/* Card 1: Active Students */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs shrink-0 lg:w-[220px] xl:w-[240px] flex flex-col justify-between animate-shimmer relative overflow-hidden">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50/80 border border-blue-100 flex items-center justify-center">
                <div className="w-5 h-5 bg-blue-200/70 rounded-md" />
              </div>
              <div className="h-4 w-28 bg-slate-200/80 rounded-md" />
            </div>
            <div className="flex items-baseline gap-2 pt-1">
              <div className="h-8 w-20 bg-slate-200 rounded-lg" />
              <div className="h-4 w-12 bg-slate-100 rounded" />
            </div>
          </div>
          <div className="mt-4 pt-2">
            <div className="h-6 w-44 bg-slate-50 border border-slate-200/60 rounded-full" />
          </div>
        </div>

        {/* Card 2: Attendance */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs shrink-0 lg:w-[180px] xl:w-[200px] flex flex-col justify-between animate-shimmer relative overflow-hidden">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50/80 border border-emerald-100 flex items-center justify-center">
                <div className="w-5 h-5 bg-emerald-200/70 rounded-md" />
              </div>
              <div className="h-4 w-24 bg-slate-200/80 rounded-md" />
            </div>
            <div className="flex items-baseline gap-2 pt-1">
              <div className="h-8 w-20 bg-slate-200 rounded-lg" />
            </div>
          </div>
          <div className="mt-4 pt-2">
            <div className="h-4 w-28 bg-slate-100 rounded" />
          </div>
        </div>

        {/* Card 3: Training Sessions by Sport */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs flex-1 min-w-0 md:col-span-2 lg:col-span-auto flex flex-col justify-between animate-shimmer relative overflow-hidden">
          {/* Header row */}
          <div className="flex items-center justify-between gap-3 mb-3.5 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-50/80 border border-purple-100 flex items-center justify-center">
                <div className="w-4 h-4 bg-purple-200/70 rounded-md" />
              </div>
              <div className="h-4 w-44 bg-slate-200/80 rounded-md" />
            </div>
            <div className="h-5 w-40 bg-purple-50/80 border border-purple-100 rounded-full" />
          </div>

          {/* 3 Sport Slots */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            {/* Football Slot */}
            <div className="bg-[#eef8f2]/90 border border-[#d2edd9] rounded-2xl p-3 flex flex-col justify-between space-y-2 shadow-2xs">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-emerald-300/60" />
                <div className="h-3.5 w-16 bg-emerald-300/40 rounded" />
              </div>
              <div className="h-6 w-14 bg-emerald-200/60 rounded" />
              <div className="h-1.5 w-full bg-emerald-200/60 rounded-full" />
            </div>

            {/* Kho Kho Slot */}
            <div className="bg-[#fef8ed]/90 border border-[#fde7bf] rounded-2xl p-3 flex flex-col justify-between space-y-2 shadow-2xs">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-amber-300/60" />
                <div className="h-3.5 w-16 bg-amber-300/40 rounded" />
              </div>
              <div className="h-6 w-14 bg-amber-200/60 rounded" />
              <div className="h-1.5 w-full bg-amber-200/60 rounded-full" />
            </div>

            {/* Swimming Slot */}
            <div className="bg-[#eef5fe]/90 border border-[#d3e5fe] rounded-2xl p-3 flex flex-col justify-between space-y-2 shadow-2xs">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-blue-300/60" />
                <div className="h-3.5 w-16 bg-blue-300/40 rounded" />
              </div>
              <div className="h-6 w-14 bg-blue-200/60 rounded" />
              <div className="h-1.5 w-full bg-blue-200/60 rounded-full" />
            </div>
          </div>
        </div>

        {/* Card 4: Fees */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs shrink-0 lg:w-[240px] xl:w-[270px] flex flex-col justify-between animate-shimmer relative overflow-hidden">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50/80 border border-amber-100 flex items-center justify-center">
                <div className="w-5 h-5 bg-amber-200/70 rounded-md" />
              </div>
              <div className="h-4 w-20 bg-slate-200/80 rounded-md" />
            </div>
            <div className="h-8 w-44 bg-slate-200 rounded-lg" />
          </div>
          <div className="mt-4 pt-2">
            <div className="h-4 w-28 bg-blue-50/80 rounded" />
          </div>
        </div>

      </div>

      {/* 2-Column Lower Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Fees Section (2/3 width) */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs space-y-6 animate-shimmer relative overflow-hidden">
          <div className="flex justify-between items-center pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-slate-100 rounded-2xl" />
              <div className="space-y-1.5">
                <div className="h-5 w-48 bg-slate-200/80 rounded-md" />
                <div className="h-3.5 w-32 bg-slate-100 rounded" />
              </div>
            </div>
            <div className="h-4 w-28 bg-slate-100 rounded-full" />
          </div>

          <div className="space-y-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-2 p-3 bg-slate-50/50 rounded-2xl border border-slate-100">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 bg-slate-200/70 rounded-xl" />
                    <div className="h-4 w-32 bg-slate-200/80 rounded-md" />
                  </div>
                  <div className="h-4 w-36 bg-slate-100 rounded-md" />
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden" />
              </div>
            ))}
          </div>
        </div>

        {/* Coaches Section (1/3 width) */}
        <div className="lg:col-span-1 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs space-y-6 animate-shimmer relative overflow-hidden">
          <div className="flex justify-between items-center pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-purple-50 rounded-2xl flex items-center justify-center">
                <div className="w-5 h-5 bg-purple-200/70 rounded-md" />
              </div>
              <div className="h-5 w-32 bg-slate-200/80 rounded-md" />
            </div>
            <div className="h-4 w-20 bg-slate-100 rounded-full" />
          </div>

          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex justify-between items-center p-3 rounded-2xl bg-slate-50/60 border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 bg-slate-200/80 rounded-full" />
                  <div className="space-y-1.5">
                    <div className="h-4 w-28 bg-slate-200/80 rounded-md" />
                    <div className="h-3 w-20 bg-slate-100 rounded" />
                  </div>
                </div>
                <div className="h-6 w-16 bg-slate-100 rounded-full" />
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

export default DashboardSkeleton;
