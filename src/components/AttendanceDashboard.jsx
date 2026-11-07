"use client";

import React from "react";
import { CheckCircle2, XCircle, Flame, Trophy, CalendarCheck, Percent } from "lucide-react";

export default function AttendanceDashboard({ attendanceData }) {
  if (!attendanceData) {
    return (
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm animate-pulse">
        <div className="h-6 bg-slate-200 rounded w-1/3 mb-4"></div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="h-20 bg-slate-100 rounded-lg"></div>
          <div className="h-20 bg-slate-100 rounded-lg"></div>
          <div className="h-20 bg-slate-100 rounded-lg"></div>
          <div className="h-20 bg-slate-100 rounded-lg"></div>
        </div>
      </div>
    );
  }

  const {
    total_sessions = 0,
    present_count = 0,
    absent_count = 0,
    attendance_rate = 0,
    current_streak = 0,
    best_streak = 0,
    history = [],
  } = attendanceData;

  // Get last 10 sessions for quick visual pills
  const recentHistory = [...history].slice(-10);

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <CalendarCheck className="w-5 h-5 text-emerald-600" />
          Attendance & Streak Tracker
        </h3>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          Total Sessions: {total_sessions}
        </span>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Attendance Rate */}
        <div className="p-4 bg-emerald-50/50 rounded-lg border border-emerald-100 flex flex-col justify-between">
          <div className="flex items-center justify-between text-emerald-700 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Attendance Rate</span>
            <Percent className="w-4 h-4" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-900">{attendance_rate}%</div>
          <p className="text-xs text-emerald-600 mt-1">{present_count} Present / {absent_count} Absent</p>
        </div>

        {/* Current Streak */}
        <div className="p-4 bg-orange-50/50 rounded-lg border border-orange-100 flex flex-col justify-between">
          <div className="flex items-center justify-between text-orange-700 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Current Streak</span>
            <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
          </div>
          <div className="text-2xl font-extrabold text-orange-900">{current_streak} Sessions</div>
          <p className="text-xs text-orange-600 mt-1">Active Streak</p>
        </div>

        {/* Best Streak */}
        <div className="p-4 bg-amber-50/50 rounded-lg border border-amber-100 flex flex-col justify-between">
          <div className="flex items-center justify-between text-amber-700 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Best Streak</span>
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-amber-900">{best_streak} Sessions</div>
          <p className="text-xs text-amber-600 mt-1">All-time Personal Record</p>
        </div>

        {/* Total Sessions */}
        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-600 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Attendance Ratio</span>
            <CheckCircle2 className="w-4 h-4 text-slate-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-800">
            {present_count} <span className="text-sm font-normal text-slate-500">/ {total_sessions}</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Attended Sessions</p>
        </div>
      </div>

      {/* Recent History Pill Tracker */}
      <div>
        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
          Recent 10 Sessions History
        </h4>
        {recentHistory.length === 0 ? (
          <p className="text-sm text-slate-400 italic">No attendance records found.</p>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {recentHistory.map((item, index) => (
              <div
                key={index}
                className={`flex flex-col items-center justify-center p-2 rounded-lg border min-w-[60px] ${
                  item.present
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-red-50 border-red-200 text-red-700"
                }`}
              >
                {item.present ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 mb-1" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-500 mb-1" />
                )}
                <span className="text-[10px] font-medium">
                  {item.date ? new Date(item.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : `S${index + 1}`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
