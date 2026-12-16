"use client";
import { useSessionsBase } from "@/lib/useSessionsBase";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { 
  ArrowLeft, Calendar, FileText, Users, Play, Loader2, 
  CheckCircle2, XCircle, CheckSquare, Square, ChevronRight, Activity, UserCheck,
  GraduationCap, ShieldCheck, Check 
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { isStudentInProgramme, getStudentProgramme } from "@/lib/players";

const LIPS_DEFAULT_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

const SPORT_OPTIONS = [
  { id: "football", label: "Football", icon: "⚽", description: "Technical ball drills & match play" },
  { id: "khokho", label: "Kho Kho", icon: "🏃", description: "Agility, chasing & tag reflex" },
  { id: "swimming", label: "Swimming", icon: "🏊", description: "Stroke endurance & aquatic fitness" },
];

function CreateSessionForm() {
  const router = useRouter();
  const sessionsBase = useSessionsBase();
  const searchParams = useSearchParams();

  const queryDate = searchParams?.get("date");
  const querySport = searchParams?.get("sport");
  const queryProgramme = searchParams?.get("programme");

  // All LIPS students from server API
  const [allStudents, setAllStudents] = useState([]);
  const [coachesList, setCoachesList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [schoolId] = useState(LIPS_DEFAULT_SCHOOL_ID);

  // Workflow Step State (Step 1: Session Details -> Step 2: Squad Attendance)
  const [currentStep, setCurrentStep] = useState(1);

  // Form State: prefill date, sport & programme if supplied in query params
  const [sessionDate, setSessionDate] = useState(() => {
    if (queryDate && /^\d{4}-\d{2}-\d{2}$/.test(queryDate)) {
      return queryDate;
    }
    return new Date().toISOString().split("T")[0];
  });

  const [selectedSport, setSelectedSport] = useState(() => {
    if (querySport && ["football", "khokho", "swimming"].includes(querySport.toLowerCase())) {
      return querySport.toLowerCase();
    }
    return "football";
  });

  const [selectedProgramme, setSelectedProgramme] = useState(() => {
    if (queryProgramme && ["scholarship", "standard"].includes(queryProgramme.toLowerCase())) {
      return queryProgramme.toLowerCase();
    }
    return "all";
  });

  const [sessionType, setSessionType] = useState("training");
  const [selectedCoachId, setSelectedCoachId] = useState("");
  const [notes, setNotes] = useState("");

  // Attendance State: { [playerId]: boolean (true = present, false = absent) }
  const [attendanceMap, setAttendanceMap] = useState({});

  // Fetch all 72 LIPS students and coaches via secure server API routes
  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const [playersRes, coachesRes] = await Promise.all([
          fetch(`/api/admin/players?school_id=${encodeURIComponent(LIPS_DEFAULT_SCHOOL_ID)}`, { cache: "no-store" }),
          fetch(`/api/admin/coaches?school_id=${encodeURIComponent(LIPS_DEFAULT_SCHOOL_ID)}`, { cache: "no-store" }),
        ]);

        if (!playersRes.ok) {
          throw new Error(`Failed to load students (HTTP ${playersRes.status})`);
        }

        const json = await playersRes.json();
        const players = (json.data || []).filter((p) => p.status === "active");
        setAllStudents(players);

        if (coachesRes.ok) {
          const cJson = await coachesRes.json();
          const activeCoaches = (cJson.data || []).filter((c) => c.status !== "inactive");
          setCoachesList(activeCoaches);
        }

        // Pre-populate attendance: every player checked (Present) by default
        const initialAttendance = {};
        players.forEach((p) => {
          initialAttendance[p.id] = true;
        });
        setAttendanceMap(initialAttendance);
      } catch (err) {
        console.error("Error loading session data:", err);
        setErrorMessage(err.message || "Failed to load student roster");
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, []);

  // Filter students by selected sport (case-insensitive & whitespace-safe)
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
    return sportRoster.filter((student) => isStudentInProgramme(student, selectedProgramme));
  }, [sportRoster, selectedProgramme]);

  // When sport changes, ensure all matching students are checked (present) by default
  const handleSportChange = (sportId) => {
    setSelectedSport(sportId);
    const target = sportId.trim().toLowerCase().replace(/[\s-]/g, "");
    setAttendanceMap((prev) => {
      const next = { ...prev };
      allStudents.forEach((p) => {
        const sport = String(p.primary_sport || "").trim().toLowerCase().replace(/[\s-]/g, "");
        if (sport === target) {
          next[p.id] = true; // Checked (Present) by default
        }
      });
      return next;
    });
  };

  // Toggle present/absent for a student
  const toggleAttendance = (playerId) => {
    setAttendanceMap((prev) => ({
      ...prev,
      [playerId]: !prev[playerId],
    }));
  };

  // Bulk actions for the eligible roster
  const setAllAttendanceForEligible = (present) => {
    setAttendanceMap((prev) => {
      const next = { ...prev };
      eligibleRoster.forEach((p) => {
        next[p.id] = present;
      });
      return next;
    });
  };

  // Calculate attendance counters for current eligible roster
  const presentCount = eligibleRoster.filter((p) => attendanceMap[p.id] !== false).length;
  const absentCount = eligibleRoster.length - presentCount;

  // Save session & attendance
  const handleSaveSession = async (redirectTarget = "calendar") => {
    if (eligibleRoster.length === 0) {
      alert("No eligible students found in the selected sport and programme roster.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      // Build attendance payload ONLY for students in the active eligible roster:
      // Checked = present: true, Unchecked = present: false.
      // Ineligible students from other sports/programmes are excluded.
      const attendancePayload = eligibleRoster.map((player) => ({
        player_id: player.id,
        present: attendanceMap[player.id] !== false,
      }));

      const activeSportObj = SPORT_OPTIONS.find((s) => s.id === selectedSport);
      const progLabel = selectedProgramme === "scholarship" 
        ? "Scholarship Batch" 
        : selectedProgramme === "standard" 
        ? "Standard Training Batch" 
        : "Training Squad";
      const defaultNotes = `${activeSportObj?.label || "Sports"} ${progLabel} routine`;

      const payload = {
        school_id: schoolId,
        coach_id: selectedCoachId || null,
        session_date: sessionDate,
        session_type: sessionType,
        sport: selectedSport,
        notes: notes?.trim() || defaultNotes,
        attendance: attendancePayload,
      };

      const res = await fetch("/api/admin/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to create session in database.");
      }

      const createdSessionId = json.data?.id;

      if (redirectTarget === "assess") {
        router.push(`${sessionsBase}/${createdSessionId}/log`);
      } else if (redirectTarget === "details") {
        router.push(`${sessionsBase}/${createdSessionId}`);
      } else {
        // Return to the calendar and show the new session on the correct date
        router.push(sessionsBase);
      }
    } catch (err) {
      console.error("Save session failed:", err);
      setErrorMessage(err.message || "Failed to save session and attendance.");
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center h-screen bg-slate-50">
        <Loader2 className="w-9 h-9 animate-spin text-emerald-500 mb-3" />
        <p className="text-sm font-semibold text-slate-600">Loading Little India Public School Roster...</p>
      </div>
    );
  }

  const activeSportData = SPORT_OPTIONS.find((s) => s.id === selectedSport) || SPORT_OPTIONS[0];

  return (
    <div className="flex-1 p-4 sm:p-8 bg-slate-50 min-h-screen font-sans pb-24">
      {/* Header */}
      <Link
        href={sessionsBase}
        className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Sessions
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Create Training Session</h1>
            <span className="font-mono text-xs font-bold px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-md border border-emerald-200">
              LIPS-90
            </span>
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Configure session details and mark squad attendance for Little India Public School
          </p>
        </div>

        {/* Workflow Step Indicators */}
        <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-2xl border border-slate-200 shadow-2xs self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            className={cn(
              "px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer",
              currentStep === 1
                ? "bg-slate-900 text-white"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <span className="w-4 h-4 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center text-[10px] font-black">
              1
            </span>
            Details & Sport
          </button>
          <span className="text-slate-300">→</span>
          <button
            type="button"
            onClick={() => setCurrentStep(2)}
            className={cn(
              "px-3 py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer",
              currentStep === 2
                ? "bg-emerald-500 text-white shadow-xs"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <span className="w-4 h-4 rounded-full bg-white text-emerald-700 flex items-center justify-center text-[10px] font-black">
              2
            </span>
            Squad Attendance ({eligibleRoster.length})
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between">
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage(null)} className="text-rose-500 font-bold hover:underline ml-4 cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Form Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Step 1 — Session Details, Sport & Programme Selection */}
        <div className={cn("space-y-6 lg:col-span-5", currentStep === 2 ? "hidden lg:block" : "block")}>
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-500" /> 1. Select Sport & Training Programme
            </h3>

            {/* Sport Selection Cards */}
            <div className="space-y-2 mb-6">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Target Sport
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5">
                {SPORT_OPTIONS.map((sport) => {
                  const isSelected = selectedSport === sport.id;
                  const count = allStudents.filter(
                    (p) => String(p.primary_sport || "").toLowerCase().replace(/[\s-]/g, "") === sport.id
                  ).length;

                  return (
                    <div
                      key={sport.id}
                      onClick={() => handleSportChange(sport.id)}
                      className={cn(
                        "p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between",
                        isSelected
                          ? "border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500 shadow-2xs"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{sport.icon}</span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-slate-900">{sport.label}</h4>
                            <span className="text-[11px] font-bold px-2 py-0.2 rounded-full bg-slate-100 text-slate-700">
                              {count} Athletes
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">{sport.description}</p>
                        </div>
                      </div>

                      <div
                        className={cn(
                          "w-5 h-5 rounded-full flex items-center justify-center border transition-all shrink-0 ml-2",
                          isSelected
                            ? "bg-emerald-500 border-emerald-500 text-white"
                            : "border-slate-300 bg-white"
                        )}
                      >
                        {isSelected && <div className="w-2 h-2 bg-white rounded-full" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Training Programme Selector */}
            <div className="mb-6">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-purple-600" /> Training Programme Batch
              </label>
              <div className="grid grid-cols-2 gap-2 mb-2">
                <button
                  type="button"
                  onClick={() => setSelectedProgramme("scholarship")}
                  className={cn(
                    "p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between",
                    selectedProgramme === "scholarship"
                      ? "bg-purple-600 text-white border-purple-700 shadow-xs ring-2 ring-purple-300"
                      : "bg-purple-50/50 border-purple-100 hover:bg-purple-100/60 text-slate-800"
                  )}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1">🎓 Scholarship</span>
                    {selectedProgramme === "scholarship" && <Check className="w-3.5 h-3.5" />}
                  </div>
                  <span className={cn("text-[10px] mt-1 font-semibold", selectedProgramme === "scholarship" ? "text-purple-200" : "text-purple-600")}>
                    Merit Squad ({programmeCounts.scholarship})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedProgramme("standard")}
                  className={cn(
                    "p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between",
                    selectedProgramme === "standard"
                      ? "bg-teal-600 text-white border-teal-700 shadow-xs ring-2 ring-teal-300"
                      : "bg-teal-50/50 border-teal-100 hover:bg-teal-100/60 text-slate-800"
                  )}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1">🏅 Standard</span>
                    {selectedProgramme === "standard" && <Check className="w-3.5 h-3.5" />}
                  </div>
                  <span className={cn("text-[10px] mt-1 font-semibold", selectedProgramme === "standard" ? "text-teal-200" : "text-teal-600")}>
                    Standard Batch ({programmeCounts.standard})
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProgramme("all")}
                className={cn(
                  "w-full py-1.5 px-3 rounded-lg text-xs font-bold border transition-all cursor-pointer text-center",
                  selectedProgramme === "all"
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                )}
              >
                All Batches Combined ({programmeCounts.all} Athletes)
              </button>
            </div>

            {/* Date & Session Configuration */}
            <div className="space-y-4">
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

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" /> Session Notes (Optional)
                </label>
                <textarea
                  rows="3"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={`e.g., ${activeSportData.label} passing rhythm, small-sided games and tactical transitions...`}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-800 bg-slate-50/50 resize-none"
                ></textarea>
              </div>
            </div>

            {/* Mobile Next Step Button */}
            <div className="mt-6 pt-4 border-t border-slate-100 lg:hidden">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-3 rounded-xl text-sm font-bold shadow-xs cursor-pointer"
              >
                Proceed to Squad Attendance ({eligibleRoster.length}) <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Step 2 — Matching Squad Attendance Roster */}
        <div className={cn("space-y-6 lg:col-span-7", currentStep === 1 ? "hidden lg:block" : "block")}>
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col h-full">
            
            {/* Roster Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xl">{activeSportData.icon}</span>
                  <h3 className="text-base font-bold text-slate-900 tracking-tight">
                    {activeSportData.label} Squad Attendance
                  </h3>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white font-mono">
                    {eligibleRoster.length} Eligible Athletes
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Showing eligible athletes for <strong>{activeSportData.label}</strong> (
                  <span className="capitalize font-semibold text-slate-700">
                    {selectedProgramme === "all" ? "All Batches" : selectedProgramme === "scholarship" ? "Scholarship Batch" : "Standard Training Batch"}
                  </span>
                  ). Ineligible students from other sports or batches are excluded.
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

            {/* Training Programme Interactive Filter Pills alongside Sport */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Programme Filter:
                </span>
                <div className="flex items-center bg-white p-1 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setSelectedProgramme("all")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                      selectedProgramme === "all"
                        ? "bg-slate-900 text-white shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    All ({sportRoster.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedProgramme("scholarship")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1",
                      selectedProgramme === "scholarship"
                        ? "bg-purple-600 text-white shadow-2xs"
                        : "text-slate-600 hover:text-purple-700"
                    )}
                  >
                    <GraduationCap className="w-3 h-3" />
                    <span>Scholarship</span>
                    <span className="text-[10px] opacity-80 font-mono">({programmeCounts.scholarship})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedProgramme("standard")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1",
                      selectedProgramme === "standard"
                        ? "bg-teal-600 text-white shadow-2xs"
                        : "text-slate-600 hover:text-teal-700"
                    )}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    <span>Standard</span>
                    <span className="text-[10px] opacity-80 font-mono">({programmeCounts.standard})</span>
                  </button>
                </div>
              </div>

              {/* Quick Roster Actions */}
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setAllAttendanceForEligible(true)}
                  className="text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Check All Visible
                </button>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={() => setAllAttendanceForEligible(false)}
                  className="text-rose-700 hover:text-rose-800 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5 text-rose-600" /> Uncheck All Visible
                </button>
              </div>
            </div>

            {/* Scrollable Student List */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-2 mb-6 max-h-[500px]">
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
                      "p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between",
                      isPresent
                        ? "border-emerald-200 bg-emerald-50/25 hover:bg-emerald-50/40"
                        : "border-slate-200 bg-slate-50/50 hover:bg-slate-100/60 opacity-80"
                    )}
                  >
                    {/* Left: Checkbox & Athlete Info */}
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
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
                              🎓 Scholarship
                            </span>
                          )}
                          {isStd && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-teal-50 text-teal-700 border border-teal-200">
                              🏅 Standard
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {player.position || "Athlete"} • {player.grade_class || "Class unassigned"}
                        </p>
                      </div>
                    </div>

                    {/* Right: Status Badge */}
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
                <div className="p-12 text-center text-slate-500 text-sm border-2 border-dashed border-slate-200 rounded-2xl">
                  No eligible athletes found for {activeSportData.label} in the selected {selectedProgramme} programme.
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <button
                type="button"
                onClick={() => handleSaveSession("calendar")}
                disabled={isSubmitting || eligibleRoster.length === 0}
                className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 text-white px-6 py-3.5 rounded-2xl text-sm font-bold transition-all shadow-sm cursor-pointer disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
                {isSubmitting ? "Saving Session & Attendance..." : `Save & Complete Session (${presentCount} Present)`}
              </button>

              <button
                type="button"
                onClick={() => handleSaveSession("assess")}
                disabled={isSubmitting || eligibleRoster.length === 0}
                className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white px-6 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                Save Attendance & Open Skill Assessments →
              </button>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}

export default function CreateSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex justify-center items-center h-screen bg-slate-50">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
        </div>
      }
    >
      <CreateSessionForm />
    </Suspense>
  );
}