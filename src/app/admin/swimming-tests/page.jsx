"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileSpreadsheet,
  History,
  Loader2,
  Save,
  Search,
  Trash2,
  Upload,
  Waves,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  formatSwimSec,
  formatSwimMeters,
  parseSwimTimeToSeconds,
} from "@/lib/swimmingMetrics";

function normalizeName(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function formatDateNice(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(`${dateStr}T00:00:00`);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function parseExcelDate(val) {
  if (!val) return "";
  if (val instanceof Date && !isNaN(val.getTime())) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  }
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return "";
}

export default function SwimmingTestsPage() {
  const [activeTab, setActiveTab] = useState("entry"); // 'entry' | 'upload' | 'yearly'
  const [swimmers, setSwimmers] = useState([]);
  const [testDates, setTestDates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Filters
  const [batchFilter, setBatchFilter] = useState("all");
  const [search, setSearch] = useState("");

  // Tab 1: Enter by Date state
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [customLabel, setCustomLabel] = useState(null);
  const [draftEdits, setDraftEdits] = useState({}); // playerId -> partial { speed, stamina, breath_hold }
  const [saving, setSaving] = useState(false);

  // Tab 2: Excel / CSV Upload state
  const [uploadRows, setUploadRows] = useState([]);
  const [uploadFileName, setUploadFileName] = useState("");
  const [importing, setImporting] = useState(false);

  // Tab 3: Yearly Progress expanded rows
  const [expandedIds, setExpandedIds] = useState({});
  const [deletingKey, setDeletingKey] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/swimming/tests", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load swimming records.");
      setSwimmers(json.swimmers || []);
      setTestDates(json.testDates || []);
    } catch (err) {
      setError(err.message || "Failed to load swimming records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/swimming/tests", { cache: "no-store" });
        const json = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(json.error || "Failed to load swimming records.");
        setSwimmers(json.swimmers || []);
        setTestDates(json.testDates || []);
      } catch (err) {
        if (active) setError(err.message || "Failed to load swimming records.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Derive base drafts & label for selectedDate cleanly without setState-in-effect
  const { drafts, testLabel } = useMemo(() => {
    const next = {};
    let foundLabel = "";
    swimmers.forEach((s) => {
      const match = (s.history || []).find((h) => h.date === selectedDate);
      if (match?.label && !foundLabel) foundLabel = match.label;
      const base = {
        speed: match?.speed !== null && match?.speed !== undefined ? formatSwimSec(match.speed) : "",
        stamina: match?.stamina !== null && match?.stamina !== undefined ? String(Math.round(match.stamina)) : "",
        breath_hold:
          match?.breath_hold !== null && match?.breath_hold !== undefined
            ? formatSwimSec(match.breath_hold)
            : "",
      };
      next[s.id] = { ...base, ...(draftEdits[s.id] || {}) };
    });
    return {
      drafts: next,
      testLabel: customLabel !== null ? customLabel : foundLabel,
    };
  }, [selectedDate, swimmers, draftEdits, customLabel]);

  const handleDateChange = (nextDate) => {
    setSelectedDate(nextDate);
    setDraftEdits({});
    setCustomLabel(null);
  };

  const filteredSwimmers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return swimmers.filter((s) => {
      if (batchFilter !== "all" && s.batch.toLowerCase() !== batchFilter) return false;
      if (q && !s.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [swimmers, batchFilter, search]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const updateDraft = (playerId, field, value) => {
    setDraftEdits((prev) => ({
      ...prev,
      [playerId]: {
        ...(prev[playerId] || {}),
        [field]: value,
      },
    }));
  };

  // Save all non-empty rows for selectedDate
  const handleSaveAll = async () => {
    setError("");
    const entries = [];
    for (const s of swimmers) {
      const d = drafts[s.id];
      if (!d) continue;
      const hasAny =
        String(d.speed || "").trim() !== "" ||
        String(d.stamina || "").trim() !== "" ||
        String(d.breath_hold || "").trim() !== "";
      if (!hasAny) continue;

      if (d.speed && parseSwimTimeToSeconds(d.speed) === null) {
        setError(`Invalid Speed time for ${s.name}: "${d.speed}". Use format like 00.46.12.`);
        return;
      }
      if (d.breath_hold && parseSwimTimeToSeconds(d.breath_hold) === null) {
        setError(`Invalid Breath Hold time for ${s.name}: "${d.breath_hold}". Use format like 00.32.00.`);
        return;
      }
      if (d.stamina && (isNaN(Number(d.stamina)) || Number(d.stamina) < 0)) {
        setError(`Invalid Stamina distance for ${s.name}: "${d.stamina}". Enter meters like 150.`);
        return;
      }

      entries.push({
        player_id: s.id,
        date: selectedDate,
        label: testLabel.trim(),
        speed: d.speed,
        stamina: d.stamina,
        breath_hold: d.breath_hold,
      });
    }

    if (entries.length === 0) {
      setError("Enter at least one swimmer's timing or distance before saving.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/swimming/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save swimming records.");
      await loadData();
      setDraftEdits({});
      setCustomLabel(null);
      showToast(`Saved swimming records for ${json.savedCount} student(s) on ${formatDateNice(selectedDate)}.`);
    } catch (err) {
      setError(err.message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  // Download pre-filled Excel template
  const handleDownloadTemplate = async () => {
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Swimming Tests");

    ws.columns = [
      { header: "Student Name", key: "name", width: 30 },
      { header: "Test Date (YYYY-MM-DD)", key: "date", width: 22 },
      { header: "Test Label (Optional)", key: "label", width: 22 },
      { header: "Speed 25m (MM.SS.CC)", key: "speed", width: 22 },
      { header: "Stamina Max Distance (m)", key: "stamina", width: 24 },
      { header: "Breath Hold (MM.SS.CC)", key: "breath", width: 22 },
    ];

    const hr = ws.getRow(1);
    hr.font = { bold: true, color: { argb: "FFFFFFFF" } };
    hr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF075985" } };
    hr.height = 26;

    const today = new Date().toISOString().slice(0, 10);
    swimmers.forEach((s) => {
      ws.addRow({
        name: s.name,
        date: today,
        label: "",
        speed: "",
        stamina: "",
        breath: "",
      });
    });

    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "LIPS_Swimming_Tests_Template.xlsx";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // Parse uploaded .xlsx or .csv file
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploadFileName(file.name);

    const swimmerByNorm = new Map(swimmers.map((s) => [normalizeName(s.name), s]));
    const parsed = [];

    try {
      if (file.name.toLowerCase().endsWith(".csv")) {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter((l) => l.trim());
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
          const [rawName, rawDate, rawLabel, rawSpeed, rawStamina, rawBreath] = cols;
          if (!rawName && !rawSpeed && !rawStamina && !rawBreath) continue;
          const matched = swimmerByNorm.get(normalizeName(rawName));
          const dateStr = parseExcelDate(rawDate);
          const speedSec = rawSpeed ? parseSwimTimeToSeconds(rawSpeed) : null;
          const staminaVal = rawStamina ? Number(rawStamina) : null;
          const breathSec = rawBreath ? parseSwimTimeToSeconds(rawBreath) : null;
          const hasMetric =
            speedSec !== null ||
            (Number.isFinite(staminaVal) && staminaVal >= 0 && rawStamina !== "") ||
            breathSec !== null;
          parsed.push({
            rowNum: i + 1,
            rawName,
            player: matched || null,
            date: dateStr,
            label: rawLabel || "",
            speed: rawSpeed || "",
            stamina: rawStamina || "",
            breath_hold: rawBreath || "",
            valid: Boolean(matched && dateStr && hasMetric),
            issue: !matched
              ? "Student name not found"
              : !dateStr
              ? "Invalid date"
              : !hasMetric
              ? "No speed/stamina/breath value"
              : "",
          });
        }
      } else {
        const ExcelJS = (await import("exceljs")).default;
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(await file.arrayBuffer());
        const ws = wb.worksheets[0];
        if (!ws) throw new Error("Spreadsheet has no sheets.");

        ws.eachRow((row, rowNumber) => {
          if (rowNumber === 1) return;
          const rawName = String(row.getCell(1).value ?? "").trim();
          const rawDate = row.getCell(2).value;
          const rawLabel = String(row.getCell(3).value ?? "").trim();
          const rawSpeed = String(row.getCell(4).value ?? "").trim();
          const rawStamina = String(row.getCell(5).value ?? "").trim();
          const rawBreath = String(row.getCell(6).value ?? "").trim();

          if (!rawName && !rawSpeed && !rawStamina && !rawBreath) return;
          const matched = swimmerByNorm.get(normalizeName(rawName));
          const dateStr = parseExcelDate(rawDate);
          const speedSec = rawSpeed ? parseSwimTimeToSeconds(rawSpeed) : null;
          const staminaVal = rawStamina ? Number(rawStamina) : null;
          const breathSec = rawBreath ? parseSwimTimeToSeconds(rawBreath) : null;
          const hasMetric =
            speedSec !== null ||
            (Number.isFinite(staminaVal) && staminaVal >= 0 && rawStamina !== "") ||
            breathSec !== null;

          parsed.push({
            rowNum: rowNumber,
            rawName,
            player: matched || null,
            date: dateStr,
            label: rawLabel,
            speed: rawSpeed,
            stamina: rawStamina,
            breath_hold: rawBreath,
            valid: Boolean(matched && dateStr && hasMetric),
            issue: !matched
              ? "Student name not found"
              : !dateStr
              ? "Invalid date"
              : !hasMetric
              ? "Empty row (no values)"
              : "",
          });
        });
      }
      setUploadRows(parsed);
    } catch (err) {
      setError(err.message || "Could not read file. Use the .xlsx template or CSV.");
      setUploadRows([]);
    } finally {
      e.target.value = "";
    }
  };

  const handleImportUpload = async () => {
    const validRows = uploadRows.filter((r) => r.valid);
    if (validRows.length === 0) return;

    setImporting(true);
    setError("");
    try {
      const entries = validRows.map((r) => ({
        player_id: r.player.id,
        date: r.date,
        label: r.label,
        speed: r.speed,
        stamina: r.stamina,
        breath_hold: r.breath_hold,
      }));
      const res = await fetch("/api/admin/swimming/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Import failed.");
      setUploadRows([]);
      setUploadFileName("");
      await loadData();
      showToast(`Imported ${json.savedCount} swimming test record(s) successfully!`);
      setActiveTab("yearly");
    } catch (err) {
      setError(err.message || "Import failed.");
    } finally {
      setImporting(false);
    }
  };

  const handleDeleteEntry = async (playerId, dateStr) => {
    const key = `${playerId}|${dateStr}`;
    setDeletingKey(key);
    setError("");
    try {
      const res = await fetch(
        `/api/admin/swimming/tests?player_id=${encodeURIComponent(playerId)}&date=${encodeURIComponent(dateStr)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Delete failed.");
      await loadData();
      showToast(`Deleted test record from ${formatDateNice(dateStr)}.`);
    } catch (err) {
      setError(err.message || "Failed to delete record.");
    } finally {
      setDeletingKey("");
    }
  };

  return (
    <div className="p-4 sm:p-7 max-w-[1400px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-gradient-to-br from-cyan-500 to-sky-700 text-white shadow-lg shadow-sky-600/20">
              <Waves className="w-6 h-6" />
            </span>
            Swimming Tests &amp; Yearly Progress
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Record or bulk-upload pool timings across the year (<code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">00.46.12</code> &amp; meters). Automatically updates every swimmer&apos;s Aqua Card.
          </p>
        </div>

        <Link
          href="/athletes?sport=swimming"
          target="_blank"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs sm:text-sm font-bold transition-colors self-start md:self-auto"
        >
          <span>View Public Swimming Cards</span>
          <ExternalLink className="w-4 h-4" />
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "entry", label: "Enter by Date", icon: Calendar },
          { key: "upload", label: "Upload Excel / CSV", icon: FileSpreadsheet },
          { key: "yearly", label: `Yearly Progress (${testDates.length} Dates)`, icon: History },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer",
                active
                  ? "bg-[#075985] text-white shadow-sm"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              )}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Banners */}
      {toast && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          {toast}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-24 flex flex-col items-center gap-3 text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin text-sky-600" />
          Loading Swimming squad…
        </div>
      ) : activeTab === "entry" ? (
        /* ================= TAB 1: ENTER BY DATE ================= */
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-end gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Test Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-600"
                />
              </div>

              <div className="flex-1 max-w-xs">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Test Label (Optional)
                </label>
                <input
                  type="text"
                  value={testLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder="e.g. Dec Monthly Test"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-600"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={batchFilter}
                  onChange={(e) => setBatchFilter(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700"
                >
                  <option value="all">All Batches ({swimmers.length})</option>
                  <option value="scholarship">Scholarship</option>
                  <option value="standard">Standard</option>
                </select>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search swimmer…"
                    className="pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/25"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveAll}
                disabled={saving}
                className="lg:ml-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#075985] hover:bg-[#0c4a6e] text-white text-sm font-bold shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save All for {formatDateNice(selectedDate)}
              </button>
            </div>

            {testDates.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-xs">
                <span className="text-slate-400 font-semibold mr-1">Recorded dates:</span>
                {testDates.slice(0, 10).map((td) => (
                  <button
                    key={td.date}
                    type="button"
                    onClick={() => handleDateChange(td.date)}
                    className={cn(
                      "px-2.5 py-1 rounded-full font-semibold border transition-colors cursor-pointer",
                      selectedDate === td.date
                        ? "bg-sky-600 text-white border-sky-600"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-sky-50"
                    )}
                  >
                    {formatDateNice(td.date)}
                    {td.label ? ` · ${td.label}` : ""}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Bulk Entry Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-bold">Swimmer</th>
                    <th className="px-4 py-3 font-bold">Speed 25m (MM.SS.CC)</th>
                    <th className="px-4 py-3 font-bold">Stamina Max (m)</th>
                    <th className="px-4 py-3 font-bold">Breath Hold (MM.SS.CC)</th>
                    <th className="px-4 py-3 font-bold hidden md:table-cell">Previous Record</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSwimmers.map((s) => {
                    const d = drafts[s.id] || { speed: "", stamina: "", breath_hold: "" };
                    const prevEntry = (s.history || []).find((h) => h.date !== selectedDate);
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/admin/players/${s.id}`}
                              className="font-bold text-slate-900 hover:text-sky-700"
                            >
                              {s.name}
                            </Link>
                            {s.inactive && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold">
                                inactive
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {s.batch} {s.grade_class ? `· Class ${s.grade_class}` : ""}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            type="text"
                            inputMode="decimal"
                            placeholder="00.46.12"
                            value={d.speed}
                            onChange={(e) => updateDraft(s.id, "speed", e.target.value)}
                            className="w-32 px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-600"
                          />
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            placeholder="150"
                            value={d.stamina}
                            onChange={(e) => updateDraft(s.id, "stamina", e.target.value)}
                            className="w-28 px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-600"
                          />
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            type="text"
                            inputMode="decimal"
                            placeholder="00.32.00"
                            value={d.breath_hold}
                            onChange={(e) => updateDraft(s.id, "breath_hold", e.target.value)}
                            className="w-32 px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500/25 focus:border-sky-600"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-500 hidden md:table-cell tabular-nums">
                          {prevEntry ? (
                            <div>
                              <span className="font-semibold text-slate-700">
                                {formatSwimSec(prevEntry.speed)} · {formatSwimMeters(prevEntry.stamina)} · {formatSwimSec(prevEntry.breath_hold)}
                              </span>
                              <div className="text-[10px] text-slate-400">
                                {formatDateNice(prevEntry.date)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-300">No earlier record</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : activeTab === "upload" ? (
        /* ================= TAB 2: EXCEL / CSV BULK UPLOAD ================= */
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-5 space-y-3">
                <div className="text-xs font-black uppercase tracking-wider text-sky-700">
                  Step 1 · Download Template
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Downloads an Excel file pre-filled with your exact <strong>{swimmers.length} Swimming student names</strong>. Add as many rows/dates from throughout the year as you like (e.g. Oct, Nov, Dec).
                </p>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#075985] hover:bg-[#0c4a6e] text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Swimming Template (.xlsx)
                </button>
              </div>

              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-5 space-y-3">
                <div className="text-xs font-black uppercase tracking-wider text-emerald-700">
                  Step 2 · Upload Completed Sheet
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Upload your filled <strong>.xlsx</strong> or <strong>.csv</strong> file. We&apos;ll preview every row and match student names before saving anything.
                </p>
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{uploadFileName ? `Selected: ${uploadFileName}` : "Choose .xlsx or .csv File"}</span>
                  <input
                    type="file"
                    accept=".xlsx,.csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {uploadRows.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900">
                    Preview: {uploadRows.filter((r) => r.valid).length} valid row(s) ready to import
                    {uploadRows.some((r) => !r.valid) && (
                      <span className="ml-2 text-xs font-semibold text-amber-600">
                        ({uploadRows.filter((r) => !r.valid).length} skipped — check issues below)
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleImportUpload}
                    disabled={importing || uploadRows.filter((r) => r.valid).length === 0}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    Import {uploadRows.filter((r) => r.valid).length} Valid Record(s)
                  </button>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Student</th>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Speed</th>
                        <th className="px-3 py-2">Stamina</th>
                        <th className="px-3 py-2">Breath</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {uploadRows.map((r) => (
                        <tr key={r.rowNum} className={r.valid ? "bg-white" : "bg-amber-50/60"}>
                          <td className="px-3 py-2 font-mono text-slate-400">{r.rowNum}</td>
                          <td className="px-3 py-2 font-bold text-slate-800">{r.rawName || "—"}</td>
                          <td className="px-3 py-2 tabular-nums">{r.date || "—"}</td>
                          <td className="px-3 py-2 tabular-nums">{r.speed || "—"}</td>
                          <td className="px-3 py-2 tabular-nums">{r.stamina ? `${r.stamina}m` : "—"}</td>
                          <td className="px-3 py-2 tabular-nums">{r.breath_hold || "—"}</td>
                          <td className="px-3 py-2">
                            {r.valid ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">
                                Ready
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                                {r.issue}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ================= TAB 3: YEARLY PROGRESS TIMELINE ================= */
        <div className="space-y-3">
          {filteredSwimmers.map((s) => {
            const hist = s.history || [];
            const latest = hist[0] || null;
            const prev = hist[1] || null;
            const expanded = Boolean(expandedIds[s.id]);
            return (
              <div
                key={s.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedIds((e) => ({ ...e, [s.id]: !e[s.id] }))
                  }
                  className="w-full px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors cursor-pointer text-left"
                >
                  <div>
                    <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      {s.name}
                      {s.inactive && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold">
                          inactive
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold">
                        {hist.length} {hist.length === 1 ? "test" : "tests"}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {s.batch} {s.grade_class ? `· Class ${s.grade_class}` : ""}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
                    <div>
                      <span className="text-slate-400">Speed: </span>
                      <span className="text-slate-500">{prev ? `${formatSwimSec(prev.speed)} → ` : ""}</span>
                      <strong className="text-slate-900">{latest ? formatSwimSec(latest.speed) : "—"}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Stamina: </span>
                      <span className="text-slate-500">{prev ? `${formatSwimMeters(prev.stamina)} → ` : ""}</span>
                      <strong className="text-slate-900">{latest ? formatSwimMeters(latest.stamina) : "—"}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Breath: </span>
                      <span className="text-slate-500">{prev ? `${formatSwimSec(prev.breath_hold)} → ` : ""}</span>
                      <strong className="text-slate-900">{latest ? formatSwimSec(latest.breath_hold) : "—"}</strong>
                    </div>
                    {expanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-slate-100 bg-slate-50/60 px-4 sm:px-5 py-3">
                    {hist.length === 0 ? (
                      <p className="text-xs text-slate-400 py-2">
                        No swimming test records yet. Use &quot;Enter by Date&quot; or &quot;Upload Excel / CSV&quot; to add records.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="text-slate-500 uppercase border-b border-slate-200">
                            <tr>
                              <th className="py-2 pr-3">Date</th>
                              <th className="py-2 pr-3">Label</th>
                              <th className="py-2 pr-3">Speed (25m)</th>
                              <th className="py-2 pr-3">Stamina (Max)</th>
                              <th className="py-2 pr-3">Breath Hold</th>
                              <th className="py-2 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200/70">
                            {hist.map((entry) => {
                              const delKey = `${s.id}|${entry.date}`;
                              return (
                                <tr key={entry.date}>
                                  <td className="py-2 pr-3 font-semibold text-slate-800 whitespace-nowrap">
                                    {formatDateNice(entry.date)}
                                  </td>
                                  <td className="py-2 pr-3 text-slate-500">{entry.label || "—"}</td>
                                  <td className="py-2 pr-3 font-bold tabular-nums">{formatSwimSec(entry.speed)}</td>
                                  <td className="py-2 pr-3 font-bold tabular-nums">{formatSwimMeters(entry.stamina)}</td>
                                  <td className="py-2 pr-3 font-bold tabular-nums">{formatSwimSec(entry.breath_hold)}</td>
                                  <td className="py-2 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteEntry(s.id, entry.date)}
                                      disabled={deletingKey === delKey}
                                      className="inline-flex items-center gap-1 text-red-600 hover:text-red-700 font-semibold cursor-pointer disabled:opacity-50"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" /> Delete
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
