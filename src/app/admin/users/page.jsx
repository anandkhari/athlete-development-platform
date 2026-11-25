"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  UserPlus,
  Users,
  Shield,
  KeyRound,
  Copy,
  Check,
  Mail,
  Lock,
  Building2,
  Loader2,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  Eye,
  EyeOff,
} from "lucide-react";
import { useInstitution } from "@/context/InstitutionContext";

const ROLE_OPTIONS = [
  {
    value: "school_admin",
    label: "School / Institution Admin",
    desc: "Full access to this institution's dashboard, students, fees, coaches, and sessions.",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    value: "coach",
    label: "Coach / Trainer",
    desc: "Can manage training sessions, attendance, and student evaluations for this school.",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
];

export default function TeamAccessPage() {
  const { schoolId, institution, allInstitutions } = useInstitution();
  const [users, setUsers] = useState([]);
  const [activeInst, setActiveInst] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);
  const [copiedKey, setCopiedKey] = useState("");

  // Password Change Modal State
  const [passwordTarget, setPasswordTarget] = useState(null); // { isSelf: boolean, name, email, clerkUserId, coachId, role, sport }
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(true);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordModalError, setPasswordModalError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "coach",
    sport: "football",
    phone: "",
    school_id: "",
  });

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const targetSchool = form.school_id || schoolId;
      const res = await fetch(
        `/api/admin/users?school_id=${encodeURIComponent(targetSchool || "")}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (res.ok) {
        setUsers(json.users || []);
        setActiveInst(json.institution || institution || null);
      }
    } catch (_) {
    } finally {
      setIsLoading(false);
    }
  }, [schoolId, form.school_id, institution]);

  useEffect(() => {
    let mounted = true;
    async function init() {
      const targetSchool = form.school_id || schoolId;
      try {
        const res = await fetch(
          `/api/admin/users?school_id=${encodeURIComponent(targetSchool || "")}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (res.ok && mounted) {
          setUsers(json.users || []);
          setActiveInst(json.institution || institution || null);
        }
      } catch (_) {
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, [schoolId, form.school_id, institution]);

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessInfo(null);

    if (!form.name.trim() || !form.email.trim()) {
      setError("Full name and email address are required.");
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          school_id: form.school_id || schoolId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to create account.");
      }

      setSuccessInfo({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password || "(Sign in via Email OTP / Google)",
        role: form.role,
        schoolName: json.user?.school_name || activeInst?.name || "Institution",
        note: json.message,
      });

      setForm((prev) => ({
        ...prev,
        name: "",
        email: "",
        password: "",
        phone: "",
      }));

      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleRoleChange = async (member, newRole) => {
    try {
      await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clerkUserId: member.clerkUserId,
          coachId: member.coachId,
          email: member.email,
          role: newRole,
          school_id: member.school_id || schoolId,
        }),
      });
      await loadUsers();
    } catch (_) {}
  };

  const copyText = (key, text) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 2000);
    }
  };

  const handleOpenPasswordModal = (target) => {
    setPasswordTarget(target);
    setNewPasswordInput("");
    setPasswordModalError("");
    setShowNewPassword(true);
  };

  const generateRandomPassword = () => {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    setNewPasswordInput(`Lips@${suffix}!`);
  };

  const handleConfirmPasswordChange = async (e) => {
    e.preventDefault();
    if (!passwordTarget) return;
    setPasswordModalError("");

    if (!newPasswordInput || newPasswordInput.trim().length < 8) {
      setPasswordModalError("Password must be at least 8 characters long.");
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isSelf: Boolean(passwordTarget.isSelf),
          clerkUserId: passwordTarget.clerkUserId || null,
          coachId: passwordTarget.coachId || null,
          email: passwordTarget.email || null,
          name: passwordTarget.name || null,
          role: passwordTarget.role || undefined,
          sport: passwordTarget.sport || undefined,
          newPassword: newPasswordInput.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update password.");
      }

      setSuccessInfo({
        name: passwordTarget.name || "Your Account",
        email: json.email || passwordTarget.email || "(Your current login email)",
        password: newPasswordInput.trim(),
        role: passwordTarget.role || "admin",
        schoolName: activeInst?.name || institution?.name || "Institution",
        note: json.message || "Password updated successfully!",
      });

      setPasswordTarget(null);
      setNewPasswordInput("");
      await loadUsers();
    } catch (err) {
      setPasswordModalError(err.message);
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const instCode = activeInst?.institution_code || institution?.institution_code || "LIPS-37";
  const instName = activeInst?.name || institution?.name || "Little India Public School";

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-slate-900 p-4 sm:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1b74e4]">
            <Shield className="w-4 h-4" />
            <span>Multi-Institution Access & Accounts</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Team & Login Accounts
          </h1>
          <p className="text-xs text-slate-500">
            Create login accounts for coaches, co-admins, and staff for{" "}
            <strong className="text-slate-800">{instName}</strong>, or onboard a new school.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Institution Invite Code Pill */}
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                School Invite Code
              </span>
              <span className="font-mono font-black text-slate-900 text-sm">{instCode}</span>
            </div>
            <button
              type="button"
              onClick={() => copyText("code", instCode)}
              className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-[#1b74e4] transition-colors cursor-pointer"
              title="Copy Institution Code"
            >
              {copiedKey === "code" ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              handleOpenPasswordModal({
                isSelf: true,
                name: "My Account",
                email: "",
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-blue-50 hover:bg-blue-100 text-[#1b74e4] border border-blue-200 text-xs font-bold transition-colors cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>Change My Password</span>
          </button>

          <Link
            href="/onboarding"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
          >
            <Building2 className="w-4 h-4 text-emerald-400" />
            <span>+ Register New School / Academy</span>
          </Link>
        </div>
      </div>

      {/* Main Two-Column Grid: Create Account Form + Active Accounts Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (5 cols): Create Account for Others */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#1b74e4] flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Create Login Account for Someone
              </h2>
              <p className="text-xs text-slate-500">
                Create credentials for a coach or admin so they can sign in directly.
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successInfo && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Account Ready for {successInfo.name}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      "creds",
                      `Login Portal: ${window.location.origin}/sign-in\nInstitution: ${successInfo.schoolName}\nEmail: ${successInfo.email}\nPassword: ${successInfo.password}\nRole: ${successInfo.role}`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  {copiedKey === "creds" ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy Login Details</span>
                    </>
                  )}
                </button>
              </div>
              <div className="bg-white/90 rounded-xl p-2.5 border border-emerald-200/80 font-mono text-[11px] text-slate-700 space-y-0.5">
                <div>
                  <strong>Email:</strong> {successInfo.email}
                </div>
                <div>
                  <strong>Password:</strong> {successInfo.password}
                </div>
                <div>
                  <strong>Role:</strong> {successInfo.role} ({successInfo.schoolName})
                </div>
              </div>
              {successInfo.note && (
                <p className="text-[11px] text-emerald-700">{successInfo.note}</p>
              )}
            </div>
          )}

          <form onSubmit={handleCreateAccount} className="space-y-4">
            {/* Target Institution Selector */}
            {allInstitutions && allInstitutions.length > 1 && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Assign to Institution
                </label>
                <select
                  value={form.school_id || schoolId}
                  onChange={(e) => setForm({ ...form, school_id: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#1b74e4]"
                >
                  {allInstitutions.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.name} ({inst.institution_code})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g., Coach Rahul Menon"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#1b74e4]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Email Address *</label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="user@school.edu"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#1b74e4]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Initial Password (8+ chars)
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="e.g., Lips@2026! (or leave blank)"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#1b74e4]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">Access Role *</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#1b74e4]"
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              {form.role === "coach" ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Assigned Sport</label>
                  <select
                    value={form.sport}
                    onChange={(e) => setForm({ ...form, sport: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#1b74e4]"
                  >
                    <option value="football">⚽ Football</option>
                    <option value="swimming">🏊 Swimming</option>
                    <option value="khokho">🏃 Kho Kho</option>
                    <option value="all">All Sports</option>
                  </select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+91 98460 00000"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#1b74e4]"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isCreating}
              className="w-full py-3 px-4 rounded-2xl bg-[#1b74e4] hover:bg-[#155fc0] text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-50"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating User Account...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Create Account & Grant Access</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* RIGHT COLUMN (7 cols): Existing Accounts & Role Matrix */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Authorized Accounts ({users.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Users with access to <strong>{instName}</strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={loadUsers}
              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
              title="Refresh user list"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {isLoading ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#1b74e4]" />
              Loading authorized accounts...
            </div>
          ) : users.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              No accounts found for this institution yet. Use the form on the left to create one.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {users.map((u) => {
                const roleMeta =
                  ROLE_OPTIONS.find((r) => r.value === u.role) || ROLE_OPTIONS[1];
                return (
                  <div
                    key={u.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                        {(u.name || "U").charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-900 truncate">
                            {u.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${roleMeta.badgeClass}`}
                          >
                            {roleMeta.label}
                          </span>
                          {u.hasClerkAccount ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Active Login
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                              Pre-Authorized Email
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 truncate mt-0.5">
                          {u.email || "No email set"}
                          {u.sport && u.sport !== "all" ? ` · Sport: ${u.sport}` : ""}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenPasswordModal({
                            isSelf: false,
                            name: u.name,
                            email: u.email,
                            clerkUserId: u.clerkUserId,
                            coachId: u.coachId,
                            role: u.role,
                            sport: u.sport,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1b74e4] border border-blue-200/80 text-xs font-bold transition-colors cursor-pointer"
                        title="Change or Reset Password for this user"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Change Password</span>
                      </button>

                      <select
                        value={u.role}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
                      >
                        <option value="school_admin">School Admin</option>
                        <option value="coach">Coach</option>
                        <option value="super_admin">Super Admin</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* CHANGE / SET PASSWORD MODAL */}
      {passwordTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/30 text-blue-300 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black">
                    {passwordTarget.isSelf
                      ? "Change My Login Password"
                      : `Change Password — ${passwordTarget.name}`}
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate max-w-xs">
                    {passwordTarget.isSelf
                      ? "Set a new password for your currently logged-in account"
                      : passwordTarget.email || "Set new login password"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmPasswordChange} className="p-6 space-y-4">
              {passwordModalError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{passwordModalError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    New Password (minimum 8 characters) *
                  </label>
                  <button
                    type="button"
                    onClick={generateRandomPassword}
                    className="text-[11px] font-bold text-[#1b74e4] hover:underline cursor-pointer"
                  >
                    Generate Password
                  </button>
                </div>

                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={8}
                    placeholder="e.g. Lips@2026!"
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#1b74e4]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Takes effect immediately. You will get a 1-click button to copy the new login credentials after saving.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPasswordTarget(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingPassword}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1b74e4] hover:bg-[#155fc0] text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isUpdatingPassword ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Save New Password</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
