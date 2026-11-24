"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function LipsBrandLogo({ className = "", isDark = true, href = "/academy" }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-3.5 group", className)}>
      {/* 4-Shape Geometric Brand Icon */}
      <div className="grid grid-cols-2 gap-1 w-9 h-9 shrink-0 group-hover:scale-105 transition-transform">
        {/* Top-Left: Yellow Circle */}
        <div className="w-4 h-4 rounded-full bg-[#f59e0b]" />
        {/* Top-Right: Coral/Orange Triangle */}
        <div
          className="w-4 h-4 bg-[#f43f5e]"
          style={{ clipPath: "polygon(50% 0%, 0% 100%, 100% 100%)" }}
        />
        {/* Bottom-Left: Teal/Cyan Rounded Square */}
        <div className="w-4 h-4 rounded-sm bg-[#05b292]" />
        {/* Bottom-Right: Coral/Pink Arch / Semi-Circle */}
        <div className="w-4 h-4 rounded-t-full bg-[#ef4444]" />
      </div>

      {/* Brand Wordmark & Life Education Subtitle */}
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "text-2xl font-black tracking-tight leading-none",
            isDark ? "text-white" : "text-slate-950"
          )}
        >
          LIPS
        </span>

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
            —— Life Education ——
          </div>
        </div>
      </div>
    </Link>
  );
}

