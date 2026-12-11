"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  User,
  Calendar,
  Building2,
  Edit2,
  X,
  Loader2,
  ChevronRight,
  ChevronDown,
  Activity,
  FileText,
  Search,
  CheckCircle2,
  AlertTriangle,
  UploadCloud,
  ImageIcon,
  Sparkles,
  Award,
  Zap,
  Target,
  ShieldCheck,
  Disc,
  Scale,
  CircleDot,
  Flame,
  Footprints,
  Compass,
  Cpu,
  CornerUpRight,
  Tag,
  Trophy,
  Phone,
  Mail,
  MapPin,
  Heart,
  BarChart3,
  Dumbbell,
  IndianRupee,
  CreditCard,
  Plus,
  Receipt,
  Trash2,
  RotateCcw,
} from "lucide-react";
import RecordPaymentDialog from "@/components/admin/fees/RecordPaymentDialog";
import EditPaymentModal from "@/components/admin/students/EditPaymentModal";
import ReversePaymentDialog from "@/components/admin/students/ReversePaymentDialog";
import DeletePlayerDialog from "@/components/admin/players/DeletePlayerDialog";
import RecordMeasurementModal from "@/components/admin/students/RecordMeasurementModal";
import {
  updatePlayer,
  uploadStudentPhoto,
  POSITIONS,
  GENDERS,
  GUARDIAN_RELATIONS,
  BLOOD_GROUPS,
  PRIMARY_SPORTS_OPTIONS,
  formatSportName,
  getStudentProgramme,
  syncProgrammeTag,
  calculateAge,
} from "@/lib/players";
import { cn } from "@/lib/utils";
import { formatSwimSec } from "@/lib/swimmingMetrics";

const LIPS_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

/**
 * Format Date of Birth e.g. "7 Dec 2014"
 */
function formatDOB(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Format Session Date e.g. "Fri, 17 Oct 2026"
 */
function formatSessionDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
}

/**
 * Format Measurement Date e.g. "12 Aug 2024"
 */
function formatMeasurementDate(dateStr) {
  if (!dateStr) return "No measurement recorded";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Calculate BMI from Height (cm) and Weight (kg)
 * Returns { value, status, date } or null
 */
function computeBMI(heightCm, weightKg, date) {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return null;
  const heightM = heightCm / 100;
  const bmiVal = parseFloat((weightKg / (heightM * heightM)).toFixed(1));
  let status = "Normal";
  if (bmiVal < 18.5) status = "Underweight";
  else if (bmiVal < 25) status = "Normal";
  else if (bmiVal < 30) status = "Overweight";
  else status = "Obese";
  return { value: bmiVal, status, date };
}

export default function StudentProfilePage() {
  const params = useParams();
  const playerId = params.id;

  const [activeTab, setActiveTab] = useState("overview"); // 'overview' | 'assessments' | 'details' | 'payments'
  const [isLoading, setIsLoading] = useState(true);
  const [playerData, setPlayerData] = useState(null);
  const [notification, setNotification] = useState(null);
  const router = useRouter();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Payment Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentModalBillingMonth, setPaymentModalBillingMonth] = useState("");
  const [paymentModalAmount, setPaymentModalAmount] = useState("");
  const [editingPayment, setEditingPayment] = useState(null);
  const [isEditPaymentModalOpen, setIsEditPaymentModalOpen] = useState(false);
  const [reversingPayment, setReversingPayment] = useState(null);
  const [isReverseDialogOpen, setIsReverseDialogOpen] = useState(false);

  const handlePaymentSuccess = (result) => {
    loadProfile();
    setNotification({
      type: "success",
      message: result?.message || "Payment recorded successfully.",
    });
  };

  const handleEditPaymentSuccess = (result) => {
    loadProfile();
    setNotification({
      type: "success",
      message: result?.message || (result?.deleted ? "Payment record removed successfully." : "Payment updated successfully."),
    });
  };

  const handleReversePaymentSuccess = (result) => {
    loadProfile();
    setNotification({
      type: "success",
      message: result?.message || "Payment reversed successfully.",
    });
  };

  const handleQuickPayMonth = (m) => {
    setPaymentModalBillingMonth(m.month);
    setPaymentModalAmount(m.outstanding > 0 ? String(m.outstanding) : (m.demanded > 0 ? String(m.demanded) : ""));
    setIsPaymentModalOpen(true);
  };

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isMeasurementModalOpen, setIsMeasurementModalOpen] = useState(false);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [editError, setEditError] = useState("");
  const [activeFormTab, setActiveFormTab] = useState("demographics");
  const photoInputRef = useRef(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Fetch student profile data
  const loadProfile = useCallback(async () => {
    if (!playerId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/players?id=${encodeURIComponent(playerId)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setPlayerData(json.data);
      } else {
        setNotification({ type: "error", message: "Failed to load student profile." });
      }
    } catch (err) {
      console.error("Profile load error:", err);
      setNotification({ type: "error", message: "Network error loading student profile." });
    } finally {
      setIsLoading(false);
    }
  }, [playerId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const p = playerData || {};
  const age = calculateAge(p.date_of_birth);

  // Derived Student ID (e.g. "LIPS-0012")
  const studentId = useMemo(() => {
    if (p.jersey_number) {
      return `LIPS-${String(p.jersey_number).padStart(4, "0")}`;
    }
    return p.id ? `LIPS-${p.id.slice(0, 4).toUpperCase()}` : "LIPS-0012";
  }, [p]);

  // Batch / Programme Name
  const batchInfo = useMemo(() => {
    const prog = getStudentProgramme(p.tags);
    if (prog?.label) return prog.label;
    if (Array.isArray(p.tags) && p.tags.length > 0) return p.tags[0];
    return "Standard Batch";
  }, [p.tags]);

  // Physical Profile: Height, Weight, BMI
  const physicalProfile = useMemo(() => {
    const unified = p.unified_assessments || [];
    const assessResults = p.assessment_results || [];

    // Height lookup
    let latestHeight = null;
    const hUnified = unified.find((u) => u.parameter_code === "height_cm" && u.metric_value);
    if (hUnified) {
      latestHeight = { value: hUnified.metric_value, date: hUnified.assessment_date || hUnified.recorded_at };
    } else {
      const hRes = assessResults.find((a) => a.assessment_parameters?.code === "height_cm" && a.metric_value);
      if (hRes) {
        latestHeight = { value: hRes.metric_value, date: hRes.recorded_at || hRes.created_at };
      }
    }

    // Weight lookup
    let latestWeight = null;
    const wUnified = unified.find((u) => u.parameter_code === "weight_kg" && u.metric_value);
    if (wUnified) {
      latestWeight = { value: wUnified.metric_value, date: wUnified.assessment_date || wUnified.recorded_at };
    } else {
      const wRes = assessResults.find((a) => a.assessment_parameters?.code === "weight_kg" && a.metric_value);
      if (wRes) {
        latestWeight = { value: wRes.metric_value, date: wRes.recorded_at || wRes.created_at };
      }
    }

    // BMI calculation
    const measurementDate = latestWeight?.date || latestHeight?.date || null;
    const latestBMI = computeBMI(latestHeight?.value, latestWeight?.value, measurementDate);

    // Latest Out-of-10 Card & Skill Ratings (Football + Swimming)
    const skillCodes = [
      "speed",
      "acceleration",
      "stamina",
      "strength",
      "dribbling",
      "ball_control",
      "passing",
      "shoot",
      "tackle",
      "breath_hold",
      "swim_speed_sec",
      "swim_stamina_m",
      "swim_breath_hold_sec",
    ];
    const latestRatings = {};
    skillCodes.forEach((code) => {
      const uMatch = unified.find(
        (u) => u.parameter_code === code && u.metric_value !== null && u.metric_value !== undefined
      );
      if (uMatch) {
        latestRatings[code] = Number(uMatch.metric_value);
        return;
      }
      const aMatch = assessResults.find(
        (a) =>
          a.assessment_parameters?.code === code &&
          a.metric_value !== null &&
          a.metric_value !== undefined
      );
      if (aMatch) {
        latestRatings[code] = Number(aMatch.metric_value);
      }
    });

    return { latestHeight, latestWeight, latestBMI, latestRatings };
  }, [p.unified_assessments, p.assessment_results]);

  // Attendance metrics & Recent Sessions
  const attendanceOverview = useMemo(() => {
    const attList = p.attendance || [];

    // Filter current month (e.g. October 2026 or latest active month)
    const thisMonthAtt = attList.filter((a) => {
      const date = a.sessions?.session_date || a.created_at;
      return date && (date.startsWith("2026-10") || date.startsWith(new Date().toISOString().slice(0, 7)));
    });

    const activeList = thisMonthAtt.length > 0 ? thisMonthAtt : attList;
    const presentCount = activeList.filter((a) => a.present).length;
    const absentCount = activeList.filter((a) => !a.present).length;
    const totalCount = presentCount + absentCount;
    const attendancePct = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

    // Recent sessions (sorted descending by date)
    const sorted = [...attList].sort((a, b) => {
      const dateA = a.sessions?.session_date || a.created_at || "";
      const dateB = b.sessions?.session_date || b.created_at || "";
      return dateB.localeCompare(dateA);
    });

    const recentSessions = sorted.slice(0, 4).map((item) => {
      const sess = item.sessions || {};
      const coachName = sess.coaches?.name || (p.coaches && p.coaches[0]?.name) || "Coach Arun";
      const notes = sess.notes ? sess.notes.split(".")[0].trim() : null;
      const typeLabel = notes || (sess.session_type ? `${sess.session_type.charAt(0).toUpperCase() + sess.session_type.slice(1)} Training` : "Technical Training");

      return {
        id: item.id,
        date: formatSessionDate(sess.session_date || item.created_at),
        present: Boolean(item.present),
        title: typeLabel,
        time: "3:30 PM – 5:00 PM",
        coach: coachName,
      };
    });

    return { attendancePct, presentCount, absentCount, recentSessions };
  }, [p.attendance, p.coaches]);

  // Football 21 Parameters for Assessments Tab
  const footballParameters = useMemo(() => {
    const unified = p.unified_assessments || [];
    const assessResults = p.assessment_results || [];
    const physTests = p.physical_tests || [];
    const latestPhys = physTests.length > 0 ? physTests[physTests.length - 1] : null;

    const findScore = (code) => {
      const match = unified.find((u) => u.parameter_code === code);
      if (match && match.metric_value !== null && match.metric_value !== undefined) {
        return { value: match.metric_value, unit: match.unit || "", date: match.assessment_date };
      }
      const resMatch = assessResults.find(
        (a) =>
          a.assessment_parameters?.code === code &&
          a.metric_value !== null &&
          a.metric_value !== undefined
      );
      if (resMatch) {
        return {
          value: resMatch.metric_value,
          unit: resMatch.assessment_parameters?.unit || "",
          date: resMatch.recorded_at || resMatch.created_at,
        };
      }
      return null;
    };

    // Swimming Core Records (Speed in sec, Stamina in m, Breath Hold in sec)
    const swimming = [
      { code: "swim_speed_sec", name: "Speed (25m Time)", unit: "sec", direction: "lower_is_better", result: findScore("swim_speed_sec") || findScore("speed") },
      { code: "swim_stamina_m", name: "Stamina (Max Distance)", unit: "m", direction: "higher_is_better", result: findScore("swim_stamina_m") || findScore("stamina") },
      { code: "swim_breath_hold_sec", name: "Breath Hold", unit: "sec", direction: "higher_is_better", result: findScore("swim_breath_hold_sec") || findScore("breath_hold") },
    ];

    // 1. Physical Capacity (5 parameters)
    const physical = [
      {
        code: "sprint_20m",
        name: "20 m Sprint",
        unit: "seconds",
        direction: "lower_is_better",
        result: findScore("sprint_20m") || (latestPhys?.sprint_20m ? { value: latestPhys.sprint_20m, unit: "seconds", date: latestPhys.test_date } : null),
      },
      {
        code: "agility_t_test",
        name: "Agility T-Test",
        unit: "seconds",
        direction: "lower_is_better",
        result: findScore("agility_t_test") || (latestPhys?.agility_t_test ? { value: latestPhys.agility_t_test, unit: "seconds", date: latestPhys.test_date } : null),
      },
      {
        code: "endurance_level",
        name: "Endurance Level",
        unit: "level",
        direction: "higher_is_better",
        result: findScore("endurance_level") || (latestPhys?.endurance_level ? { value: latestPhys.endurance_level, unit: "level", date: latestPhys.test_date } : null),
      },
      {
        code: "strength_pushups",
        name: "Push-ups",
        unit: "repetitions",
        direction: "higher_is_better",
        result: findScore("strength_pushups") || (latestPhys?.strength_pushups ? { value: latestPhys.strength_pushups, unit: "reps", date: latestPhys.test_date } : null),
      },
      {
        code: "strength_core_hold",
        name: "Core Hold",
        unit: "seconds",
        direction: "higher_is_better",
        result: findScore("strength_core_hold") || (latestPhys?.strength_core_hold ? { value: latestPhys.strength_core_hold, unit: "seconds", date: latestPhys.test_date } : null),
      },
    ];

    // 2. Coordinative Capacity (6 parameters)
    const coordinative = [
      { code: "balance_stability", name: "Balance Stability", unit: "rating 1-5", direction: "higher_is_better", result: findScore("balance_stability") },
      { code: "motor_reaction", name: "Motor Reaction", unit: "rating 1-5", direction: "higher_is_better", result: findScore("motor_reaction") },
      { code: "positioning_sense", name: "Positioning Sense", unit: "rating 1-5", direction: "higher_is_better", result: findScore("positioning_sense") },
      { code: "pressure_management", name: "Pressure Management", unit: "rating 1-5", direction: "higher_is_better", result: findScore("pressure_management") },
      { code: "adaptation", name: "Adaptation", unit: "rating 1-5", direction: "higher_is_better", result: findScore("adaptation") },
      { code: "drive_rating", name: "Drive Rating", unit: "rating 1-5", direction: "higher_is_better", result: findScore("drive_rating") },
    ];

    // 3. Technical Capacity (10 parameters)
    const technical = [
      { code: "drive_control_time", name: "Drive Control Time", unit: "seconds", direction: "lower_is_better", result: findScore("drive_control_time") },
      { code: "dribble_feint_time", name: "Dribble / Feint Time", unit: "seconds", direction: "lower_is_better", result: findScore("dribble_feint_time") },
      { code: "defend_ball_percentage", name: "Ball Defending Success", unit: "%", direction: "higher_is_better", result: findScore("defend_ball_percentage") },
      { code: "receive_ball_percentage", name: "Ball Reception Success", unit: "%", direction: "higher_is_better", result: findScore("receive_ball_percentage") },
      { code: "pass_accuracy_percentage", name: "Pass Accuracy", unit: "%", direction: "higher_is_better", result: findScore("pass_accuracy_percentage") },
      { code: "tackle_success_percentage", name: "Tackle Success", unit: "%", direction: "higher_is_better", result: findScore("tackle_success_percentage") },
      { code: "shooting_accuracy_percentage", name: "Shooting Accuracy", unit: "%", direction: "higher_is_better", result: findScore("shooting_accuracy_percentage") },
      { code: "header_accuracy_percentage", name: "Header Accuracy", unit: "%", direction: "higher_is_better", result: findScore("header_accuracy_percentage") },
      { code: "right_foot_accuracy_percentage", name: "Right Foot Accuracy", unit: "%", direction: "higher_is_better", result: findScore("right_foot_accuracy_percentage") },
      { code: "left_foot_accuracy_percentage", name: "Left Foot Accuracy", unit: "%", direction: "higher_is_better", result: findScore("left_foot_accuracy_percentage") },
    ];

    return { physical, coordinative, technical, swimming };
  }, [p.unified_assessments, p.assessment_results, p.physical_tests]);

  // Edit Modal Handlers
  const handleOpenEdit = () => {
    const progInfo = getStudentProgramme(p.tags);
    setEditFormData({
      name: p.name || "",
      jersey_number: p.jersey_number ?? "",
      position: p.position || "FW",
      primary_sport: p.primary_sport || "football",
      programme_type: progInfo?.type || "none",
      email: p.email || "",
      photo_url: p.photo_url || "",
      gender: p.gender || "male",
      date_of_birth: p.date_of_birth || "",
      grade_class: p.grade_class || "",
      blood_group: p.blood_group || "",
      medical_notes: p.medical_notes || "",
      status: p.status || "active",
      guardian_name: p.guardian_name || "",
      guardian_relation: p.guardian_relation || "Father",
      guardian_phone: p.guardian_phone || "",
      guardian_email: p.guardian_email || "",
      emergency_phone: p.emergency_phone || "",
      address_line: p.address_line || "",
      city: p.city || "",
      postal_code: p.postal_code || "",
      tags_string: Array.isArray(p.tags) ? p.tags.join(", ") : "",
      height_cm: physicalProfile.latestHeight?.value ? String(physicalProfile.latestHeight.value) : "",
      weight_kg: physicalProfile.latestWeight?.value ? String(physicalProfile.latestWeight.value) : "",
      measurement_date: new Date().toISOString().split("T")[0],
      sprint_20m: "",
      agility_t_test: "",
      endurance_distance: "",
      strength_pushups: "",
      strength_core_hold: "",
    });
    setEditError("");
    setActiveFormTab("demographics");
    setIsEditModalOpen(true);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingPhoto(true);
    const { publicUrl, error } = await uploadStudentPhoto(file);
    if (error) {
      setEditError(error);
    } else if (publicUrl) {
      setEditFormData((prev) => ({ ...prev, photo_url: publicUrl }));
    }
    setIsUploadingPhoto(false);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditError("");
    if (!editFormData.name.trim()) {
      setEditError("Student name is required.");
      return;
    }

    let tagsArray = editFormData.tags_string
      ? editFormData.tags_string.split(",").map((t) => t.trim()).filter(Boolean)
      : [];

    if (editFormData.programme_type === "scholarship" || editFormData.programme_type === "standard") {
      tagsArray = syncProgrammeTag(tagsArray, editFormData.programme_type);
    } else if (editFormData.programme_type === "none") {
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
    } = editFormData;

    const payload = {
      ...playerUpdates,
      school_id: LIPS_SCHOOL_ID,
      tags: tagsArray,
    };
    delete payload.tags_string;
    delete payload.programme_type;

    setIsSubmittingEdit(true);
    const { error } = await updatePlayer(p.id, payload);
    if (error) {
      setEditError(error);
      setIsSubmittingEdit(false);
      return;
    }

    // Save physical measurements if specified
    const hasMeasurements = [height_cm, weight_kg, sprint_20m, agility_t_test, endurance_distance, strength_pushups, strength_core_hold].some(
      (v) => v !== undefined && v !== null && String(v).trim() !== ""
    );

    if (hasMeasurements) {
      try {
        await fetch("/api/admin/players/measurements", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            player_id: p.id,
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

    setNotification({ type: "success", message: "Student profile and measurements updated successfully!" });
    setIsEditModalOpen(false);
    loadProfile();
    setIsSubmittingEdit(false);
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center h-screen bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500 mb-3" />
        <p className="text-sm font-semibold text-slate-600">Loading Student Profile...</p>
      </div>
    );
  }

  if (!playerData) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center h-screen bg-slate-50 p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-4">
          <User className="w-8 h-8" />
        </div>
        <h2 className="text-lg font-bold text-slate-800">Student Profile Not Found</h2>
        <p className="text-xs text-slate-500 max-w-sm mt-1 mb-5">
          The requested student ID does not match any registered athlete profile.
        </p>
        <Link
          href="/admin/players"
          className="px-4 py-2 bg-slate-900 text-white font-bold text-xs rounded-xl shadow-xs hover:bg-slate-800 transition-colors"
        >
          Return to Students Directory
        </Link>
      </div>
    );
  }

  const isActive = p.status === "active";

  return (
    <div className="flex-1 p-4 sm:p-7 lg:p-8 bg-[#f4f7fc] min-h-screen font-sans text-slate-800 overflow-y-auto">
      {/* Toast Notification */}
      {notification && (
        <div
          className={cn(
            "fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl border shadow-lg transition-all animate-in fade-in",
            notification.type === "success"
              ? "bg-emerald-900 text-emerald-100 border-emerald-700"
              : "bg-rose-900 text-rose-100 border-rose-700"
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
            className="ml-2 hover:opacity-80 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {isDeleteDialogOpen && (
      <DeletePlayerDialog
        player={p}
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onDeleted={() => {
          setIsDeleteDialogOpen(false);
          router.push("/admin/players");
        }}
        onDeactivated={() => {
          setIsDeleteDialogOpen(false);
          setNotification({ type: "success", message: "Student profile deactivated. All records were kept." });
          loadProfile();
        }}
      />
      )}

      {/* TOP BAR / BREADCRUMB ROW (matching screenshot) */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-5">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
          <Link href="/admin/players" className="text-slate-500 hover:text-slate-900 transition-colors">
            Students
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-bold text-slate-900">{p.name}</span>
        </div>

        {/* Top Controls: Search, School Dropdown, User Role */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search students input */}
          <div className="relative min-w-[200px] sm:min-w-[240px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search students..."
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200/90 rounded-xl text-xs font-medium text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-2xs"
            />
          </div>

          {/* School Selector Dropdown */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200/90 rounded-xl text-xs font-medium text-slate-700 shadow-2xs">
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold text-slate-800">Little India Public School</span>
            <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5" />
          </div>

          {/* User Profile Badge */}
          <div className="flex items-center gap-2 pl-2">
            <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-2xs">
              C
            </div>
            <span className="text-xs font-bold text-slate-800">Coach</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </div>
        </div>
      </div>

      {/* 1. PROFILE HEADER CARD (matching screenshot) */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/80 shadow-2xs mb-5">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6">
            {/* Student Photo / Avatar (~110px x 110px) */}
            <div className="shrink-0">
              {p.photo_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={p.photo_url}
                  alt={p.name}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl sm:rounded-3xl object-cover border-2 border-slate-100 shadow-xs"
                />
              ) : (
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl sm:rounded-3xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/20 border-2 border-emerald-500/30 text-emerald-700 flex items-center justify-center font-black text-2xl sm:text-3xl uppercase shadow-xs">
                  {p.name ? p.name.slice(0, 2) : "ST"}
                </div>
              )}
            </div>

            {/* Name, Status, Student ID & Key Attributes */}
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-1">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {p.name}
                </h1>
                <span
                  className={cn(
                    "text-xs font-bold px-2.5 py-0.5 rounded-full capitalize",
                    isActive
                      ? "bg-emerald-100/80 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  {p.status || "Active"}
                </span>
              </div>

              {/* Student ID */}
              <div className="text-xs text-slate-400 font-medium mb-4">
                Student ID <span className="font-mono font-bold text-slate-800 ml-1">{studentId}</span>
              </div>

              {/* Info Items Row (Age, Gender, DOB, Sport, Batch) */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 sm:gap-6 pt-1 text-xs">
                {/* Age */}
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900">{age ? `${age} years` : "—"}</div>
                    <div className="text-[11px] text-slate-400 font-medium">Age</div>
                  </div>
                </div>

                {/* Gender */}
                <div className="flex items-start gap-2.5">
                  <User className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900 capitalize">{p.gender || "—"}</div>
                    <div className="text-[11px] text-slate-400 font-medium">Gender</div>
                  </div>
                </div>

                {/* Date of Birth */}
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900">{formatDOB(p.date_of_birth)}</div>
                    <div className="text-[11px] text-slate-400 font-medium">Date of Birth</div>
                  </div>
                </div>

                {/* Primary Sport */}
                <div className="flex items-start gap-2.5">
                  <CircleDot className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900">{formatSportName(p.primary_sport)}</div>
                    <div className="text-[11px] text-slate-400 font-medium">Sport</div>
                  </div>
                </div>

                {/* Batch */}
                <div className="flex items-start gap-2.5">
                  <Tag className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900 truncate max-w-[120px]">{batchInfo}</div>
                    <div className="text-[11px] text-slate-400 font-medium">Batch</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Header Action Buttons */}
          <div className="flex items-center gap-2 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setIsPaymentModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer"
            >
              <IndianRupee className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Record Payment</span>
            </button>
            <button
              type="button"
              onClick={handleOpenEdit}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-blue-50/60 text-blue-600 border border-blue-200/90 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-2xs cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5 text-blue-600 stroke-[2.5]" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              id="delete-player-button"
              onClick={() => setIsDeleteDialogOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200/90 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-2xs cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. FOUR TABS BAR (Overview / Assessments / Details / Fee Payments) */}
      <div className="flex items-center gap-4 border-b border-slate-200/80 mb-6 bg-transparent px-1">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={cn(
            "pb-3 px-2 text-sm font-bold transition-all border-b-2 cursor-pointer",
            activeTab === "overview"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          Overview
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("assessments")}
          className={cn(
            "pb-3 px-2 text-sm font-bold transition-all border-b-2 cursor-pointer",
            activeTab === "assessments"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          Assessments
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("details")}
          className={cn(
            "pb-3 px-2 text-sm font-bold transition-all border-b-2 cursor-pointer",
            activeTab === "details"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          Details
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("payments")}
          className={cn(
            "pb-3 px-2 text-sm font-bold transition-all border-b-2 cursor-pointer flex items-center gap-2",
            activeTab === "payments"
              ? "border-emerald-600 text-emerald-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          )}
        >
          <span>Fee Payments</span>
          {Number(p.total_paid || 0) > 0 ? (
            <span className="font-mono text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2 py-0.5 rounded-full">
              ₹{Number(p.total_paid).toLocaleString("en-IN")}
            </span>
          ) : (
            <span className="font-mono text-[11px] font-semibold bg-slate-100 text-slate-500 px-1.5 py-0.2 rounded-full">
              ₹0
            </span>
          )}
        </button>
      </div>

      {/* 3. OVERVIEW TAB CONTENT (Exact match to screenshot) */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Top Row: Physical Profile (Left) & Basic Information (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Card: Physical Profile (Height, Weight, BMI) */}
            <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
              <div>
                {/* Card Title & Icon */}
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                      <Activity className="w-4 h-4 stroke-[2.5]" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900 tracking-tight">
                        Physical Profile
                      </h2>
                      <p className="text-xs text-slate-400">Latest recorded measurements</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMeasurementModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50/80 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-2xs"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Measurements &amp; Ratings</span>
                  </button>
                </div>

                {/* 3 Compact Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {/* Height */}
                  <div className="p-4 rounded-2xl bg-[#f0f7ff] border border-blue-100 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center shrink-0">
                      <Activity className="w-5 h-5 stroke-[2.2]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-slate-500">Height</div>
                      <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight my-0.5">
                        {physicalProfile.latestHeight ? `${physicalProfile.latestHeight.value} cm` : "—"}
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">
                        {formatMeasurementDate(physicalProfile.latestHeight?.date)}
                      </div>
                    </div>
                  </div>

                  {/* Weight */}
                  <div className="p-4 rounded-2xl bg-[#fff5f5] border border-rose-100 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
                      <Scale className="w-5 h-5 stroke-[2.2]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-slate-500">Weight</div>
                      <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight my-0.5">
                        {physicalProfile.latestWeight ? `${physicalProfile.latestWeight.value} kg` : "—"}
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">
                        {formatMeasurementDate(physicalProfile.latestWeight?.date)}
                      </div>
                    </div>
                  </div>

                  {/* BMI */}
                  <div className="p-4 rounded-2xl bg-[#f0fdf4] border border-emerald-100 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600/10 text-emerald-600 flex items-center justify-center shrink-0">
                      <Activity className="w-5 h-5 stroke-[2.2]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-slate-500">BMI</div>
                      <div className="flex items-center gap-2 my-0.5">
                        <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                          {physicalProfile.latestBMI ? physicalProfile.latestBMI.value : "—"}
                        </span>
                        {physicalProfile.latestBMI && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                            {physicalProfile.latestBMI.status}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">
                        {formatMeasurementDate(physicalProfile.latestBMI?.date)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Compact Skill & Passport Ratings Grid (Out of 10) */}
                <div className="mt-5 pt-5 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Trophy className="w-4 h-4 text-emerald-600" />
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        Skill &amp; Card Ratings (Out of 10)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsMeasurementModalOpen(true)}
                      className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>
                        {Object.keys(physicalProfile.latestRatings || {}).length > 0
                          ? "Edit Ratings"
                          : "Add Ratings"}
                      </span>
                    </button>
                  </div>

                  <div
                    className={cn(
                      "grid gap-2",
                      (p.primary_sport || "").toLowerCase().includes("swim")
                        ? "grid-cols-3"
                        : "grid-cols-3 sm:grid-cols-5"
                    )}
                  >
                    {((p.primary_sport || "").toLowerCase().includes("swim")
                      ? [
                          ["swim_speed_sec", "Speed", "s"],
                          ["swim_stamina_m", "Stamina", "m"],
                          ["swim_breath_hold_sec", "Breath", "s"],
                        ]
                      : [
                          ["speed", "Speed", ""],
                          ["acceleration", "Accel.", ""],
                          ["stamina", "Stamina", ""],
                          ["strength", "Strength", ""],
                          ["dribbling", "Dribbling", ""],
                          ["ball_control", "Ball Ctrl", ""],
                          ["passing", "Passing", ""],
                          ["shoot", "Shooting", ""],
                          ["tackle", "Tackling", ""],
                        ]
                    ).map(([code, label, suffix]) => {
                      const val = physicalProfile.latestRatings?.[code];
                      const hasVal = val !== undefined && val !== null;
                      const formatted = hasVal
                        ? suffix === "m"
                          ? `${Math.round(Number(val))}m`
                          : suffix === "s"
                          ? formatSwimSec(val)
                          : `${Number(val).toFixed(1)}`
                        : "—";
                      return (
                        <div
                          key={code}
                          className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-1"
                        >
                          <span className="text-[11px] font-semibold text-slate-500 truncate">
                            {label}
                          </span>
                          <span
                            className={cn(
                              "text-xs font-black tabular-nums",
                              hasVal ? "text-slate-900" : "text-slate-300"
                            )}
                          >
                            {formatted}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Card: Basic Information (Only full name, age, gender, DOB) */}
            <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
              <div>
                {/* Card Title & Icon */}
                <div className="flex items-center gap-3 mb-5">
                  <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                    <FileText className="w-4 h-4 stroke-[2.5]" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 tracking-tight">
                      Basic Information
                    </h2>
                  </div>
                </div>

                {/* Key-Value Rows */}
                <div className="divide-y divide-slate-100 text-xs">
                  <div className="py-2.5 flex justify-between items-center">
                    <span className="text-slate-400 font-medium">Full Name</span>
                    <span className="font-bold text-slate-900">{p.name}</span>
                  </div>
                  <div className="py-2.5 flex justify-between items-center">
                    <span className="text-slate-400 font-medium">Age</span>
                    <span className="font-bold text-slate-900">{age ? `${age} years` : "—"}</span>
                  </div>
                  <div className="py-2.5 flex justify-between items-center">
                    <span className="text-slate-400 font-medium">Gender</span>
                    <span className="font-bold text-slate-900 capitalize">{p.gender || "—"}</span>
                  </div>
                  <div className="py-2.5 flex justify-between items-center">
                    <span className="text-slate-400 font-medium">Date of Birth</span>
                    <span className="font-bold text-slate-900">{formatDOB(p.date_of_birth)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Card: Attendance & Recent Training */}
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200/80 shadow-2xs">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                <Calendar className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight">
                  Attendance & Recent Training
                </h2>
                <p className="text-xs text-slate-400">Current month overview and latest sessions</p>
              </div>
            </div>

            {/* Content: Ring + Stat Boxes (Left) & Recent Sessions (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Column: Circular Ring & Present/Absent counts */}
              <div className="lg:col-span-5 flex flex-col sm:flex-row items-center justify-center gap-6 p-4 rounded-2xl bg-slate-50/50 border border-slate-100">
                {/* SVG Progress Ring */}
                <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    {/* Background circle */}
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      className="stroke-slate-200"
                      strokeWidth="8"
                      fill="transparent"
                    />
                    {/* Active progress circle */}
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      className="stroke-emerald-500 transition-all duration-1000 ease-out"
                      strokeWidth="8"
                      strokeDasharray={251.2}
                      strokeDashoffset={251.2 - (251.2 * Math.min(attendanceOverview.attendancePct, 100)) / 100}
                      strokeLinecap="round"
                      fill="transparent"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-2xl font-black text-slate-900 tracking-tight leading-none">
                      {attendanceOverview.attendancePct}%
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400 mt-1">
                      Attendance
                    </span>
                    <span className="text-[9px] text-slate-400">October 2026</span>
                  </div>
                </div>

                {/* Present & Absent Stat Boxes */}
                <div className="flex sm:flex-col gap-3">
                  <div className="p-3 bg-emerald-50/70 border border-emerald-100/90 rounded-2xl text-center min-w-[85px]">
                    <div className="text-[11px] font-bold text-emerald-800 mb-0.5">Present</div>
                    <div className="text-2xl font-black text-emerald-600 leading-none">
                      {attendanceOverview.presentCount}
                    </div>
                  </div>
                  <div className="p-3 bg-rose-50/70 border border-rose-100/90 rounded-2xl text-center min-w-[85px]">
                    <div className="text-[11px] font-bold text-rose-800 mb-0.5">Absent</div>
                    <div className="text-2xl font-black text-rose-600 leading-none">
                      {attendanceOverview.absentCount}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Recent Sessions List */}
              <div className="lg:col-span-7">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-slate-500" />
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Recent Sessions
                    </h3>
                  </div>
                  <Link
                    href="/admin/sessions"
                    className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-600 text-xs font-bold rounded-lg transition-colors"
                  >
                    View All
                  </Link>
                </div>

                {attendanceOverview.recentSessions.length === 0 ? (
                  <div className="py-8 text-center bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-xs font-medium text-slate-400">
                      No training sessions logged for this athlete yet.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs">
                    {attendanceOverview.recentSessions.map((sess) => (
                      <div
                        key={sess.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/80 px-2 rounded-xl transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-slate-500 min-w-[110px]">
                            {sess.date}
                          </span>
                          <span
                            className={cn(
                              "w-2 h-2 rounded-full shrink-0",
                              sess.present ? "bg-emerald-500" : "bg-rose-500"
                            )}
                          />
                          <span className="font-bold text-slate-800 truncate max-w-[200px]">
                            {sess.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 text-slate-400 self-end sm:self-auto">
                          <span className="font-mono text-[11px]">{sess.time}</span>
                          <span className="text-slate-600 font-medium min-w-[90px] text-right">
                            {sess.coach}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. ASSESSMENTS TAB CONTENT */}
      {activeTab === "assessments" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Sport-Specific Assessment Matrix
              </h2>
              <p className="text-xs text-slate-500">
                Standardized athletic assessment parameters configured for {formatSportName(p.primary_sport)}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                {p.primary_sport === "football"
                  ? "21 Parameters Configured"
                  : (p.primary_sport || "").toLowerCase().includes("swim")
                  ? "3 Swimming Parameters Configured"
                  : "General Fitness Metrics"}
              </span>
              <button
                type="button"
                onClick={() => setIsMeasurementModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-2xs active:scale-95 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {(p.primary_sport || "").toLowerCase().includes("swim")
                    ? "Record Swimming Ratings"
                    : "Record Physical Test"}
                </span>
              </button>
            </div>
          </div>

          {/* Dedicated Swimming Parameters Card (Speed, Stamina, Breath Hold) */}
          {(p.primary_sport || "").toLowerCase().includes("swim") && (
            <div className="bg-white p-6 rounded-3xl border border-cyan-200/80 shadow-2xs">
              <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
                <div className="p-1.5 rounded-lg bg-cyan-50 text-cyan-600">
                  <Activity className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  Swimming Core Parameters (Speed, Stamina, Breath Hold)
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {footballParameters.swimming.map((param) => (
                  <div
                    key={param.code}
                    className="p-4 rounded-2xl bg-cyan-50/40 border border-cyan-200/60 flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-xs font-bold text-slate-800">{param.name}</span>
                      <span className="text-[10px] font-mono text-cyan-700 px-1.5 py-0.5 rounded bg-white border border-cyan-200">
                        out of 10
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2 my-1">
                      <span className="text-2xl font-black text-slate-900 tabular-nums">
                        {param.result ? Number(param.result.value).toFixed(1) : "—"}
                      </span>
                      <span className="text-xs text-slate-400">
                        {param.result ? "/ 10" : "no score"}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 pt-2 border-t border-cyan-200/50 flex justify-between">
                      <span>Higher is better</span>
                      <span>{param.result?.date ? formatDOB(param.result.date) : "Untested"}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Category 1: Physical Capacity (5 parameters) */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
              <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                <Dumbbell className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                1. Physical Capacity (5 Parameters)
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {footballParameters.physical.map((param) => (
                <div
                  key={param.code}
                  className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/60 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="text-xs font-bold text-slate-800">{param.name}</span>
                    <span className="text-[10px] font-mono text-slate-400 px-1.5 py-0.5 rounded bg-white border border-slate-200">
                      {param.unit}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2 my-1">
                    <span className="text-xl font-black text-slate-900">
                      {param.result ? param.result.value : "—"}
                    </span>
                    <span className="text-xs text-slate-400">
                      {param.result ? param.result.unit : "no score"}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-200/50 flex justify-between">
                    <span>{param.direction === "lower_is_better" ? "Lower is better" : "Higher is better"}</span>
                    <span>{param.result?.date ? formatDOB(param.result.date) : "Untested"}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Category 2: Coordinative Capacity (6 parameters for Football) */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
              <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600">
                <Activity className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                2. Coordinative Capacity (6 Parameters)
              </h3>
            </div>

            {p.primary_sport === "football" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {footballParameters.coordinative.map((param) => (
                  <div
                    key={param.code}
                    className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/60 flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-xs font-bold text-slate-800">{param.name}</span>
                      <span className="text-[10px] font-mono text-slate-400 px-1.5 py-0.5 rounded bg-white border border-slate-200">
                        {param.unit}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2 my-1">
                      <span className="text-xl font-black text-slate-900">
                        {param.result ? param.result.value : "—"}
                      </span>
                      <span className="text-xs text-slate-400">
                        {param.result ? "/ 5" : "no score"}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-200/50 flex justify-between">
                      <span>Rating Scale</span>
                      <span>{param.result?.date ? formatDOB(param.result.date) : "Untested"}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 px-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                <p className="text-xs text-slate-500 font-medium">
                  Sport-specific coordinative parameters for {formatSportName(p.primary_sport)} are not yet configured.
                </p>
              </div>
            )}
          </div>

          {/* Category 3: Technical Capacity (10 parameters for Football) */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
              <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
                <Target className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                3. Technical Capacity (10 Parameters)
              </h3>
            </div>

            {p.primary_sport === "football" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {footballParameters.technical.map((param) => (
                  <div
                    key={param.code}
                    className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/60 flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="text-xs font-bold text-slate-800">{param.name}</span>
                      <span className="text-[10px] font-mono text-slate-400 px-1.5 py-0.5 rounded bg-white border border-slate-200">
                        {param.unit}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-2 my-1">
                      <span className="text-xl font-black text-slate-900">
                        {param.result ? param.result.value : "—"}
                      </span>
                      <span className="text-xs text-slate-400">
                        {param.result ? param.result.unit : "no score"}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-200/50 flex justify-between">
                      <span>{param.direction === "lower_is_better" ? "Lower is better" : "Higher is better"}</span>
                      <span>{param.result?.date ? formatDOB(param.result.date) : "Untested"}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 px-4 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                <p className="text-xs text-slate-500 font-medium">
                  Sport-specific technical parameters for {formatSportName(p.primary_sport)} are not yet configured.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. DETAILS TAB CONTENT */}
      {activeTab === "details" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Personal & Academic Profile */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
              <User className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Personal & Academic Details</h3>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Student ID</span>
                <span className="font-mono font-bold text-slate-800">{studentId}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Full Name</span>
                <span className="font-bold text-slate-800">{p.name}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Academic Standard</span>
                <span className="font-bold text-slate-800">{p.grade_class || "—"}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Gender</span>
                <span className="font-semibold text-slate-800 capitalize">{p.gender || "—"}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Date of Birth</span>
                <span className="font-semibold text-slate-800">{formatDOB(p.date_of_birth)}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Blood Group</span>
                <span className="font-semibold text-slate-800">{p.blood_group || "—"}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Student Email</span>
                <span className="font-mono text-slate-700">{p.email || "—"}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Status</span>
                <span className="font-bold text-emerald-700 capitalize">{p.status || "active"}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Medical Notes</span>
                <span className="font-medium text-slate-700 text-right max-w-[200px]">{p.medical_notes || "None"}</span>
              </div>
            </div>
          </div>

          {/* Card 2: Guardian Contacts */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
              <Phone className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Guardian & Emergency Contacts</h3>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Parent / Guardian Name</span>
                <span className="font-bold text-slate-800">{p.guardian_name || "—"}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Relationship</span>
                <span className="font-semibold text-slate-800">{p.guardian_relation || "Father"}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Primary Phone</span>
                <span className="font-mono font-bold text-slate-800">{p.guardian_phone || "—"}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Guardian Email</span>
                <span className="font-mono text-slate-700">{p.guardian_email || "—"}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Emergency Phone</span>
                <span className="font-mono text-slate-800">{p.emergency_phone || "—"}</span>
              </div>
            </div>
          </div>

          {/* Card 3: Residential & Campus Information */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
              <MapPin className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Address & Residential Info</h3>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Residential Address</span>
                <span className="font-medium text-slate-800 text-right max-w-[200px]">{p.address_line || "—"}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">City / Town</span>
                <span className="font-semibold text-slate-800">{p.city || "—"}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Postal Code</span>
                <span className="font-mono text-slate-800">{p.postal_code || "—"}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Campus Location</span>
                <span className="font-medium text-slate-800">Mongam, Malappuram, Kerala</span>
              </div>
            </div>
          </div>

          {/* Card 4: Sport & Batch Assignments */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
              <Trophy className="w-4 h-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">Sport & Batch Assignments</h3>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Enrolled Institution</span>
                <span className="font-semibold text-slate-800">Little India Public School (LIPS-90)</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Primary Sport</span>
                <span className="font-bold text-slate-800">{formatSportName(p.primary_sport)}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Current Batch</span>
                <span className="font-bold text-blue-700">{batchInfo}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Position & Jersey</span>
                <span className="font-mono text-slate-800">
                  {p.position || "Player"} #{p.jersey_number ?? "—"}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-400">Enrolment Tags</span>
                <div className="flex flex-wrap gap-1 justify-end">
                  {Array.isArray(p.tags) && p.tags.length > 0 ? (
                    p.tags.map((tag, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        {tag}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </div>
              </div>
              <div className="py-2.5 flex justify-between items-center">
                <span className="text-slate-400">Assigned Coaches</span>
                <span className="font-medium text-slate-800 text-right">
                  {p.coaches && p.coaches.length > 0
                    ? p.coaches.map((c) => c.name).join(", ")
                    : "Mohammed Anas, Coach Farhan"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. FEE PAYMENTS TAB CONTENT */}
      {activeTab === "payments" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Top Summary KPI Cards (4 Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Amount Paid (Credits) */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Total Paid (Credit)
                </span>
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600">
                  <IndianRupee className="w-4 h-4 stroke-[2.5]" />
                </div>
              </div>
              <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
                ₹{Number(p.total_paid || 0).toLocaleString("en-IN")}
              </div>
              <p className="text-[11px] text-emerald-600 font-medium mt-1">
                {Array.isArray(p.payments) ? p.payments.length : 0} payment receipts
              </p>
            </div>

            {/* Card 2: Total Demands (Debits) */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Total Demanded (Debit)
                </span>
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                  <Receipt className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
                ₹{Number(p.total_charges || 0).toLocaleString("en-IN")}
              </div>
              <p className="text-[11px] text-slate-400 font-medium mt-1">
                {Array.isArray(p.charges) ? p.charges.length : 0} monthly demands
              </p>
            </div>

            {/* Card 3: Net Account Balance */}
            <div className={cn(
              "p-5 rounded-3xl border shadow-2xs",
              p.fee_status === "credit"
                ? "bg-emerald-50/50 border-emerald-200/80"
                : p.fee_status === "due"
                ? "bg-rose-50/50 border-rose-200/80"
                : "bg-white border-slate-200/80"
            )}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Account Balance
                </span>
                <span className={cn(
                  "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                  p.fee_status === "credit"
                    ? "bg-emerald-100 text-emerald-800"
                    : p.fee_status === "due"
                    ? "bg-rose-100 text-rose-800"
                    : "bg-slate-100 text-slate-600"
                )}>
                  {p.fee_status === "credit"
                    ? "Advance"
                    : p.fee_status === "due"
                    ? "Pending"
                    : p.fee_status === "scholarship"
                    ? "Scholarship"
                    : "Settled"}
                </span>
              </div>
              <div className="text-2xl font-black font-mono tracking-tight text-slate-900">
                {p.fee_status === "credit" ? (
                  <span className="text-emerald-700">
                    +₹{Math.abs(Number(p.balance || 0)).toLocaleString("en-IN")}
                  </span>
                ) : p.fee_status === "due" ? (
                  <span className="text-rose-700">
                    Due: ₹{Number(p.balance || 0).toLocaleString("en-IN")}
                  </span>
                ) : (
                  <span>₹0</span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 font-medium mt-1">
                {p.fee_status === "credit"
                  ? "Advance credit for upcoming months"
                  : p.fee_status === "due"
                  ? "Action needed: pending dues"
                  : p.fee_status === "scholarship"
                  ? "100% scholarship funded"
                  : "All session charges cleared"}
              </p>
            </div>

            {/* Card 4: Last Payment Date & Quick Action */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Last Payment
                  </span>
                  <div className="p-2 rounded-xl bg-slate-100 text-slate-600">
                    <Calendar className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-base font-bold text-slate-800">
                  {Array.isArray(p.payments) && p.payments.length > 0
                    ? formatDOB(p.payments[0].received_on)
                    : "No payments yet"}
                </div>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Record Payment</span>
                </button>
              </div>
            </div>
          </div>

          {/* Monthly Fee Schedule & Payment Matrix */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/40">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Monthly Payment Tracking & Schedule
                </h3>
              </div>
              <span className="text-xs font-medium text-slate-400">
                {Array.isArray(p.monthly_breakdown) ? p.monthly_breakdown.length : 0} billing month{Array.isArray(p.monthly_breakdown) && p.monthly_breakdown.length === 1 ? "" : "s"}
              </span>
            </div>

            {Array.isArray(p.monthly_breakdown) && p.monthly_breakdown.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-6">Billing Month</th>
                      <th className="py-3 px-6 text-right">Fee Demanded</th>
                      <th className="py-3 px-6 text-right">Total Paid</th>
                      <th className="py-3 px-6 text-right">Balance / Dues</th>
                      <th className="py-3 px-6 text-center">Status</th>
                      <th className="py-3 px-6">Receipt(s) on File</th>
                      <th className="py-3 px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {p.monthly_breakdown.map((m) => {
                      const isFullyPaid = m.status === "paid";
                      const isPartial = m.status === "partial";
                      const isCredit = m.status === "credit";
                      const isUnpaid = m.status === "unpaid";

                      return (
                        <tr key={m.month} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3.5 px-6 font-bold text-slate-900">
                            {m.month_label}
                          </td>
                          <td className="py-3.5 px-6 text-right font-mono font-bold text-slate-700">
                            ₹{Number(m.demanded || 0).toLocaleString("en-IN")}
                          </td>
                          <td className="py-3.5 px-6 text-right font-mono font-bold text-emerald-700">
                            ₹{Number(m.paid || 0).toLocaleString("en-IN")}
                          </td>
                          <td className="py-3.5 px-6 text-right font-mono font-bold">
                            {m.outstanding > 0 ? (
                              <span className="text-rose-600">Due ₹{Number(m.outstanding).toLocaleString("en-IN")}</span>
                            ) : m.paid > m.demanded ? (
                              <span className="text-purple-600">+₹{Number(m.paid - m.demanded).toLocaleString("en-IN")} Extra</span>
                            ) : (
                              <span className="text-emerald-600">Cleared</span>
                            )}
                          </td>
                          <td className="py-3.5 px-6 text-center">
                            {isFullyPaid && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Fully Paid
                              </span>
                            )}
                            {isPartial && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                Partially Paid
                              </span>
                            )}
                            {isCredit && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                Advance / Credit
                              </span>
                            )}
                            {isUnpaid && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                Unpaid
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-6 font-mono text-[11px] text-slate-500">
                            {Array.isArray(m.payments) && m.payments.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {m.payments.map((pRec) => (
                                  <span
                                    key={pRec.id}
                                    className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[10px] text-slate-700"
                                  >
                                    {pRec.receipt_number || "RCP"}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">No receipt</span>
                            )}
                          </td>
                          <td className="py-3.5 px-6 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleQuickPayMonth(m)}
                              className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>{m.outstanding > 0 ? "Pay Dues" : "+ Add Pay"}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-400">
                No monthly schedule records yet.
              </div>
            )}
          </div>

          {/* Payment History Ledger (Credits) */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/40">
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Payment History & Receipts (Credits)
                </h3>
              </div>
              <span className="text-xs font-medium text-slate-400">
                {Array.isArray(p.payments) ? p.payments.length : 0} record{Array.isArray(p.payments) && p.payments.length === 1 ? "" : "s"}
              </span>
            </div>

            {Array.isArray(p.payments) && p.payments.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-6">Billing Month</th>
                      <th className="py-3 px-6">Payment Date</th>
                      <th className="py-3 px-6">Amount</th>
                      <th className="py-3 px-6">Method</th>
                      <th className="py-3 px-6">Receipt #</th>
                      <th className="py-3 px-6">Reference #</th>
                      <th className="py-3 px-6">Notes</th>
                      <th className="py-3 px-6">Status</th>
                      <th className="py-3 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {p.payments.map((pmt) => {
                      const isVoided = pmt.is_voided || pmt.status === "voided" || pmt.status === "refunded";

                      return (
                        <tr
                          key={pmt.id}
                          className={cn(
                            "transition-colors",
                            isVoided ? "bg-rose-50/20 text-slate-400" : "hover:bg-slate-50/60"
                          )}
                        >
                          <td className="py-3.5 px-6 font-bold text-slate-800">
                            {pmt.month_label || "—"}
                          </td>
                          <td className="py-3.5 px-6 font-semibold text-slate-700">
                            {formatDOB(pmt.received_on)}
                          </td>
                          <td className="py-3.5 px-6">
                            {isVoided ? (
                              <span className="font-mono font-medium line-through text-slate-400 text-sm">
                                ₹{Number(pmt.amount).toLocaleString("en-IN")}
                              </span>
                            ) : (
                              <span className="font-mono font-bold text-emerald-700 text-sm">
                                ₹{Number(pmt.amount).toLocaleString("en-IN")}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-6 uppercase text-[11px] tracking-wide text-slate-600">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold">
                              {pmt.payment_method || "cash"}
                            </span>
                          </td>
                          <td className="py-3.5 px-6 font-mono text-[11px] text-slate-500">
                            {pmt.receipt_number || "—"}
                          </td>
                          <td className="py-3.5 px-6 font-mono text-[11px] text-slate-500">
                            {pmt.reference_number || "—"}
                          </td>
                          <td className="py-3.5 px-6 text-slate-600 max-w-xs truncate">
                            {pmt.plain_notes || pmt.notes || "—"}
                          </td>
                          <td className="py-3.5 px-6">
                            {isVoided ? (
                              <div className="flex flex-col gap-0.5">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  Voided
                                </span>
                                {pmt.void_reason && (
                                  <span className="text-[10px] text-rose-500 truncate max-w-[120px]" title={pmt.void_reason}>
                                    {pmt.void_reason}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 capitalize">
                                {pmt.status || "received"}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              {!isVoided ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingPayment(pmt);
                                      setIsEditPaymentModalOpen(true);
                                    }}
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                                    title="Edit payment details (amount, month, notes)"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReversingPayment(pmt);
                                      setIsReverseDialogOpen(true);
                                    }}
                                    className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                                    title="Undo / Reverse this payment"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              ) : (
                                <span className="text-[11px] text-slate-400 italic">Reversed</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-12 text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 border border-emerald-100">
                  <IndianRupee className="w-6 h-6 stroke-[2]" />
                </div>
                <h4 className="text-sm font-bold text-slate-800">
                  No fee payments recorded yet
                </h4>
                <p className="text-xs text-slate-400 max-w-xs mt-1 mb-4">
                  There are no payment receipts on file for this student athlete.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Record First Payment</span>
                </button>
              </div>
            )}
          </div>

          {/* Monthly Demands Table (Debits) */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/40">
              <div className="flex items-center gap-2.5">
                <Receipt className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Monthly Fee Demands & Session Charges (Debits)
                </h3>
              </div>
              <span className="text-xs font-medium text-slate-400">
                {Array.isArray(p.charges) ? p.charges.length : 0} billing demand{Array.isArray(p.charges) && p.charges.length === 1 ? "" : "s"}
              </span>
            </div>

            {Array.isArray(p.charges) && p.charges.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-6">Billing Month</th>
                      <th className="py-3 px-6">Sport</th>
                      <th className="py-3 px-6">Fee Demanded</th>
                      <th className="py-3 px-6">Description / Session Reason</th>
                      <th className="py-3 px-6 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {p.charges.map((chg) => (
                      <tr key={chg.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-6 font-semibold text-slate-900">
                          {formatDOB(chg.billing_period)}
                        </td>
                        <td className="py-3.5 px-6 font-medium capitalize text-slate-700">
                          {formatSportName(chg.sport)}
                        </td>
                        <td className="py-3.5 px-6 font-mono font-bold text-slate-900 text-sm">
                          ₹{Number(chg.amount).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3.5 px-6 text-slate-600">
                          {chg.description || "Monthly training fee"}
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 capitalize">
                            {chg.status || "active"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-8 px-6 text-center text-slate-400 text-xs">
                {p.fee_status === "scholarship"
                  ? "This student is enrolled in Scholarship Training (100% funded) and has no fee demands."
                  : "No specific monthly fee demands generated yet for this student."}
              </div>
            )}
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-7 my-8 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-500/10 text-blue-600 rounded-xl">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Edit Student Profile</h2>
                  <p className="text-xs text-slate-500">Updating records for {p.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error Banner */}
            {editError && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{editError}</span>
              </div>
            )}

            {/* Tabs */}
            <div className="flex border-b border-slate-200 mb-5 gap-2 overflow-x-auto text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveFormTab("demographics")}
                className={cn(
                  "pb-2 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer",
                  activeFormTab === "demographics"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                1. Demographics & Academics
              </button>
              <button
                type="button"
                onClick={() => setActiveFormTab("athletic")}
                className={cn(
                  "pb-2 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer",
                  activeFormTab === "athletic"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                2. Sports & Batch
              </button>
              <button
                type="button"
                onClick={() => setActiveFormTab("guardian")}
                className={cn(
                  "pb-2 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer",
                  activeFormTab === "guardian"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                3. Guardian Contacts
              </button>
              <button
                type="button"
                onClick={() => setActiveFormTab("medical")}
                className={cn(
                  "pb-2 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer",
                  activeFormTab === "medical"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                4. Medical Info
              </button>
              <button
                type="button"
                onClick={() => setActiveFormTab("measurements")}
                className={cn(
                  "pb-2 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer",
                  activeFormTab === "measurements"
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                5. Physical & Measurements
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              {/* TAB 1 */}
              {activeFormTab === "demographics" && (
                <div className="space-y-4 animate-in fade-in">
                  {/* Photo Upload */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center overflow-hidden shrink-0">
                      {editFormData.photo_url ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={editFormData.photo_url}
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
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                          ) : (
                            <UploadCloud className="w-3.5 h-3.5 text-blue-600" />
                          )}
                          <span>{editFormData.photo_url ? "Change Photo" : "Upload Portrait"}</span>
                        </button>
                        {editFormData.photo_url && (
                          <button
                            type="button"
                            onClick={() => setEditFormData({ ...editFormData, photo_url: "" })}
                            className="px-3 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400">JPG, PNG or WebP portrait image.</p>
                    </div>
                  </div>

                  {/* Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={editFormData.name || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                      <select
                        value={editFormData.gender || "male"}
                        onChange={(e) => setEditFormData({ ...editFormData, gender: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                      >
                        {GENDERS.map((g) => (
                          <option key={g.value} value={g.value}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Date of Birth</label>
                      <input
                        type="date"
                        value={editFormData.date_of_birth || ""}
                        onChange={(e) => setEditFormData({ ...editFormData, date_of_birth: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Grade / Class</label>
                      <input
                        type="text"
                        placeholder="e.g. 5-B"
                        value={editFormData.grade_class || ""}
                        onChange={(e) => setEditFormData({ ...editFormData, grade_class: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Email (Optional)</label>
                      <input
                        type="email"
                        value={editFormData.email || ""}
                        onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2 */}
              {activeFormTab === "athletic" && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Primary Sport *</label>
                      <select
                        value={editFormData.primary_sport || "football"}
                        onChange={(e) => setEditFormData({ ...editFormData, primary_sport: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-500"
                      >
                        {PRIMARY_SPORTS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Batch / Programme</label>
                      <select
                        value={editFormData.programme_type || "scholarship"}
                        onChange={(e) => setEditFormData({ ...editFormData, programme_type: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:border-blue-500"
                      >
                        <option value="scholarship">Scholarship Batch (Sponsored)</option>
                        <option value="standard">Standard Batch (Paid)</option>
                        <option value="none">Regular (Unassigned)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Position</label>
                      <select
                        value={editFormData.position || "FW"}
                        onChange={(e) => setEditFormData({ ...editFormData, position: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                      >
                        {POSITIONS.map((pos) => (
                          <option key={pos.value} value={pos.value}>
                            {pos.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Jersey Number</label>
                      <input
                        type="number"
                        placeholder="e.g. 10"
                        value={editFormData.jersey_number || ""}
                        onChange={(e) => setEditFormData({ ...editFormData, jersey_number: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tags (comma-separated)</label>
                    <input
                      type="text"
                      placeholder="e.g. Under-14, Sprinter"
                      value={editFormData.tags_string || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, tags_string: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3 */}
              {activeFormTab === "guardian" && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Guardian Name</label>
                      <input
                        type="text"
                        value={editFormData.guardian_name || ""}
                        onChange={(e) => setEditFormData({ ...editFormData, guardian_name: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Relationship</label>
                      <select
                        value={editFormData.guardian_relation || "Father"}
                        onChange={(e) => setEditFormData({ ...editFormData, guardian_relation: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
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
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Guardian Phone</label>
                      <input
                        type="tel"
                        value={editFormData.guardian_phone || ""}
                        onChange={(e) => setEditFormData({ ...editFormData, guardian_phone: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Guardian Email</label>
                      <input
                        type="email"
                        value={editFormData.guardian_email || ""}
                        onChange={(e) => setEditFormData({ ...editFormData, guardian_email: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Emergency Phone</label>
                    <input
                      type="tel"
                      value={editFormData.emergency_phone || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, emergency_phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              {/* TAB 4 */}
              {activeFormTab === "medical" && (
                <div className="space-y-4 animate-in fade-in">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Blood Group</label>
                    <select
                      value={editFormData.blood_group || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, blood_group: e.target.value })}
                      className="w-full sm:w-60 px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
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
                    <label className="block text-xs font-bold text-slate-700 mb-1">Medical Notes & Allergies</label>
                    <textarea
                      rows={3}
                      value={editFormData.medical_notes || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, medical_notes: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              {/* TAB 5: Physical & Measurements */}
              {activeFormTab === "measurements" && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-blue-900">Anthropometric Profile</h4>
                      <p className="text-[11px] text-blue-700/80">Height, Weight and Physical Performance metrics</p>
                    </div>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                      Auto-calculates BMI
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
                        value={editFormData.height_cm || ""}
                        onChange={(e) => setEditFormData({ ...editFormData, height_cm: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-blue-500"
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
                        value={editFormData.weight_kg || ""}
                        onChange={(e) => setEditFormData({ ...editFormData, weight_kg: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-blue-500"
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
                      value={editFormData.measurement_date || ""}
                      onChange={(e) => setEditFormData({ ...editFormData, measurement_date: e.target.value })}
                      className="w-full sm:w-60 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {/* Physical Capacity Section */}
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <span className="text-xs font-bold text-slate-700 block">
                      Physical Capacity & Fitness Tests (Optional)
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
                          value={editFormData.sprint_20m || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, sprint_20m: e.target.value })}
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
                          value={editFormData.agility_t_test || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, agility_t_test: e.target.value })}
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
                          value={editFormData.strength_pushups || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, strength_pushups: e.target.value })}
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
                          value={editFormData.strength_core_hold || ""}
                          onChange={(e) => setEditFormData({ ...editFormData, strength_core_hold: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:text-slate-800 text-xs font-semibold rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEdit}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* SIMPLE PAYMENT MODAL */}
      {/* STANDARDIZED PAYMENT RECORDING DIALOG */}
      <RecordPaymentDialog
        isOpen={isPaymentModalOpen}
        onClose={() => {
          setIsPaymentModalOpen(false);
          setPaymentModalBillingMonth("");
          setPaymentModalAmount("");
        }}
        student={p}
        billingMonth={paymentModalBillingMonth}
        onPaymentSuccess={handlePaymentSuccess}
      />

      {/* EDIT PAYMENT MODAL */}
      <EditPaymentModal
        isOpen={isEditPaymentModalOpen}
        onClose={() => {
          setIsEditPaymentModalOpen(false);
          setEditingPayment(null);
        }}
        payment={editingPayment}
        studentName={p?.name}
        onSuccess={handleEditPaymentSuccess}
        onOpenReverse={(pmt) => {
          setIsEditPaymentModalOpen(false);
          setReversingPayment(pmt);
          setIsReverseDialogOpen(true);
        }}
      />

      {/* REVERSE PAYMENT DIALOG */}
      <ReversePaymentDialog
        isOpen={isReverseDialogOpen}
        onClose={() => {
          setIsReverseDialogOpen(false);
          setReversingPayment(null);
        }}
        payment={reversingPayment}
        student={p}
        onSuccess={handleReversePaymentSuccess}
      />

      {/* RECORD MEASUREMENT MODAL */}
      <RecordMeasurementModal
        isOpen={isMeasurementModalOpen}
        onClose={() => setIsMeasurementModalOpen(false)}
        player={p}
        initialHeight={physicalProfile.latestHeight}
        initialWeight={physicalProfile.latestWeight}
        initialRatings={physicalProfile.latestRatings}
        defaultOpenRatings={true}
        onSuccess={() => {
          setNotification({
            type: "success",
            message: "Measurements & skill ratings updated successfully!",
          });
          loadProfile();
        }}
      />
    </div>
  );
}