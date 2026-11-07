import React from "react";
import Link from "next/link";
import { Users, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function StudentsSection({ data, programme }) {
  const sports = data?.sports || [];
  const total = data?.total || 0;

  const getSportColor = (sport) => {
    switch (sport) {
      case "football":
        return {
          bar: "bg-emerald-500",
          bg: "bg-emerald-50",
          text: "text-emerald-700",
          border: "border-emerald-200",
        };
      case "khokho":
        return {
          bar: "bg-amber-500",
          bg: "bg-amber-50",
          text: "text-amber-700",
          border: "border-amber-200",
        };
      case "swimming":
        return {
          bar: "bg-cyan-500",
          bg: "bg-cyan-50",
          text: "text-cyan-700",
          border: "border-cyan-200",
        };
      default:
        return {
          bar: "bg-slate-500",
          bg: "bg-slate-50",
          text: "text-slate-700",
          border: "border-slate-200",
        };
    }
  };

  return (
    <section id="students" className="scroll-mt-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-6 sm:p-7 mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <Users className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Section 1: Students
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Active enrolled students per sport ({total} total active athletes in {programme === "all" ? "All Programmes" : `${programme.charAt(0).toUpperCase() + programme.slice(1)} Batch`})
          </p>
        </div>

        <Link
          href="/admin/players"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-700 px-3 py-1.5 rounded-xl bg-emerald-50/60 hover:bg-emerald-50 transition-colors self-start sm:self-auto"
        >
          <span>Open Students Directory</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {total === 0 ? (
        <div className="py-8 text-center bg-slate-50 rounded-2xl border border-slate-100">
          <p className="text-xs font-medium text-slate-500">No active students found for this programme filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {sports.map((item) => {
            const colors = getSportColor(item.sport);
            return (
              <div
                key={item.sport}
                className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/60 flex flex-col justify-between hover:bg-slate-50 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xl" role="img" aria-label={item.label}>
                        {item.icon}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">{item.label}</h3>
                    </div>
                    <span
                      className={cn(
                        "text-xs font-bold px-2 py-0.5 rounded-md border",
                        colors.bg,
                        colors.text,
                        colors.border
                      )}
                    >
                      {item.percentage}%
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1.5 mb-3">
                    <span className="text-2xl font-black text-slate-900">{item.count}</span>
                    <span className="text-xs font-semibold text-slate-500">active athletes</span>
                  </div>
                </div>

                <div>
                  <div className="w-full h-2.5 rounded-full bg-slate-200/80 overflow-hidden">
                    <div
                      className={cn("h-full rounded-full transition-all duration-500", colors.bar)}
                      style={{ width: `${Math.max(item.percentage, item.count > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                  <div className="flex justify-between items-center text-[11px] text-slate-400 mt-2 font-medium">
                    <span>{item.count} of {total}</span>
                    <span>{item.percentage}% of cohort</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default StudentsSection;
