"use client";

import React, { useState, useEffect, useMemo, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Loader2,
  User,
  GraduationCap,
  Calendar,
  Phone,
  Mail,
  Shield,
  Heart,
  UploadCloud,
  ImageIcon,
  CheckCircle2,
  AlertTriangle,
  X,
  Table as TableIcon,
  LayoutGrid,
  Edit2,
  Power,
  IndianRupee,
  FileSpreadsheet,
} from "lucide-react";
import {
  fetchPlayers,
  createPlayer,
  updatePlayer,
  deactivatePlayer,
  reactivatePlayer,
  uploadStudentPhoto,
  POSITIONS,
  GENDERS,
  GUARDIAN_RELATIONS,
  BLOOD_GROUPS,
  PRIMARY_SPORTS_OPTIONS,
  getStudentProgramme,
  syncProgrammeTag,
  calculateAge,
  formatSportName,
} from "@/lib/players";
import { cn } from "@/lib/utils";
import { StudentCards } from "@/components/admin/students/StudentCards";
import RecordPaymentDialog from "@/components/admin/fees/RecordPaymentDialog";
import ExportStudentsModal from "@/components/admin/students/ExportStudentsModal";

const LIPS_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

function getSportBadgeClass(sport) {
  const s = (sport || "").toLowerCase();
  if (s.includes("foot")) return "bg-blue-50 text-[#258cf4] border-blue-100";
  if (s.includes("kho")) return "bg-amber-50 text-amber-600 border-amber-100";
  if (s.includes("swim")) return "bg-cyan-50 text-cyan-600 border-cyan-100";
  return "bg-slate-50 text-slate-700 border-slate-200";
}

function StudentsDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // View mode from URL: "table" (default) or "cards"
  const urlView = searchParams.get("view");
  const [localView, setLocalView] = useState(urlView === "cards" ? "cards" : "table");
  const viewMode = (urlView === "cards" || urlView === "table") ? urlView : localView;

  const handleViewChange = (mode) => {
    setLocalView(mode);
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", mode);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  // Filter States
  const [searchTerm, setSearchTerm] = useState("");
  const [filterSport, setFilterSport] = useState("all"); // 'all' | 'football' | 'khokho' | 'swimming'
  const [filterProgramme, setFilterProgramme] = useState("all"); // 'all' | 'scholarship' | 'standard'
  const [filterStatus, setFilterStatus] = useState("active"); // 'active' (default) | 'inactive' | 'all'

  // Data State
  const [players, setPlayers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create"); // "create" | "edit"
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [activeFormTab, setActiveFormTab] = useState("demographics"); // 'demographics' | 'athletic' | 'guardian' | 'medical'

  // Photo Upload State
  const photoInputRef = useRef(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoUploadError, setPhotoUploadError] = useState("");

  // Deactivate Modal State
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [isDeactivating, setIsDeactivating] = useState(false);

  // Payment Modal State
  const [paymentStudent, setPaymentStudent] = useState(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  // Export Modal State
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const handleOpenPayment = (player) => {
    setPaymentStudent(player);
    setIsPaymentModalOpen(true);
  };

  const handlePaymentSuccess = (result) => {
    const payment = result?.data || result?.payment;
    const studentId = payment?.player_id || paymentStudent?.id;
    const newTotalPaid = result?.financials?.total_paid;
    if (studentId) {
      setPlayers((prev) =>
        prev.map((p) =>
          p.id === studentId
            ? { ...p, total_paid: newTotalPaid ?? ((Number(p.total_paid) || 0) + Number(payment?.amount || 0)) }
            : p
        )
      );
    }
    setNotification({
      type: "success",
      message: result?.message || `Payment recorded successfully for ${paymentStudent?.name || "student"}.`,
    });
  };

  // Notification Toast
  const [notification, setNotification] = useState(null);

  // Form Initial State
  const initialFormState = {
    name: "",
    school_id: LIPS_SCHOOL_ID,
    email: "",
    jersey_number: "",
    position: "FW",
    date_of_birth: "",
    photo_url: "",
    gender: "male",
    blood_group: "",
    medical_notes: "",
    grade_class: "",
    status: "active",
    guardian_name: "",
    guardian_relation: "Father",
    guardian_phone: "",
    guardian_email: "",
    emergency_phone: "",
    address_line: "",
    city: "",
    postal_code: "",
    primary_sport: "football",
    programme_type: "scholarship",
    tags_string: "",
    height_cm: "",
    weight_kg: "",
    measurement_date: "",
    sprint_20m: "",
    agility_t_test: "",
    endurance_distance: "",
    strength_pushups: "",
    strength_core_hold: "",
  };
  const [formData, setFormData] = useState(initialFormState);

  // Load Data
  const loadData = async (showSpinner = false) => {
    if (showSpinner) setIsLoading(true);
    const res = await fetchPlayers(LIPS_SCHOOL_ID);

    if (res.error) {
      setNotification({ type: "error", message: `Failed to load students: ${res.error}` });
    } else {
      setPlayers(res.data || []);
    }

    setIsLoading(false);
  };

  useEffect(() => {
    let ignore = false;
    async function init() {
      const res = await fetchPlayers(LIPS_SCHOOL_ID);
      if (!ignore) {
        if (res.error) {
          setNotification({ type: "error", message: `Failed to load students: ${res.error}` });
        } else {
          setPlayers(res.data || []);
        }
        setIsLoading(false);
      }
    }
    init();
    return () => {
      ignore = true;
    };
  }, []);

  // Whole Roster Active Counts (stable while filtering)
  const activePlayers = useMemo(() => {
    return players.filter((p) => p.status === "active");
  }, [players]);

  const counts = useMemo(() => {
    let football = 0;
    let khokho = 0;
    let swimming = 0;
    let scholarship = 0;
    let standard = 0;

    for (const p of activePlayers) {
      const s = String(p.primary_sport || "").toLowerCase().replace(/[\s-]/g, "");
      if (s === "football" || s === "soccer") football++;
      else if (s === "khokho") khokho++;
      else if (s === "swimming") swimming++;

      const tags = Array.isArray(p.tags)
        ? p.tags.map((t) => String(t).toLowerCase().trim())
        : [];
      if (tags.includes("scholarship")) scholarship++;
      if (tags.includes("standard batch") || tags.includes("standard")) standard++;
    }

    return {
      all: activePlayers.length,
      football,
      khokho,
      swimming,
      scholarship,
      standard,
    };
  }, [activePlayers]);

  // Filtered Players
  const filteredPlayers = useMemo(() => {
    return players.filter((player) => {
      // 1. Search filter: by student name
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch = !term || player.name?.toLowerCase().includes(term);

      // 2. Status filter: 'all', 'active', 'inactive' (default: 'active')
      const matchesStatus =
        filterStatus === "all" ||
        (filterStatus === "active" && player.status === "active") ||
        (filterStatus === "inactive" && player.status !== "active");

      // 3. Sport filter: 'all', 'football', 'khokho', 'swimming'
      let matchesSport = true;
      if (filterSport !== "all") {
        const pSport = String(player.primary_sport || "football").toLowerCase().replace(/[\s-]/g, "");
        const target = filterSport.toLowerCase().replace(/[\s-]/g, "");
        matchesSport = pSport === target;
      }

      // 4. Programme filter: 'all', 'scholarship', 'standard'
      let matchesProgramme = true;
      if (filterProgramme === "scholarship") {
        matchesProgramme =
          Array.isArray(player.tags) &&
          player.tags.some((t) => String(t).toLowerCase().trim() === "scholarship");
      } else if (filterProgramme === "standard") {
        matchesProgramme =
          Array.isArray(player.tags) &&
          player.tags.some((t) => {
            const lower = String(t).toLowerCase().trim();
            return lower === "standard batch" || lower === "standard";
          });
      }

      return matchesSearch && matchesStatus && matchesSport && matchesProgramme;
    });
  }, [players, searchTerm, filterStatus, filterSport, filterProgramme]);

  // Reset all filters when empty state button is clicked
  const handleClearFilters = () => {
    setSearchTerm("");
    setFilterSport("all");
    setFilterProgramme("all");
    setFilterStatus("all");
  };

  // Modal Open Handlers
  const handleOpenCreate = () => {
    setModalMode("create");
    setCurrentPlayer(null);
    setFormData({
      ...initialFormState,
      school_id: LIPS_SCHOOL_ID,
      primary_sport: "football",
      programme_type: "scholarship",
    });
    setFormError("");
    setPhotoUploadError("");
    setActiveFormTab("demographics");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (player) => {
    setModalMode("edit");
    setCurrentPlayer(player);
    const progInfo = getStudentProgramme(player.tags);
    setFormData({
      name: player.name || "",
      school_id: LIPS_SCHOOL_ID,
      email: player.email || "",
      jersey_number: player.jersey_number ?? "",
      position: player.position || "FW",
      date_of_birth: player.date_of_birth || "",
      photo_url: player.photo_url || "",
      gender: player.gender || "male",
      blood_group: player.blood_group || "",
      medical_notes: player.medical_notes || "",
      grade_class: player.grade_class || "",
      status: player.status || "active",
      guardian_name: player.guardian_name || "",
      guardian_relation: player.guardian_relation || "Father",
      guardian_phone: player.guardian_phone || "",
      guardian_email: player.guardian_email || "",
      emergency_phone: player.emergency_phone || "",
      address_line: player.address_line || "",
      city: player.city || "",
      postal_code: player.postal_code || "",
      primary_sport: player.primary_sport || "football",
      programme_type: progInfo?.type || "none",
      tags_string: Array.isArray(player.tags) ? player.tags.join(", ") : "",
      height_cm: "",
      weight_kg: "",
      measurement_date: new Date().toISOString().split("T")[0],
      sprint_20m: "",
      agility_t_test: "",
      endurance_distance: "",
      strength_pushups: "",
      strength_core_hold: "",
    });
    setFormError("");
    setPhotoUploadError("");
    setActiveFormTab("demographics");
    setIsModalOpen(true);
  };

  // Photo Upload Handler
  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPhoto(true);
    setPhotoUploadError("");

    const { publicUrl, error } = await uploadStudentPhoto(file);
    if (error) {
      setPhotoUploadError(error);
    } else if (publicUrl) {
      setFormData((prev) => ({ ...prev, photo_url: publicUrl }));
    }
    setIsUploadingPhoto(false);
  };

  // Form Submit Handler
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!formData.name.trim()) {
      setFormError("Student/Athlete Name is required.");
      return;
    }

    // Process tags from string and sync with programme type
    let tagsArray = formData.tags_string
      ? formData.tags_string
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    if (formData.programme_type === "scholarship" || formData.programme_type === "standard") {
      tagsArray = syncProgrammeTag(tagsArray, formData.programme_type);
    } else if (formData.programme_type === "none") {
      tagsArray = tagsArray.filter((t) => {
        const lower = String(t).toLowerCase().trim();
        return lower !== "scholarship" && lower !== "standard batch" && lower !== "standard";
      });
    }

    const {
      height_cm,
      weight_kg,
      measurement_date,
      sprint_20m,
      agility_t_test,
      endurance_distance,
      strength_pushups,
      strength_core_hold,
      ...playerUpdates
    } = formData;

    const submissionPayload = {
      ...playerUpdates,
      school_id: LIPS_SCHOOL_ID,
      tags: tagsArray,
    };
    delete submissionPayload.tags_string;
    delete submissionPayload.programme_type;

    setIsSubmitting(true);
    let targetPlayerId = currentPlayer?.id;

    if (modalMode === "create") {
      const { data, error } = await createPlayer(submissionPayload);
      if (error) {
        setFormError(error);
        setIsSubmitting(false);
        return;
      }
      targetPlayerId = data?.id;
      setNotification({ type: "success", message: `Student "${data.name}" registered successfully!` });
    } else {
      const { data, error } = await updatePlayer(currentPlayer.id, submissionPayload);
      if (error) {
        setFormError(error);
        setIsSubmitting(false);
        return;
      }
      targetPlayerId = data?.id || currentPlayer.id;
      setNotification({ type: "success", message: `Student "${data.name}" profile updated!` });
    }

    // Save physical measurements if any was filled
    const hasMeasurements = [height_cm, weight_kg, sprint_20m, agility_t_test, endurance_distance, strength_pushups, strength_core_hold].some(
      (v) => v !== undefined && v !== null && String(v).trim() !== ""
    );

    if (hasMeasurements && targetPlayerId) {
      try {
        await fetch("/api/admin/players/measurements", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            player_id: targetPlayerId,
            height_cm: height_cm || undefined,
            weight_kg: weight_kg || undefined,
            measurement_date: measurement_date || new Date().toISOString().split("T")[0],
            sprint_20m: sprint_20m || undefined,
            agility_t_test: agility_t_test || undefined,
            endurance_distance: endurance_distance || undefined,
            strength_pushups: strength_pushups || undefined,
            strength_core_hold: strength_core_hold || undefined,
          }),
        });
      } catch (mErr) {
        console.warn("Measurement save notice:", mErr);
      }
    }

    setIsSubmitting(false);
    setIsModalOpen(false);
    loadData();
  };

  // Deactivate/Reactivate Handler
  const handleConfirmToggleStatus = async () => {
    if (!deactivateTarget) return;
    setIsDeactivating(true);

    const isCurrentlyActive = deactivateTarget.status === "active";
    const actionFn = isCurrentlyActive ? deactivatePlayer : reactivatePlayer;

    const { error } = await actionFn(deactivateTarget.id);
    if (error) {
      setNotification({
        type: "error",
        message: `Failed to update status: ${error}`,
      });
    } else {
      setNotification({
        type: "success",
        message: `Student "${deactivateTarget.name}" is now ${isCurrentlyActive ? "inactive" : "active"}.`,
      });
      loadData();
    }

    setIsDeactivating(false);
    setDeactivateTarget(null);
  };

  const isAllChipActive = filterSport === "all" && filterProgramme === "all";

  return (
    <div className="flex-1 p-4 sm:p-7 lg:p-8 bg-[#f4f7fc] min-h-screen font-sans overflow-y-auto">
      {/* Toast Notification */}
      {notification && (
        <div
          className={cn(
            "fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl border shadow-xl transition-all animate-in fade-in slide-in-from-top-4",
            notification.type === "success"
              ? "bg-slate-900 text-white border-slate-800 shadow-slate-900/20"
              : "bg-rose-900 text-rose-100 border-rose-800 shadow-rose-900/20"
          )}
        >
          {notification.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span className="text-sm font-medium">{notification.message}</span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="ml-2 hover:opacity-80 transition-opacity p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-2 border-b border-slate-200/60">
        <div>
          <div className="flex items-center gap-2.5 mb-1 flex-wrap">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 tracking-tight">
              Students
            </h1>
            <span className="rounded-full bg-blue-50 text-[#258cf4] border border-blue-200/60 px-2.5 py-0.5 text-[11px] font-bold">
              LIPS-37
            </span>
            <span className="text-xs font-semibold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200/80 shadow-2xs">
              {filteredPlayers.length === players.length
                ? `${players.length} Total Students`
                : `${filteredPlayers.length} of ${players.length} Students`}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            <span className="font-bold text-slate-800">
              {filteredPlayers.length === players.length
                ? `${players.length} Total Students`
                : `Showing ${filteredPlayers.length} of ${players.length} students`}
            </span>
            <span className="text-slate-300 mx-2">•</span>
            <span>Little India Public School student athletes & squad roster</span>
          </p>
        </div>
        <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={() => setIsExportModalOpen(true)}
            className="inline-flex items-center gap-2 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 hover:border-emerald-300 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all shadow-2xs active:scale-95 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export Excel</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 bg-[#1b74e4] hover:bg-[#155fc0] text-white px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all shadow-sm shadow-[#1b74e4]/20 active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {/* FILTER ROW */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs mb-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by student name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4] text-slate-800 transition-all placeholder:text-slate-400"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Dropdowns & View Toggle */}
        <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {/* Sport dropdown */}
            <select
              value={filterSport}
              onChange={(e) => setFilterSport(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#258cf4] cursor-pointer"
            >
              <option value="all">All Sports</option>
              <option value="football">Football</option>
              <option value="khokho">Kho Kho</option>
              <option value="swimming">Swimming</option>
            </select>

            {/* Programme dropdown */}
            <select
              value={filterProgramme}
              onChange={(e) => setFilterProgramme(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#258cf4] cursor-pointer"
            >
              <option value="all">All Programmes</option>
              <option value="scholarship">Scholarship</option>
              <option value="standard">Standard</option>
            </select>

            {/* Status dropdown */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#258cf4] cursor-pointer"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="all">All</option>
            </select>
          </div>

          {/* View toggle */}
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-2xl border border-slate-200/80 shrink-0">
            <button
              type="button"
              onClick={() => handleViewChange("table")}
              className={cn(
                "px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer",
                viewMode === "table"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewChange("cards")}
              className={cn(
                "px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer",
                viewMode === "cards"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
          </div>
        </div>
      </div>

      {/* SUMMARY CHIPS (directly above the list) */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        {/* 1. All (count = total active students) */}
        <button
          type="button"
          onClick={() => {
            setFilterSport("all");
            setFilterProgramme("all");
          }}
          className={cn(
            "px-3.5 py-1.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs",
            isAllChipActive
              ? "bg-[#1b74e4] text-white shadow-xs"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          )}
        >
          <span>All</span>
          <span
            className={cn(
              "text-[11px] font-mono font-bold px-1.5 py-0.2 rounded-full",
              isAllChipActive ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-600"
            )}
          >
            {counts.all}
          </span>
        </button>

        {/* 2. ⚽ Football */}
        <button
          type="button"
          onClick={() => setFilterSport(filterSport === "football" ? "all" : "football")}
          className={cn(
            "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
            filterSport === "football"
              ? "bg-emerald-600 text-white shadow-xs"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          )}
        >
          <span>⚽ Football</span>
          <span
            className={cn(
              "text-[11px] font-mono font-bold px-1.5 py-0.2 rounded-full",
              filterSport === "football" ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-600"
            )}
          >
            {counts.football}
          </span>
        </button>

        {/* 3. 🏃 Kho Kho */}
        <button
          type="button"
          onClick={() => setFilterSport(filterSport === "khokho" ? "all" : "khokho")}
          className={cn(
            "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
            filterSport === "khokho"
              ? "bg-emerald-600 text-white shadow-xs"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          )}
        >
          <span>🏃 Kho Kho</span>
          <span
            className={cn(
              "text-[11px] font-mono font-bold px-1.5 py-0.2 rounded-full",
              filterSport === "khokho" ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-600"
            )}
          >
            {counts.khokho}
          </span>
        </button>

        {/* 4. 🏊 Swimming */}
        <button
          type="button"
          onClick={() => setFilterSport(filterSport === "swimming" ? "all" : "swimming")}
          className={cn(
            "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
            filterSport === "swimming"
              ? "bg-emerald-600 text-white shadow-xs"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          )}
        >
          <span>🏊 Swimming</span>
          <span
            className={cn(
              "text-[11px] font-mono font-bold px-1.5 py-0.2 rounded-full",
              filterSport === "swimming" ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-600"
            )}
          >
            {counts.swimming}
          </span>
        </button>

        {/* 5. Scholarship */}
        <button
          type="button"
          onClick={() => setFilterProgramme(filterProgramme === "scholarship" ? "all" : "scholarship")}
          className={cn(
            "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
            filterProgramme === "scholarship"
              ? "bg-emerald-600 text-white shadow-xs"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          )}
        >
          <span>Scholarship</span>
          <span
            className={cn(
              "text-[11px] font-mono font-bold px-1.5 py-0.2 rounded-full",
              filterProgramme === "scholarship" ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-600"
            )}
          >
            {counts.scholarship}
          </span>
        </button>

        {/* 6. Standard */}
        <button
          type="button"
          onClick={() => setFilterProgramme(filterProgramme === "standard" ? "all" : "standard")}
          className={cn(
            "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
            filterProgramme === "standard"
              ? "bg-emerald-600 text-white shadow-xs"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          )}
        >
          <span>Standard</span>
          <span
            className={cn(
              "text-[11px] font-mono font-bold px-1.5 py-0.2 rounded-full",
              filterProgramme === "standard" ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-600"
            )}
          >
            {counts.standard}
          </span>
        </button>
      </div>

      {/* DATA LIST CONTAINER (Table or Cards view) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-16 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-500 mb-3" />
            <p className="text-sm font-medium">Loading student roster...</p>
          </div>
        ) : filteredPlayers.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 text-center">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
              <User className="w-7 h-7 stroke-[1.5]" />
            </div>
            <h3 className="text-base font-bold text-slate-800">
              No students match these filters
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mt-1 mb-4">
              Try clearing your search or filters to display registered students.
            </p>
            <button
              type="button"
              onClick={handleClearFilters}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        ) : viewMode === "cards" ? (
          <StudentCards
            players={filteredPlayers}
            onEdit={handleOpenEdit}
            onToggleStatus={(player) => setDeactivateTarget(player)}
            onRecordPayment={handleOpenPayment}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-4 pl-6 pr-3 w-14 text-slate-400 font-mono text-left">#</th>
                  <th className="py-4 px-4 sm:px-6">Student</th>
                  <th className="py-4 px-4 sm:px-6">Class</th>
                  <th className="py-4 px-4 sm:px-6">Sport</th>
                  <th className="py-4 px-4 sm:px-6">Programme</th>
                  <th className="py-4 px-4 sm:px-6">Total Paid</th>
                  <th className="py-4 px-4 sm:px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredPlayers.map((player, index) => {
                  const isActive = player.status === "active";
                  const prog = getStudentProgramme(player.tags);
                  const programmeLabel =
                    prog?.type === "scholarship"
                      ? "Scholarship"
                      : prog?.type === "standard"
                      ? "Standard"
                      : "—";

                  const serialNumber = String(index + 1).padStart(2, "0");

                  return (
                    <tr
                      key={player.id}
                      className={cn(
                        "hover:bg-slate-50/60 transition-colors group",
                        !isActive && "opacity-60 text-slate-400 bg-slate-50/30"
                      )}
                    >
                      {/* 0. Serial Number (#) */}
                      <td className="py-3.5 pl-6 pr-3 whitespace-nowrap text-xs font-mono font-medium text-slate-400 select-none">
                        {serialNumber}
                      </td>

                      {/* 1. Student Avatar & Name */}
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          {player.photo_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={player.photo_url}
                              alt={player.name}
                              className="w-10 h-10 rounded-2xl object-cover border border-slate-200 shadow-2xs shrink-0"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-100 text-[#258cf4] flex items-center justify-center font-bold text-xs uppercase shrink-0 shadow-2xs">
                              {player.name ? player.name.slice(0, 2) : "ST"}
                            </div>
                          )}
                          <div>
                            <Link
                              href={`/admin/players/${player.id}`}
                              className={cn(
                                "font-bold transition-colors hover:text-[#258cf4] block leading-tight",
                                isActive ? "text-slate-900" : "text-slate-500"
                              )}
                            >
                              {player.name}
                            </Link>
                            {player.jersey_number && (
                              <span className="text-[10px] text-slate-400 font-mono">
                                #{player.jersey_number}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* 2. Class */}
                      <td className="py-3.5 px-4 sm:px-6 text-slate-600 font-medium text-xs">
                        {player.grade_class || "—"}
                      </td>

                      {/* 3. Sport */}
                      <td className="py-3.5 px-4 sm:px-6">
                        <span
                          className={cn(
                            "inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold border shadow-2xs",
                            getSportBadgeClass(player.primary_sport)
                          )}
                        >
                          {formatSportName(player.primary_sport)}
                        </span>
                      </td>

                      {/* 4. Programme */}
                      <td className="py-3.5 px-4 sm:px-6 text-slate-600 font-medium text-xs">
                        {programmeLabel === "Scholarship" ? (
                          <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-100">
                            Scholarship
                          </span>
                        ) : programmeLabel === "Standard" ? (
                          <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-100">
                            Standard
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>

                      {/* 5. Total Paid & Fee Status */}
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="flex items-center flex-wrap gap-1.5">
                          <span
                            className={cn(
                              "font-mono font-bold text-xs",
                              Number(player.total_paid || 0) > 0
                                ? "text-slate-900"
                                : "text-slate-400 font-medium"
                            )}
                          >
                            ₹{Number(player.total_paid || 0).toLocaleString("en-IN")}
                          </span>

                          {player.fee_status === "credit" && (
                            <span className="font-sans font-bold text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full whitespace-nowrap">
                              +₹{Math.abs(Number(player.balance || 0)).toLocaleString("en-IN")} Adv
                            </span>
                          )}
                          {player.fee_status === "due" && (
                            <span className="font-sans font-bold text-[10px] text-rose-700 bg-rose-50 border border-rose-200/80 px-2 py-0.5 rounded-full whitespace-nowrap">
                              Due: ₹{Number(player.balance || 0).toLocaleString("en-IN")}
                            </span>
                          )}
                          {player.fee_status === "settled" && (
                            <span className="font-sans font-bold text-[10px] text-teal-700 bg-teal-50 border border-teal-200/80 px-2 py-0.5 rounded-full whitespace-nowrap">
                              Settled
                            </span>
                          )}
                          {player.fee_status === "scholarship" && (
                            <span className="font-sans font-medium text-[10px] text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full whitespace-nowrap">
                              Funded
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 6. Actions */}
                      <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenPayment(player)}
                            title="Record Payment"
                            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors cursor-pointer"
                          >
                            <IndianRupee className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(player)}
                            title="Edit Student Profile"
                            className="p-2 text-slate-400 hover:text-[#258cf4] hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeactivateTarget(player)}
                            title={isActive ? "Deactivate" : "Activate"}
                            className={cn(
                              "p-2 rounded-xl transition-colors cursor-pointer",
                              isActive
                                ? "text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                : "text-slate-400 hover:text-[#258cf4] hover:bg-blue-50"
                            )}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* REGISTRATION & EDIT MODAL (Without Institution Selector) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-7 my-8 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/10 text-emerald-600 rounded-xl">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {modalMode === "create" ? "Register Student / Athlete" : "Edit Student Profile"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {modalMode === "create"
                      ? "Enroll a student into Little India Public School sports academy."
                      : `Updating profile records for ${currentPlayer?.name}.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error Banner */}
            {formError && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{formError}</span>
              </div>
            )}

            {/* Form Section Navigation Tabs */}
            <div className="flex border-b border-slate-200 mb-5 gap-2 overflow-x-auto text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveFormTab("demographics")}
                className={cn(
                  "pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer",
                  activeFormTab === "demographics"
                    ? "border-emerald-600 text-emerald-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                1. Demographics & Academics
              </button>
              <button
                type="button"
                onClick={() => setActiveFormTab("athletic")}
                className={cn(
                  "pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer",
                  activeFormTab === "athletic"
                    ? "border-emerald-600 text-emerald-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                2. Sports & Profile
              </button>
              <button
                type="button"
                onClick={() => setActiveFormTab("guardian")}
                className={cn(
                  "pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer",
                  activeFormTab === "guardian"
                    ? "border-emerald-600 text-emerald-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                3. Guardian Contact
              </button>
              <button
                type="button"
                onClick={() => setActiveFormTab("medical")}
                className={cn(
                  "pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer",
                  activeFormTab === "medical"
                    ? "border-emerald-600 text-emerald-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                4. Medical Info
              </button>
              <button
                type="button"
                onClick={() => setActiveFormTab("measurements")}
                className={cn(
                  "pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer",
                  activeFormTab === "measurements"
                    ? "border-emerald-600 text-emerald-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                5. Physical & Measurements
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              {/* TAB 1: DEMOGRAPHICS & ACADEMICS */}
              {activeFormTab === "demographics" && (
                <div className="space-y-4 animate-in fade-in">
                  {/* Photo Upload Card */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center overflow-hidden shrink-0">
                      {formData.photo_url ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={formData.photo_url}
                          alt="Photo preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-slate-300 flex flex-col items-center">
                          <ImageIcon className="w-6 h-6 stroke-[1.5]" />
                          <span className="text-[9px] uppercase font-bold text-slate-400 mt-0.5">No Photo</span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 space-y-1.5 text-center sm:text-left">
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/jpg,image/webp"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <button
                          type="button"
                          disabled={isUploadingPhoto}
                          onClick={() => photoInputRef.current?.click()}
                          className="flex items-center gap-2 px-3.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-xs transition-colors cursor-pointer"
                        >
                          {isUploadingPhoto ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                          ) : (
                            <UploadCloud className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                          <span>{formData.photo_url ? "Change Photo" : "Upload Portrait"}</span>
                        </button>
                        {formData.photo_url && (
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, photo_url: "" })}
                            className="px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400">JPG, PNG or WebP square portrait. Max 5MB.</p>
                      {photoUploadError && (
                        <p className="text-[11px] text-rose-600 font-medium">{photoUploadError}</p>
                      )}
                    </div>
                  </div>

                  {/* Student Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Student / Athlete Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mohammed Anas"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Gender */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                      <select
                        value={formData.gender}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                      >
                        {GENDERS.map((g) => (
                          <option key={g.value} value={g.value}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Date of Birth */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Date of Birth{" "}
                        {formData.date_of_birth && (
                          <span className="text-emerald-600 font-normal">
                            ({calculateAge(formData.date_of_birth)} yrs old)
                          </span>
                        )}
                      </label>
                      <input
                        type="date"
                        value={formData.date_of_birth}
                        onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Grade / Class */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Academic Class / Standard
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Class 7-A, Grade 8"
                        value={formData.grade_class}
                        onChange={(e) => setFormData({ ...formData, grade_class: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Student Email <span className="text-slate-400 font-normal">(optional)</span>
                      </label>
                      <input
                        type="email"
                        placeholder="student@lips.edu"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: ATHLETIC PROFILE & SPORTS */}
              {activeFormTab === "athletic" && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Primary Sport */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Primary Sport Discipline <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={formData.primary_sport}
                        onChange={(e) => setFormData({ ...formData, primary_sport: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 font-medium"
                      >
                        {PRIMARY_SPORTS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Programme Classification */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Programme Enrolment Track
                      </label>
                      <select
                        value={formData.programme_type}
                        onChange={(e) => setFormData({ ...formData, programme_type: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 font-medium"
                      >
                        <option value="scholarship">Scholarship Batch (Sponsored)</option>
                        <option value="standard">Standard Batch (Paid)</option>
                        <option value="none">Regular (Unassigned)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Position */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Position</label>
                      <select
                        value={formData.position}
                        onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                      >
                        {POSITIONS.map((p) => (
                          <option key={p.value} value={p.value}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Jersey Number */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Jersey Number</label>
                      <input
                        type="number"
                        placeholder="e.g. 10"
                        value={formData.jersey_number}
                        onChange={(e) => setFormData({ ...formData, jersey_number: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Tags */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Custom Tags / Squad Labels{" "}
                      <span className="text-slate-400 font-normal">(comma-separated)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Under-14, First Team, Sprinter"
                      value={formData.tags_string}
                      onChange={(e) => setFormData({ ...formData, tags_string: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: GUARDIAN & EMERGENCY CONTACTS */}
              {activeFormTab === "guardian" && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Guardian Name */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Parent / Guardian Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Abdul Rahman"
                        value={formData.guardian_name}
                        onChange={(e) => setFormData({ ...formData, guardian_name: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    {/* Relationship */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Relationship</label>
                      <select
                        value={formData.guardian_relation}
                        onChange={(e) => setFormData({ ...formData, guardian_relation: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                      >
                        {GUARDIAN_RELATIONS.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Guardian Phone */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Primary Contact Phone</label>
                      <input
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={formData.guardian_phone}
                        onChange={(e) => setFormData({ ...formData, guardian_phone: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    {/* Emergency Phone */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Emergency Phone</label>
                      <input
                        type="tel"
                        placeholder="+91 98765 43211"
                        value={formData.emergency_phone}
                        onChange={(e) => setFormData({ ...formData, emergency_phone: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* City */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">City / Town</label>
                      <input
                        type="text"
                        placeholder="e.g. Mongam"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    {/* Address Line */}
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">Residential Address</label>
                      <input
                        type="text"
                        placeholder="House, Street, Area"
                        value={formData.address_line}
                        onChange={(e) => setFormData({ ...formData, address_line: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: MEDICAL & HEALTH */}
              {activeFormTab === "medical" && (
                <div className="space-y-4 animate-in fade-in">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Blood Group</label>
                    <select
                      value={formData.blood_group}
                      onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })}
                      className="w-full sm:w-60 px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                    >
                      <option value="">Select blood group</option>
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Medical Notes, Allergies, or Physical Considerations
                    </label>
                    <textarea
                      rows={3}
                      placeholder="e.g. Mild exercise-induced asthma, carries inhaler. Penicillin allergy."
                      value={formData.medical_notes}
                      onChange={(e) => setFormData({ ...formData, medical_notes: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              {/* TAB 5: PHYSICAL & MEASUREMENTS */}
              {activeFormTab === "measurements" && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-emerald-900">Physical & Anthropometric Profile</h4>
                      <p className="text-[11px] text-emerald-700/80">Height, Weight and athletic capacity tests</p>
                    </div>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Auto-computes BMI
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Height */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Height (cm)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        placeholder="e.g. 140"
                        value={formData.height_cm || ""}
                        onChange={(e) => setFormData({ ...formData, height_cm: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    {/* Weight */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Weight (kg)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        placeholder="e.g. 28.5"
                        value={formData.weight_kg || ""}
                        onChange={(e) => setFormData({ ...formData, weight_kg: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Date */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Measurement Date
                    </label>
                    <input
                      type="date"
                      value={formData.measurement_date || ""}
                      onChange={(e) => setFormData({ ...formData, measurement_date: e.target.value })}
                      className="w-full sm:w-60 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Physical Capacity Section */}
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <span className="text-xs font-bold text-slate-700 block">
                      Athletic Capacity Tests (Optional)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          20m Sprint (seconds)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="e.g. 3.42"
                          value={formData.sprint_20m || ""}
                          onChange={(e) => setFormData({ ...formData, sprint_20m: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Agility T-Test (seconds)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="e.g. 10.85"
                          value={formData.agility_t_test || ""}
                          onChange={(e) => setFormData({ ...formData, agility_t_test: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Push-ups (reps)
                        </label>
                        <input
                          type="number"
                          step="1"
                          placeholder="e.g. 25"
                          value={formData.strength_pushups || ""}
                          onChange={(e) => setFormData({ ...formData, strength_pushups: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Core Hold (seconds)
                        </label>
                        <input
                          type="number"
                          step="1"
                          placeholder="e.g. 60"
                          value={formData.strength_core_hold || ""}
                          onChange={(e) => setFormData({ ...formData, strength_core_hold: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Action Buttons */}
              <div className="pt-5 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:text-slate-800 text-sm font-medium rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{modalMode === "create" ? "Register Student" : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEACTIVATE CONFIRMATION MODAL */}
      {deactivateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-7 animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-slate-900">
              {deactivateTarget.status === "active" ? "Deactivate Student Profile?" : "Reactivate Student Profile?"}
            </h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              {deactivateTarget.status === "active" ? (
                <>
                  Are you sure you want to deactivate{" "}
                  <span className="font-bold text-slate-800">{deactivateTarget.name}</span>?
                  <br />
                  <br />
                  <span className="text-slate-500">
                    <strong>Note:</strong> Marking as inactive preserves all attendance history and training evaluations.
                  </span>
                </>
              ) : (
                <>
                  Reactivating will restore{" "}
                  <span className="font-bold text-slate-800">{deactivateTarget.name}</span> for active coach session
                  attendance and training evaluation.
                </>
              )}
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeactivateTarget(null)}
                className="px-4 py-2.5 text-slate-600 hover:text-slate-800 text-sm font-medium rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmToggleStatus}
                disabled={isDeactivating}
                className={cn(
                  "flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl text-white transition-all shadow-xs cursor-pointer",
                  deactivateTarget.status === "active"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                )}
              >
                {isDeactivating && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{deactivateTarget.status === "active" ? "Confirm Deactivation" : "Reactivate Now"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STANDARDIZED PAYMENT RECORDING DIALOG */}
      <RecordPaymentDialog
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        student={paymentStudent}
        onPaymentSuccess={handlePaymentSuccess}
      />

      {/* CUSTOM EXCEL EXPORT MODAL */}
      <ExportStudentsModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        players={players}
        initialSport={filterSport}
        initialProgramme={filterProgramme}
        initialStatus={filterStatus}
        onExportComplete={({ count, filename }) => {
          setNotification({
            type: "success",
            message: `Exported ${count} students to ${filename}`,
          });
        }}
      />
    </div>
  );
}

export default function PlayersDirectory() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex flex-col justify-center items-center h-screen bg-slate-50">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500 mb-3" />
          <p className="text-sm font-semibold text-slate-600">Loading Students...</p>
        </div>
      }
    >
      <StudentsDirectoryContent />
    </Suspense>
  );
}