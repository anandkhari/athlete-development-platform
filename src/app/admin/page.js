"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  RefreshCw,
  AlertTriangle,
  RotateCcw,
  Sliders,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Bell,
  Camera,
  Loader2,
  ImagePlus,
} from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { cn } from "@/lib/utils";
import { useInstitution } from "@/context/InstitutionContext";
import { OverviewStrip } from "@/components/admin/dashboard/OverviewStrip";
import { FeesSection } from "@/components/admin/dashboard/FeesSection";
import { CoachesSection } from "@/components/admin/dashboard/CoachesSection";
import { DashboardSkeleton } from "@/components/admin/dashboard/DashboardSkeleton";

function getSchoolInitials(name = "") {
  const words = (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "SC";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export default function AdminDashboardPage() {
  const { schoolId, institution, refreshContext } = useInstitution();
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const getDefaultMonth = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  };

  const defaultMonth = getDefaultMonth();
  const [month, setMonth] = useState(defaultMonth);
  const [lastSelectedMonth, setLastSelectedMonth] = useState(defaultMonth);
  const [programme, setProgramme] = useState("all");
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const isAllTime = month.toLowerCase() === "all";

  // Month picker input reference
  const monthInputRef = useRef(null);

  const handleOpenMonthPicker = () => {
    try {
      if (month === "all") {
        setMonth(lastSelectedMonth);
      }
      if (monthInputRef.current) {
        if (typeof monthInputRef.current.showPicker === "function") {
          monthInputRef.current.showPicker();
        } else {
          monthInputRef.current.focus();
        }
      }
    } catch {
      monthInputRef.current?.focus();
    }
  };

  const fetchDashboardData = useCallback(async (isBackground = false) => {
    if (!schoolId) return;
    if (!isBackground && data === null) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError(null);

    try {
      const url = `/api/admin/dashboard?school_id=${encodeURIComponent(schoolId)}&month=${encodeURIComponent(month)}&programme=${encodeURIComponent(programme)}`;
      const res = await fetch(url, { cache: "no-store" });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || `HTTP error ${res.status}`);
      }

      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
      setError(err.message || "Failed to load dashboard metrics");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [schoolId, month, programme, data]);

  useEffect(() => {
    if (!schoolId) return;
    let ignore = false;
    async function load() {
      if (data === null) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setError(null);

      try {
        const url = `/api/admin/dashboard?school_id=${encodeURIComponent(schoolId)}&month=${encodeURIComponent(month)}&programme=${encodeURIComponent(programme)}`;
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          throw new Error(errJson.error || `HTTP error ${res.status}`);
        }
        const json = await res.json();
        if (!ignore) setData(json);
      } catch (err) {
        if (!ignore) setError(err.message || "Failed to load dashboard metrics");
      } finally {
        if (!ignore) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [schoolId, month, programme]);

  const programmeOptions = [
    { id: "all", label: "All Programmes" },
    { id: "scholarship", label: "Scholarship" },
    { id: "standard", label: "Standard" },
  ];

  const formattedMonthLabel = useMemo(() => {
    if (isAllTime) return "All Time";
    try {
      const [y, m] = month.split("-");
      const d = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
      return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    } catch {
      return month;
    }
  }, [month, isAllTime]);

  const activeMonthLabel = useMemo(() => {
    try {
      const target = isAllTime ? lastSelectedMonth : month;
      const [y, m] = target.split("-");
      const d = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
      return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    } catch {
      return lastSelectedMonth;
    }
  }, [isAllTime, lastSelectedMonth, month]);

  const selectedProgrammeLabel =
    programmeOptions.find((p) => p.id === programme)?.label || "All Programmes";

  const activeInst = data?.meta?.institution || institution;
  const institutionName = activeInst?.name || "Institution Dashboard";
  const institutionCode = activeInst?.institution_code || "ACAD";
  const institutionCity =
    [activeInst?.city, activeInst?.district].filter(Boolean).join(", ") || "Main Campus";
  const institutionLogo = activeInst?.logo_url || null;
  const isLittleIndia =
    institutionCode === "LIPS-37" ||
    activeInst?.id === "bf5fe0b1-4942-494c-be60-a02a44d54da0";

  const handleHeaderLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !schoolId) return;
    setIsUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("school_id", schoolId);
      const res = await fetch("/api/admin/institutions/upload-logo", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to upload school logo.");
      }
      await refreshContext();
      await fetchDashboardData(true);
    } catch (err) {
      alert(err.message);
    } finally {
      setIsUploadingLogo(false);
      e.target.value = "";
    }
  };

  return (
    <div className="flex-1 p-4 sm:p-7 lg:p-8 bg-[#f4f7fc] min-h-screen font-sans overflow-y-auto">
      {/* 1. TOP ATHLETIC HEADER BANNER */}
      
<header className="relative isolate mb-6 overflow-hidden rounded-[24px] border border-blue-100/70 bg-[#edf5ff] ">

  {/* Full-width background image (Little India campus photo only for LIPS-37; clean athletic banner for all other schools) */}
  {isLittleIndia ? (
    <>
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-cover bg-center"
        style={{
          backgroundImage: "url('/header.png')",
          backgroundPosition: "center 38%",
        }}
      />
      <div className="pointer-events-none absolute inset-0 -z-[5] bg-gradient-to-r from-white/75 via-white/35 to-white/5" />
      <div className="pointer-events-none absolute inset-0 -z-[5] bg-gradient-to-b from-white/10 via-transparent to-white/30" />
    </>
  ) : (
    <>
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#eaf3ff] via-[#dbeafe] to-[#93c5fd]/55" />
      <div className="pointer-events-none absolute -right-24 -top-24 -z-[5] h-80 w-80 rounded-full bg-[#258cf4]/15 blur-3xl" />
      <div className="pointer-events-none absolute right-20 bottom-0 -z-[5] h-56 w-56 rounded-full bg-cyan-400/15 blur-2xl" />
    </>
  )}

  <div className="relative z-10 flex min-h-[280px] flex-col justify-between gap-8 px-5 py-5 sm:px-7 lg:px-8">

    {/* TOP ROW: Branding + Notifications + Profile */}
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">

      {/* Institution Branding with One-Click Logo Upload */}
      <div className="flex items-center gap-3">
        <label
          className="group relative flex h-12 w-12 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-white/80 bg-white/95 p-1 shadow-sm transition-all hover:border-blue-300 sm:h-14 sm:w-14"
          title="Click to upload or change your school logo"
        >
          {isUploadingLogo ? (
            <Loader2 className="h-5 w-5 animate-spin text-[#258cf4]" />
          ) : institutionLogo ? (
            <img
              src={institutionLogo}
              alt={institutionName}
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="text-base font-black tracking-tight text-[#258cf4] sm:text-lg">
              {getSchoolInitials(institutionName)}
            </span>
          )}

          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/65 opacity-0 transition-opacity group-hover:opacity-100">
            <Camera className="h-4 w-4 text-white" />
          </div>

          <input
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
            onChange={handleHeaderLogoUpload}
            disabled={isUploadingLogo}
            className="sr-only"
          />
        </label>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium tracking-tight text-slate-950 sm:text-base">
              {institutionName}
            </span>

            <span className="rounded-full border border-blue-200/70 bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-[#258cf4] backdrop-blur-sm">
              {institutionCode}
            </span>

            <span className="text-xs font-medium text-slate-600">
              {institutionCity}
            </span>

            <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-blue-200/80 bg-white/85 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 shadow-2xs transition-colors hover:border-[#258cf4] hover:text-[#258cf4]">
              <ImagePlus className="h-3 w-3 text-[#258cf4]" />
              <span>{institutionLogo ? "Change Logo" : "Upload Logo"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                onChange={handleHeaderLogoUpload}
                disabled={isUploadingLogo}
                className="sr-only"
              />
            </label>
          </div>

          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
            Sports &amp; Athlete Development Portal
          </p>
        </div>
      </div>

      {/* Notifications + Profile */}
      <div className="flex items-center gap-3 self-end sm:self-start">

        <button
          type="button"
          className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/80 bg-white/85 text-slate-600 shadow-sm backdrop-blur-md transition-all hover:border-blue-200 hover:text-[#258cf4]"
          title="Notifications"
        >
          <Bell className="h-4 w-4" />

          <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#258cf4] ring-2 ring-white" />
        </button>

        <div className="rounded-full border border-white/80 bg-white/90 p-0.5 shadow-sm">
          <UserButton
            afterSignOutUrl="/"
            appearance={{
              elements: {
                avatarBox: "h-9 w-9",
              },
            }}
          />
        </div>
      </div>
    </div>

    {/* SECOND ROW: Page Title + Controls */}
    <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">

      {/* Page Heading */}
      <div className="max-w-xl">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-3xl lg:text-4xl">
          Programme Overview
        </h1>

        <p className="mt-1.5 text-base font-medium leading-relaxed text-slate-600 sm:text-sm">
          {isAllTime
            ? "Cumulative training and attendance across all sessions till date"
            : `Real-time training, attendance and fee collection for ${formattedMonthLabel}`}
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2.5">

        {/* Timeframe Selector Pill (All Time vs Month) */}
        <div className="inline-flex items-center p-1 rounded-2xl border border-white/90 bg-white/85 shadow-sm backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMonth("all")}
            className={cn(
              "px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
              isAllTime
                ? "bg-[#258cf4] text-white shadow-xs"
                : "text-slate-700 hover:text-slate-950 hover:bg-white/70"
            )}
            title="View all metrics till date"
          >
            <span>All Time</span>
          </button>

          <button
            type="button"
            onClick={handleOpenMonthPicker}
            className={cn(
              "inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer relative",
              !isAllTime
                ? "bg-[#258cf4] text-white shadow-xs"
                : "text-slate-700 hover:text-slate-950 hover:bg-white/70"
            )}
            title="Choose specific month"
          >
            <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
            <span>{isAllTime ? activeMonthLabel : formattedMonthLabel}</span>
            <ChevronDown className="h-3 w-3 shrink-0 opacity-70" />
            <input
              ref={monthInputRef}
              type="month"
              value={isAllTime ? lastSelectedMonth : month}
              onChange={(e) => {
                if (e.target.value) {
                  setMonth(e.target.value);
                  setLastSelectedMonth(e.target.value);
                }
              }}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Programme Selector */}
        <div className="relative inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/90 bg-white/85 px-4 py-3 shadow-sm backdrop-blur-md transition-all hover:border-blue-200">

          <span className="text-lg text-slate-800">
            {selectedProgrammeLabel}
          </span>

          <ChevronDown className="h-6 w-6 shrink-0 text-slate-400" />

          <select
            value={programme}
            onChange={(e) => setProgramme(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            title="Filter by programme"
          >
            {programmeOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Set Month Fee */}
        <Link
          href="/admin/fees?settings=1"
          className="inline-flex items-center gap-2 rounded-2xl bg-[#258cf4] px-5 py-3 text-xs text-white shadow-md shadow-blue-500/20 transition-all hover:bg-[#1676df] active:scale-95"
          title="Set or adjust monthly fees"
        >
          <Sliders className="h-5 w-5" />
          <span className="text-sm font-bold">Set Month Fee</span>
        </Link>

        {/* Refresh */}
        <button
          type="button"
          onClick={() => fetchDashboardData(true)}
          disabled={isRefreshing || isLoading}
          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/90 bg-white/85 text-slate-600 shadow-sm backdrop-blur-md transition-all hover:border-blue-200 hover:text-[#258cf4] disabled:opacity-50"
          title="Refresh real-time data"
        >
          <RefreshCw
            className={cn(
              "h-4 w-4",
              isRefreshing && "animate-spin text-[#258cf4]"
            )}
          />
        </button>

      </div>
    </div>
  </div>
</header>


      {/* 2. MAIN DASHBOARD CONTENT */}
      {isLoading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div className="bg-white rounded-3xl border border-rose-200 p-8 text-center max-w-lg mx-auto shadow-xs my-8">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900 mb-1">
            Unable to Load Dashboard
          </h2>
          <p className="text-xs text-slate-500 mb-5 leading-relaxed">
            {error}. Please check database connection or try syncing again.
          </p>
          <button
            onClick={() => fetchDashboardData()}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1b74e4] hover:bg-[#155fc0] text-white font-bold text-xs rounded-2xl shadow-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry Query
          </button>
        </div>
      ) : (
        <div className={cn("space-y-6 transition-opacity duration-300", isRefreshing && "opacity-60")}>
          {/* Overview Strip (Unified 4-Metric Card matching the reference) */}
          <OverviewStrip
            overview={data?.overview}
            sessionsPerSport={data?.sectionAttendance?.sessionsPerSport || data?.overview?.sessionsHeld?.bySport}
            isRefreshing={isRefreshing}
            isAllTime={isAllTime}
            feeMonthLabel={activeMonthLabel}
          />

          {/* Lower 2-Column Grid: Fees Collection by Sport (2/3) + Coaches (1/3) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <FeesSection
                data={data?.sectionFees}
                isAllTime={isAllTime}
                feeMonthLabel={activeMonthLabel}
              />
            </div>

            <div className="lg:col-span-1">
              <CoachesSection data={data?.sectionCoaches} />
            </div>
          </div>
        </div>
      )}

      {/* Floating Refreshing Badge during background / filter transitions */}
      {isRefreshing && data && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-2 bg-slate-950/90 text-white text-xs font-bold rounded-2xl shadow-2xl backdrop-blur-md border border-white/10 animate-pulse">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#258cf4]" />
          <span>{isAllTime ? "Updating All-Time metrics..." : `Updating ${formattedMonthLabel}...`}</span>
        </div>
      )}
    </div>
  );
}
