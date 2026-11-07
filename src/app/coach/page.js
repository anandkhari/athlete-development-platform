"use client";

import React, { useState, useEffect } from "react";
import { 
  Users, Calendar, Activity, Plus, ChevronRight, Loader2, 
  CheckCircle2, Clock, PlusCircle, ArrowRight, UserCheck 
} from "lucide-react";
import Link from "next/link";
import { createBrowserClient } from "@supabase/ssr";

export default function CoachDashboardHub() {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const [isLoading, setIsLoading] = useState(true);
  const [coachName, setCoachName] = useState("Coach");
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [weeklySessionsCount, setWeeklySessionsCount] = useState(0);
  const [avgAttendanceRate, setAvgAttendanceRate] = useState(0);
  const [lastSessionInfo, setLastSessionInfo] = useState(null);
  const [sessionsList, setSessionsList] = useState([]);

  useEffect(() => {
    const fetchCoachHubData = async () => {
      // 1. Fetch Coach & Total Players
      const { data: coachRes } = await supabase
        .from("coaches")
        .select("id, name")
        .limit(1)
        .maybeSingle();

      if (coachRes?.name) {
        setCoachName(coachRes.name);
      }

      const { count: playerCount } = await supabase
        .from("players")
        .select("*", { count: "exact", head: true });

      const totalPlayerCount = playerCount || 0;
      setTotalPlayers(totalPlayerCount);

      // 2. Fetch Sessions ordered by newest session_date first for Little India Public School
      const LIPS_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";
      const { data: sessionsData } = await supabase
        .from("sessions")
        .select("id, session_date, session_type, notes, created_at")
        .eq("school_id", LIPS_ID)
        .order("session_date", { ascending: false })
        .order("created_at", { ascending: false });

      const sessions = sessionsData || [];

      // 3. Fetch Session Attendance stats for each session
      const { data: attendanceData } = await supabase
        .from("session_attendance")
        .select("session_id, present");

      // Group attendance by session
      const attendanceMap = {};
      let totalPresent = 0;
      let totalRecords = 0;

      (attendanceData || []).forEach((item) => {
        if (!attendanceMap[item.session_id]) {
          attendanceMap[item.session_id] = { total: 0, present: 0 };
        }
        attendanceMap[item.session_id].total += 1;
        totalRecords += 1;

        if (item.present) {
          attendanceMap[item.session_id].present += 1;
          totalPresent += 1;
        }
      });

      const overallAvgAttn =
        totalRecords > 0 ? Math.round((totalPresent / totalRecords) * 100) : 0;
      setAvgAttendanceRate(overallAvgAttn);

      // Format sessions list with exact database attendance metrics
      const formattedSessions = sessions.map((s) => {
        const att = attendanceMap[s.id] || { total: 0, present: 0 };
        const attendedCount = att.present;
        const totalLogged = att.total > 0 ? att.total : totalPlayerCount;
        const isRecent = new Date(s.session_date) >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

        const sessionDisplayName = s.notes 
          ? (s.notes.length > 35 ? s.notes.substring(0, 35) + "..." : s.notes)
          : `${(s.session_type || "training").toUpperCase()} Session`;

        return {
          id: s.id,
          name: sessionDisplayName,
          date: s.session_date,
          attendedCount,
          totalCount: totalLogged,
          status: att.total > 0 ? "Logged" : "Pending Attendance",
          isRecent,
        };
      });

      setSessionsList(formattedSessions);

      // Sessions count (display total sessions count or recent sessions)
      setWeeklySessionsCount(sessions.length);

      // Last session info
      if (formattedSessions.length > 0) {
        setLastSessionInfo(formattedSessions[0]);
      }

      setIsLoading(false);
    };

    fetchCoachHubData();
  }, [supabase]);

  if (isLoading) {
    return (
      <div className="flex-1 flex justify-center items-center min-h-screen bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  return (
    <div className="flex-1 p-4 sm:p-8 bg-slate-50 min-h-screen font-sans pb-24 space-y-8">
      
      {/* 1. TOP BRAND / HEADER CONTAINER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Welcome Back, {coachName}! 👋
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Manage training sessions, mark attendance, and log technical scores
          </p>
        </div>

        <Link
          href="/coach/sessions/new"
          className="inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-3 rounded-xl text-sm font-bold transition-all shadow-md hover:shadow-lg"
        >
          <Plus className="w-4 h-4" />
          Create New Session
        </Link>
      </div>

      {/* 2. QUICK STATS (This Week) */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          QUICK STATS (This Week)
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Stat 1: Players Coached */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase">Players Coached</span>
              <Users className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-3xl font-black text-slate-900">{totalPlayers}</div>
            <p className="text-[11px] text-slate-400 mt-1">Active Squad Directory</p>
          </div>

          {/* Stat 2: Total Sessions */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase">Total Sessions</span>
              <Calendar className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-3xl font-black text-slate-900">{weeklySessionsCount}</div>
            <p className="text-[11px] text-slate-400 mt-1 font-medium">Logged in Database</p>
          </div>

          {/* Stat 3: Avg Attendance % */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase">Avg Attendance</span>
              <UserCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-3xl font-black text-emerald-600">{avgAttendanceRate}%</div>
            <p className="text-[11px] text-slate-400 mt-1">Overall Attendance Rate</p>
          </div>

          {/* Stat 4: Last Session Date & Name */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold uppercase">Last Session</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-sm font-extrabold text-slate-900 truncate">
              {lastSessionInfo ? lastSessionInfo.name : "No session yet"}
            </div>
            <p className="text-[11px] text-slate-500 font-semibold mt-1">
              {lastSessionInfo ? new Date(lastSessionInfo.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "-"}
            </p>
          </div>
        </div>
      </div>

      {/* 3. MY SESSIONS (Latest First) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 uppercase tracking-tight">
              MY SESSIONS (Latest First)
            </h3>
            <p className="text-xs text-slate-500">Manage logs, mark attendance, and evaluate technical performance</p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/coach/sessions/new"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2 rounded-xl border border-emerald-200 transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              + Create New Session
            </Link>
          </div>
        </div>

        {/* Sessions Stack */}
        {sessionsList.length === 0 ? (
          <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl">
            <p className="text-sm text-slate-500 font-medium">No sessions logged yet.</p>
            <Link
              href="/coach/sessions/new"
              className="inline-flex items-center gap-2 mt-4 bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-lg"
            >
              <Plus className="w-4 h-4" /> Create First Session
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {sessionsList.map((session) => (
              <div
                key={session.id}
                className="bg-slate-50/70 border border-slate-200 hover:border-emerald-300 p-5 rounded-2xl transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs"
              >
                {/* Left Session Details */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                      {new Date(session.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </span>
                    <h4 className="font-extrabold text-slate-900 text-base">{session.name}</h4>
                  </div>
                  <p className="text-xs text-slate-500 flex items-center gap-3 font-medium pt-1">
                    <span>Players: <strong>{session.attendedCount}/{session.totalCount}</strong> attended</span>
                    <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                    <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                      Status: {session.status}
                    </span>
                  </p>
                </div>

                {/* Right Action Buttons */}
                <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
                  <Link
                    href={`/coach/sessions/${session.id}/attendance`}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all shadow-2xs flex items-center gap-1"
                  >
                    Attendance
                  </Link>

                  <Link
                    href={`/coach/sessions/${session.id}/log`}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all shadow-2xs flex items-center gap-1"
                  >
                    Skills
                  </Link>

                  <Link
                    href={`/coach/sessions/${session.id}`}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1"
                  >
                    Overview
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
