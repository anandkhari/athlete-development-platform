"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  UserPlus,
  CheckCircle2,
  XCircle,
  Search,
  Phone,
  MessageCircle,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  Clock,
  ShieldCheck,
  Calendar,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getPlayerProfileUrl } from "@/lib/playerSlug";

const SPORT_META = {
  football: { label: "Football", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  swimming: { label: "Swimming", badge: "bg-sky-50 text-sky-700 border-sky-200" },
  khokho: { label: "Kho Kho", badge: "bg-purple-50 text-purple-700 border-purple-200" },
  badminton: { label: "Badminton", badge: "bg-amber-50 text-amber-700 border-amber-200" },
};

function normalizeSport(raw) {
  const s = String(raw || "football").toLowerCase().replace(/[\s-]/g, "");
  if (s.includes("swim")) return "swimming";
  if (s.includes("kho")) return "khokho";
  if (s.includes("badminton")) return "badminton";
  return "football";
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function computeAge(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age >= 0 && age < 100 ? age : null;
}

export default function AdminRegistrationsPage() {
  const [registrations, setRegistrations] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, thisWeek: 0 });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pending"); // 'pending' | 'approved' | 'all'
  const [audienceFilter, setAudienceFilter] = useState("all"); // 'all' | 'child' | 'adult'
  const [sportFilter, setSportFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [toast, setToast] = useState(null);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/registrations", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) {
        setRegistrations(json.registrations || []);
        setSummary(json.summary || { total: 0, pending: 0, approved: 0, thisWeek: 0 });
      }
    } catch (err) {
      console.error("Failed to fetch registrations:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await fetch("/api/admin/registrations", { cache: "no-store" });
        const json = await res.json();
        if (res.ok && !cancelled) {
          setRegistrations(json.registrations || []);
          setSummary(json.summary || { total: 0, pending: 0, approved: 0, thisWeek: 0 });
        }
      } catch (err) {
        console.error("Failed to fetch registrations:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const handleApprove = async (reg) => {
    setBusyId(reg.id);
    try {
      const res = await fetch("/api/admin/registrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ player_id: reg.id, programme: "standard" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Approval failed.");
      setToast({ type: "success", message: json.message || `${reg.name} approved!` });
      await loadRegistrations();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (reg) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Reject and remove the pending registration for ${reg.name}?`)
    ) {
      return;
    }
    setBusyId(reg.id);
    try {
      const res = await fetch(`/api/admin/registrations?id=${encodeURIComponent(reg.id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not reject registration.");
      setToast({ type: "success", message: json.message || "Registration removed." });
      await loadRegistrations();
    } catch (err) {
      setToast({ type: "error", message: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyRegisterUrl = (path, key) => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}${path}`;
    navigator.clipboard?.writeText(url);
    setCopiedLink(key);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const filtered = useMemo(() => {
    return registrations.filter((r) => {
      if (tab === "pending" && r.approval_status !== "pending") return false;
      if (tab === "approved" && r.approval_status !== "approved") return false;
      if (audienceFilter !== "all" && (r.applicant_type || "child") !== audienceFilter) {
        return false;
      }
      if (sportFilter !== "all" && normalizeSport(r.primary_sport) !== sportFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${r.name || ""} ${r.guardian_name || ""} ${r.guardian_phone || ""} ${r.whatsapp_phone || ""} ${r.preferred_time || ""} ${r.grade_class || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [registrations, tab, audienceFilter, sportFilter, search]);

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-slate-900 p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <UserPlus className="w-4 h-4" />
            <span>Online Registration Inbox</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-950">
            New Student Registrations
          </h1>
          <p className="text-xs text-slate-500">
            Review incoming website signups before they enter active rosters, fee billing, and public Athlete Passports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleCopyRegisterUrl("/register/kids", "kids")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            {copiedLink === "kids" ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Copied Kids Link!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-emerald-400" />
                <span>Copy Kids Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleCopyRegisterUrl("/register/adults", "adults")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            {copiedLink === "adults" ? (
              <>
                <Check className="w-4 h-4 text-sky-200" />
                <span>Copied Adults Link!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-sky-200" />
                <span>Copy Adults Link</span>
              </>
            )}
          </button>

          <Link
            href="/register"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors"
          >
            <span>Open Forms</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <button
            type="button"
            onClick={loadRegistrations}
            className="p-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
            title="Refresh list"
          >
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={cn(
            "p-4 rounded-2xl border text-xs font-bold flex items-center gap-2.5 shadow-sm",
            toast.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-700"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          )}
        >
          {toast.type === "error" ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-amber-200/80 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">Pending Approval</p>
            <p className="text-3xl font-black text-amber-600 tabular-nums mt-1">
              {summary.pending}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-emerald-200/80 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">Approved &amp; Active</p>
            <p className="text-3xl font-black text-emerald-600 tabular-nums mt-1">
              {summary.approved}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-500">New in Last 7 Days</p>
            <p className="text-3xl font-black text-slate-900 tabular-nums mt-1">
              {summary.thisWeek}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl w-fit">
          {[
            { key: "pending", label: `Pending (${summary.pending})` },
            { key: "approved", label: `Approved (${summary.approved})` },
            { key: "all", label: `All (${summary.total})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                tab === t.key
                  ? "bg-white text-slate-950 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={audienceFilter}
            onChange={(e) => setAudienceFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
          >
            <option value="all">All Ages</option>
            <option value="child">Kids &amp; Students</option>
            <option value="adult">Adults / Older</option>
          </select>

          <select
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700"
          >
            <option value="all">All Sports</option>
            <option value="football">Football</option>
            <option value="swimming">Swimming</option>
            <option value="khokho">Kho Kho</option>
            <option value="badminton">Badminton</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student or parent..."
              className="pl-8 pr-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 w-56 focus:outline-none focus:bg-white focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Registrations List */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-emerald-600" />
          <p className="text-xs font-bold text-slate-400">Loading registrations…</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-14 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <UserPlus className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black text-slate-900">
            {tab === "pending" ? "No pending registrations right now" : "No registrations found"}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Share your registration link (<span className="font-mono font-bold">/register</span>) with parents — every new signup will appear right here for 1-click approval.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((reg) => {
            const spKey = normalizeSport(reg.primary_sport);
            const spMeta = SPORT_META[spKey] || SPORT_META.football;
            const isAdult = reg.applicant_type === "adult";
            const age = isAdult ? null : computeAge(reg.date_of_birth);
            const isPending = reg.approval_status === "pending";
            const cleanPhone = String(reg.guardian_phone || "").replace(/\D/g, "");
            const cleanWhatsapp = String(
              reg.whatsapp_phone || reg.emergency_phone || reg.guardian_phone || ""
            ).replace(/\D/g, "");
            const hasDistinctWhatsapp =
              cleanWhatsapp && cleanPhone && cleanWhatsapp !== cleanPhone;
            const waPhone =
              cleanWhatsapp.length === 10 ? `91${cleanWhatsapp}` : cleanWhatsapp;

            return (
              <div
                key={reg.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Left: Student Identity */}
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center font-black text-lg text-slate-600">
                    {reg.photo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={reg.photo_url}
                        alt={reg.name}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      reg.name?.charAt(0) || "S"
                    )}
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-black text-slate-950 truncate">
                        {reg.name}
                      </h3>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                          spMeta.badge
                        )}
                      >
                        {spMeta.label}
                      </span>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold border",
                          isAdult
                            ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                            : "bg-slate-100 text-slate-700 border-slate-200"
                        )}
                      >
                        {isAdult ? "Adult" : "Kids / Youth"}
                      </span>
                      {isPending ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200">
                          Pending Approval
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Approved &amp; Active
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 font-medium">
                      {age !== null && <span>{age} yrs</span>}
                      {!isAdult && reg.grade_class && <span>{reg.grade_class}</span>}
                      {!isAdult && reg.gender && (
                        <span className="capitalize">{reg.gender}</span>
                      )}
                      {reg.preferred_time && (
                        <span className="inline-flex items-center gap-1 text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200 text-[11px] font-bold">
                          <Clock className="w-3 h-3" />
                          {reg.preferred_time}
                        </span>
                      )}
                      <span className="text-slate-400">
                        Submitted {formatDate(reg.created_at)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700">
                      {!isAdult && (
                        <span>
                          <strong className="text-slate-900">
                            {reg.guardian_relation || "Parent"}:
                          </strong>{" "}
                          {reg.guardian_name || "—"}
                        </span>
                      )}
                      {reg.guardian_phone && (
                        <span className="font-mono font-bold text-slate-800">
                          Phone: {reg.guardian_phone}
                        </span>
                      )}
                      {hasDistinctWhatsapp && (
                        <span className="font-mono font-bold text-emerald-700">
                          WhatsApp: {cleanWhatsapp}
                        </span>
                      )}
                      {reg.medical_notes && (
                        <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 text-[11px] font-semibold">
                          Medical: {reg.medical_notes}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Contact + Approve / Reject Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {waPhone && (
                    <>
                      <a
                        href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                          isAdult
                            ? `Hi ${reg.name}, we received your Adult ${spMeta.label} registration${
                                reg.preferred_time
                                  ? ` (${reg.preferred_time})`
                                  : ""
                              } at LIPS Sports Academy!`
                            : `Hi ${reg.guardian_name || ""}, we received ${reg.name}'s registration for ${spMeta.label} at Little India Public School Sports Academy!`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                      {cleanPhone && (
                        <a
                          href={`tel:${cleanPhone}`}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call</span>
                        </a>
                      )}
                    </>
                  )}

                  {isPending ? (
                    <>
                      <button
                        type="button"
                        disabled={busyId === reg.id}
                        onClick={() => handleApprove(reg)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm transition-all cursor-pointer disabled:opacity-50"
                      >
                        {busyId === reg.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>Approve &amp; Activate</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyId === reg.id}
                        onClick={() => handleReject(reg)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        href={`/admin/players/${reg.id}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition-colors"
                      >
                        <span>Admin Profile</span>
                      </Link>
                      <Link
                        href={getPlayerProfileUrl(reg)}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                      >
                        <span>Passport</span>
                        <ExternalLink className="w-3 h-3 text-emerald-400" />
                      </Link>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
