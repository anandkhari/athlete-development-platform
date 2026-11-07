"use client";

import React from "react";

/**
 * SkillCard Component matching design system:
 * - Background: #ffffff, Border: 1px #e5e7eb, Radius: 16px (rounded-2xl), Padding: 24px (p-6)
 * - Hover: scale & shadow increase
 * - Badges:
 *   - Strong: #dcfce7 bg, #166534 text, Green icon
 *   - Developing: #f3f4f6 bg, #374151 text, Gray icon
 *   - Needs Practice: #fef08a bg, #854d0e text, Yellow icon
 */
export default function SkillCard({ name, score, icon: Icon }) {
  // Determine color system according to Section 4.2 & specification
  let badgeStyle = "bg-[#fef08a] text-[#854d0e] border-[#fde047]";
  let iconColor = "text-[#854d0e]";
  let progressColor = "bg-[#eab308]";
  let statusText = "Needs Practice";

  if (score >= 80) {
    badgeStyle = "bg-[#dcfce7] text-[#166534] border-[#bbf7d0]";
    iconColor = "text-[#166534]";
    progressColor = "bg-[#16a34a]";
    statusText = "Strong";
  } else if (score >= 60) {
    badgeStyle = "bg-[#f3f4f6] text-[#374151] border-[#e5e7eb]";
    iconColor = "text-[#4b5563]";
    progressColor = "bg-[#6b7280]";
    statusText = "Developing";
  }

  return (
    <div className="bg-white border border-[#e5e7eb] rounded-2xl p-6 shadow-[0_4px_6px_rgba(0,0,0,0.05)] hover:shadow-lg hover:scale-[1.02] transition-all duration-300 flex flex-col justify-between space-y-4">
      {/* Icon + Skill Name + Status Badge */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {Icon && (
            <div className={`p-2.5 rounded-xl bg-slate-50 border border-slate-100 ${iconColor} shrink-0`}>
              <Icon className="w-5 h-5" />
            </div>
          )}
          <div>
            <h4 className="font-bold text-slate-800 text-sm tracking-tight">{name}</h4>
            <p className="text-xs text-slate-400 font-medium mt-0.5">Proficiency Metric</p>
          </div>
        </div>

        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border tracking-wide ${badgeStyle}`}>
          {statusText}
        </span>
      </div>

      {/* Score Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between items-center text-xs font-semibold">
          <span className="text-slate-500">Score</span>
          <span className="text-slate-900 font-bold">{score}%</span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ease-out ${progressColor}`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>
    </div>
  );
}
