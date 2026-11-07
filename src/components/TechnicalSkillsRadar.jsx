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
import { Award, Zap, ChevronRight, BarChart2 } from "lucide-react";

export default function TechnicalSkillsRadar({ radarData, technicalRadarData, rawTechStats, insights }) {
  const [activeTab, setActiveTab] = useState("radar"); // 'radar' | 'breakdown'
  const data = radarData || technicalRadarData || [];
  const hasValues = data.some((item) => (item.value || 0) > 0);

  if (!data || data.length === 0 || !hasValues) {
    return (
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col items-center justify-center min-h-[300px] text-center">
        <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center mb-3">
          <Zap className="w-6 h-6" />
        </div>
        <h4 className="text-sm font-bold text-slate-800 mb-1">No Technical Skills Evaluated Yet</h4>
        <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
          Technical metrics (ball drive & control, passing accuracy, reception, shooting, and tackle success) are recorded during coach-led training sessions.
        </p>
      </div>
    );
  }

  // Calculate highest and lowest skills for quick callout badges
  const sorted = [...data].sort((a, b) => b.value - a.value);
  const topSkill = sorted[0];
  const lowestSkill = sorted[sorted.length - 1];

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-500" />
            10-Skill Technical Radar
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Overall technical proficiency benchmark</p>
        </div>

        {/* View Toggle Buttons */}
        <div className="flex bg-slate-100 p-1 rounded-lg self-start sm:self-auto">
          <button
            onClick={() => setActiveTab("radar")}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
              activeTab === "radar"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Radar View
          </button>
          <button
            onClick={() => setActiveTab("breakdown")}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
              activeTab === "breakdown"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Detailed Metrics
          </button>
        </div>
      </div>

      {/* Highlights */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-emerald-50/70 border border-emerald-100 p-2.5 rounded-xl flex items-center gap-2.5">
          <div className="p-2 bg-emerald-500 text-white rounded-lg">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider font-semibold text-emerald-700">Top Attribute</p>
            <p className="text-xs font-bold text-emerald-900 truncate">{topSkill?.skill} ({topSkill?.value}%)</p>
          </div>
        </div>

        <div className="bg-amber-50/70 border border-amber-100 p-2.5 rounded-xl flex items-center gap-2.5">
          <div className="p-2 bg-amber-500 text-white rounded-lg">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider font-semibold text-amber-700">Growth Focus</p>
            <p className="text-xs font-bold text-amber-900 truncate">{lowestSkill?.skill} ({lowestSkill?.value}%)</p>
          </div>
        </div>
      </div>

      {/* Main Container */}
      {activeTab === "radar" ? (
        <div className="h-[320px] w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="75%" data={data}>
              <PolarGrid stroke="#e2e8f0" strokeDasharray="3 3" />
              <PolarAngleAxis
                dataKey="skill"
                tick={{ fill: "#475569", fontSize: 11, fontWeight: 600 }}
              />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9, fill: "#94a3b8" }} />
              <Radar
                name="Technical Score"
                dataKey="value"
                stroke="#059669"
                fill="#10b981"
                fillOpacity={0.45}
                dot={{ r: 3, fill: "#059669" }}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0].payload;
                    return (
                      <div className="bg-slate-900 text-white p-2.5 rounded-lg shadow-lg text-xs space-y-1">
                        <p className="font-bold border-b border-slate-700 pb-1">{item.skill}</p>
                        <p className="text-emerald-400 font-semibold">Proficiency: {item.value}%</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        /* Detailed Grid Breakdown */
        <div className="space-y-3 pt-2 max-h-[320px] overflow-y-auto pr-1">
          {data.map((item, i) => (
            <div key={i} className="flex items-center justify-between gap-3 p-2 bg-slate-50 rounded-lg">
              <span className="text-xs font-semibold text-slate-700 w-32 truncate">{item.skill}</span>
              <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    item.value >= 80
                      ? "bg-emerald-500"
                      : item.value >= 60
                      ? "bg-amber-500"
                      : "bg-red-400"
                  }`}
                  style={{ width: `${item.value}%` }}
                />
              </div>
              <span className="text-xs font-bold text-slate-800 w-10 text-right">{item.value}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
