"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  LayoutGrid,
  List,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import AthleteNavbar from "@/components/athletes/AthleteNavbar";
import AthleteFooter from "@/components/athletes/AthleteFooter";
import AthleteFifaCard from "@/components/athletes/AthleteFifaCard";
import { getPlayerProfileUrl } from "@/lib/playerSlug";

function AthletesDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Read initial params
  const initialProgramme = searchParams.get("programme") || "all";
  const initialSport = searchParams.get("sport") || "all";
  const initialAge = searchParams.get("age") || "all";
  const initialGender = searchParams.get("gender") || "all";
  const initialSearch = searchParams.get("search") || "";
  const initialSort = searchParams.get("sort") || "rating";
  const initialPage = parseInt(searchParams.get("page") || "1", 10);

  // Filters State
  const [programmeFilter, setProgrammeFilter] = useState(initialProgramme);
  const [sportFilter, setSportFilter] = useState(initialSport);
  const [ageFilter, setAgeFilter] = useState(initialAge);
  const [genderFilter, setGenderFilter] = useState(initialGender);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [sortOption, setSortOption] = useState(initialSort);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [viewMode, setViewMode] = useState("grid"); // 'grid' | 'list'

  // Accordions Collapse State
  const [programmeOpen, setProgrammeOpen] = useState(true);
  const [sportOpen, setSportOpen] = useState(true);
  const [ageOpen, setAgeOpen] = useState(true);
  const [genderOpen, setGenderOpen] = useState(true);

  // Data State (initialized to 0 — populated strictly from backend API)
  const [athletes, setAthletes] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 8, total: 0, totalPages: 1 });
  const [filterCounts, setFilterCounts] = useState({
    programme: { all: 0, scholarship: 0, standard: 0 },
    sport: { all: 0, football: 0, swimming: 0, khokho: 0, badminton: 0 },
    age: { all: 0, u10: 0, u12: 0, u14: 0, u16: 0 },
    gender: { all: 0, boys: 0, girls: 0 },
  });
  const [loading, setLoading] = useState(true);

  // Fetch athletes
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    params.set("programme", programmeFilter);
    if (sportFilter !== "all") params.set("sport", sportFilter);
    if (ageFilter !== "all") params.set("age", ageFilter);
    if (genderFilter !== "all") params.set("gender", genderFilter);
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    if (sortOption) params.set("sort", sortOption);
    params.set("page", String(currentPage));
    params.set("limit", "8");

    (async () => {
      if (active) setLoading(true);
      try {
        const res = await fetch(`/api/athletes?${params.toString()}`);
        if (res.ok && active) {
          const json = await res.json();
          setAthletes(json.athletes || []);
          if (json.pagination) setPagination(json.pagination);
          if (json.filterCounts) setFilterCounts(json.filterCounts);
        }
      } catch (err) {
        console.error("Failed to load athletes:", err);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [programmeFilter, sportFilter, ageFilter, genderFilter, searchQuery, sortOption, currentPage]);

  // Clear all filters
  const handleClearFilters = () => {
    setProgrammeFilter("all");
    setSportFilter("all");
    setAgeFilter("all");
    setGenderFilter("all");
    setSearchQuery("");
    setSortOption("rating");
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-[#f3f7f4] text-slate-900 font-sans flex flex-col selection:bg-[#c8e632] selection:text-slate-950">
      {/* 1. Header Navbar */}
      <AthleteNavbar />

      <main className="flex-1 pb-20">
        {/* 2. COMPACT PAGE HERO BANNER */}
        <section className="relative bg-[#072417] text-white py-8 sm:py-14 overflow-hidden border-b border-emerald-900/60">
          {/* Background image overlay */}
          <div
            className="pointer-events-none absolute inset-0 -z-10 bg-cover bg-center opacity-40 mix-blend-luminosity"
            style={{
              backgroundImage: "url('/header.png')",
              backgroundPosition: "center 35%",
            }}
          />
          <div className="pointer-events-none absolute inset-0 -z-5 bg-gradient-to-r from-[#04160c] via-[#072417]/90 to-transparent" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="max-w-2xl space-y-2 sm:space-y-3">
              <div className="inline-flex items-center gap-2">
                <span className="w-2.5 h-0.5 bg-[#c8e632] rounded-full" />
                <span className="text-[11px] font-black uppercase tracking-widest text-[#c8e632]">
                  Athlete Discovery
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white">
                Discover Our Athletes
              </h1>

              <p className="text-xs sm:text-base text-emerald-100/90 leading-relaxed font-medium">
                Tap any athlete card to view their official sporting passport, ratings, and physical profile.
              </p>
            </div>
          </div>
        </section>

        {/* 3. MAIN DIRECTORY LAYOUT: DESKTOP SIDEBAR + MOBILE QUICK PILLS + GRID */}
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-5 sm:pt-10">
          <div className="flex flex-col lg:flex-row items-start gap-6 lg:gap-8">
            
            {/* ============================================================== */}
            {/* LEFT SIDEBAR: DESKTOP FILTERS ONLY (Hidden on Mobile!)         */}
            {/* ============================================================== */}
            <aside className="hidden lg:block lg:w-64 xl:w-72 shrink-0 space-y-5">
              <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-6">
                
                {/* Filters Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
                  <div className="flex items-center gap-2 text-slate-900 font-black text-sm tracking-tight">
                    <Filter className="w-4 h-4 text-[#78a816]" />
                    <span>Filters</span>
                  </div>
                </div>

                {/* 0. Programme Filter Accordion (Scholarship Students Only) */}
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setProgrammeOpen(!programmeOpen)}
                    className="flex items-center justify-between w-full text-xs font-black uppercase tracking-wider text-slate-800 hover:text-slate-950 cursor-pointer"
                  >
                    <span>Programme</span>
                    {programmeOpen ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                  </button>

                  {programmeOpen && (
                    <div className="space-y-1 pt-1">
                      {[
                        {
                          key: "all",
                          label: "All Football",
                          count: filterCounts.programme?.all ?? 0,
                        },
                        {
                          key: "scholarship",
                          label: "Scholarship",
                          count: filterCounts.programme?.scholarship ?? 0,
                        },
                        {
                          key: "standard",
                          label: "Standard Batch",
                          count: filterCounts.programme?.standard ?? 0,
                        },
                      ].map((item) => {
                        const active = programmeFilter === item.key;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => {
                              setProgrammeFilter(item.key);
                              setCurrentPage(1);
                            }}
                            className={cn(
                              "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer text-left",
                              active
                                ? "bg-[#e8f6bb] text-emerald-950 font-black border border-[#c8e632]/80"
                                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            )}
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={cn(
                                  "w-4 h-4 rounded-md flex items-center justify-center text-[10px] border transition-colors",
                                  active ? "bg-[#18442a] text-[#c8e632] border-[#18442a]" : "border-slate-300 bg-white"
                                )}
                              >
                                {active && "✓"}
                              </span>
                              <span>{item.label}</span>
                            </div>
                            <span className="text-[11px] font-semibold text-slate-400">
                              ({item.count})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 1. Sport Filter Accordion */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setSportOpen(!sportOpen)}
                    className="flex items-center justify-between w-full text-xs font-black uppercase tracking-wider text-slate-800 hover:text-slate-950 cursor-pointer"
                  >
                    <span>Sport</span>
                    {sportOpen ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                  </button>

                  {sportOpen && (
                    <div className="space-y-1 pt-1">
                      {[
                        { key: "all", label: "All Sports", count: filterCounts.sport?.all ?? 0 },
                        { key: "football", label: "Football", count: filterCounts.sport?.football ?? 0 },
                        { key: "swimming", label: "Swimming", count: filterCounts.sport?.swimming ?? 0 },
                      ].map((item) => {
                        const active = sportFilter === item.key;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => {
                              setSportFilter(item.key);
                              setCurrentPage(1);
                            }}
                            className={cn(
                              "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer text-left",
                              active
                                ? "bg-[#e8f6bb] text-emerald-950 font-black border border-[#c8e632]/80"
                                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            )}
                          >
                            <div className="flex items-center gap-2.5">
                              <span className={cn(
                                "w-4 h-4 rounded-md flex items-center justify-center text-[10px] border transition-colors",
                                active ? "bg-[#18442a] text-[#c8e632] border-[#18442a]" : "border-slate-300 bg-white"
                              )}>
                                {active && "✓"}
                              </span>
                              <span>{item.label}</span>
                            </div>
                            <span className="text-[11px] font-semibold text-slate-400">
                              ({item.count})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 2. Age Category Filter Accordion */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setAgeOpen(!ageOpen)}
                    className="flex items-center justify-between w-full text-xs font-black uppercase tracking-wider text-slate-800 hover:text-slate-950 cursor-pointer"
                  >
                    <span>Age Category</span>
                    {ageOpen ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                  </button>

                  {ageOpen && (
                    <div className="space-y-1 pt-1">
                      {[
                        { key: "all", label: "All Categories", count: filterCounts.age?.all ?? 0 },
                        { key: "u10", label: "U10", count: filterCounts.age?.u10 ?? 0 },
                        { key: "u12", label: "U12", count: filterCounts.age?.u12 ?? 0 },
                        { key: "u14", label: "U14", count: filterCounts.age?.u14 ?? 0 },
                        { key: "u16", label: "U16", count: filterCounts.age?.u16 ?? 0 },
                      ].map((item) => {
                        const active = ageFilter === item.key;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => {
                              setAgeFilter(item.key);
                              setCurrentPage(1);
                            }}
                            className={cn(
                              "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer text-left",
                              active
                                ? "bg-[#e8f6bb] text-emerald-950 font-black border border-[#c8e632]/80"
                                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            )}
                          >
                            <div className="flex items-center gap-2.5">
                              <span className={cn(
                                "w-4 h-4 rounded-md flex items-center justify-center text-[10px] border transition-colors",
                                active ? "bg-[#18442a] text-[#c8e632] border-[#18442a]" : "border-slate-300 bg-white"
                              )}>
                                {active && "✓"}
                              </span>
                              <span>{item.label}</span>
                            </div>
                            <span className="text-[11px] font-semibold text-slate-400">
                              ({item.count})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 3. Gender Filter Accordion */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setGenderOpen(!genderOpen)}
                    className="flex items-center justify-between w-full text-xs font-black uppercase tracking-wider text-slate-800 hover:text-slate-950 cursor-pointer"
                  >
                    <span>Gender</span>
                    {genderOpen ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                  </button>

                  {genderOpen && (
                    <div className="space-y-1 pt-1">
                      {[
                        { key: "all", label: "All", count: filterCounts.gender?.all ?? 0 },
                        { key: "boys", label: "Boys", count: filterCounts.gender?.boys ?? 0 },
                        { key: "girls", label: "Girls", count: filterCounts.gender?.girls ?? 0 },
                      ].map((item) => {
                        const active = genderFilter === item.key;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => {
                              setGenderFilter(item.key);
                              setCurrentPage(1);
                            }}
                            className={cn(
                              "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer text-left",
                              active
                                ? "bg-[#e8f6bb] text-emerald-950 font-black border border-[#c8e632]/80"
                                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            )}
                          >
                            <div className="flex items-center gap-2.5">
                              <span className={cn(
                                "w-4 h-4 rounded-md flex items-center justify-center text-[10px] border transition-colors",
                                active ? "bg-[#18442a] text-[#c8e632] border-[#18442a]" : "border-slate-300 bg-white"
                              )}>
                                {active && "✓"}
                              </span>
                              <span>{item.label}</span>
                            </div>
                            <span className="text-[11px] font-semibold text-slate-400">
                              ({item.count})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Clear Filters Button */}
                <div className="pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-2xs transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                    <span>Clear Filters</span>
                  </button>
                </div>

              </div>
            </aside>

            {/* ============================================================== */}
            {/* RIGHT CONTENT AREA: SEARCH & CARDS GRID */}
            {/* ============================================================== */}
            <div className="flex-1 w-full space-y-6">
              
              {/* Top Control Bar: Search + Mobile Quick Filter Chips + Sort + Grid/List View */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  {/* Search athletes input */}
                  <div className="relative flex-1 sm:max-w-md">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Search athletes by name..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200/90 rounded-2xl text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#c8e632]/40 focus:border-[#78a816] shadow-2xs transition-all"
                    />
                  </div>

                  {/* Right controls: Total count + Sort dropdown + View Mode */}
                  <div className="flex items-center justify-between sm:justify-end gap-2.5">
                    <span className="text-xs font-extrabold text-slate-600 shrink-0 tabular-nums">
                      {pagination.total} Athletes
                    </span>

                    <div className="flex items-center gap-2">
                      {/* Sort Dropdown */}
                      <div className="relative">
                        <select
                          value={sortOption}
                          onChange={(e) => setSortOption(e.target.value)}
                          className="appearance-none bg-white border border-slate-200/90 rounded-xl pl-3 pr-7 py-2 text-xs font-bold text-slate-800 shadow-2xs focus:outline-none cursor-pointer"
                        >
                          <option value="rating">Top Rated</option>
                          <option value="name">Name (A–Z)</option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>

                      {/* Grid / List View Toggle */}
                      <div className="flex items-center gap-1 bg-white border border-slate-200/90 p-1 rounded-xl shadow-2xs">
                        <button
                          type="button"
                          onClick={() => setViewMode("grid")}
                          className={cn(
                            "p-1.5 rounded-lg transition-colors cursor-pointer",
                            viewMode === "grid" ? "bg-[#c8e632] text-slate-950 font-bold" : "text-slate-400 hover:text-slate-700"
                          )}
                          title="Grid View"
                        >
                          <LayoutGrid className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode("list")}
                          className={cn(
                            "p-1.5 rounded-lg transition-colors cursor-pointer",
                            viewMode === "list" ? "bg-[#c8e632] text-slate-950 font-bold" : "text-slate-400 hover:text-slate-700"
                          )}
                          title="List View"
                        >
                          <List className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Mobile-Only Quick Filter Chips (Sport + Programme + Age + Gender in 1 Horizontal Scroll Row) */}
                <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                  {[
                    { key: "all", label: "All Sports" },
                    { key: "football", label: "Football" },
                    { key: "swimming", label: "Swimming" },
                  ].map((sp) => {
                    const active = sportFilter === sp.key;
                    return (
                      <button
                        key={sp.key}
                        type="button"
                        onClick={() => {
                          setSportFilter(sp.key);
                          setCurrentPage(1);
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors shrink-0 cursor-pointer",
                          active
                            ? "bg-[#0284c7] text-white border-[#0284c7]"
                            : "bg-white text-slate-700 border-slate-200"
                        )}
                      >
                        {sp.label}
                      </button>
                    );
                  })}

                  <span className="h-4 w-px bg-slate-300 shrink-0 mx-0.5" />

                  {[
                    { key: "all", label: "All Batches" },
                    { key: "scholarship", label: "Scholarship" },
                    { key: "standard", label: "Standard" },
                  ].map((prog) => {
                    const active = programmeFilter === prog.key;
                    return (
                      <button
                        key={prog.key}
                        type="button"
                        onClick={() => {
                          setProgrammeFilter(prog.key);
                          setCurrentPage(1);
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors shrink-0 cursor-pointer",
                          active
                            ? "bg-[#18442a] text-[#c8e632] border-[#18442a]"
                            : "bg-white text-slate-700 border-slate-200"
                        )}
                      >
                        {prog.label}
                      </button>
                    );
                  })}

                  <span className="h-4 w-px bg-slate-300 shrink-0 mx-0.5" />

                  {[
                    { key: "all", label: "All Ages" },
                    { key: "u10", label: "U10" },
                    { key: "u12", label: "U12" },
                    { key: "u14", label: "U14" },
                    { key: "u16", label: "U16" },
                  ].map((item) => {
                    const active = ageFilter === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setAgeFilter(item.key);
                          setCurrentPage(1);
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors shrink-0 cursor-pointer",
                          active
                            ? "bg-[#061523] text-white border-[#061523]"
                            : "bg-white text-slate-700 border-slate-200"
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}

                  <span className="h-4 w-px bg-slate-300 shrink-0 mx-0.5" />

                  {[
                    { key: "all", label: "All" },
                    { key: "boys", label: "Boys" },
                    { key: "girls", label: "Girls" },
                  ].map((g) => {
                    const active = genderFilter === g.key;
                    return (
                      <button
                        key={g.key}
                        type="button"
                        onClick={() => {
                          setGenderFilter(g.key);
                          setCurrentPage(1);
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors shrink-0 cursor-pointer",
                          active
                            ? "bg-[#05b292] text-[#061523] border-[#05b292]"
                            : "bg-white text-slate-700 border-slate-200"
                        )}
                      >
                        {g.label}
                      </button>
                    );
                  })}

                  {(ageFilter !== "all" || genderFilter !== "all" || searchQuery) && (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="px-2.5 py-1.5 rounded-full text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {/* Athletes Cards Grid (4 columns) */}
              {loading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 py-8">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <div
                      key={i}
                      className="aspect-[1/1.42] rounded-3xl bg-slate-200/70 border border-slate-200 animate-shimmer relative overflow-hidden"
                    />
                  ))}
                </div>
              ) : athletes.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4 my-8">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-xl">
                    🔍
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    No athletes found matching criteria
                  </h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Try adjusting your sport or age filters, or clear search queries to see all enrolled athletes.
                  </p>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="px-5 py-2.5 rounded-full bg-[#c8e632] text-slate-950 text-xs font-bold hover:bg-[#d8f542] transition-colors"
                  >
                    Reset All Filters
                  </button>
                </div>
              ) : viewMode === "list" ? (
                <div className="space-y-3">
                  {athletes.map((athlete) => (
                    <Link
                      key={athlete.id}
                      href={getPlayerProfileUrl(athlete)}
                      className="flex items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-[#05b292] shadow-2xs transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-[#061523] overflow-hidden shrink-0 flex items-center justify-center text-white font-black">
                          {athlete.photo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={athlete.photo_url}
                              alt={athlete.name}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            athlete.name?.charAt(0) || "A"
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-black text-slate-950 truncate">
                            {athlete.name}
                          </div>
                          <div className="text-xs font-medium text-slate-500">
                            {athlete.sport_label || "Football"}
                            {athlete.position ? ` · ${athlete.position}` : ""}
                            {athlete.age_category ? ` · ${athlete.age_category}` : ""}
                          </div>
                        </div>
                      </div>
                      <div className="px-3 py-1 rounded-xl bg-[#061523] text-[#fae18c] text-xs font-black tabular-nums shrink-0">
                        {athlete.rating ?? "—"} OVR
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                  {athletes.map((athlete) => (
                    <AthleteFifaCard
                      key={athlete.id}
                      athlete={athlete}
                      className="w-full"
                    />
                  ))}
                </div>
              )}

              {/* Pagination Controls */}
              {pagination.totalPages > 1 && (
                <div className="pt-10 flex items-center justify-center gap-2">
                  {/* Prev Button */}
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="w-9 h-9 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 flex items-center justify-center text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  {/* Page Numbers */}
                  {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((num) => {
                    const active = num === currentPage;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setCurrentPage(num)}
                        className={cn(
                          "w-9 h-9 rounded-2xl text-xs font-black shadow-2xs transition-all cursor-pointer flex items-center justify-center",
                          active
                            ? "bg-[#c8e632] text-slate-950 border border-[#b8f038]"
                            : "bg-white border border-slate-200 hover:border-slate-300 text-slate-700"
                        )}
                      >
                        {num}
                      </button>
                    );
                  })}

                  {/* Next Button */}
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))}
                    disabled={currentPage === pagination.totalPages}
                    className="w-9 h-9 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 flex items-center justify-center text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

            </div>

          </div>
        </div>
      </main>

      {/* 4. Footer */}
      <AthleteFooter />
    </div>
  );
}

export default function AthletesDirectoryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f3f7f4] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#78a816]" />
        </div>
      }
    >
      <AthletesDirectoryContent />
    </Suspense>
  );
}

