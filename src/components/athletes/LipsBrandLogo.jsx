"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function LipsBrandLogo({ className = "", isDark = true, href = "/academy" }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-3 group", className)}>
      {/* Official LIPS Sports Academy Emblem */}
      <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform overflow-hidden">
        <img
          src="/lips-sports-academy-logo.png"
          alt="LIPS Sports Academy Logo"
          className="w-full h-full object-contain"
        />
      </div>

      {/* Brand Wordmark & Subtitle */}
      <div className="flex items-center gap-3">
        {/* <span
          className={cn(
            "text-2xl font-black tracking-tight leading-none",
            isDark ? "text-white" : "text-slate-950"
          )}
        >
          LIPS
        </span> */}

        <div className={cn("border-l pl-3 py-0.5", isDark ? "border-slate-700" : "border-slate-300")}>
          <div
            className={cn(
              "text-[10px] sm:text-[11px] font-black uppercase tracking-wider leading-none",
              isDark ? "text-white" : "text-slate-900"
            )}
          >
            Little India Public School
          </div>
          <div
            className={cn(
              "text-[9px] font-bold tracking-widest uppercase mt-0.5",
              isDark ? "text-emerald-400" : "text-emerald-700"
            )}
          >
            —— Sports Academy ——
          </div>
        </div>
      </div>
    </Link>
  );
}
