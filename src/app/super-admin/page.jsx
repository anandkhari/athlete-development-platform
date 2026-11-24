"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import {
  Building2,
  Users,
  UserCheck,
  IndianRupee,
  Plus,
  KeyRound,
  ArrowRight,
  Mail,
  Lock,
  MapPin,
  Phone,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldAlert,
  Copy,
  Check,
  X,
  RefreshCw,
  Trash2,
  ImagePlus,
  Camera,
} from "lucide-react";

function getSchoolInitials(name = "") {
  const words = (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "SC";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export default function SuperAdminDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [enteringId, setEnteringId] = useState(null);
  const [uploadingCardLogoId, setUploadingCardLogoId] = useState(null);

  // 3-Step New Institution Onboarding Modal State
  const [isOnboardOpen, setIsOnboardOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingNewLogo, setIsUploadingNewLogo] = useState(false);
  const [formError, setFormError] = useState("");
  const [createdResult, setCreatedResult] = useState(null);
  const [copiedKey, setCopiedKey] = useState("");

  const [newInstForm, setNewInstForm] = useState({
    name: "",
    institution_code: "",
    institution_type: "school",
    city: "",
    district: "",
    state: "Kerala",
    address_line: "",
    contact_phone: "",
    logo_url: "",
    admin_name: "",
    admin_email: "",
    admin_password: "",
    sports: ["football", "swimming", "khokho"],
    fee_rates: {
      football: 2500,
      swimming: 1500,
      khokho: 1000,
    },
  });

  const handleUploadNewSchoolLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError("");
    setIsUploadingNewLogo(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/institutions/upload-logo", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to upload school logo.");
      }
      setNewInstForm((prev) => ({ ...prev, logo_url: json.publicUrl }));
    } catch (err) {
      setFormError(err.message);
    } finally {
      setIsUploadingNewLogo(false);
      e.target.value = "";
    }
  };

  const handleUploadExistingCardLogo = async (instId, e) => {
    const file = e.target.files?.[0];
    if (!file || !instId) return;
    setUploadingCardLogoId(instId);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("school_id", instId);
      const res = await fetch("/api/admin/institutions/upload-logo", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to upload school logo.");
      }
      await loadOverview();
    } catch (err) {
      alert(err.message);
    } finally {
      setUploadingCardLogoId(null);
      e.target.value = "";
    }
  };

  // Manage Login Credentials Modal State
  const [credTarget, setCredTarget] = useState(null);
  const [credForm, setCredForm] = useState({
    admin_name: "",
    admin_email: "",
    admin_password: "",
  });
  const [isSavingCreds, setIsSavingCreds] = useState(false);
  const [credFeedback, setCredFeedback] = useState(null);

  // Delete Institution Modal State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/super-admin/overview", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) {
        setData(json);
      }
    } catch (_) {
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleEnterWorkspace = async (inst) => {
    setEnteringId(inst.id);
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem("lips_active_school_id", inst.id);
      }
      await fetch("/api/auth/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "switch_institution", school_id: inst.id }),
      });
      router.push("/admin");
    } catch (_) {
      setEnteringId(null);
    }
  };

  const toggleSport = (sp) => {
    setNewInstForm((prev) => {
      const exists = prev.sports.includes(sp);
      return {
        ...prev,
        sports: exists ? prev.sports.filter((s) => s !== sp) : [...prev.sports, sp],
      };
    });
  };

  const handleCreateInstitution = async (e) => {
    e.preventDefault();
    setFormError("");
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/super-admin/overview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newInstForm),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to onboard institution.");
      }

      setCreatedResult({
        institution: json.institution,
        email: newInstForm.admin_email.trim().toLowerCase(),
        password: newInstForm.admin_password || "(Email OTP / Google Sign-In)",
        message: json.message,
      });

      await loadOverview();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openManageCredentials = (inst) => {
    setCredTarget(inst);
    setCredFeedback(null);
    setCredForm({
      admin_name: inst.adminAccount?.name || `${inst.name} Principal`,
      admin_email: inst.adminAccount?.email || inst.contact_email || "",
      admin_password: "",
    });
  };

  const handleSaveCredentials = async (e) => {
    e.preventDefault();
    if (!credTarget) return;
    setIsSavingCreds(true);
    setCredFeedback(null);

    try {
      const res = await fetch("/api/super-admin/overview", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          school_id: credTarget.id,
          ...credForm,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update login credentials.");
      }

      setCredFeedback({
        type: "success",
        text: `Login updated for ${credForm.admin_email}${
          credForm.admin_password ? ` with new password "${credForm.admin_password}"` : ""
        }.`,
      });
      await loadOverview();
    } catch (err) {
      setCredFeedback({ type: "error", text: err.message });
    } finally {
      setIsSavingCreds(false);
    }
  };

  const handleDeleteInstitution = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(
        `/api/super-admin/overview?school_id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to delete institution.");
      }
      setDeleteTarget(null);
      await loadOverview();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const copyText = (key, text) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 2000);
    }
  };

  const totals = data?.institutions
    ? data.totals
    : {
        totalInstitutions: 0,
        activeInstitutions: 0,
        totalStudents: 0,
        totalCoaches: 0,
        totalPlatformRevenue: 0,
      };

  return (
    <div className="min-h-screen bg-[#061523] text-slate-100 font-sans">
      {/* Top Super Admin Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#04101b]/95 backdrop-blur-md border-b border-slate-800 px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#05b292] to-cyan-500 text-slate-950 font-black flex items-center justify-center text-base shadow-lg">
              SA
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black tracking-tight text-white">
                  Platform Super Admin Console
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Multi-Institution Control
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Manage all registered schools, universities, sports academies, and Principal login
                credentials
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={loadOverview}
              className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Refresh Academies"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setCreatedResult(null);
                setFormError("");
                setStep(1);
                setIsOnboardOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#05b292] hover:bg-[#06c7a3] text-slate-950 font-black text-xs transition-all shadow-lg cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Onboard New School / Academy</span>
            </button>

            <UserButton afterSignOutUrl="/" />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* 1. Platform-Wide KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-3xl bg-[#0b1f33] border border-slate-800 p-5 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400 font-bold uppercase">
              <span>Registered Schools</span>
              <Building2 className="w-4 h-4 text-[#05b292]" />
            </div>
            <div className="text-3xl font-black text-white font-mono">
              {totals.totalInstitutions}
            </div>
            <div className="text-[11px] text-emerald-400 font-semibold">
              {totals.activeInstitutions} Active Workspaces
            </div>
          </div>

          <div className="rounded-3xl bg-[#0b1f33] border border-slate-800 p-5 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400 font-bold uppercase">
              <span>Total Athletes</span>
              <Users className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-3xl font-black text-white font-mono">
              {totals.totalStudents}
            </div>
            <div className="text-[11px] text-slate-400">Across all academies</div>
          </div>

          <div className="rounded-3xl bg-[#0b1f33] border border-slate-800 p-5 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400 font-bold uppercase">
              <span>Coaching Staff</span>
              <UserCheck className="w-4 h-4 text-[#ffca28]" />
            </div>
            <div className="text-3xl font-black text-white font-mono">
              {totals.totalCoaches}
            </div>
            <div className="text-[11px] text-slate-400">Active trainers & coaches</div>
          </div>

          <div className="rounded-3xl bg-[#0b1f33] border border-slate-800 p-5 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400 font-bold uppercase">
              <span>Platform Fee Volume</span>
              <IndianRupee className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-3xl font-black text-white font-mono">
              ₹{(totals.totalPlatformRevenue || 0).toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] text-slate-400">Total recorded collections</div>
          </div>
        </div>

        {/* 2. All Registered Schools & Academies Grid */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-white tracking-tight">
                Registered Schools, Universities & Academies
              </h2>
              <p className="text-xs text-slate-400">
                Each institution has its own isolated student database, coaches, sessions, and fee
                ledger. Click <strong>Enter Workspace</strong> to view any academy&apos;s dashboard.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="py-16 text-center rounded-3xl bg-[#0b1f33] border border-slate-800">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#05b292]" />
              <p className="text-xs text-slate-400">Loading all registered academies...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {(data?.institutions || []).map((inst) => (
                <div
                  key={inst.id}
                  className="rounded-3xl bg-[#0b1f33] border border-slate-800 hover:border-slate-700 p-6 flex flex-col justify-between space-y-5 shadow-xl transition-all"
                >
                  <div className="space-y-4">
                    {/* Top Row: Logo, Name, Code & Status */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <label
                          className="group relative w-12 h-12 rounded-2xl overflow-hidden shrink-0 cursor-pointer border border-slate-700 bg-slate-800 flex items-center justify-center shadow-sm"
                          title="Click to upload or change school logo"
                        >
                          {uploadingCardLogoId === inst.id ? (
                            <Loader2 className="w-4 h-4 animate-spin text-[#05b292]" />
                          ) : inst.logo_url ? (
                            <img
                              src={inst.logo_url}
                              alt={inst.name}
                              className="w-full h-full object-contain bg-white p-1"
                            />
                          ) : (
                            <span className="text-[#05b292] font-black text-base tracking-tight">
                              {getSchoolInitials(inst.name)}
                            </span>
                          )}

                          <div className="absolute inset-0 bg-slate-950/75 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Camera className="w-4 h-4 text-[#05b292]" />
                          </div>

                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                            onChange={(e) => handleUploadExistingCardLogo(inst.id, e)}
                            disabled={uploadingCardLogoId === inst.id}
                            className="sr-only"
                          />
                        </label>
                        <div className="min-w-0">
                          <h3 className="font-black text-base text-white leading-snug truncate">
                            {inst.name}
                          </h3>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-900 text-[#ffca28] border border-slate-700">
                              {inst.institution_code}
                            </span>
                            <span className="text-[11px] text-slate-400 capitalize">
                              {(inst.institution_type || "school").replace("_", " ")}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            inst.status === "active"
                              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                              : "bg-slate-800 text-slate-400 border border-slate-700"
                          }`}
                        >
                          {inst.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError("");
                            setDeleteTarget(inst);
                          }}
                          className="p-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/20 transition-colors cursor-pointer"
                          title={`Delete ${inst.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Location */}
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">
                        {[inst.city, inst.district, inst.state].filter(Boolean).join(", ") ||
                          "Kerala, India"}
                      </span>
                    </div>

                    {/* 3-Column Metrics */}
                    <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#061523] border border-slate-800/90 p-3 text-center">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          Athletes
                        </span>
                        <span className="font-mono text-base font-black text-white">
                          {inst.studentCount}
                        </span>
                      </div>
                      <div className="border-x border-slate-800">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          Coaches
                        </span>
                        <span className="font-mono text-base font-black text-white">
                          {inst.coachCount}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          Collected
                        </span>
                        <span className="font-mono text-sm font-black text-emerald-400">
                          ₹{(inst.totalCollected || 0).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    {/* Principal / Admin Login Credentials Box */}
                    <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Principal / Admin Login
                        </span>
                        {inst.adminAccount?.clerkUserId ? (
                          <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Clerk Active
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-amber-400">
                            Not Set
                          </span>
                        )}
                      </div>

                      <div className="font-mono text-xs text-slate-200 truncate">
                        {inst.adminAccount?.email || inst.contact_email || "No admin email assigned"}
                      </div>

                      <button
                        type="button"
                        onClick={() => openManageCredentials(inst)}
                        className="w-full py-1.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#ffca28]" />
                        <span>Set / Change Email & Password</span>
                      </button>
                    </div>
                  </div>

                  {/* Primary Action: Enter This Academy's Dashboard */}
                  <button
                    type="button"
                    disabled={enteringId === inst.id}
                    onClick={() => handleEnterWorkspace(inst)}
                    className="w-full py-3 px-4 rounded-2xl bg-[#1b74e4] hover:bg-[#155fc0] text-white font-black text-xs flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {enteringId === inst.id ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Opening {inst.name}...</span>
                      </>
                    ) : (
                      <>
                        <span>Enter Academy Dashboard</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* ===================================================================== */}
      {/* MODAL 1: MANAGE PRINCIPAL / ADMIN LOGIN EMAIL & PASSWORD              */}
      {/* ===================================================================== */}
      {credTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#0b1f33] border border-slate-700 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#ffca28]">
                  Clerk Backend Account Manager
                </span>
                <h3 className="text-lg font-black text-white mt-0.5">{credTarget.name}</h3>
                <p className="text-xs text-slate-400">
                  Set or change the Principal / School Admin login email and password in Clerk.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCredTarget(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {credFeedback && (
              <div
                className={`p-3.5 rounded-2xl text-xs font-semibold flex items-start gap-2 ${
                  credFeedback.type === "success"
                    ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-200"
                    : "bg-rose-500/15 border border-rose-500/30 text-rose-200"
                }`}
              >
                {credFeedback.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                )}
                <span>{credFeedback.text}</span>
              </div>
            )}

            <form onSubmit={handleSaveCredentials} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">
                  Administrator Name
                </label>
                <input
                  type="text"
                  required
                  value={credForm.admin_name}
                  onChange={(e) => setCredForm({ ...credForm, admin_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#061523] border border-slate-700 text-xs text-white focus:outline-none focus:border-[#05b292]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">
                  Login Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="principal@school.edu"
                    value={credForm.admin_email}
                    onChange={(e) => setCredForm({ ...credForm, admin_email: e.target.value })}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#061523] border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-[#05b292]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">
                  New Password (8+ characters)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Enter new password (e.g., LittlePonnu@123)"
                    value={credForm.admin_password}
                    onChange={(e) => setCredForm({ ...credForm, admin_password: e.target.value })}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#061523] border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-[#05b292]"
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  This directly updates the user&apos;s password in Clerk via the Backend API.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCredTarget(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-700 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isSavingCreds}
                  className="px-5 py-2.5 rounded-xl bg-[#05b292] hover:bg-[#06c7a3] text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSavingCreds ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Updating Clerk...</span>
                    </>
                  ) : (
                    <span>Save Login Credentials</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: 3-STEP NEW INSTITUTION ONBOARDING WIZARD                     */}
      {/* ===================================================================== */}
      {isOnboardOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-3xl bg-[#0b1f33] border border-slate-700 p-6 sm:p-8 space-y-6 shadow-2xl my-8">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#05b292]">
                  Step {step} of 3 · Multi-School Provisioning
                </span>
                <h3 className="text-xl font-black text-white mt-0.5">
                  Onboard a New School or Academy
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOnboardOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs font-semibold">
                {formError}
              </div>
            )}

            {createdResult ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 space-y-2 text-xs">
                  <div className="font-bold text-emerald-300 flex items-center gap-2 text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span>{createdResult.institution.name} Is Ready!</span>
                  </div>
                  <p className="text-slate-300">{createdResult.message}</p>
                </div>

                <div className="rounded-2xl bg-[#061523] border border-slate-800 p-4 space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-sans font-bold uppercase text-[10px]">
                      Shareable Principal Login Credentials
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          "new-creds",
                          `Institution: ${createdResult.institution.name} (${createdResult.institution.institution_code})\nLogin URL: ${window.location.origin}/sign-in\nEmail: ${createdResult.email}\nPassword: ${createdResult.password}`
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 text-emerald-300 font-sans font-bold hover:bg-slate-700 cursor-pointer"
                    >
                      {copiedKey === "new-creds" ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Login</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div>
                    <strong>Institution Code:</strong> {createdResult.institution.institution_code}
                  </div>
                  <div>
                    <strong>Login Email:</strong> {createdResult.email}
                  </div>
                  <div>
                    <strong>Password:</strong> {createdResult.password}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsOnboardOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold"
                  >
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsOnboardOpen(false);
                      handleEnterWorkspace(createdResult.institution);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#05b292] text-slate-950 text-xs font-black flex items-center gap-1.5"
                  >
                    <span>Enter {createdResult.institution.name} Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateInstitution} className="space-y-5">
                {/* STEP 1: INSTITUTION IDENTITY & LOCATION */}
                {step === 1 && (
                  <div className="space-y-4">
                    {/* SCHOOL LOGO UPLOAD */}
                    <div className="rounded-2xl bg-[#061523] border border-slate-800 p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl border border-slate-700 bg-slate-900 flex items-center justify-center overflow-hidden shrink-0">
                          {isUploadingNewLogo ? (
                            <Loader2 className="w-4 h-4 animate-spin text-[#05b292]" />
                          ) : newInstForm.logo_url ? (
                            <img
                              src={newInstForm.logo_url}
                              alt="Logo Preview"
                              className="w-full h-full object-contain bg-white p-1"
                            />
                          ) : (
                            <span className="text-sm font-black text-[#05b292]">
                              {getSchoolInitials(newInstForm.name)}
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">School / Academy Logo</p>
                          <p className="text-[11px] text-slate-400">
                            PNG, JPG, WEBP or SVG (Max 5MB)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer">
                          <ImagePlus className="w-3.5 h-3.5 text-[#05b292]" />
                          <span>{newInstForm.logo_url ? "Change Logo" : "Upload Logo"}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                            onChange={handleUploadNewSchoolLogo}
                            disabled={isUploadingNewLogo}
                            className="sr-only"
                          />
                        </label>
                        {newInstForm.logo_url && (
                          <button
                            type="button"
                            onClick={() =>
                              setNewInstForm((prev) => ({ ...prev, logo_url: "" }))
                            }
                            className="p-1.5 rounded-xl bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 cursor-pointer"
                            title="Remove logo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="text-xs font-bold text-slate-300 block">
                          Institution Name *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g., Malabar Sports Academy"
                          value={newInstForm.name}
                          onChange={(e) =>
                            setNewInstForm({ ...newInstForm, name: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#061523] border border-slate-700 text-xs text-white"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300 block">
                          Category *
                        </label>
                        <select
                          value={newInstForm.institution_type}
                          onChange={(e) =>
                            setNewInstForm({ ...newInstForm, institution_type: e.target.value })
                          }
                          className="w-full px-3 py-2.5 rounded-xl bg-[#061523] border border-slate-700 text-xs text-white"
                        >
                          <option value="school">School</option>
                          <option value="sports_academy">Sports Academy</option>
                          <option value="sports_club">College / Club</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300 block">City / Town</label>
                        <input
                          type="text"
                          placeholder="e.g., Kozhikode"
                          value={newInstForm.city}
                          onChange={(e) =>
                            setNewInstForm({ ...newInstForm, city: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#061523] border border-slate-700 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300 block">District</label>
                        <input
                          type="text"
                          placeholder="e.g., Kozhikode"
                          value={newInstForm.district}
                          onChange={(e) =>
                            setNewInstForm({ ...newInstForm, district: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#061523] border border-slate-700 text-xs text-white"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300 block">Phone</label>
                        <input
                          type="tel"
                          placeholder="+91 98460 00000"
                          value={newInstForm.contact_phone}
                          onChange={(e) =>
                            setNewInstForm({ ...newInstForm, contact_phone: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#061523] border border-slate-700 text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-300 block">
                        Campus Address (Printed on Official Fee Receipts)
                      </label>
                      <input
                        type="text"
                        placeholder="Street / Campus Address"
                        value={newInstForm.address_line}
                        onChange={(e) =>
                          setNewInstForm({ ...newInstForm, address_line: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#061523] border border-slate-700 text-xs text-white"
                      />
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!newInstForm.name.trim()) {
                            setFormError("Please enter the institution name first.");
                            return;
                          }
                          setFormError("");
                          setStep(2);
                        }}
                        className="px-5 py-2.5 rounded-xl bg-[#05b292] text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Next: Principal Login Account</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: PRINCIPAL / ADMIN LOGIN ACCOUNT */}
                {step === 2 && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-300 block">
                        Principal / Sports Director Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Dr. Abdul Salam"
                        value={newInstForm.admin_name}
                        onChange={(e) =>
                          setNewInstForm({ ...newInstForm, admin_name: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#061523] border border-slate-700 text-xs text-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-300 block">
                        Official Login Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="principal@school.edu"
                        value={newInstForm.admin_email}
                        onChange={(e) =>
                          setNewInstForm({ ...newInstForm, admin_email: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#061523] border border-slate-700 text-xs font-mono text-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-300 block">
                        Login Password (8+ characters) *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Welcome@2026"
                        value={newInstForm.admin_password}
                        onChange={(e) =>
                          setNewInstForm({ ...newInstForm, admin_password: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#061523] border border-slate-700 text-xs font-mono text-white"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!newInstForm.admin_email.trim()) {
                            setFormError("Please enter the login email address.");
                            return;
                          }
                          setFormError("");
                          setStep(3);
                        }}
                        className="px-5 py-2.5 rounded-xl bg-[#05b292] text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Next: Sports & Fees</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: SPORTS & INITIAL FEE SETUP */}
                {step === 3 && (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-400">
                      Select the sports offered by <strong>{newInstForm.name}</strong> and their
                      standard monthly fee rates (can be customized anytime later):
                    </p>

                    <div className="space-y-2.5">
                      {[
                        { key: "football", label: "⚽ Football" },
                        { key: "swimming", label: "🏊 Swimming" },
                        { key: "khokho", label: "🏃 Kho Kho" },
                      ].map((sp) => {
                        const checked = newInstForm.sports.includes(sp.key);
                        return (
                          <div
                            key={sp.key}
                            className="flex items-center justify-between p-3 rounded-2xl bg-[#061523] border border-slate-800"
                          >
                            <label className="flex items-center gap-2.5 text-xs font-bold text-white cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleSport(sp.key)}
                                className="rounded accent-[#05b292]"
                              />
                              <span>{sp.label}</span>
                            </label>

                            {checked && (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] text-slate-400">Monthly ₹</span>
                                <input
                                  type="number"
                                  value={newInstForm.fee_rates[sp.key]}
                                  onChange={(e) =>
                                    setNewInstForm({
                                      ...newInstForm,
                                      fee_rates: {
                                        ...newInstForm.fee_rates,
                                        [sp.key]: Number(e.target.value),
                                      },
                                    })
                                  }
                                  className="w-24 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white text-right"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-3">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                      >
                        ← Back
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-6 py-3 rounded-xl bg-[#05b292] hover:bg-[#06c7a3] text-slate-950 font-black text-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Provisioning Institution & Clerk Account...</span>
                          </>
                        ) : (
                          <span>Create Institution & Provision Login</span>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: DELETE INSTITUTION CONFIRMATION                              */}
      {/* ===================================================================== */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#0b1f33] border border-slate-700 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    Delete Institution Profile?
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Are you sure you want to permanently delete{" "}
                    <strong className="text-white">{deleteTarget.name}</strong> (
                    <span className="font-mono">{deleteTarget.institution_code}</span>)?
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {deleteTarget.studentCount > 0 && (
              <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs">
                <strong>Warning:</strong> This institution currently has{" "}
                <strong>{deleteTarget.studentCount} athletes</strong> and{" "}
                <strong>{deleteTarget.coachCount} coaches</strong>. Deleting it will remove all
                associated records.
              </div>
            )}

            {deleteError && (
              <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs font-semibold">
                {deleteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteInstitution}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Delete School Profile</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
