"use client";
import { useSessionsBase } from "@/lib/useSessionsBase";

import React, { useState, useEffect, useMemo } from "react";
import { 
  Check, X, CheckCircle2, Save, ArrowLeft, Loader2, 
  GraduationCap, ShieldCheck, Users, Calendar, Trophy, AlertCircle, XCircle 
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useRouter, useParams } from "next/navigation";
import { isStudentInProgramme, getStudentProgramme } from "@/lib/players";

const LIPS_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

const SPORT_CONFIG = {
  football: { label: "Football", icon: "⚽", badgeBg: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  khokho: { label: "Kho Kho", icon: "🏃", badgeBg: "bg-amber-50 text-amber-700 border-amber-200" },
  swimming: { label: "Swimming", icon: "🏊", badgeBg: "bg-cyan-50 text-cyan-700 border-cyan-200" },
  unassigned: { label: "Training", icon: "🏅", badgeBg: "bg-slate-100 text-slate-700 border-slate-200" },
};

function normalizeSport(s) {
  if (!s) return "football";
  const lower = String(s).trim().toLowerCase().replace(/[\s-]/g, "");
  if (lower === "football" || lower === "soccer") return "football";
  if (lower === "khokho") return "khokho";
  if (lower === "swimming") return "swimming";
  return lower;
}

export default function AttendanceLogging() {
  const router = useRouter();
  const sessionsBase = useSessionsBase();
  const params = useParams();
  const sessionId = params.id;

  const [sessionDetails, setSessionDetails] = useState(null);
  const [allStudents, setAllStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [programmeFilter, setProgrammeFilter] = useState("all"); // 'all' | 'scholarship' | 'standard'
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    const fetchAttendanceData = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        // 1. Fetch session details and existing attendance records
        const [sessRes, playersRes] = await Promise.all([
          fetch(`/api/admin/sessions?session_id=${encodeURIComponent(sessionId)}`, { cache: "no-store" }),
          fetch(`/api/admin/players?school_id=${encodeURIComponent(LIPS_SCHOOL_ID)}`, { cache: "no-store" }),
        ]);

        if (!sessRes.ok) {
          throw new Error(`Failed to load session (HTTP ${sessRes.status})`);
        }

        const sessJson = await sessRes.json();
        const sess = sessJson.data;
        setSessionDetails(sess);

        // Initialize attendance map from existing records
        const attMap = {};
        const attRecords = sess?.attendance || [];

        // Prepopulate from existing saved records
        attRecords.forEach((item) => {
          attMap[item.player_id] = Boolean(item.present);
        });

        let playersList = [];
        if (playersRes.ok) {
          const pJson = await playersRes.json();
          // Only show active students (plus any inactive student who already has a saved mark on this historical session)
          playersList = (pJson.data || []).filter(
            (p) => p.status === "active" || attMap[p.id] !== undefined
          );
          setAllStudents(playersList);
        }

        // For any active student in the sport without an explicit record, default to true (present)
        const sessSport = normalizeSport(sess?.sport);
        playersList.forEach((p) => {
          if (
            p.status === "active" &&
            normalizeSport(p.primary_sport) === sessSport &&
            attMap[p.id] === undefined
          ) {
            attMap[p.id] = true;
          }
        });

        setAttendance(attMap);

        // Detect default programme filter from session type/notes
        const noteText = String(sess?.notes || "").toLowerCase();
        const typeText = String(sess?.session_type || "").toLowerCase();
        if (noteText.includes("scholarship") || typeText.includes("scholarship")) {
          setProgrammeFilter("scholarship");
        } else if (noteText.includes("standard") || typeText.includes("standard")) {
          setProgrammeFilter("standard");
        } else if (sess?.isScholarship && !sess?.isStandard) {
          setProgrammeFilter("scholarship");
        } else if (sess?.isStandard && !sess?.isScholarship) {
          setProgrammeFilter("standard");
        } else {
          setProgrammeFilter("all");
        }
      } catch (err) {
        console.error("Failed to load attendance roster:", err);
        setErrorMessage(err.message || "Failed to load session attendance data");
      } finally {
        setIsLoading(false);
      }
    };

    if (sessionId) {
      fetchAttendanceData();
    }
  }, [sessionId]);

  const sessionSport = useMemo(() => {
    return normalizeSport(sessionDetails?.sport);
  }, [sessionDetails]);

  const sportConfig = SPORT_CONFIG[sessionSport] || SPORT_CONFIG.unassigned;

  // Filter students strictly by the session's sport
  const sportStudents = useMemo(() => {
    return allStudents.filter((p) => normalizeSport(p.primary_sport) === sessionSport);
  }, [allStudents, sessionSport]);

  // Programme counts within this sport
  const programmeCounts = useMemo(() => {
    let scholarship = 0;
    let standard = 0;
    sportStudents.forEach((p) => {
      if (isStudentInProgramme(p, "scholarship")) scholarship++;
      if (isStudentInProgramme(p, "standard")) standard++;
    });
    return {
      all: sportStudents.length,
      scholarship,
      standard,
    };
  }, [sportStudents]);

  // Eligible roster strictly filtered by both Sport AND Training Programme
  const eligibleRoster = useMemo(() => {
    return sportStudents.filter((p) => isStudentInProgramme(p, programmeFilter));
  }, [sportStudents, programmeFilter]);

  // Toggle present/absent for eligible player
  const toggleAttendance = (playerId) => {
    setAttendance((prev) => ({
      ...prev,
      [playerId]: !prev[playerId],
    }));
  };

  // Bulk actions on current visible eligible roster
  const setAllAttendance = (present) => {
    setAttendance((prev) => {
      const next = { ...prev };
      eligibleRoster.forEach((p) => {
        next[p.id] = present;
      });
      return next;
    });
  };

  // Attendance metrics for the active eligible roster
  const presentCount = eligibleRoster.filter((p) => attendance[p.id] !== false).length;
  const absentCount = eligibleRoster.length - presentCount;

  // Submit attendance changes safely
  const handleSubmitSession = async () => {
    if (eligibleRoster.length === 0) {
      alert("No eligible students to mark attendance for.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    // Save attendance ONLY for eligible students belonging to this sport & programme
    const payload = eligibleRoster.map((player) => ({
      player_id: player.id,
      present: attendance[player.id] !== false,
    }));

    try {
      const res = await fetch("/api/admin/sessions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          attendance: payload,
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      router.push(`${sessionsBase}/${sessionId}`);
    } catch (err) {
      console.error("Attendance save failed:", err);
      setErrorMessage(`Save failed: ${err.message || "Please check network connection"}`);
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center h-screen bg-slate-50">
        <Loader2 className="w-9 h-9 animate-spin text-emerald-500 mb-3" />
        <p className="text-sm font-semibold text-slate-600">Loading Session Roster & Eligibility...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 p-4 sm:p-8 bg-slate-50 min-h-screen font-sans overflow-y-auto pb-24">
      {/* Header & Back link */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <Link
            href={`${sessionsBase}/${sessionId}`}
            className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Session Overview
          </Link>

          <Link
            href={`${sessionsBase}/${sessionId}/log`}
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:underline"
          >
            Skill Assessments (Optional) →
          </Link>
        </div>

        {/* Title & Metadata Badges */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className={cn("text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1.5", sportConfig.badgeBg)}>
                <span>{sportConfig.icon}</span>
                <span>{sportConfig.label}</span>
              </span>

              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                {sessionDetails?.session_type || "Training Session"}
              </span>

              <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 border border-slate-200 flex items-center gap-1.5 font-mono">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {sessionDetails?.session_date || "Today"}
              </span>

              {sessionDetails?.coaches?.name && (
                <span className="text-xs font-medium text-slate-500 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  Coach: <strong className="text-slate-700">{sessionDetails.coaches.name}</strong>
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Mark Session Attendance
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              Filter by Training Programme to verify student eligibility and record present/absent roster
            </p>
          </div>

          {/* Attendance Health Counters */}
          <div className="flex items-center gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs self-start lg:self-auto">
            <div className="text-right pr-3 border-r border-slate-100">
              <div className="text-xl font-black text-emerald-600">
                {presentCount} / {eligibleRoster.length}
              </div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Eligible Present
              </p>
            </div>
            <div className="text-right">
              <div className="text-xl font-black text-rose-600">
                {absentCount}
              </div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Absent
              </p>
            </div>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="max-w-3xl mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-rose-500 font-bold hover:underline ml-4">
            Dismiss
          </button>
        </div>
      )}

      {/* TRAINING PROGRAMME FILTER CONTROLS TOOLBAR */}
      <div className="max-w-3xl mb-6 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        
        {/* Programme Filter Tabs */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Training Programme:
          </span>
          <div className="flex items-center bg-slate-100/80 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setProgrammeFilter("all")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                programmeFilter === "all"
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <span>All Batches</span>
              <span className="text-[10px] opacity-80 font-mono">({programmeCounts.all})</span>
            </button>

            <button
              type="button"
              onClick={() => setProgrammeFilter("scholarship")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                programmeFilter === "scholarship"
                  ? "bg-purple-600 text-white shadow-2xs"
                  : "text-slate-600 hover:text-purple-700"
              )}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Scholarship</span>
              <span className="text-[10px] opacity-80 font-mono">({programmeCounts.scholarship})</span>
            </button>

            <button
              type="button"
              onClick={() => setProgrammeFilter("standard")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                programmeFilter === "standard"
                  ? "bg-teal-600 text-white shadow-2xs"
                  : "text-slate-600 hover:text-teal-700"
              )}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Standard</span>
              <span className="text-[10px] opacity-80 font-mono">({programmeCounts.standard})</span>
            </button>
          </div>
        </div>

        {/* Quick Bulk Actions */}
        <div className="flex items-center gap-3 text-xs font-bold">
          <button
            type="button"
            onClick={() => setAllAttendance(true)}
            className="text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Check All Visible
          </button>
          <span className="text-slate-300">•</span>
          <button
            type="button"
            onClick={() => setAllAttendance(false)}
            className="text-rose-700 hover:text-rose-800 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <XCircle className="w-3.5 h-3.5 text-rose-600" /> Uncheck All Visible
          </button>
        </div>
      </div>

      {/* Roster Eligibility Guidance */}
      <div className="max-w-3xl mb-4 text-xs text-slate-500 flex items-center justify-between">
        <span>
          Showing <strong>{eligibleRoster.length}</strong> eligible athletes for{" "}
          <strong className="text-slate-800 capitalize">
            {sportConfig.label} {programmeFilter !== "all" ? (programmeFilter === "scholarship" ? "Scholarship Batch" : "Standard Training Batch") : "All Batches"}
          </strong>
        </span>
        <span className="text-[11px] text-slate-400">
          Ineligible athletes from other sports/batches are excluded
        </span>
      </div>

      {/* Attendance Student Roster List */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden max-w-3xl mb-8">
        <div className="divide-y divide-slate-100">
          {eligibleRoster.length > 0 ? (
            eligibleRoster.map((player) => {
              const isPresent = attendance[player.id] !== false;
              const progInfo = getStudentProgramme(player.tags);
              const isSchol = progInfo?.type === "scholarship";
              const isStd = progInfo?.type === "standard";

              return (
                <div
                  key={player.id}
                  className="flex items-center justify-between p-4 sm:p-5 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-xs font-black text-slate-600 border border-slate-200 shrink-0">
                      #{player.jersey_number || "—"}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900 text-sm">{player.name}</h3>
                        {/* Programme Badge */}
                        {isSchol && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1">
                            🎓 Scholarship
                          </span>
                        )}
                        {isStd && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200 flex items-center gap-1">
                            🏅 Standard
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {player.position || "Athlete"} • {player.grade_class || "Class unassigned"} •{" "}
                        <span className="font-mono text-[11px] text-slate-400">ID: {player.id.slice(0, 8)}</span>
                      </p>
                    </div>
                  </div>

                  {/* Custom Toggle Switch */}
                  <button
                    type="button"
                    onClick={() => toggleAttendance(player.id)}
                    className={cn(
                      "relative inline-flex h-9 w-18 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer shrink-0",
                      isPresent ? "bg-emerald-500" : "bg-slate-200"
                    )}
                    aria-label={`Toggle attendance for ${player.name}`}
                  >
                    <span
                      className={cn(
                        "inline-flex h-7 w-7 transform items-center justify-center rounded-full bg-white transition-transform duration-200 shadow-xs",
                        isPresent ? "translate-x-10 text-emerald-600" : "translate-x-1 text-slate-400"
                      )}
                    >
                      {isPresent ? <Check className="w-4 h-4 stroke-[2.5]" /> : <X className="w-4 h-4" />}
                    </span>
                  </button>
                </div>
              );
            })
          ) : (
            <div className="p-12 text-center text-slate-400">
              <Users className="w-10 h-10 mx-auto mb-2 text-slate-300" />
              <p className="font-bold text-slate-700 text-sm">No eligible students found</p>
              <p className="text-xs text-slate-500 mt-1">
                There are no students enrolled in {sportConfig.label} under the selected {programmeFilter} programme.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Final Save Action Card */}
      <div className="max-w-3xl">
        <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 mb-6 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-xs text-emerald-800 leading-relaxed">
            <strong>Ready to save.</strong> Submitting will record attendance for {eligibleRoster.length} eligible students in this {sportConfig.label} session. Ineligible students from other sports and unselected batches are safely excluded without affecting other sessions.
          </div>
        </div>

        <button
          type="button"
          onClick={handleSubmitSession}
          disabled={isSubmitting || eligibleRoster.length === 0}
          className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white px-6 py-4 rounded-2xl text-sm font-bold transition-all shadow-md cursor-pointer disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <div className="flex items-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-white" />
              <span>Saving Attendance...</span>
            </div>
          ) : (
            <>
              <Save className="w-5 h-5" /> Save Session Attendance
            </>
          )}
        </button>
      </div>
    </div>
  );
}