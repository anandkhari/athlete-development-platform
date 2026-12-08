"use client";
import { useSessionsBase } from "@/lib/useSessionsBase";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, Calendar, FileText, Users, Save, Loader2, 
  CheckCircle2, XCircle, CheckSquare, Square, AlertCircle, RefreshCw,
  GraduationCap, ShieldCheck
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isStudentInProgramme, getStudentProgramme } from "@/lib/players";

const LIPS_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

const SPORT_OPTIONS = [
  { id: "football", label: "Football", icon: "⚽" },
  { id: "khokho", label: "Kho Kho", icon: "🏃" },
  { id: "swimming", label: "Swimming", icon: "🏊" },
];

export default function EditSessionPage() {
  const params = useParams();
  const router = useRouter();
  const sessionsBase = useSessionsBase();
  const sessionId = params.id;

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  // Form Fields
  const [sessionDate, setSessionDate] = useState("");
  const [selectedSport, setSelectedSport] = useState("football");
  const [sessionType, setSessionType] = useState("training");
  const [selectedCoachId, setSelectedCoachId] = useState("");
  const [notes, setNotes] = useState("");
  const [programmeFilter, setProgrammeFilter] = useState("all"); // 'all' | 'scholarship' | 'standard'

  // Data Sources
  const [allStudents, setAllStudents] = useState([]);
  const [coachesList, setCoachesList] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});

  // Original Sport to warn on sport change
  const [originalSport, setOriginalSport] = useState("football");

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        // 1. Fetch Session & existing Attendance
        const sessRes = await fetch(`/api/admin/sessions?session_id=${encodeURIComponent(sessionId)}`, {
          cache: "no-store",
        });
        if (!sessRes.ok) {
          throw new Error(`Failed to load session (HTTP ${sessRes.status})`);
        }
        const sessJson = await sessRes.json();
        const sessData = sessJson.data;

        if (!sessData) {
          throw new Error("Session record not found.");
        }

        setSessionDate(sessData.session_date || "");
        const sportCode = (sessData.sport || "football").toLowerCase();
        setSelectedSport(sportCode);
        setOriginalSport(sportCode);
        setSessionType(sessData.session_type || "training");
        setSelectedCoachId(sessData.coach_id || "");
        setNotes(sessData.notes || "");

        // Auto-detect programme filter from notes/session_type
        const noteText = String(sessData.notes || "").toLowerCase();
        const typeText = String(sessData.session_type || "").toLowerCase();
        if (noteText.includes("scholarship") || typeText.includes("scholarship")) {
          setProgrammeFilter("scholarship");
        } else if (noteText.includes("standard") || typeText.includes("standard")) {
          setProgrammeFilter("standard");
        }

        // Prepopulate attendance map from database records
        const initialMap = {};
        (sessData.attendance || []).forEach((att) => {
          initialMap[att.player_id] = Boolean(att.present);
        });
        setAttendanceMap(initialMap);

        // 2. Fetch all LIPS students for sport roster matching
        const pRes = await fetch(`/api/admin/players?school_id=${encodeURIComponent(LIPS_SCHOOL_ID)}`, {
          cache: "no-store",
        });
        if (pRes.ok) {
          const pJson = await pRes.json();
          setAllStudents(pJson.data || []);
        }

        // 3. Fetch Coaches list
        const ovRes = await fetch(`/api/admin/overview?school_id=${encodeURIComponent(LIPS_SCHOOL_ID)}`);
        if (ovRes.ok) {
          const ovJson = await ovRes.json();
          setCoachesList(ovJson.coaches || []);
        }
      } catch (err) {
        console.error("Error loading session for edit:", err);
        setErrorMessage(err.message || "Failed to load session.");
      } finally {
        setIsLoading(false);
      }
    }

    if (sessionId) {
      loadData();
    }
  }, [sessionId]);

  // Matching student roster based on currently selected sport
  const sportRoster = useMemo(() => {
    const target = (selectedSport || "football").trim().toLowerCase().replace(/[\s-]/g, "");
    return allStudents.filter((student) => {
      const sport = String(student.primary_sport || "").trim().toLowerCase().replace(/[\s-]/g, "");
      return sport === target;
    });
  }, [allStudents, selectedSport]);

  // Programme counts within this sport
  const programmeCounts = useMemo(() => {
    let scholarship = 0;
    let standard = 0;
    sportRoster.forEach((p) => {
      if (isStudentInProgramme(p, "scholarship")) scholarship++;
      if (isStudentInProgramme(p, "standard")) standard++;
    });
    return {
      all: sportRoster.length,
      scholarship,
      standard,
    };
  }, [sportRoster]);

  // Eligible roster strictly filtered by both Sport AND Training Programme
  const eligibleRoster = useMemo(() => {
    return sportRoster.filter((student) => isStudentInProgramme(student, programmeFilter));
  }, [sportRoster, programmeFilter]);

  // Handle sport change safely: if sport changes, ensure athletes in new sport default to present
  const handleSportChange = (newSport) => {
    setSelectedSport(newSport);
    const target = newSport.trim().toLowerCase().replace(/[\s-]/g, "");
    setAttendanceMap((prev) => {
      const next = { ...prev };
      allStudents.forEach((p) => {
        const sport = String(p.primary_sport || "").trim().toLowerCase().replace(/[\s-]/g, "");
        if (sport === target && next[p.id] === undefined) {
          next[p.id] = true; // default new sport athletes to Present
        }
      });
      return next;
    });
  };

  // Toggle present/absent
  const toggleAttendance = (playerId) => {
    setAttendanceMap((prev) => ({
      ...prev,
      [playerId]: !prev[playerId],
    }));
  };

  // Bulk actions on active eligible roster
  const setAllAttendance = (present) => {
    setAttendanceMap((prev) => {
      const next = { ...prev };
      eligibleRoster.forEach((p) => {
        next[p.id] = present;
      });
      return next;
    });
  };

  const presentCount = eligibleRoster.filter((p) => attendanceMap[p.id] !== false).length;
  const absentCount = eligibleRoster.length - presentCount;

  // Submit edits
  const handleSaveEdit = async () => {
    if (eligibleRoster.length === 0) {
      alert("No students in the selected sport and programme roster.");
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      // Build attendance payload ONLY for students in the active eligible roster:
      // Checked = present: true, Unchecked = present: false
      const attendancePayload = eligibleRoster.map((player) => ({
        player_id: player.id,
        present: attendanceMap[player.id] !== false,
      }));

      const res = await fetch("/api/admin/sessions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          session_date: sessionDate,
          sport: selectedSport,
          session_type: sessionType,
          coach_id: selectedCoachId || null,
          notes: notes?.trim() || null,
          attendance: attendancePayload,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to update session.");
      }

      // Return to session details
      router.push(`${sessionsBase}/${sessionId}`);
    } catch (err) {
      console.error("Save edit failed:", err);
      setErrorMessage(err.message || "Failed to save session changes.");
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center h-screen bg-slate-50">
        <Loader2 className="w-9 h-9 animate-spin text-emerald-500 mb-3" />
        <p className="text-sm font-semibold text-slate-600">Loading Session Details...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 p-4 sm:p-8 bg-slate-50 min-h-screen font-sans pb-24">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <Link
          href={`${sessionsBase}/${sessionId}`}
          className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Session Overview
        </Link>

        <span className="text-xs font-mono bg-slate-200 text-slate-700 px-2.5 py-1 rounded-md">
          Editing Session ID: {sessionId.slice(0, 8)}...
        </span>
      </div>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Edit Training Session</h1>
        <p className="text-slate-500 text-sm mt-1">
          Modify session details, update coach or correct student attendance records
        </p>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between">
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage(null)} className="text-rose-500 font-bold hover:underline ml-4">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Grid: Details Form + Roster */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Session Meta Fields */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-500" /> Session Metadata
            </h3>

            {/* Sport Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Sport
              </label>
              <div className="grid grid-cols-3 gap-2">
                {SPORT_OPTIONS.map((sport) => {
                  const isSelected = selectedSport === sport.id;
                  return (
                    <button
                      key={sport.id}
                      type="button"
                      onClick={() => handleSportChange(sport.id)}
                      className={cn(
                        "p-3 rounded-2xl border text-center transition-all cursor-pointer",
                        isSelected
                          ? "border-emerald-500 bg-emerald-50 text-emerald-900 font-bold ring-1 ring-emerald-500"
                          : "border-slate-200 hover:border-slate-300 bg-white text-slate-700 font-medium"
                      )}
                    >
                      <span className="text-xl block mb-1">{sport.icon}</span>
                      <span className="text-xs">{sport.label}</span>
                    </button>
                  );
                })}
              </div>

              {selectedSport !== originalSport && (
                <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200 mt-2 flex items-start gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  Sport changed. Saving will update attendance to the {selectedSport} roster and remove previous sport attendance.
                </p>
              )}
            </div>

            {/* Date */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Session Date
              </label>
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-800 bg-slate-50/50"
              />
            </div>

            {/* Coach Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Assigned Coach
              </label>
              <select
                value={selectedCoachId}
                onChange={(e) => setSelectedCoachId(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-800 bg-slate-50/50"
              >
                <option value="">LIPS Coaching Staff (General)</option>
                {coachesList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.email || "Coach"})
                  </option>
                ))}
              </select>
            </div>

            {/* Session Type */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Session Type
              </label>
              <select
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-800 bg-slate-50/50"
              >
                <option value="training">Training Session</option>
                <option value="friendly">Friendly Match</option>
                <option value="competitive">Competitive Match</option>
              </select>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" /> Notes & Training Focus
              </label>
              <textarea
                rows="3"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tactical focus, drills and observations..."
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-800 bg-slate-50/50 resize-none"
              ></textarea>
            </div>
          </div>
        </div>

        {/* Right Column: Correct Attendance Roster */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col h-full">
            
            {/* Roster Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-500" /> Correct Attendance Roster
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Checked = Present, Unchecked = Absent. Updates will not create duplicate records.
                </p>
              </div>

              {/* Attendance Counters */}
              <div className="flex items-center gap-2 text-xs self-start sm:self-auto shrink-0">
                <span className="font-bold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-xl border border-emerald-200">
                  {presentCount} Present
                </span>
                <span className="font-bold bg-rose-50 text-rose-700 px-3 py-1 rounded-xl border border-rose-200">
                  {absentCount} Absent
                </span>
              </div>
            </div>

            {/* TRAINING PROGRAMME FILTER TABS */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Programme:
                </span>
                <div className="flex items-center bg-white p-0.5 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setProgrammeFilter("all")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1",
                      programmeFilter === "all"
                        ? "bg-slate-900 text-white shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    <span>All</span>
                    <span className="text-[10px] opacity-80 font-mono">({programmeCounts.all})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProgrammeFilter("scholarship")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1",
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
                      "px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1",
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

              {/* Bulk Actions */}
              <div className="flex items-center gap-3 text-xs font-semibold">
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

            {/* Student List */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-2 mb-6 max-h-[460px]">
              {eligibleRoster.map((player) => {
                const isPresent = attendanceMap[player.id] !== false;
                const progInfo = getStudentProgramme(player.tags);
                const isSchol = progInfo?.type === "scholarship";
                const isStd = progInfo?.type === "standard";

                return (
                  <div
                    key={player.id}
                    onClick={() => toggleAttendance(player.id)}
                    className={cn(
                      "p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between",
                      isPresent
                        ? "border-emerald-200 bg-emerald-50/25 hover:bg-emerald-50/40"
                        : "border-slate-200 bg-slate-50/50 hover:bg-slate-100/60 opacity-80"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "w-5 h-5 rounded-md flex items-center justify-center border transition-all shrink-0",
                          isPresent
                            ? "bg-emerald-500 border-emerald-500 text-white"
                            : "border-slate-300 bg-white"
                        )}
                      >
                        {isPresent ? <CheckSquare className="w-4 h-4 text-white" /> : <Square className="w-4 h-4 text-slate-300" />}
                      </div>

                      <div
                        className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border shrink-0",
                          isPresent
                            ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        )}
                      >
                        #{player.jersey_number || "—"}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className={cn("text-sm font-bold", isPresent ? "text-slate-900" : "text-slate-600 line-through")}>
                            {player.name}
                          </h4>
                          {isSchol && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-purple-50 text-purple-700 border border-purple-200">
                              🎓 Scholarship
                            </span>
                          )}
                          {isStd && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-teal-50 text-teal-700 border border-teal-200">
                              🏅 Standard
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">{player.position || "Athlete"}</p>
                      </div>
                    </div>

                    <div className="shrink-0 ml-3">
                      {isPresent ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500 text-white text-xs font-bold shadow-2xs">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Present
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-200 text-slate-600 text-xs font-bold">
                          <XCircle className="w-3.5 h-3.5" /> Absent
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {eligibleRoster.length === 0 && (
                <div className="p-8 text-center text-slate-500 text-sm border-2 border-dashed border-slate-200 rounded-2xl">
                  No eligible students found in the {selectedSport} {programmeFilter !== "all" ? `${programmeFilter} ` : ""}roster.
                </div>
              )}
            </div>

            {/* Save Buttons */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <Link
                href={`${sessionsBase}/${sessionId}`}
                className="px-5 py-3 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold transition-all cursor-pointer"
              >
                Cancel
              </Link>

              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={isSaving}
                className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 text-white px-6 py-3.5 rounded-2xl text-sm font-bold transition-all shadow-sm cursor-pointer"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {isSaving ? "Saving Updates..." : "Save Session Changes"}
              </button>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
