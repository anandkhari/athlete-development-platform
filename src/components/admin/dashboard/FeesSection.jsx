"use client";

import React from "react";
import Link from "next/link";
import {
  Layers,
  ArrowRight,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

function SoccerBallIcon({ className = "w-5 h-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <polygon
        points="12 8 8.5 10.5 9.8 14.5 14.2 14.5 15.5 10.5 12 8"
        fill="currentColor"
        fillOpacity="0.25"
      />
      <path d="M12 2v6" />
      <path d="M2.5 8.5l6 2" />
      <path d="M5 19.5l4.8-5" />
      <path d="M19 19.5l-4.8-5" />
      <path d="M21.5 8.5l-6 2" />
    </svg>
  );
}

function RunnerIcon({ className = "w-5 h-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="14" cy="4" r="2" />
      <path d="m14 8-4 4 3 3-2 6" />
      <path d="M9 13l-4-1" />
      <path d="M15 10l3 3-1 4" />
    </svg>
  );
}

function SwimmerIcon({ className = "w-5 h-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M2 18c2 1 4 1 6 0s4-1 6 0 4 1 6 0" />
      <path d="M2 21c2 1 4 1 6 0s4-1 6 0 4 1 6 0" />
      <circle cx="16" cy="6" r="2" />
      <path d="M6 13l4-2 3 3 5-3" />
    </svg>
  );
}

const SPORT_META = {
  football: {
    label: "Football Academy",
    icon: SoccerBallIcon,
    iconBg: "bg-blue-50 text-[#258cf4]",
    barBg: "bg-[#258cf4]",
    defaultRate: 2500,
  },
  khokho: {
    label: "Kho Kho Training",
    icon: RunnerIcon,
    iconBg: "bg-amber-50 text-amber-600",
    barBg: "bg-amber-500",
    defaultRate: 2000,
  },
  swimming: {
    label: "Swimming Conditioning",
    icon: SwimmerIcon,
    iconBg: "bg-cyan-50 text-cyan-600",
    barBg: "bg-cyan-500",
    defaultRate: 3000,
  },
};

export function FeesSection({ data, isAllTime = false, feeMonthLabel = "" }) {
  const fees = data || {
    toCollect: 0,
    collected: 0,
    stillToCollect: 0,
    bySport: [],
  };

  const defaultSports = [
    {
      sport: "football",
      label: "Football Academy",
      standardFee: 2500,
      toCollect: 47500,
      collected: 0,
      stillToCollect: 47500,
      payingStudents: 19,
      realizedPercentage: 0,
    },
    {
      sport: "khokho",
      label: "Kho Kho Training",
      standardFee: 2000,
      toCollect: 12000,
      collected: 0,
      stillToCollect: 12000,
      payingStudents: 6,
      realizedPercentage: 0,
    },
    {
      sport: "swimming",
      label: "Swimming Conditioning",
      standardFee: 3000,
      toCollect: 6000,
      collected: 0,
      stillToCollect: 6000,
      payingStudents: 2,
      realizedPercentage: 0,
    },
  ];

  const sportsList =
    fees.bySport && fees.bySport.length > 0
      ? fees.bySport
      : defaultSports;

  return (
    <div className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
      <div>
        {/* Section Header */}
        <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#258cf4]">
              <Layers className="h-5 w-5 stroke-[2.2]" />
            </div>

            <div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                Fees Collection by Sport
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                {isAllTime
                  ? `Standard batch collections · Current billing cycle (${feeMonthLabel || "This Month"})`
                  : "Standard batch monthly collections & projections"}
              </p>
            </div>
          </div>

          <Link
            href="/admin/fees"
            className="flex items-center gap-1 text-sm font-semibold text-[#1b74e4] transition-colors hover:text-[#155fc0] hover:underline"
          >
            <span>View Fee Details</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Sport Breakdown */}
        <div className="space-y-6">
          {sportsList.map((item) => {
            const sportKey = item.sport?.toLowerCase() || "football";
            const meta = SPORT_META[sportKey] || SPORT_META.football;
            const IconComponent = meta.icon;

            const collectedVal = item.collected ?? 0;
            const demandedVal = item.toCollect ?? (item.projectedRevenue ?? 0);
            const standardRate = item.standardFee ?? meta.defaultRate;

            const pendingVal =
              item.stillToCollect ??
              (demandedVal - collectedVal > 0
                ? demandedVal - collectedVal
                : 0);

            const pct =
              item.realizedPercentage ??
              (demandedVal > 0
                ? Math.round((collectedVal / demandedVal) * 100)
                : 0);

            const payingCount = item.payingStudents ?? 0;

            return (
              <div key={item.sport || meta.label} className="group">
                {/* Sport Name + Financial Statistics */}
                <div className="mb-2.5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  {/* Sport Information */}
                  <div className="flex min-w-[190px] items-center gap-3">
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform group-hover:scale-105",
                        meta.iconBg
                      )}
                    >
                      <IconComponent className="h-5 w-5" />
                    </div>

                    <div>
                      <h3 className="text-[15px] font-semibold leading-tight text-slate-900">
                        {meta.label}
                      </h3>

                      <p className="mt-0.5 text-xs font-normal text-slate-500">
                        {payingCount} standard athletes · ₹{standardRate.toLocaleString("en-IN")}/mo
                      </p>
                    </div>
                  </div>

                  {/* Financial Statistics */}
                  <div className="flex flex-1 items-center justify-between gap-3 sm:justify-end sm:gap-7">
                    {/* Collected */}
                    <div className="text-left sm:text-right">
                      <p className="font-mono text-base font-bold tabular-nums text-emerald-600 sm:text-lg">
                        ₹{collectedVal.toLocaleString("en-IN")}
                      </p>

                      <span className="block text-[11px] font-medium text-slate-500">
                        Collected
                      </span>
                    </div>

                    {/* Projected / Demanded */}
                    <div className="text-left sm:text-right">
                      <p className="font-mono text-base font-bold tabular-nums text-slate-900 sm:text-lg">
                        ₹{demandedVal.toLocaleString("en-IN")}
                      </p>

                      <span className="block text-[11px] font-medium text-slate-500">
                        {item.toCollect > 0 ? "Demanded" : "Projected"}
                      </span>
                    </div>

                    {/* Pending */}
                    <div className="text-left sm:text-right">
                      <p className="font-mono text-base font-bold tabular-nums text-amber-600 sm:text-lg">
                        ₹{pendingVal.toLocaleString("en-IN")}
                      </p>

                      <span className="block text-[11px] font-medium text-slate-500">
                        Pending
                      </span>
                    </div>

                    {/* Collection Percentage */}
                    <div className="min-w-[46px] text-center">
                      <span className="inline-block rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-700 shadow-2xs">
                        {pct}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Collection Progress Bar */}
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      meta.barBg
                    )}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Overview Info Pill */}
      <div className="mt-8 flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-xs leading-relaxed text-slate-700 shadow-2xs">
        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[#1b74e4]">
          <Info className="h-3.5 w-3.5" />
        </div>

        <p className="text-xs font-normal text-slate-600">
          <span className="font-semibold text-slate-900">Standard programme fees:</span> Configure monthly fees, generate charges, and record payments in{" "}
          <Link href="/admin/fees" className="font-semibold text-[#1b74e4] hover:underline">
            Fee Details
          </Link>. 100% funded scholarship athletes are excluded from fee demands.
        </p>
      </div>
    </div>
  );
}

export default FeesSection;
