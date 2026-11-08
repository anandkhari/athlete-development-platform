import React from "react";

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Overview Strip 4 Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:flex lg:flex-row gap-5 items-stretch">
        {/* Card 1: Active Students */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs shrink-0 lg:w-[220px] xl:w-[240px] space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-slate-100 rounded-xl" />
            <div className="h-4 w-24 bg-slate-200 rounded" />
          </div>
          <div className="h-8 w-20 bg-slate-200 rounded" />
          <div className="h-6 w-36 bg-slate-100 rounded-full" />
        </div>

        {/* Card 2: Attendance */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs shrink-0 lg:w-[180px] xl:w-[200px] space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-slate-100 rounded-xl" />
            <div className="h-4 w-20 bg-slate-200 rounded" />
          </div>
          <div className="h-8 w-16 bg-slate-200 rounded" />
          <div className="h-4 w-24 bg-slate-100 rounded" />
        </div>

        {/* Card 3: Training Sessions by Sport */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs flex-1 min-w-0 md:col-span-2 lg:col-span-auto space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 bg-slate-100 rounded-xl" />
              <div className="h-4 w-40 bg-slate-200 rounded" />
            </div>
            <div className="h-5 w-32 bg-slate-100 rounded-full" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-slate-50 border border-slate-100 rounded-2xl p-3 space-y-2">
                <div className="h-4 w-20 bg-slate-200 rounded" />
                <div className="h-6 w-14 bg-slate-200 rounded" />
                <div className="h-1.5 w-full bg-slate-200 rounded-full" />
              </div>
            ))}
          </div>
        </div>

        {/* Card 4: Fees */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs shrink-0 lg:w-[240px] xl:w-[270px] space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-slate-100 rounded-xl" />
            <div className="h-4 w-16 bg-slate-200 rounded" />
          </div>
          <div className="h-8 w-32 bg-slate-200 rounded" />
          <div className="h-4 w-28 bg-slate-100 rounded" />
        </div>
      </div>

      {/* 2-Column Lower Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Fees Section (2/3 width) */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs space-y-6">
          <div className="flex justify-between items-center pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-slate-100 rounded-full" />
              <div className="h-5 w-48 bg-slate-200 rounded" />
            </div>
            <div className="h-4 w-28 bg-slate-100 rounded" />
          </div>
          <div className="space-y-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 bg-slate-100 rounded-full" />
                    <div className="h-4 w-32 bg-slate-200 rounded" />
                  </div>
                  <div className="h-4 w-40 bg-slate-100 rounded" />
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full" />
              </div>
            ))}
          </div>
          <div className="h-12 bg-amber-50/50 rounded-2xl" />
        </div>

        {/* Coaches Section (1/3 width) */}
        <div className="lg:col-span-1 bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-xs space-y-6">
          <div className="flex justify-between items-center pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-slate-100 rounded-full" />
              <div className="h-5 w-24 bg-slate-200 rounded" />
            </div>
            <div className="h-4 w-24 bg-slate-100 rounded" />
          </div>
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="flex justify-between items-center p-3">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 bg-slate-100 rounded-full" />
                  <div className="space-y-1">
                    <div className="h-4 w-28 bg-slate-200 rounded" />
                    <div className="h-3 w-32 bg-slate-100 rounded" />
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
