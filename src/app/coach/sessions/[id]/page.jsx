"use client";
import { useSessionsBase } from "@/lib/useSessionsBase";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, Calendar, Users, Activity, CheckCircle2, 
  XCircle, Edit3, ArrowRight, Loader2, ClipboardList, Shield 
} from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";
import { cn } from "@/lib/utils";

export default function SessionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const sessionsBase = useSessionsBase();
  const sessionId = params.id;

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const [session, setSession] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [hasAssessments, setHasAssessments] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadSessionData() {
      setIsLoading(true);
      try {
        // Fetch session & attendance with full player records via server API
        const res = await fetch(`/api/admin/sessions?session_id=${encodeURIComponent(sessionId)}`, {
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error(`Session request failed (HTTP ${res.status})`);
        }

        const json = await res.json();
        const sessData = json.data;

        if (!sessData) {
          setSession(null);
          setIsLoading(false);
          return;
        }

        setSession(sessData);
        setAttendance(sessData.attendance || []);

        // Check if technical skill assessments exist for this session
        const { data: techData } = await supabase
          .from("session_technical_skills")
          .select("id")
          .eq("session_id", sessionId)
          .limit(1);

        setHasAssessments((techData || []).length > 0);
      } catch (err) {
        console.error("Error loading session:", err);
      } finally {
        setIsLoading(false);
      }
    }

    if (sessionId) {
      loadSessionData();
    }
  }, [supabase, sessionId]);

  if (isLoading) {
    return (
      <div className="flex-1 flex justify-center items-center h-screen bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex-1 p-8 bg-slate-50 min-h-screen font-sans flex flex-col items-center justify-center">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center max-w-md shadow-xs">
          <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 mb-1">Session Not Found</h2>
          <p className="text-xs text-slate-500 mb-6">
            The requested training session ID could not be located in the database.
          </p>
          <Link
            href={sessionsBase}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" /> Return to Session History
          </Link>
        </div>
      </div>
    );
  }

  const presentCount = attendance.filter((a) => a.present).length;
  const absentCount = attendance.filter((a) => !a.present).length;
  const totalRoster = attendance.length;
  const attendanceRate = totalRoster > 0 ? Math.round((presentCount / totalRoster) * 100) : 0;

  return (
    <div className="flex-1 p-4 sm:p-8 bg-slate-50 min-h-screen font-sans overflow-y-auto pb-24">
      {/* Top Navigation */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <Link
          href={sessionsBase}
          className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Session History
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href={`${sessionsBase}/${sessionId}/attendance`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200 shadow-2xs transition-all"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Mark Attendance
          </Link>

          <Link
            href={`${sessionsBase}/${sessionId}/edit`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 shadow-2xs transition-all"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-500" /> Edit Session & Roster
          </Link>

          <Link
            href={`${sessionsBase}/${sessionId}/log`}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-xs transition-all"
          >
            <Activity className="w-3.5 h-3.5" />
            {hasAssessments ? "View / Edit Skill Logs" : "Record Skill Assessments (Optional)"}
            <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
          </Link>
        </div>
      </div>

      {/* Header Info */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                {session.sport === "khokho" ? "🏃 Kho Kho" : session.sport === "swimming" ? "🏊 Swimming" : "⚽ Football"}
              </span>
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                {session.session_type || "Training"}
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {session.session_date}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Training Session Overview
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Assigned Coach: <strong className="text-slate-700">{session.coaches?.name || "LIPS Coaching Staff"}</strong>
            </p>
          </div>

          {/* Attendance KPI Cards */}
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-2xl text-center min-w-[90px]">
              <span className="block text-xl font-bold text-emerald-700">{presentCount}</span>
              <span className="text-[11px] font-semibold text-emerald-600 uppercase">Present</span>
            </div>
            <div className="p-3 bg-rose-50 border border-rose-100 rounded-2xl text-center min-w-[90px]">
              <span className="block text-xl font-bold text-rose-700">{absentCount}</span>
              <span className="text-[11px] font-semibold text-rose-600 uppercase">Absent</span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-center min-w-[90px]">
              <span className="block text-xl font-bold text-slate-900">{attendanceRate}%</span>
              <span className="text-[11px] font-semibold text-slate-500 uppercase">Rate</span>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="pt-6">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5 text-slate-400" /> Training Focus & Notes
          </h4>
          <p className="text-sm text-slate-700 leading-relaxed bg-slate-50/70 p-4 rounded-xl border border-slate-100">
            {session.notes || "Standard training routine and squad fitness drills."}
          </p>
        </div>
      </div>

      {/* Attendance Roster Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-500" /> Recorded Attendance Roster
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified attendance logs stored in Supabase for Little India Public School
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
            {totalRoster} Total Athletes
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {attendance.map((rec) => {
            const player = rec.players;
            const isPresent = Boolean(rec.present);

            return (
              <div
                key={rec.id}
                className="p-4 sm:px-6 flex items-center justify-between hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border",
                      isPresent
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    )}
                  >
                    #{player?.jersey_number || "—"}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900">{player?.name || "Student"}</h4>
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 uppercase">
                        {player?.primary_sport || "Sport"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{player?.position || "Athlete"}</p>
                  </div>
                </div>

                <div>
                  {isPresent ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Present
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                      <XCircle className="w-3.5 h-3.5" /> Absent
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {attendance.length === 0 && (
            <div className="p-8 text-center text-slate-500 text-sm">
              No attendance records logged for this session.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
