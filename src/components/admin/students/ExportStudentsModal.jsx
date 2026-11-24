"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  FileSpreadsheet,
  Download,
  Check,
  Filter,
  Columns,
  Users,
  IndianRupee,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getStudentProgramme,
  calculateAge,
  formatSportName,
} from "@/lib/players";
import { downloadExcelWorkbook } from "@/lib/excelExport";

const COLUMN_GROUPS = [
  {
    id: "basic",
    label: "Basic Student Info",
    description: "Name, Sport, Batch, Class, Gender, DOB, Age, Status",
    columns: [
      { key: "sl_no", header: "SL No", width: 8, type: "number" },
      { key: "name", header: "Student Name", width: 24 },
      { key: "sport", header: "Sport", width: 15 },
      { key: "programme", header: "Batch / Programme", width: 18 },
      { key: "grade_class", header: "Class", width: 10 },
      { key: "gender", header: "Gender", width: 10 },
      { key: "date_of_birth", header: "Date of Birth", width: 14 },
      { key: "age", header: "Age", width: 8, type: "number" },
      { key: "status", header: "Status", width: 12 },
    ],
  },
  {
    id: "physical",
    label: "Physical (Height / Weight / BMI)",
    description: "Height (cm), Weight (kg), BMI",
    columns: [
      { key: "height_cm", header: "Height (cm)", width: 14, type: "number" },
      { key: "weight_kg", header: "Weight (kg)", width: 14, type: "number" },
      { key: "bmi", header: "BMI", width: 10, type: "number" },
    ],
  },
  {
    id: "guardian",
    label: "Parent / Guardian Contact",
    description: "Guardian Name, Relation, Phone, Emergency Phone, City",
    columns: [
      { key: "guardian_name", header: "Guardian Name", width: 22 },
      { key: "guardian_relation", header: "Relation", width: 12 },
      { key: "guardian_phone", header: "Guardian Phone", width: 16 },
      { key: "emergency_phone", header: "Emergency Phone", width: 16 },
      { key: "guardian_email", header: "Guardian Email", width: 22 },
      { key: "city", header: "City / Address", width: 22 },
    ],
  },
  {
    id: "fees",
    label: "Fee & Payment Summary",
    description: "Payment Status (Paid / Unpaid / Funded), Billed, Paid, Due, Advance",
    columns: [
      { key: "fee_status_label", header: "Fee Status", width: 18 },
      { key: "total_charges", header: "Total Billed (INR)", width: 18, type: "number" },
      { key: "total_paid", header: "Total Paid (INR)", width: 18, type: "number" },
      { key: "pending_due", header: "Pending Due (INR)", width: 18, type: "number" },
      { key: "advance_credit", header: "Advance Credit (INR)", width: 20, type: "number" },
    ],
  },
  {
    id: "athletic",
    label: "Squad & Medical Details",
    description: "Jersey Number, Position, Blood Group, Medical Notes",
    columns: [
      { key: "jersey_number", header: "Jersey No", width: 12 },
      { key: "position", header: "Position", width: 12 },
      { key: "blood_group", header: "Blood Group", width: 13 },
      { key: "medical_notes", header: "Medical Notes", width: 24 },
    ],
  },
];

function getFeeStatusReadable(player) {
  const status = player.fee_status;
  const balance = Number(player.balance || 0);
  if (status === "scholarship") return "Scholarship (Funded)";
  if (status === "due" || balance > 0) return "Unpaid / Due";
  if (status === "settled") return "Paid (Settled)";
  if (status === "credit") return "Paid (+Advance Credit)";
  return "Unbilled";
}

export default function ExportStudentsModal({
  isOpen,
  onClose,
  players = [],
  initialSport = "all",
  initialProgramme = "all",
  initialStatus = "active",
  onExportComplete,
}) {
  const [sport, setSport] = useState(initialSport);
  const [programme, setProgramme] = useState(initialProgramme);
  const [feeFilter, setFeeFilter] = useState("all"); // 'all' | 'unpaid' | 'paid' | 'scholarship' | 'unbilled'
  const [studentStatus, setStudentStatus] = useState(initialStatus);
  const [selectedGroups, setSelectedGroups] = useState([
    "basic",
    "physical",
    "guardian",
    "fees",
  ]);

  // Sync initial filters whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setSport(initialSport || "all");
      setProgramme(initialProgramme || "all");
      setStudentStatus(initialStatus || "active");
      setFeeFilter("all");
    }
  }, [isOpen, initialSport, initialProgramme, initialStatus]);

  const toggleGroup = (groupId) => {
    setSelectedGroups((prev) => {
      if (prev.includes(groupId)) {
        // Keep at least 1 group selected
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== groupId);
      }
      return [...prev, groupId];
    });
  };

  // Filter players based on modal selections
  const matchedPlayers = useMemo(() => {
    return players.filter((player) => {
      // 1. Enrollment Status
      const matchesStatus =
        studentStatus === "all" ||
        (studentStatus === "active" && player.status === "active") ||
        (studentStatus === "inactive" && player.status !== "active");
      if (!matchesStatus) return false;

      // 2. Sport
      if (sport !== "all") {
        const pSport = String(player.primary_sport || "football")
          .toLowerCase()
          .replace(/[\s-]/g, "");
        const target = sport.toLowerCase().replace(/[\s-]/g, "");
        if (pSport !== target) return false;
      }

      // 3. Programme / Batch
      if (programme === "scholarship") {
        const isSch =
          Array.isArray(player.tags) &&
          player.tags.some((t) => String(t).toLowerCase().trim() === "scholarship");
        if (!isSch) return false;
      } else if (programme === "standard") {
        const isStd =
          Array.isArray(player.tags) &&
          player.tags.some((t) => {
            const lower = String(t).toLowerCase().trim();
            return lower === "standard batch" || lower === "standard";
          });
        if (!isStd) return false;
      }

      // 4. Fee Payment Status
      if (feeFilter !== "all") {
        const fStatus = player.fee_status;
        const balance = Number(player.balance || 0);
        const totalPaid = Number(player.total_paid || 0);

        if (feeFilter === "unpaid") {
          // Students with pending dues
          if (fStatus !== "due" && !(balance > 0)) return false;
        } else if (feeFilter === "paid") {
          // Students who have paid & settled or have advance credit
          const isPaid =
            fStatus === "settled" ||
            fStatus === "credit" ||
            (fStatus !== "scholarship" && totalPaid > 0 && balance <= 0);
          if (!isPaid) return false;
        } else if (feeFilter === "scholarship") {
          if (fStatus !== "scholarship") return false;
        } else if (feeFilter === "unbilled") {
          if (fStatus !== "unbilled") return false;
        }
      }

      return true;
    });
  }, [players, sport, programme, feeFilter, studentStatus]);

  // Quick counts for Fee Payment filter pills based on selected Sport + Programme + Status
  const feeBreakdownCounts = useMemo(() => {
    const baseList = players.filter((player) => {
      const matchesStatus =
        studentStatus === "all" ||
        (studentStatus === "active" && player.status === "active") ||
        (studentStatus === "inactive" && player.status !== "active");
      if (!matchesStatus) return false;

      if (sport !== "all") {
        const pSport = String(player.primary_sport || "football")
          .toLowerCase()
          .replace(/[\s-]/g, "");
        if (pSport !== sport.toLowerCase().replace(/[\s-]/g, "")) return false;
      }

      if (programme === "scholarship") {
        const isSch =
          Array.isArray(player.tags) &&
          player.tags.some((t) => String(t).toLowerCase().trim() === "scholarship");
        if (!isSch) return false;
      } else if (programme === "standard") {
        const isStd =
          Array.isArray(player.tags) &&
          player.tags.some((t) => {
            const lower = String(t).toLowerCase().trim();
            return lower === "standard batch" || lower === "standard";
          });
        if (!isStd) return false;
      }
      return true;
    });

    let unpaid = 0;
    let paid = 0;
    let scholarship = 0;
    let unbilled = 0;

    for (const p of baseList) {
      const fStatus = p.fee_status;
      const balance = Number(p.balance || 0);
      const totalPaid = Number(p.total_paid || 0);

      if (fStatus === "due" || balance > 0) unpaid++;
      if (
        fStatus === "settled" ||
        fStatus === "credit" ||
        (fStatus !== "scholarship" && totalPaid > 0 && balance <= 0)
      ) {
        paid++;
      }
      if (fStatus === "scholarship") scholarship++;
      if (fStatus === "unbilled") unbilled++;
    }

    return {
      all: baseList.length,
      unpaid,
      paid,
      scholarship,
      unbilled,
    };
  }, [players, sport, programme, studentStatus]);

  // Build dynamic filename based on filters
  const generatedFilename = useMemo(() => {
    const parts = ["LIPS_Students"];
    if (sport !== "all") {
      parts.push(sport === "khokho" ? "KhoKho" : sport.charAt(0).toUpperCase() + sport.slice(1));
    }
    if (programme !== "all") {
      parts.push(programme === "scholarship" ? "Scholarship" : "Standard");
    }
    if (feeFilter !== "all") {
      const feeLabelMap = {
        unpaid: "Unpaid",
        paid: "Paid",
        scholarship: "Funded",
        unbilled: "Unbilled",
      };
      parts.push(feeLabelMap[feeFilter] || feeFilter);
    }
    const dateStr = new Date().toISOString().slice(0, 10);
    parts.push(dateStr);
    return `${parts.join("_")}.xlsx`;
  }, [sport, programme, feeFilter]);

  if (!isOpen) return null;

  const handleDownload = () => {
    // Assemble columns in order of COLUMN_GROUPS
    const activeColumns = [];
    COLUMN_GROUPS.forEach((group) => {
      if (selectedGroups.includes(group.id)) {
        activeColumns.push(...group.columns);
      }
    });

    // Transform matchedPlayers into flat row objects
    const rows = matchedPlayers.map((player, index) => {
      const prog = getStudentProgramme(player.tags);
      const programmeLabel =
        prog?.type === "scholarship"
          ? "Scholarship Batch"
          : prog?.type === "standard"
          ? "Standard Batch"
          : "Unassigned";

      const age = calculateAge(player.date_of_birth);
      const balance = Number(player.balance || 0);
      const pendingDue = balance > 0 ? balance : 0;
      const advanceCredit = balance < 0 ? Math.abs(balance) : 0;

      const cityAddress = [player.address_line, player.city, player.postal_code]
        .filter(Boolean)
        .join(", ");

      return {
        sl_no: index + 1,
        name: player.name || "",
        sport: formatSportName(player.primary_sport),
        programme: programmeLabel,
        grade_class: player.grade_class || "",
        gender: player.gender
          ? player.gender.charAt(0).toUpperCase() + player.gender.slice(1)
          : "",
        date_of_birth: player.date_of_birth || "",
        age: age !== null ? age : "",
        status: player.status === "active" ? "Active" : "Inactive",
        height_cm:
          player.height_cm !== null && player.height_cm !== undefined && player.height_cm !== ""
            ? Number(player.height_cm)
            : "",
        weight_kg:
          player.weight_kg !== null && player.weight_kg !== undefined && player.weight_kg !== ""
            ? Number(player.weight_kg)
            : "",
        bmi:
          player.bmi !== null && player.bmi !== undefined && player.bmi !== ""
            ? Number(player.bmi)
            : "",
        guardian_name: player.guardian_name || "",
        guardian_relation: player.guardian_relation || "",
        guardian_phone: player.guardian_phone || "",
        emergency_phone: player.emergency_phone || "",
        guardian_email: player.guardian_email || "",
        city: cityAddress || "",
        fee_status_label: getFeeStatusReadable(player),
        total_charges: Number(player.total_charges || 0),
        total_paid: Number(player.total_paid || 0),
        pending_due: pendingDue,
        advance_credit: advanceCredit,
        jersey_number: player.jersey_number ?? "",
        position: player.position || "",
        blood_group: player.blood_group || "",
        medical_notes: player.medical_notes || "",
      };
    });

    const sheetLabelParts = [];
    if (sport !== "all") sheetLabelParts.push(formatSportName(sport));
    if (feeFilter !== "all") sheetLabelParts.push(feeFilter.toUpperCase());
    const sheetName = sheetLabelParts.length > 0 ? sheetLabelParts.join(" - ") : "LIPS Students";

    downloadExcelWorkbook({
      filename: generatedFilename,
      sheetName,
      columns: activeColumns,
      rows,
    });

    if (onExportComplete) {
      onExportComplete({
        count: rows.length,
        filename: generatedFilename,
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-2xl rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight">
                Export Students to Excel (.xlsx)
              </h2>
              <p className="text-xs text-slate-400">
                Choose your filters (Sport, Batch, Paid/Unpaid) and columns to include
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* SECTION 1: CHOOSE FILTERS */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-500">
              <Filter className="w-3.5 h-3.5 text-[#1b74e4]" />
              <span>1. Filter Students to Export</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Sport Filter */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                  Sport
                </label>
                <select
                  value={sport}
                  onChange={(e) => setSport(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#1b74e4] cursor-pointer"
                >
                  <option value="all">All Sports</option>
                  <option value="football">⚽ Football</option>
                  <option value="khokho">🏃 Kho Kho</option>
                  <option value="swimming">🏊 Swimming</option>
                </select>
              </div>

              {/* Batch / Programme Filter */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                  Batch / Programme
                </label>
                <select
                  value={programme}
                  onChange={(e) => setProgramme(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#1b74e4] cursor-pointer"
                >
                  <option value="all">All Batches</option>
                  <option value="scholarship">Scholarship Batch</option>
                  <option value="standard">Standard Batch (Paid)</option>
                </select>
              </div>

              {/* Student Status Filter */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                  Enrollment Status
                </label>
                <select
                  value={studentStatus}
                  onChange={(e) => setStudentStatus(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#1b74e4] cursor-pointer"
                >
                  <option value="active">Active Students Only</option>
                  <option value="inactive">Inactive Students Only</option>
                  <option value="all">All (Active + Inactive)</option>
                </select>
              </div>
            </div>

            {/* Fee Payment Status Filter Pills */}
            <div className="pt-1">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 mb-2">
                <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                <span>Fee Payment Status (Filter by Paid or Unpaid Students)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    id: "all",
                    label: "All Students",
                    count: feeBreakdownCounts.all,
                    activeClass: "bg-slate-900 text-white border-slate-900",
                  },
                  {
                    id: "unpaid",
                    label: "Unpaid / Pending Dues",
                    count: feeBreakdownCounts.unpaid,
                    activeClass: "bg-rose-600 text-white border-rose-600",
                  },
                  {
                    id: "paid",
                    label: "Paid / Settled",
                    count: feeBreakdownCounts.paid,
                    activeClass: "bg-emerald-600 text-white border-emerald-600",
                  },
                  {
                    id: "scholarship",
                    label: "Funded (Scholarship)",
                    count: feeBreakdownCounts.scholarship,
                    activeClass: "bg-purple-600 text-white border-purple-600",
                  },
                  {
                    id: "unbilled",
                    label: "Unbilled",
                    count: feeBreakdownCounts.unbilled,
                    activeClass: "bg-amber-600 text-white border-amber-600",
                  },
                ].map((pill) => {
                  const isActive = feeFilter === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setFeeFilter(pill.id)}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer",
                        isActive
                          ? pill.activeClass
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      )}
                    >
                      <span>{pill.label}</span>
                      <span
                        className={cn(
                          "text-[10px] font-mono px-1.5 py-0.2 rounded-full",
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-slate-200/80 text-slate-600"
                        )}
                      >
                        {pill.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SECTION 2: CHOOSE COLUMNS */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-500">
                <Columns className="w-3.5 h-3.5 text-[#1b74e4]" />
                <span>2. Select Columns to Include in Excel</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (selectedGroups.length === COLUMN_GROUPS.length) {
                    setSelectedGroups(["basic"]);
                  } else {
                    setSelectedGroups(COLUMN_GROUPS.map((g) => g.id));
                  }
                }}
                className="text-xs font-bold text-[#1b74e4] hover:underline cursor-pointer"
              >
                {selectedGroups.length === COLUMN_GROUPS.length
                  ? "Keep Basic Only"
                  : "Select All Columns"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {COLUMN_GROUPS.map((group) => {
                const isChecked = selectedGroups.includes(group.id);
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className={cn(
                      "flex items-start gap-3 p-3 rounded-2xl border text-left transition-all cursor-pointer",
                      isChecked
                        ? "bg-blue-50/50 border-[#1b74e4] shadow-2xs"
                        : "bg-white border-slate-200 hover:bg-slate-50"
                    )}
                  >
                    <div
                      className={cn(
                        "w-5 h-5 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border transition-colors",
                        isChecked
                          ? "bg-[#1b74e4] border-[#1b74e4] text-white"
                          : "bg-white border-slate-300"
                      )}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900">
                        {group.label}
                      </div>
                      <div className="text-[11px] text-slate-500 leading-snug mt-0.5">
                        {group.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* LIVE EXPORT PREVIEW BANNER */}
          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-black text-slate-900">
                  {matchedPlayers.length} {matchedPlayers.length === 1 ? "Student" : "Students"} Ready to Export
                </div>
                <div className="text-[11px] text-slate-500 font-mono truncate max-w-xs sm:max-w-sm">
                  File: {generatedFilename}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200/80 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={matchedPlayers.length === 0}
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-sm shadow-emerald-600/20 transition-all active:scale-95 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Excel ({matchedPlayers.length})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
