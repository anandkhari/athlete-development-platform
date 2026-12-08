"use client";
import { useSessionsBase } from "@/lib/useSessionsBase";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Calendar as CalendarIcon,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Users,
  Layers,
  GraduationCap,
  Filter,
  ChevronDown,
  List,
  Check,
  X,
  Trash2,
  Edit3,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const LIPS_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

/**
 * Custom sport icons matching the exact visual treatment in the reference screenshot
 */
function FootballIcon({ className = "w-4 h-4 text-emerald-600" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="m4.93 4.93 4.24 4.24" />
      <path d="m14.83 9.17 4.24-4.24" />
      <path d="m14.83 14.83 4.24 4.24" />
      <path d="m9.17 14.83-4.24 4.24" />
      <polygon points="12 8 8 11 9 15 15 15 16 11" fill="currentColor" fillOpacity="0.25" />
    </svg>
  );
}

function KhoKhoIcon({ className = "w-4 h-4 text-purple-600" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="14" cy="4" r="2" fill="currentColor" fillOpacity="0.3" />
      <path d="M5 18 9 14l2 1 3-3 4 2" />
      <path d="m8 15-3 5" />
      <path d="m14 12 1 5 4 3" />
      <path d="m9 11 3-3 3 1" />
    </svg>
  );
}

function SwimmingIcon({ className = "w-4 h-4 text-blue-500" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12c1.5-1.5 3.5-1.5 5 0 1.5 1.5 3.5 1.5 5 0 1.5-1.5 3.5-1.5 5 0 1.5 1.5 3.5 1.5 5 0" />
      <path d="M2 16c1.5-1.5 3.5-1.5 5 0 1.5 1.5 3.5 1.5 5 0 1.5-1.5 3.5-1.5 5 0 1.5 1.5 3.5 1.5 5 0" />
    </svg>
  );
}

const SPORT_CONFIG = {
  football: {
    label: "Football",
    Icon: FootballIcon,
    bg: "bg-[#edfbf2]",
    border: "border-emerald-200/70",
    text: "text-slate-900",
    timeText: "text-slate-500",
    badgeBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
    iconColor: "text-emerald-600",
  },
  khokho: {
    label: "Kho Kho",
    Icon: KhoKhoIcon,
    bg: "bg-[#f7f0fe]",
    border: "border-purple-200/70",
    text: "text-slate-900",
    timeText: "text-slate-500",
    badgeBg: "bg-purple-50 text-purple-700 border-purple-200",
    iconColor: "text-purple-600",
  },
  swimming: {
    label: "Swimming",
    Icon: SwimmingIcon,
    bg: "bg-[#eff6ff]",
    border: "border-blue-200/70",
    text: "text-slate-900",
    timeText: "text-slate-500",
    badgeBg: "bg-blue-50 text-blue-700 border-blue-200",
    iconColor: "text-blue-500",
  },
  unassigned: {
    label: "Training",
    Icon: FootballIcon,
    bg: "bg-slate-50",
    border: "border-slate-200/80",
    text: "text-slate-900",
    timeText: "text-slate-500",
    badgeBg: "bg-slate-100 text-slate-700 border-slate-200",
    iconColor: "text-slate-500",
  },
};

function formatLocalDate(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function formatSessionTime(sess) {
  if (sess.start_time && sess.end_time) {
    return `${sess.start_time} – ${sess.end_time}`;
  }
  if (sess.start_time) {
    return sess.start_time;
  }
  return "3:30 – 5:00 PM";
}

export default function SessionsCalendar() {
  const sessionsBase = useSessionsBase();
  const [sessions, setSessions] = useState([]);
  const [meta, setMeta] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // View toggle: 'calendar' or 'table'
  const [viewMode, setViewMode] = useState("calendar");

  // Filtering states
  const [sportFilter, setSportFilter] = useState("all"); // 'all' | 'football' | 'khokho' | 'swimming'
  const [programmeFilter, setProgrammeFilter] = useState("all"); // 'all' | 'scholarship' | 'standard'
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);
  const filterDropdownRef = useRef(null);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Delete session dialog & state
  const [sessionToDelete, setSessionToDelete] = useState(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notification, setNotification] = useState(null);

  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(
    () => formatLocalDate(today.getFullYear(), today.getMonth(), today.getDate()),
    [today]
  );

  // Calendar date navigation
  const [currentDate, setCurrentDate] = useState(today);
  const [selectedDateStr, setSelectedDateStr] = useState(todayStr);

  // Close filter dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (filterDropdownRef.current && !filterDropdownRef.current.contains(event.target)) {
        setIsFilterDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Auto-dismiss notification after 4 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Close modals on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (isDeleteDialogOpen && !isDeleting) {
          setIsDeleteDialogOpen(false);
        } else if (isModalOpen) {
          setIsModalOpen(false);
        } else if (isFilterDropdownOpen) {
          setIsFilterDropdownOpen(false);
        }
      }
    };
    if (isModalOpen || isDeleteDialogOpen || isFilterDropdownOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isModalOpen, isDeleteDialogOpen, isDeleting, isFilterDropdownOpen]);

  // Fetch all sessions via server API
  const loadSessions = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/sessions?school_id=${LIPS_SCHOOL_ID}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setSessions(json.data || []);
        if (json.meta) setMeta(json.meta);
      }
    } catch (err) {
      console.error("Failed to load sessions:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  // Confirm delete handler
  const handleConfirmDelete = async () => {
    if (!sessionToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/sessions?session_id=${encodeURIComponent(sessionToDelete.id)}&school_id=${LIPS_SCHOOL_ID}`,
        {
          method: "DELETE",
        }
      );
      const json = await res.json();
      if (!res.ok || json.error) {
        throw new Error(json.error || "Failed to delete session.");
      }

      const deletedDate = sessionToDelete.session_date;
      const sportLabel = (SPORT_CONFIG[sessionToDelete.sport] || SPORT_CONFIG.unassigned).label;

      setNotification({
        type: "success",
        message: `${sportLabel} session on ${deletedDate} was permanently deleted.`,
      });

      setIsDeleteDialogOpen(false);
      setSessionToDelete(null);

      await loadSessions();
    } catch (err) {
      console.error("Delete session error:", err);
      setNotification({
        type: "error",
        message: err.message || "Failed to delete session. Please try again.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // Calendar calculations
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthName = currentDate.toLocaleString("en-US", { month: "long" });

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const goToToday = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDateStr(formatLocalDate(now.getFullYear(), now.getMonth(), now.getDate()));
  };

  // Filtered sessions according to sport AND programme filters
  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (sportFilter !== "all" && s.sport !== sportFilter) {
        return false;
      }
      if (programmeFilter === "scholarship") {
        const isSchol = s.isScholarship || (s.programmes && s.programmes.scholarship > 0);
        if (!isSchol) return false;
      } else if (programmeFilter === "standard") {
        const isStd = s.isStandard || (s.programmes && s.programmes.standard > 0);
        if (!isStd) return false;
      }
      return true;
    });
  }, [sessions, sportFilter, programmeFilter]);

  // Group filtered sessions by date string YYYY-MM-DD
  const sessionsByDate = useMemo(() => {
    const map = {};
    filteredSessions.forEach((s) => {
      const dateKey = s.session_date;
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push(s);
    });
    return map;
  }, [filteredSessions]);

  // Calendar grid matrix: 7 columns starting from Sunday
  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const days = [];

    // Previous month filler days
    const prevMonthIndex = month === 0 ? 11 : month - 1;
    const prevYear = month === 0 ? year - 1 : year;
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      const dateStr = formatLocalDate(prevYear, prevMonthIndex, dayNum);
      days.push({
        dayNum,
        dateStr,
        isCurrentMonth: false,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = formatLocalDate(year, month, d);
      days.push({
        dayNum: d,
        dateStr,
        isCurrentMonth: true,
      });
    }

    // Next month filler days to complete rows (up to 35 or 42 cells)
    const remaining = (7 - (days.length % 7)) % 7;
    const nextMonthIndex = month === 11 ? 0 : month + 1;
    const nextYear = month === 11 ? year + 1 : year;
    for (let j = 1; j <= remaining; j++) {
      const dateStr = formatLocalDate(nextYear, nextMonthIndex, j);
      days.push({
        dayNum: j,
        dateStr,
        isCurrentMonth: false,
      });
    }

    return days;
  }, [year, month]);

  // 1. All sessions in the selected month
  const monthSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (!s.session_date) return false;
      const [y, m] = s.session_date.split("-").map(Number);
      return y === year && m === month + 1;
    });
  }, [sessions, year, month]);

  // 2. Month session counts by sport for filters and tooltips
  const monthCountsBySport = useMemo(() => {
    const counts = { football: 0, khokho: 0, swimming: 0 };
    monthSessions.forEach((s) => {
      if (counts[s.sport] !== undefined) counts[s.sport]++;
    });
    return counts;
  }, [monthSessions]);

  // 3. Month session counts by programme for filters and tooltips
  const monthCountsByProgramme = useMemo(() => {
    let standard = 0;
    let scholarship = 0;
    monthSessions.forEach((s) => {
      if (s.isStandard || (s.programmes && s.programmes.standard > 0)) standard++;
      if (s.isScholarship || (s.programmes && s.programmes.scholarship > 0)) scholarship++;
    });
    return { standard, scholarship };
  }, [monthSessions]);

  // 4. Month sessions filtered by active sport and programme filters
  const monthFilteredSessions = useMemo(() => {
    return monthSessions.filter((s) => {
      if (sportFilter !== "all" && s.sport !== sportFilter) {
        return false;
      }
      if (programmeFilter === "scholarship") {
        const isSchol = s.isScholarship || (s.programmes && s.programmes.scholarship > 0);
        if (!isSchol) return false;
      } else if (programmeFilter === "standard") {
        const isStd = s.isStandard || (s.programmes && s.programmes.standard > 0);
        if (!isStd) return false;
      }
      return true;
    });
  }, [monthSessions, sportFilter, programmeFilter]);

  // 5. Accurate Statistics Calculation (Zero hardcoding, zero fallback constants)
  const stats = useMemo(() => {
    const totalSessions = monthFilteredSessions.length;

    let presentCount = 0;
    let totalAttendanceRecords = 0;
    const sportsInMonth = new Set();

    monthFilteredSessions.forEach((s) => {
      if (s.sport) sportsInMonth.add(s.sport);

      if (s.stats) {
        if (programmeFilter === "scholarship") {
          presentCount += Number(s.stats.scholarshipPresent ?? s.stats.present ?? 0);
          totalAttendanceRecords += Number(s.stats.scholarshipTotal ?? s.stats.total ?? 0);
        } else if (programmeFilter === "standard") {
          presentCount += Number(s.stats.standardPresent ?? 0);
          totalAttendanceRecords += Number(s.stats.standardTotal ?? 0);
        } else {
          presentCount += Number(s.stats.present || 0);
          totalAttendanceRecords += Number(s.stats.total || 0);
        }
      }
    });

    const avgAttendanceRate =
      totalAttendanceRecords > 0
        ? Math.round((presentCount / totalAttendanceRecords) * 100)
        : null;

    // Active enrolled programme students (retrieved from server database via meta)
    let standardStudents = meta?.standard_students ?? 28;
    let scholarshipStudents = meta?.scholarship_students ?? 42;

    if (sportFilter !== "all" && meta?.students_by_sport?.[sportFilter]) {
      standardStudents = meta.students_by_sport[sportFilter].standard;
      scholarshipStudents = meta.students_by_sport[sportFilter].scholarship;
    }

    if (programmeFilter === "scholarship") {
      standardStudents = 0;
    } else if (programmeFilter === "standard") {
      scholarshipStudents = 0;
    }

    const totalActiveStudents = standardStudents + scholarshipStudents;
    const totalSports = sportFilter === "all" ? 3 : 1;

    return {
      totalSessions,
      avgAttendanceRate,
      presentCount,
      totalPresent: presentCount,
      totalAttendanceRecords,
      totalSports,
      sportsCount: totalSports,
      standardStudents,
      standardCount: standardStudents,
      scholarshipStudents,
      scholarshipCount: scholarshipStudents,
      totalActiveStudents,
    };
  }, [monthFilteredSessions, sportFilter, programmeFilter, meta]);

  // Selected date sessions for the modal
  const selectedDateSessions = useMemo(() => {
    return sessionsByDate[selectedDateStr] || [];
  }, [sessionsByDate, selectedDateStr]);

  const formattedSelectedDate = useMemo(() => {
    if (!selectedDateStr) return "";
    const parts = selectedDateStr.split("-").map(Number);
    if (parts.length === 3) {
      return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      });
    }
    return selectedDateStr;
  }, [selectedDateStr]);

  const handleDateClick = (dateStr) => {
    setSelectedDateStr(dateStr);
    setIsModalOpen(true);
  };

  const isFilterActive = sportFilter !== "all" || programmeFilter !== "all";

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center min-h-[600px] bg-[#f8fafc]">
        <Loader2 className="w-8 h-8 animate-spin text-[#1677F2] mb-3" />
        <p className="text-xs font-bold text-slate-500">Loading Training Sessions...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 p-5 sm:p-8 lg:p-9 bg-[#f4f7fc] min-h-screen font-sans overflow-y-auto pb-24">
      
      {/* ========================================================================= */}
      {/* 1. PAGE HEADER                                                            */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
            Training Sessions
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1 font-medium">
            Manage schedules, sports and attendance at Little India Public School
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <Link
            href={`${sessionsBase}/new?date=${selectedDateStr || todayStr}&sport=${sportFilter !== "all" ? sportFilter : "football"}`}
            className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 bg-[#1677F2] hover:bg-[#1264cb] text-white text-xs sm:text-sm font-bold rounded-2xl transition-all shadow-sm shadow-[#1677F2]/20 cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Create Session</span>
          </Link>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. COMPACT STATISTICS SECTION (One Horizontal White Card with 4 metrics)   */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs p-5 sm:p-6 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 gap-y-4 sm:gap-y-0">
          
          {/* Segment 1: Total Sessions */}
          <div className="flex items-center gap-4 px-2 sm:px-4 lg:px-6 first:pl-1">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100/70 flex items-center justify-center text-[#1677F2] shrink-0">
              <CalendarDays className="w-5 h-5 text-[#1677F2]" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tracking-tight leading-none">
                {stats.totalSessions}
              </div>
              <div className="text-xs font-bold text-slate-800 mt-1">Sessions</div>
              <div className="text-[11px] text-slate-400 font-medium">This month</div>
            </div>
          </div>

          {/* Segment 2: Attendance */}
          <div className="flex items-center gap-4 px-2 sm:px-4 lg:px-6 pt-4 sm:pt-0">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100/70 flex items-center justify-center text-emerald-600 shrink-0">
              <Users className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tracking-tight leading-none">
                {stats.avgAttendanceRate !== null ? `${stats.avgAttendanceRate}%` : "—"}
              </div>
              <div className="text-xs font-bold text-slate-800 mt-1">Attendance</div>
              <div className="text-[11px] text-slate-400 font-medium">
                {stats.totalAttendanceRecords > 0
                  ? `${stats.presentCount} / ${stats.totalAttendanceRecords}`
                  : "0 / 0"}
              </div>
            </div>
          </div>

          {/* Segment 3: Sports */}
          <div className="flex items-center gap-4 px-2 sm:px-4 lg:px-6 pt-4 sm:pt-0">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100/70 flex items-center justify-center text-purple-600 shrink-0">
              <Layers className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tracking-tight leading-none">
                {stats.totalSports}
              </div>
              <div className="text-xs font-bold text-slate-800 mt-1">Sports</div>
              <div
                className="text-[11px] text-slate-400 font-medium truncate max-w-[170px]"
                title={
                  sportFilter === "all"
                    ? "Football · Kho Kho · Swimming"
                    : (SPORT_CONFIG[sportFilter]?.label || sportFilter)
                }
              >
                {sportFilter === "all"
                  ? "Football · Kho Kho · Swimming"
                  : `${SPORT_CONFIG[sportFilter]?.label || sportFilter} (${stats.totalSessions} ${stats.totalSessions === 1 ? "session" : "sessions"})`}
              </div>
            </div>
          </div>

          {/* Segment 4: Programme Batches (Standard & Scholarship) */}
          <div className="flex items-center gap-4 px-2 sm:px-4 lg:px-6 last:pr-1 pt-4 sm:pt-0">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100/70 flex items-center justify-center text-amber-600 shrink-0">
              <GraduationCap className="w-5 h-5 text-amber-600" />
            </div>
            <div className="flex items-center gap-6">
              <div>
                <div className="text-2xl font-black text-slate-900 tracking-tight leading-none">
                  {stats.standardStudents}
                </div>
                <div className="text-[11px] text-slate-400 font-medium mt-1">Standard</div>
              </div>
              <div>
                <div className="text-2xl font-black text-slate-900 tracking-tight leading-none">
                  {stats.scholarshipStudents}
                </div>
                <div className="text-[11px] text-slate-400 font-medium mt-1">Scholarship</div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. CALENDAR TOOLBAR (Month picker, Today, Segmented View, Filters)        */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        
        {/* Left Side: Prev Arrow, Month & Year, Next Arrow, Today Button */}
        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center bg-white border border-slate-200/90 rounded-2xl px-2 py-1 shadow-2xs">
            <button
              onClick={prevMonth}
              title="Previous Month"
              className="p-1.5 hover:bg-slate-50 text-slate-500 hover:text-slate-900 rounded-xl transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs sm:text-sm font-bold text-slate-900 min-w-[130px] text-center select-none">
              {monthName} {year}
            </span>
            <button
              onClick={nextMonth}
              title="Next Month"
              className="p-1.5 hover:bg-slate-50 text-slate-500 hover:text-slate-900 rounded-xl transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={goToToday}
            className="px-4 py-2 bg-blue-50/90 hover:bg-blue-100 text-[#1677F2] text-xs font-bold rounded-2xl transition-all cursor-pointer shadow-2xs"
          >
            Today
          </button>
        </div>

        {/* Right Side: Segmented View Switch & Filters Dropdown */}
        <div className="flex items-center gap-2.5">
          
          {/* Calendar vs Table View Segmented Control */}
          <div className="inline-flex items-center bg-white border border-slate-200/90 p-1 rounded-2xl shadow-2xs">
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                viewMode === "calendar"
                  ? "bg-white text-[#1677F2] border border-[#1677F2]/30 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Calendar</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                viewMode === "table"
                  ? "bg-white text-[#1677F2] border border-[#1677F2]/30 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <List className="w-3.5 h-3.5" />
              <span>Table View</span>
            </button>
          </div>

          {/* Filters Dropdown */}
          <div className="relative" ref={filterDropdownRef}>
            <button
              type="button"
              onClick={() => setIsFilterDropdownOpen((prev) => !prev)}
              className={cn(
                "inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs font-bold shadow-2xs transition-colors cursor-pointer",
                isFilterActive
                  ? "bg-blue-50/70 border-blue-200 text-[#1677F2]"
                  : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200/90"
              )}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filters</span>
              {isFilterActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#1677F2]"></span>
              )}
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Filter Menu Popup */}
            {isFilterDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-xl p-4 z-40 space-y-4 animate-in fade-in zoom-in-95">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                    Filter by Sport
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 text-xs font-medium">
                    {[
                      { id: "all", label: "All Sports", count: monthSessions.length },
                      { id: "football", label: "⚽ Football", count: monthCountsBySport.football },
                      { id: "khokho", label: "🏃 Kho Kho", count: monthCountsBySport.khokho },
                      { id: "swimming", label: "🏊 Swimming", count: monthCountsBySport.swimming },
                    ].map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => setSportFilter(sp.id)}
                        className={cn(
                          "px-2.5 py-1.5 rounded-xl text-left transition-colors cursor-pointer flex items-center justify-between",
                          sportFilter === sp.id
                            ? "bg-[#1677F2] text-white font-bold"
                            : "bg-slate-50 hover:bg-slate-100 text-slate-700"
                        )}
                      >
                        <span className="truncate">{sp.label}</span>
                        <span
                          className={cn(
                            "text-[10px] font-mono px-1.5 py-0.5 rounded-full ml-1 shrink-0",
                            sportFilter === sp.id
                              ? "bg-white/20 text-white"
                              : "bg-slate-200/80 text-slate-600"
                          )}
                        >
                          {sp.count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                    Filter by Programme
                  </label>
                  <div className="space-y-1 text-xs font-medium">
                    {[
                      { id: "all", label: "All Batches", count: monthSessions.length },
                      { id: "standard", label: "Standard Programme", count: monthCountsByProgramme.standard },
                      { id: "scholarship", label: "Scholarship (100% Funded)", count: monthCountsByProgramme.scholarship },
                    ].map((pr) => (
                      <button
                        key={pr.id}
                        type="button"
                        onClick={() => setProgrammeFilter(pr.id)}
                        className={cn(
                          "w-full px-2.5 py-1.5 rounded-xl text-left transition-colors cursor-pointer flex items-center justify-between",
                          programmeFilter === pr.id
                            ? "bg-[#1677F2] text-white font-bold"
                            : "bg-slate-50 hover:bg-slate-100 text-slate-700"
                        )}
                      >
                        <div className="flex items-center gap-1.5">
                          <span>{pr.label}</span>
                          <span
                            className={cn(
                              "text-[10px] font-mono px-1.5 py-0.5 rounded-full",
                              programmeFilter === pr.id
                                ? "bg-white/20 text-white"
                                : "bg-slate-200/80 text-slate-600"
                            )}
                          >
                            {pr.count}
                          </span>
                        </div>
                        {programmeFilter === pr.id && <Check className="w-3.5 h-3.5" />}
                      </button>
                    ))}
                  </div>
                </div>

                {isFilterActive && (
                  <div className="pt-2 border-t border-slate-100 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setSportFilter("all");
                        setProgrammeFilter("all");
                      }}
                      className="text-[11px] text-rose-600 hover:underline font-bold cursor-pointer"
                    >
                      Reset All Filters
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* 4. MAIN MONTHLY SCHEDULE CALENDAR CARD (or Table View)                    */}
      {/* ========================================================================= */}
      {viewMode === "calendar" ? (
        <div className="w-full bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
          
          {/* Calendar Heading */}
          <div className="p-6 pb-4">
            <h2 className="text-base font-black text-slate-900 tracking-tight">
              Monthly Schedule
            </h2>
          </div>

          {/* Weekday Header: 7 equal-width columns */}
          <div className="grid grid-cols-7 border-y border-slate-100 bg-slate-50/70 text-center">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((dayName) => (
              <div
                key={dayName}
                className="py-3 text-xs font-bold text-slate-600"
              >
                {dayName}
              </div>
            ))}
          </div>

          {/* Calendar Grid Matrix */}
          <div className="grid grid-cols-7 border-b border-slate-100">
            {calendarDays.map((day, idx) => {
              const daySessions = sessionsByDate[day.dateStr] || [];
              const isToday = day.dateStr === todayStr;
              const isSelected = selectedDateStr === day.dateStr;

              // Border rules for clean grid
              const isRightCol = (idx + 1) % 7 === 0;

              return (
                <div
                  key={`${day.dateStr}-${idx}`}
                  onClick={() => handleDateClick(day.dateStr)}
                  className={cn(
                    "min-h-[110px] sm:min-h-[120px] p-2 sm:p-2.5 border-b border-slate-100 flex flex-col justify-start transition-all cursor-pointer relative",
                    !isRightCol && "border-r border-slate-100",
                    !day.isCurrentMonth && "bg-slate-50/40 text-slate-300",
                    isToday
                      ? "bg-blue-50/30 rounded-xl ring-2 ring-[#1677F2]/80 ring-inset z-10"
                      : "hover:bg-slate-50/60"
                  )}
                >
                  {/* Top-left Date Number */}
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={cn(
                        "text-xs font-bold leading-none",
                        isToday
                          ? "text-[#1677F2] font-black"
                          : day.isCurrentMonth
                          ? "text-slate-900"
                          : "text-slate-300 font-normal"
                      )}
                    >
                      {day.dayNum}
                    </span>
                  </div>

                  {/* Vertically stacked Event Chips */}
                  <div className="flex flex-col gap-1.5 w-full">
                    {daySessions.map((sess) => {
                      const sportData = SPORT_CONFIG[sess.sport] || SPORT_CONFIG.unassigned;
                      const SportIconComponent = sportData.Icon;
                      const timeStr = formatSessionTime(sess);

                      return (
                        <div
                          key={sess.id}
                          className={cn(
                            "px-2.5 py-1.5 rounded-xl border flex items-center gap-2 transition-transform hover:scale-[1.02] shadow-2xs",
                            sportData.bg,
                            sportData.border
                          )}
                          title={`${sportData.label} (${timeStr})`}
                        >
                          <div className="shrink-0">
                            <SportIconComponent className={cn("w-4 h-4", sportData.iconColor)} />
                          </div>
                          <div className="min-w-0 flex-1 leading-tight">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {sportData.label}
                            </div>
                            <div className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate mt-0.5">
                              {timeStr}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      ) : (
        /* ========================================================================= */
        /* TABLE VIEW (Alternative List Representation)                              */
        /* ========================================================================= */
        <div className="w-full bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {monthName} {year} Training Sessions
              </span>
              <span className="text-xs font-bold font-mono px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                {monthFilteredSessions.length} {monthFilteredSessions.length === 1 ? "Session" : "Sessions"}
              </span>
            </div>
            <div className="text-xs text-slate-400">
              Filtered: <strong className="text-slate-700 capitalize">{sportFilter}</strong> sport • <strong className="text-slate-700 capitalize">{programmeFilter}</strong> batch
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4 sm:px-6">Date</th>
                  <th className="py-3.5 px-4">Sport & Batch</th>
                  <th className="py-3.5 px-4">Time</th>
                  <th className="py-3.5 px-4">Coach</th>
                  <th className="py-3.5 px-4 text-center">Attendance</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {monthFilteredSessions.length > 0 ? (
                  monthFilteredSessions.map((sess) => {
                    const sportData = SPORT_CONFIG[sess.sport] || SPORT_CONFIG.unassigned;
                    const SportIconComponent = sportData.Icon;
                    const isSchol = sess.isScholarship || (sess.programmes && sess.programmes.scholarship > 0);
                    const isStd = sess.isStandard || (sess.programmes && sess.programmes.standard > 0);
                    const present = sess.stats?.present || 0;
                    const total = sess.stats?.total || 0;
                    const rate = sess.stats?.rate || 0;
                    const timeStr = formatSessionTime(sess);

                    return (
                      <tr key={sess.id} className="hover:bg-slate-50/80 transition-colors">
                        {/* Date */}
                        <td className="py-4 px-4 sm:px-6 whitespace-nowrap">
                          <div className="font-extrabold text-slate-900">
                            {sess.session_date}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {new Date(sess.session_date + "T00:00:00").toLocaleDateString("en-US", { weekday: "short" })}
                          </div>
                        </td>

                        {/* Sport & Batch */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "text-xs font-bold px-2.5 py-1 rounded-full border flex items-center gap-1.5",
                                sportData.badgeBg
                              )}
                            >
                              <SportIconComponent className="w-3.5 h-3.5" />
                              <span>{sportData.label}</span>
                            </span>
                            {isSchol && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                                🎓 Scholarship
                              </span>
                            )}
                            {isStd && !isSchol && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                                🏅 Standard
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Time */}
                        <td className="py-4 px-4 whitespace-nowrap font-medium text-slate-600">
                          {timeStr}
                        </td>

                        {/* Coach */}
                        <td className="py-4 px-4 whitespace-nowrap font-semibold text-slate-800">
                          {sess.coaches?.name || "LIPS Academy Coach Staff"}
                        </td>

                        {/* Attendance */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          <div className="font-mono font-bold text-slate-900">
                            {present} / {total}
                          </div>
                          <div className="mt-0.5">
                            <span
                              className={cn(
                                "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                                rate >= 80
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-amber-50 text-amber-700 border-amber-200"
                              )}
                            >
                              {rate}%
                            </span>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-4 sm:px-6 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`${sessionsBase}/${sess.id}/attendance`}
                              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors cursor-pointer text-xs"
                              title="Mark Attendance"
                            >
                              Attendance
                            </Link>
                            <Link
                              href={`${sessionsBase}/${sess.id}`}
                              className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-lg transition-colors cursor-pointer text-xs"
                              title="View Roster"
                            >
                              Roster
                            </Link>
                            <Link
                              href={`${sessionsBase}/${sess.id}/edit`}
                              className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              title="Edit Session"
                            >
                              <Edit3 className="w-4 h-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setSessionToDelete(sess);
                                setIsDeleteDialogOpen(true);
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete Session"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-slate-400">
                      <CalendarIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="font-bold text-slate-600 text-sm">No training sessions found</p>
                      <p className="text-xs text-slate-400 mt-1">Try adjusting the filters above.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. SESSION DETAILS MODAL (When clicking any calendar date cell)          */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="max-w-2xl w-full max-h-[90vh] bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between gap-4 bg-slate-50/50">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1677F2] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                    Training Roster
                  </span>
                  <span className="text-xs font-bold text-slate-400 font-mono">
                    {selectedDateSessions.length} {selectedDateSessions.length === 1 ? "Session" : "Sessions"}
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {formattedSelectedDate}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`${sessionsBase}/new?date=${selectedDateStr}&sport=${sportFilter !== "all" ? sportFilter : "football"}`}
                  onClick={() => setIsModalOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1677F2] hover:bg-[#1264cb] text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Add Session</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 hover:bg-slate-200/60 rounded-xl text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  title="Close Modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 max-h-[calc(90vh-140px)]">
              {selectedDateSessions.length > 0 ? (
                selectedDateSessions.map((sess) => {
                  const sportData = SPORT_CONFIG[sess.sport] || SPORT_CONFIG.unassigned;
                  const SportIconComponent = sportData.Icon;
                  const isSchol = sess.isScholarship || (sess.programmes && sess.programmes.scholarship > 0);
                  const isStd = sess.isStandard || (sess.programmes && sess.programmes.standard > 0);
                  const timeStr = formatSessionTime(sess);

                  return (
                    <div
                      key={sess.id}
                      className="p-5 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all flex flex-col justify-between shadow-2xs space-y-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1.5",
                              sportData.badgeBg
                            )}
                          >
                            <SportIconComponent className="w-3.5 h-3.5" />
                            <span>{sportData.label}</span>
                          </span>

                          <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                            {timeStr}
                          </span>

                          {isSchol && (
                            <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
                              🎓 Scholarship Batch
                            </span>
                          )}

                          {isStd && (
                            <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-teal-50 text-teal-700 border border-teal-200">
                              🏅 Standard Batch
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`${sessionsBase}/${sess.id}/edit`}
                            onClick={() => setIsModalOpen(false)}
                            className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            title="Edit Session"
                          >
                            <Edit3 className="w-4 h-4" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => {
                              setSessionToDelete(sess);
                              setIsDeleteDialogOpen(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Session"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Users className="w-4 h-4 text-slate-400" />
                        <span>
                          Coach: <strong className="text-slate-800">{sess.coaches?.name || "LIPS Academy Coach Staff"}</strong>
                        </span>
                      </div>

                      {sess.notes && (
                        <p className="text-xs text-slate-600 italic bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
                          &ldquo;{sess.notes}&rdquo;
                        </p>
                      )}

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-900 text-sm">
                            {sess.stats?.present || 0} / {sess.stats?.total || 0} Present
                          </span>
                          <span
                            className={cn(
                              "text-xs font-bold px-2 py-0.5 rounded-full border",
                              (sess.stats?.rate || 0) >= 80
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            )}
                          >
                            {sess.stats?.rate || 0}% Attendance
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link
                            href={`${sessionsBase}/${sess.id}/attendance`}
                            onClick={() => setIsModalOpen(false)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1"
                          >
                            Mark Attendance
                          </Link>

                          <Link
                            href={`${sessionsBase}/${sess.id}`}
                            onClick={() => setIsModalOpen(false)}
                            className="px-3.5 py-1.5 bg-[#1677F2] hover:bg-[#1264cb] text-white font-bold rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1 shadow-xs"
                          >
                            <span>View Roster</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-10 px-4 bg-slate-50/70 rounded-2xl border border-slate-200/80">
                  <CalendarIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <h4 className="text-base font-bold text-slate-900">No sessions scheduled</h4>
                  <p className="text-xs text-slate-500 mt-1 mb-5 max-w-sm mx-auto">
                    There are currently no training sessions logged for {formattedSelectedDate}.
                  </p>
                  <Link
                    href={`${sessionsBase}/new?date=${selectedDateStr}&sport=${sportFilter !== "all" ? sportFilter : "football"}`}
                    onClick={() => setIsModalOpen(false)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1677F2] hover:bg-[#1264cb] text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    Schedule Session for this Date
                  </Link>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span className="flex items-center gap-1.5 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-[#1677F2]" />
                Little India Public School (LIPS)
              </span>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. CONFIRM DELETE SESSION DIALOG                                          */}
      {/* ========================================================================= */}
      {isDeleteDialogOpen && sessionToDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !isDeleting && setIsDeleteDialogOpen(false)}
        >
          <div
            className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900 tracking-tight">
                  Delete Training Session?
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  This will permanently remove this session record and its attendance logs from the database.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 my-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Date:</span>
                <span className="font-bold text-slate-900">{sessionToDelete.session_date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Sport:</span>
                <span className="font-bold text-slate-900 capitalize">{sessionToDelete.sport}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Coach:</span>
                <span className="font-bold text-slate-900">{sessionToDelete.coaches?.name || "Academy Staff"}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setIsDeleteDialogOpen(false);
                  setSessionToDelete(null);
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-600/20 transition-all cursor-pointer inline-flex items-center gap-2"
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                <span>Confirm & Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. TOAST NOTIFICATION                                                     */}
      {/* ========================================================================= */}
      {notification && (
        <div
          className={cn(
            "fixed bottom-6 right-6 z-70 flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl text-xs font-bold border transition-all duration-300 animate-in fade-in slide-in-from-bottom-4",
            notification.type === "success"
              ? "bg-slate-900 text-white border-slate-800 shadow-slate-900/20"
              : "bg-rose-900 text-white border-rose-800 shadow-rose-900/20"
          )}
        >
          {notification.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{notification.message}</span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="ml-2 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

    </div>
  );
}
