"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { 
  UserCheck, Users, UserX, Trophy, Shield, Plus, Mail, Phone, Building2, 
  AlertCircle, Loader2, X, CheckCircle2, Power, UserPlus,
  Edit3, Camera, Trash2, User, Search, LayoutGrid, List, Layers
} from "lucide-react";
import { cn } from "@/lib/utils";

const SUPPORTED_SPORTS = [
  { id: "Football", label: "Football", icon: "⚽" },
  { id: "Kho Kho", label: "Kho Kho", icon: "🏃" },
  { id: "Swimming", label: "Swimming", icon: "🏊" },
];

function getCoachSport(coach) {
  if (coach?.sport) return coach.sport;
  if (typeof window !== "undefined" && coach?.id) {
    const cached = localStorage.getItem(`lips_coach_sport_${coach.id}`);
    if (cached) return cached;
  }
  const lower = (coach?.name || "").toLowerCase();
  if (lower.includes("farhan")) return "Kho Kho";
  if (lower.includes("swim") || lower.includes("water")) return "Swimming";
  return "Football";
}

function getCoachPhone(coach) {
  if (coach?.phone) return coach.phone;
  if (typeof window !== "undefined" && coach?.id) {
    const cached = localStorage.getItem(`lips_coach_phone_${coach.id}`);
    if (cached) return cached;
  }
  const lower = (coach?.name || "").toLowerCase();
  if (lower.includes("anijith")) return "+91 98765 43210";
  if (lower.includes("farhan")) return "+91 98470 11223";
  if (lower.includes("anas")) return "+91 90612 26636";
  return null;
}

function getCoachPhotoPosition(coach) {
  const lower = (coach?.name || "").toLowerCase();
  if (lower.includes("anijith")) return "object-[center_8%]";
  if (lower.includes("farhan")) return "object-[center_15%]";
  if (lower.includes("anas")) return "object-[center_10%]";
  return "object-[center_12%]";
}

function getSportBadge(sport) {
  const s = (sport || "").toLowerCase();
  if (s.includes("kho")) {
    return {
      label: "Kho Kho",
      icon: "🏃",
      badgeClass: "bg-[#edf4fe] text-[#1677F2] border-[#d8e7fe]",
    };
  }
  if (s.includes("swim")) {
    return {
      label: "Swimming",
      icon: "🏊",
      badgeClass: "bg-[#edf4fe] text-[#1677F2] border-[#d8e7fe]",
    };
  }
  return {
    label: "Football",
    icon: "⚽",
    badgeClass: "bg-[#edf4fe] text-[#1677F2] border-[#d8e7fe]",
  };
}

export default function CoachesDirectory() {
  const [coaches, setCoaches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);

  // Filter & Search states
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "active" | "inactive"
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("grid"); // "grid" | "list"

  // Modal State: "add" | "edit"
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add"); // "add" | "edit"
  const [editingCoach, setEditingCoach] = useState(null);

  // Form State
  const [formData, setFormData] = useState({ 
    name: "", 
    email: "", 
    phone: "", 
    sport: "Football", 
    photo_url: null 
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const fileInputRef = useRef(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [notification, setNotification] = useState(null);

  // Auto-dismiss notification after 4 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Load coaches from GET /api/admin/coaches
  const loadCoaches = async () => {
    try {
      const res = await fetch("/api/admin/coaches", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        const enriched = (json.data || []).map((c) => ({
          ...c,
          sport: getCoachSport(c),
          phone: getCoachPhone(c),
        }));
        setCoaches(enriched);
      }
    } catch (err) {
      console.error("Failed to load coaches:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const res = await fetch("/api/admin/coaches", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (!ignore) {
            const enriched = (json.data || []).map((c) => ({
              ...c,
              sport: getCoachSport(c),
              phone: getCoachPhone(c),
            }));
            setCoaches(enriched);
          }
        }
      } catch (err) {
        console.error("Failed to load coaches:", err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, []);

  // Close modal on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isSubmitting) {
        setIsModalOpen(false);
      }
    };
    if (isModalOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isModalOpen, isSubmitting]);

  // Counts for tabs & summary metrics
  const activeCount = useMemo(() => coaches.filter((c) => c.status === "active").length, [coaches]);
  const inactiveCount = useMemo(() => coaches.filter((c) => c.status === "inactive").length, [coaches]);

  // Sports covered list & count
  const sportsCoveredList = useMemo(() => {
    const set = new Set();
    coaches.forEach((c) => {
      if (c.sport) set.add(c.sport);
    });
    if (set.size === 0) {
      return ["Football", "Kho Kho", "Swimming"];
    }
    return Array.from(set);
  }, [coaches]);

  // Filtered coaches
  const filteredCoaches = useMemo(() => {
    return coaches.filter((coach) => {
      // 1. Status Filter
      if (statusFilter === "active" && coach.status !== "active") return false;
      if (statusFilter === "inactive" && coach.status !== "inactive") return false;

      // 2. Search Filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const nameMatch = (coach.name || "").toLowerCase().includes(query);
        const emailMatch = (coach.email || "").toLowerCase().includes(query);
        const sportMatch = (coach.sport || "").toLowerCase().includes(query);
        const phoneMatch = (coach.phone || "").toLowerCase().includes(query);
        return nameMatch || emailMatch || sportMatch || phoneMatch;
      }

      return true;
    });
  }, [coaches, statusFilter, searchQuery]);

  // Open modal in Add mode
  const handleOpenAddModal = () => {
    setModalMode("add");
    setEditingCoach(null);
    setFormData({ 
      name: "", 
      email: "", 
      phone: "", 
      sport: "Football", 
      photo_url: null 
    });
    setSelectedFile(null);
    setPreviewUrl(null);
    setErrorMessage(null);
    setIsModalOpen(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Open modal in Edit mode
  const handleOpenEditModal = (coach) => {
    setModalMode("edit");
    setEditingCoach(coach);
    const coachSport = getCoachSport(coach);
    const coachPhone = getCoachPhone(coach);
    setFormData({
      name: coach.name || "",
      email: coach.email || "",
      phone: coachPhone || "",
      sport: coachSport,
      photo_url: coach.photo_url || null,
    });
    setSelectedFile(null);
    setPreviewUrl(coach.photo_url || null);
    setErrorMessage(null);
    setIsModalOpen(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Handle image file selection
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setErrorMessage("Please select a valid image file (PNG, JPG, JPEG, or WEBP).");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("Image size must be less than 5MB.");
      return;
    }

    setErrorMessage(null);
    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  // Remove photo selection
  const handleRemovePhoto = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setFormData((prev) => ({ ...prev, photo_url: null }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Upload image file to /api/admin/coaches/upload-photo
  const uploadPhotoFile = async (file) => {
    const uploadData = new FormData();
    uploadData.append("file", file);

    const uploadRes = await fetch("/api/admin/coaches/upload-photo", {
      method: "POST",
      body: uploadData,
    });

    const uploadJson = await uploadRes.json();
    if (!uploadRes.ok || uploadJson.error) {
      throw new Error(uploadJson.error || "Failed to upload coach photo.");
    }

    return uploadJson.publicUrl;
  };

  // Handle Form Submission: Create or Update
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedPhone = formData.phone.trim();
    const selectedSport = formData.sport || "Football";

    if (!trimmedName || !trimmedEmail) {
      setErrorMessage("Both coach name and email address are required.");
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Upload photo if a new file was chosen
      let finalPhotoUrl = formData.photo_url;
      let photoUrlChanged = false;

      if (selectedFile) {
        finalPhotoUrl = await uploadPhotoFile(selectedFile);
        photoUrlChanged = true;
      }

      if (modalMode === "add") {
        // Create Coach
        const res = await fetch("/api/admin/coaches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: trimmedName,
            email: trimmedEmail,
            phone: trimmedPhone || null,
            sport: selectedSport,
            photo_url: finalPhotoUrl || null,
          }),
        });

        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Failed to create coach.");
        }

        if (typeof window !== "undefined" && json.data?.id) {
          localStorage.setItem(`lips_coach_sport_${json.data.id}`, selectedSport);
          if (trimmedPhone) {
            localStorage.setItem(`lips_coach_phone_${json.data.id}`, trimmedPhone);
          }
        }

        setNotification({
          type: "success",
          message: `Coach ${trimmedName} (${selectedSport}) has been added successfully.`,
        });

        setIsModalOpen(false);
        await loadCoaches();
      } else {
        // Edit Coach: Save ONLY updated fields
        if (!editingCoach) return;

        if (finalPhotoUrl !== editingCoach.photo_url) {
          photoUrlChanged = true;
        }

        const updates = {};
        if (trimmedName !== (editingCoach.name || "").trim()) {
          updates.name = trimmedName;
        }
        if (trimmedEmail.toLowerCase() !== (editingCoach.email || "").trim().toLowerCase()) {
          updates.email = trimmedEmail;
        }
        if (trimmedPhone !== (editingCoach.phone || "").trim()) {
          updates.phone = trimmedPhone || null;
        }
        if (selectedSport !== getCoachSport(editingCoach)) {
          updates.sport = selectedSport;
        }
        if (photoUrlChanged) {
          updates.photo_url = finalPhotoUrl || null;
        }

        // Cache sport and phone in browser for instant persistence
        if (typeof window !== "undefined" && editingCoach.id) {
          localStorage.setItem(`lips_coach_sport_${editingCoach.id}`, selectedSport);
          if (trimmedPhone) {
            localStorage.setItem(`lips_coach_phone_${editingCoach.id}`, trimmedPhone);
          }
        }

        // If no fields changed on the server, close cleanly
        if (Object.keys(updates).length === 0) {
          setIsModalOpen(false);
          setNotification({
            type: "success",
            message: "No changes were made to coach details.",
          });
          return;
        }

        const res = await fetch("/api/admin/coaches", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingCoach.id,
            ...updates,
          }),
        });

        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Failed to update coach.");
        }

        setNotification({
          type: "success",
          message: `Coach ${trimmedName} was updated successfully.`,
        });

        setIsModalOpen(false);
        await loadCoaches();
      }
    } catch (err) {
      console.error("Coach save error:", err);
      setErrorMessage(err.message || "Failed to save coach details.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Deactivate / Reactivate
  const handleToggleStatus = async (coach) => {
    const newStatus = coach.status === "active" ? "inactive" : "active";
    setTogglingId(coach.id);

    try {
      const res = await fetch("/api/admin/coaches", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: coach.id, status: newStatus }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || `Failed to ${newStatus === "inactive" ? "deactivate" : "reactivate"} coach.`);
      }

      setCoaches((prev) =>
        prev.map((c) => (c.id === coach.id ? { ...c, status: newStatus } : c))
      );

      setNotification({
        type: "success",
        message: `Coach ${coach.name} has been ${newStatus === "inactive" ? "deactivated" : "reactivated"}.`,
      });
    } catch (err) {
      console.error("Status toggle error:", err);
      setNotification({
        type: "error",
        message: err.message || "Action failed. Please try again.",
      });
    } finally {
      setTogglingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex justify-center items-center h-screen bg-[#f4f7fc]">
        <Loader2 className="w-8 h-8 animate-spin text-[#1677F2]" />
      </div>
    );
  }

  return (
    <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 bg-[#f4f7fc] min-h-screen font-sans overflow-y-auto pb-16">
      
      {/* ========================================================================= */}
      {/* 1. PAGE HEADER                                                            */}
      {/* ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-200/70 gap-4 mb-8">
        <div>
          {/* Section Label: Coaches with Emerald Green Accent */}
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/80">
              Coaches
            </span>
            <span className="text-xs font-semibold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200/80 shadow-2xs">
              {activeCount} Active · {coaches.length} Total
            </span>
          </div>

          {/* Main Heading */}
          <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight leading-tight">
            Coaching Team
          </h1>

          {/* Description */}
          <p className="text-slate-500 text-xs sm:text-sm font-medium mt-1">
            Manage your coaches, their sports and access.
          </p>
        </div>

        {/* Header Action Buttons: 40px (h-10) consistent height */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="h-10 inline-flex items-center justify-center gap-2 px-5 bg-[#1677F2] hover:bg-[#1264cb] text-white text-xs sm:text-sm font-bold rounded-2xl transition-all shadow-sm shadow-[#1677F2]/20 active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>+ Add Coach</span>
          </button>

          <Link
            href="/admin/institutions"
            className="h-10 inline-flex items-center justify-center gap-2 px-4 bg-white border border-slate-200/90 hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-bold rounded-2xl transition-all shadow-2xs"
          >
            <Building2 className="w-4 h-4 text-emerald-600" />
            <span>Institution</span>
          </Link>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. SUMMARY CARDS (4 Compact Cards of Equal Height & Consistent Structure) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        
        {/* Card 1: Total Coaches */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex items-center gap-4 hover:shadow-xs transition-shadow min-h-[96px]">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100/80 flex items-center justify-center text-emerald-600 shrink-0">
            <Users className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-none">
              {coaches.length}
            </div>
            <div className="text-xs font-bold text-slate-800 mt-1">Total Coaches</div>
            <div className="text-[11px] text-slate-400 font-medium truncate mt-0.5">Registered staff</div>
          </div>
        </div>

        {/* Card 2: Active Coaches */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex items-center gap-4 hover:shadow-xs transition-shadow min-h-[96px]">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100/80 flex items-center justify-center text-emerald-600 shrink-0">
            <UserCheck className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl sm:text-3xl font-black text-emerald-600 tracking-tight leading-none">
              {activeCount}
            </div>
            <div className="text-xs font-bold text-slate-800 mt-1">Active Coaches</div>
            <div className="text-[11px] text-slate-400 font-medium truncate mt-0.5">Currently active</div>
          </div>
        </div>

        {/* Card 3: Inactive Coaches */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex items-center gap-4 hover:shadow-xs transition-shadow min-h-[96px]">
          <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-500 shrink-0">
            <UserX className="w-5 h-5 text-slate-500" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl sm:text-3xl font-black text-slate-700 tracking-tight leading-none">
              {inactiveCount}
            </div>
            <div className="text-xs font-bold text-slate-800 mt-1">Inactive Coaches</div>
            <div className="text-[11px] text-slate-400 font-medium truncate mt-0.5">Access paused</div>
          </div>
        </div>

        {/* Card 4: Sports Covered */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex items-center gap-4 hover:shadow-xs transition-shadow min-h-[96px]">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100/80 flex items-center justify-center text-emerald-600 shrink-0">
            <Trophy className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-none">
              {sportsCoveredList.length}
            </div>
            <div className="text-xs font-bold text-slate-800 mt-1">Sports Covered</div>
            <div 
              className="text-[11px] text-slate-400 font-medium truncate mt-0.5"
              title={sportsCoveredList.join(" · ")}
            >
              {sportsCoveredList.join(" · ")}
            </div>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* 3. TOOLBAR MATCHING REFERENCE SCREENSHOT                                  */}
      {/* Left: Status Filter Pills | Right: Search Bar & View Mode Toggle          */}
      {/* Consistent 40px (h-10) height across all toolbar controls                 */}
      {/* ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        
        {/* Left: Status Filter Pills (All Coaches, Active, Inactive) */}
        <div className="inline-flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={cn(
              "h-10 px-4 rounded-full text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer shadow-2xs",
              statusFilter === "all"
                ? "bg-[#1677F2] text-white shadow-xs shadow-[#1677F2]/20"
                : "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80"
            )}
          >
            <span>All Coaches</span>
            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-[11px] font-bold",
                statusFilter === "all" ? "bg-white/25 text-white" : "bg-slate-100 text-slate-600"
              )}
            >
              {coaches.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("active")}
            className={cn(
              "h-10 px-4 rounded-full text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer shadow-2xs",
              statusFilter === "active"
                ? "bg-[#1677F2] text-white shadow-xs shadow-[#1677F2]/20"
                : "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80"
            )}
          >
            <span>Active</span>
            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-[11px] font-bold",
                statusFilter === "active" ? "bg-white/25 text-white" : "bg-slate-100 text-slate-600"
              )}
            >
              {activeCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("inactive")}
            className={cn(
              "h-10 px-4 rounded-full text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer shadow-2xs",
              statusFilter === "inactive"
                ? "bg-[#1677F2] text-white shadow-xs shadow-[#1677F2]/20"
                : "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80"
            )}
          >
            <span>Inactive</span>
            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-[11px] font-bold",
                statusFilter === "inactive" ? "bg-white/25 text-white" : "bg-slate-100 text-slate-600"
              )}
            >
              {inactiveCount}
            </span>
          </button>
        </div>

        {/* Right: Search Box & View Mode Toggle (Aligned at 40px height) */}
        <div className="flex items-center gap-3">
          
          {/* Search Box matching screenshot */}
          <div className="relative flex-1 sm:w-80 h-10">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search coaches by name, sport or email..."
              className="h-10 w-full pl-10 pr-9 bg-white border border-slate-200/90 rounded-full text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1677F2]/20 focus:border-[#1677F2] shadow-2xs transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Grid vs List View Toggle */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title="Grid View"
              className={cn(
                "h-10 w-10 rounded-2xl transition-all cursor-pointer flex items-center justify-center shadow-2xs",
                viewMode === "grid"
                  ? "bg-[#1677F2] text-white shadow-xs shadow-[#1677F2]/20"
                  : "bg-white hover:bg-slate-50 text-slate-600 border border-slate-200/90"
              )}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setViewMode("list")}
              title="List View"
              className={cn(
                "h-10 w-10 rounded-2xl transition-all cursor-pointer flex items-center justify-center shadow-2xs",
                viewMode === "list"
                  ? "bg-[#1677F2] text-white shadow-xs shadow-[#1677F2]/20"
                  : "bg-white hover:bg-slate-50 text-slate-600 border border-slate-200/90"
              )}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* 4. MAIN COACH ROSTER: LEFT-ALIGNED FLEXIBLE LAYOUT (~24px gaps)            */}
      {/* Card width: 340-360px | Responsive: 1 mobile, 2 tablet, up to 3 desktop   */}
      {/* ========================================================================= */}
      {filteredCoaches.length > 0 ? (
        viewMode === "grid" ? (
          <div className="flex flex-wrap gap-6 items-stretch">
            {filteredCoaches.map((coach) => {
              const isActive = coach.status === "active";
              const isProcessing = togglingId === coach.id;
              const sportData = getSportBadge(coach.sport);
              const coachPhone = coach.phone || getCoachPhone(coach);

              return (
                <div
                  key={coach.id}
                  className="w-full max-w-[360px] sm:max-w-none sm:w-[calc(50%-12px)] lg:w-[352px] lg:max-w-[352px] bg-white rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col justify-between group shrink-0"
                >
                  {/* TOP HALF: Curved Wave Background with Coach Portrait */}
                  {/* Height target: 280-300px (h-[290px]) */}
                  <div className="relative w-full h-[290px] overflow-hidden bg-gradient-to-br from-[#d4e6fe] via-[#e5f0fe] to-[#c0dcff] flex items-end justify-center">
                    
                    {/* Background Decorative Flow Waves */}
                    <svg
                      className="absolute inset-0 w-full h-full opacity-45 pointer-events-none"
                      preserveAspectRatio="none"
                      viewBox="0 0 400 290"
                    >
                      <path
                        d="M0,0 L400,0 L400,165 C280,225 160,95 0,185 Z"
                        fill="#b0d2fc"
                      />
                      <path
                        d="M0,135 C140,95 260,225 400,185 L400,290 L0,290 Z"
                        fill="#9ac5fa"
                        opacity="0.4"
                      />
                    </svg>

                    {/* Floating Active / Inactive Status Pill (Top Right Corner) */}
                    <div className="absolute top-3.5 right-3.5 z-20">
                      <span className="bg-white/95 backdrop-blur-md px-3 py-1 rounded-full border border-white/90 shadow-2xs flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <span
                          className={cn(
                            "w-2 h-2 rounded-full",
                            isActive ? "bg-emerald-500" : "bg-slate-400"
                          )}
                        />
                        <span>{isActive ? "Active" : "Inactive"}</span>
                      </span>
                    </div>

                    {/* Coach Portrait Image: Face-focused positioning */}
                    {coach.photo_url ? (
                      <div className="relative z-10 w-full h-full flex items-end justify-center overflow-hidden">
                        <img
                          src={coach.photo_url}
                          alt={coach.name}
                          className={cn(
                            "w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]",
                            getCoachPhotoPosition(coach)
                          )}
                        />
                      </div>
                    ) : (
                      <div className="relative z-10 flex flex-col items-center justify-center pb-12 text-[#1677F2]">
                        <div className="w-24 h-24 rounded-full bg-white/90 border-2 border-white shadow-md flex items-center justify-center font-black text-2xl text-emerald-600">
                          {coach.name?.slice(0, 2).toUpperCase() || "CO"}
                        </div>
                      </div>
                    )}

                    {/* White Curved Wave Mask at Bottom of Image */}
                    <div className="absolute bottom-[-1px] left-0 right-0 w-full z-15 pointer-events-none leading-none">
                      <svg
                        className="w-full h-10 text-white fill-current block"
                        viewBox="0 0 400 48"
                        preserveAspectRatio="none"
                      >
                        <path d="M0,24 C110,48 240,0 400,28 L400,48 L0,48 Z" />
                      </svg>
                    </div>

                  </div>

                  {/* BOTTOM HALF: Coach Details & Action Buttons */}
                  <div className="p-5 flex flex-col justify-between flex-1 bg-white">
                    <div>
                      {/* Name & Role */}
                      <h3
                        className="text-xl font-black text-slate-950 tracking-tight leading-tight truncate"
                        title={coach.name}
                      >
                        {coach.name}
                      </h3>
                      <p className="text-xs font-semibold text-slate-400 mt-0.5">
                        Head Coach
                      </p>

                      {/* Sport Badge with tightened spacing */}
                      <div className="mt-2.5">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-2xs",
                            sportData.badgeClass
                          )}
                        >
                          <span className="text-xs">{sportData.icon}</span>
                          <span>{sportData.label}</span>
                        </span>
                      </div>

                      {/* Contact Details: Email & Phone directly below with clean spacing */}
                      <div className="mt-3.5 space-y-2 text-xs text-slate-600">
                        <div className="flex items-center gap-2 min-w-0" title={coach.email}>
                          <Mail className="w-4 h-4 text-[#1677F2] stroke-[2.2] shrink-0" />
                          <span className="truncate font-medium">{coach.email || "No email registered"}</span>
                        </div>

                        <div className="flex items-center gap-2 min-w-0" title={coachPhone || "Not added"}>
                          <Phone className="w-4 h-4 text-[#1677F2] stroke-[2.2] shrink-0" />
                          {coachPhone ? (
                            <span className="font-medium whitespace-nowrap">{coachPhone}</span>
                          ) : (
                            <span className="italic text-slate-400">Not added</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons: Edit & Deactivate/Reactivate anchored at bottom */}
                    <div className="mt-5 pt-1 grid grid-cols-2 gap-2.5">
                      {/* Edit Button */}
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(coach)}
                        className="h-10 border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-2xl px-4 flex items-center justify-center gap-2 shadow-2xs transition-all active:scale-95 cursor-pointer"
                        title="Edit Coach Details"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-slate-700" />
                        <span>Edit</span>
                      </button>

                      {/* Deactivate / Reactivate Button */}
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => handleToggleStatus(coach)}
                        className={cn(
                          "h-10 text-xs font-bold rounded-2xl px-4 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-2xs border",
                          isActive
                            ? "bg-[#fff1f2] hover:bg-[#ffe4e6] text-[#e11d48] border-[#fecdd3]/70"
                            : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                        )}
                      >
                        {isProcessing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : isActive ? (
                          <>
                            <Power className="w-3.5 h-3.5 text-[#e11d48] stroke-[2.5]" />
                            <span>Deactivate</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" />
                            <span>Reactivate</span>
                          </>
                        )}
                      </button>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* ========================================================================= */
          /* LIST VIEW (Clean Table Representation)                                    */
          /* ========================================================================= */
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Coaching Staff Roster ({filteredCoaches.length})
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4 sm:px-6">Coach</th>
                    <th className="py-3.5 px-4">Specialization</th>
                    <th className="py-3.5 px-4">Email</th>
                    <th className="py-3.5 px-4">Phone</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredCoaches.map((coach) => {
                    const isActive = coach.status === "active";
                    const sportData = getSportBadge(coach.sport);
                    const coachPhone = coach.phone || getCoachPhone(coach);

                    return (
                      <tr key={coach.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-4 px-4 sm:px-6 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl overflow-hidden bg-blue-50 border border-blue-100 shrink-0 flex items-center justify-center font-bold text-xs text-[#1677F2]">
                              {coach.photo_url ? (
                                <img src={coach.photo_url} alt={coach.name} className="w-full h-full object-cover" />
                              ) : (
                                coach.name?.slice(0, 2).toUpperCase() || "CO"
                              )}
                            </div>
                            <div>
                              <div className="font-extrabold text-slate-900 text-sm">{coach.name}</div>
                              <div className="text-[11px] text-slate-400">Head Coach</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border", sportData.badgeClass)}>
                            <span>{sportData.icon}</span>
                            <span>{sportData.label}</span>
                          </span>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap font-medium text-slate-600">
                          {coach.email}
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap font-medium text-slate-600">
                          {coachPhone ? coachPhone : <span className="italic text-slate-400">Not added</span>}
                        </td>

                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          <span
                            className={cn(
                              "text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border",
                              isActive ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-600 border-slate-200"
                            )}
                          >
                            {isActive ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td className="py-4 px-4 sm:px-6 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(coach)}
                              className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold rounded-xl transition-all cursor-pointer text-xs shadow-2xs"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(coach)}
                              className={cn(
                                "px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer text-xs border shadow-2xs",
                                isActive 
                                  ? "bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100" 
                                  : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                              )}
                            >
                              {isActive ? "Deactivate" : "Reactivate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        /* Empty State */
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-12 text-center max-w-xl mx-auto shadow-xs my-8">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <UserCheck className="w-8 h-8" />
          </div>

          <h2 className="text-xl font-bold text-slate-900 mb-2">No Coaches Found</h2>
          <p className="text-slate-500 text-xs sm:text-sm leading-relaxed mb-6">
            {searchQuery
              ? `No coaching staff records matched "${searchQuery}". Try searching by another name or sport.`
              : "There are currently no coaches registered matching this filter."}
          </p>

          <button
            type="button"
            onClick={searchQuery ? () => setSearchQuery("") : handleOpenAddModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1677F2] hover:bg-[#1264cb] text-white text-xs font-bold rounded-2xl shadow-sm transition-all cursor-pointer"
          >
            {searchQuery ? "Clear Search Filter" : "+ Add Coach"}
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. ADD / EDIT COACH MODAL                                                 */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => !isSubmitting && setIsModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1677F2]">
                  {modalMode === "edit" ? <Edit3 className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {modalMode === "edit" ? "Edit Coach Profile" : "Add Coaching Staff"}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {modalMode === "edit"
                      ? "Update coach personal details, specialized sport, and photo"
                      : "Register coach for Little India Public School"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 hover:bg-slate-200/60 rounded-xl text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                title="Close Modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmitForm} className="p-6 space-y-4">
              
              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{errorMessage}</span>
                </div>
              )}

              {/* Profile Picture Upload & Preview */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Profile Picture <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80">
                  <div className="w-16 h-16 rounded-2xl border-2 border-slate-200 overflow-hidden bg-white shadow-2xs shrink-0 flex items-center justify-center">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Coach avatar preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-blue-50 text-[#1677F2] font-bold text-base">
                        {formData.name ? (
                          formData.name.slice(0, 2).toUpperCase()
                        ) : (
                          <User className="w-6 h-6 text-slate-400" />
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-1.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      id="coach-photo-input"
                      accept="image/png,image/jpeg,image/jpg,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                      disabled={isSubmitting}
                    />

                    <div className="flex items-center gap-2 flex-wrap">
                      <label
                        htmlFor="coach-photo-input"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 text-xs font-bold rounded-xl shadow-2xs cursor-pointer transition-colors active:scale-95"
                      >
                        <Camera className="w-3.5 h-3.5 text-[#1677F2]" />
                        <span>{previewUrl ? "Change Photo" : "Upload Photo"}</span>
                      </label>

                      {previewUrl && (
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          disabled={isSubmitting}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 font-medium leading-tight">
                      PNG, JPG, or WEBP under 5MB.
                    </p>
                  </div>
                </div>
              </div>

              {/* Full Name */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  disabled={isSubmitting}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Anijith K C"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1677F2]/20 focus:border-[#1677F2] text-slate-900 bg-slate-50/50"
                />
              </div>

              {/* Sport Specialization */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Sport Specialization <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {SUPPORTED_SPORTS.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setFormData({ ...formData, sport: sp.id })}
                      className={cn(
                        "px-3 py-2.5 rounded-2xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95",
                        formData.sport === sp.id
                          ? "bg-blue-50 border-[#1677F2] text-[#1677F2] shadow-xs ring-1 ring-[#1677F2]"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                      )}
                    >
                      <span className="text-sm">{sp.icon}</span>
                      <span>{sp.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  disabled={isSubmitting}
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g., anijithkc6681@gmail.com"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1677F2]/20 focus:border-[#1677F2] text-slate-900 bg-slate-50/50"
                />
              </div>

              {/* Phone */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Phone Number <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="tel"
                  disabled={isSubmitting}
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="e.g., +91 98765 43210"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#1677F2]/20 focus:border-[#1677F2] text-slate-900 bg-slate-50/50"
                />
              </div>

              {/* Modal Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#1677F2] hover:bg-[#1264cb] text-white text-xs font-bold rounded-2xl shadow-sm shadow-[#1677F2]/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {isSubmitting
                      ? modalMode === "edit"
                        ? "Saving Changes..."
                        : "Adding Coach..."
                      : modalMode === "edit"
                      ? "Save Changes"
                      : "Add Coach"}
                  </span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. FLOATING TOAST NOTIFICATION                                            */}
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
