"use client";

import React, { useState } from "react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Zap, Award } from "lucide-react";

/**
 * TechnicalRadarChart Component matching design system:
 * - 10-point polygon (technical skills)
 * - Green fill with opacity (#10b981 / #166534)
 * - White stroke nodes with pulse styling
 * - Radial gradient background container
 */
export default function TechnicalRadarChart({ radarData }) {
  const [activeTab, setActiveTab] = useState("radar");

  if (!radarData || radarData.length === 0) {
    return (
      <div className="bg-white p-6 rounded-2xl border border-[#e5e7eb] shadow-[0_4px_6px_rgba(0,0,0,0.05)] flex flex-col items-center justify-center min-h-[300px]">
        <Zap className="w-8 h-8 text-slate-300 mb-2" />
        <p className="text-slate-500 text-sm font-medium">No skills data logged yet.</p>
      </div>
    );
  }

  const sorted = [...radarData].sort((a, b) => b.value - a.value);
  const topSkill = sorted[0];

  return (
    <div className="bg-gradient-to-br from-white via-slate-50/50 to-emerald-50/20 p-6 rounded-2xl border border-[#e5e7eb] shadow-[0_4px_6px_rgba(0,0,0,0.05)] space-y-4 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-600" />
            10-Skill Technical Radar
          </h3>
          <p className="text-xs text-slate-400">Technical competency map</p>
        </div>

        {topSkill && (
          <span className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Award className="w-3 h-3 text-emerald-600" />
            Top: {topSkill.skill} ({topSkill.value}%)
          </span>
        )}
      </div>

      {/* Recharts SVG Radar Chart */}
      <div className="h-[250px] w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
            <PolarGrid stroke="#cbd5e1" strokeDasharray="3 3" />
            <PolarAngleAxis
              dataKey="skill"
              tick={{ fill: "#334155", fontSize: 10, fontWeight: 700 }}
            />
            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
            <Radar
              name="Technical Score"
              dataKey="value"
              stroke="#15803d"
              strokeWidth={2}
              fill="#22c55e"
              fillOpacity={0.4}
              dot={{ r: 4, fill: "#ffffff", stroke: "#15803d", strokeWidth: 2 }}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload;
                  return (
                    <div className="bg-slate-900 text-white p-2.5 rounded-xl shadow-xl text-xs space-y-1 border border-slate-700">
                      <p className="font-bold border-b border-slate-700 pb-1">{item.skill}</p>
                      <p className="text-emerald-400 font-bold">Proficiency: {item.value}%</p>
                    </div>
                  );
                }
                return null;
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
