"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building2, UserPlus, Shield, ArrowLeft, ImagePlus, Loader2 } from "lucide-react";
import { useInstitution } from "@/context/InstitutionContext";

export default function AdminInstitutionBar() {
  const {
    schoolId,
    institution,
    allInstitutions,
    role,
    isSuperAdmin,
    switchInstitution,
    refreshContext,
  } = useInstitution();
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const activeName = institution?.name || "Institution Workspace";
  const activeCode = institution?.institution_code || "ACAD";
  const activeLogo = institution?.logo_url || null;

  const handleBarLogoUpload = async (e) => {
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
    } catch (err) {
      alert(err.message);
    } finally {
      setIsUploadingLogo(false);
      e.target.value = "";
    }
  };

  // 1. SUPER ADMIN VIEWING A SCHOOL WORKSPACE
  if (isSuperAdmin) {
    return (
      <div className="bg-[#0b1f33] text-white border-b border-slate-800 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href="/super-admin"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/30 font-bold transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Super Admin Console (All Academies)</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400 font-semibold">Viewing Academy:</span>
            <select
              value={schoolId}
              onChange={(e) => switchInstitution(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-[#061523] border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-[#05b292] cursor-pointer"
            >
              {(allInstitutions || []).map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name} ({inst.institution_code})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition-colors cursor-pointer">
            {isUploadingLogo ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#05b292]" />
            ) : (
              <ImagePlus className="w-3.5 h-3.5 text-[#05b292]" />
            )}
            <span>{activeLogo ? "Change School Logo" : "Upload School Logo"}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
              onChange={handleBarLogoUpload}
              disabled={isUploadingLogo}
              className="sr-only"
            />
          </label>

          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#05b292]" />
            <span>School Staff &amp; Logins</span>
          </Link>
        </div>
      </div>
    );
  }

  // 2. DEDICATED SCHOOL ADMIN / PRINCIPAL VIEW (Locked to their own school only)
  return (
    <div className="bg-white border-b border-slate-200/80 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50 text-[#1b74e4] font-bold border border-blue-200/70">
          {activeLogo ? (
            <img
              src={activeLogo}
              alt={activeName}
              className="w-4 h-4 rounded object-contain bg-white"
            />
          ) : (
            <Building2 className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{activeName}</span>
          <span className="font-mono text-[10px] bg-white px-1.5 py-0.5 rounded border border-blue-200 text-slate-700">
            {activeCode}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-2">
        {role !== "coach" && (
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors cursor-pointer">
            {isUploadingLogo ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1b74e4]" />
            ) : (
              <ImagePlus className="w-3.5 h-3.5 text-[#1b74e4]" />
            )}
            <span>{activeLogo ? "Change Logo" : "Upload Logo"}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
              onChange={handleBarLogoUpload}
              disabled={isUploadingLogo}
              className="sr-only"
            />
          </label>
        )}

        <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-bold text-[10px] uppercase tracking-wider">
          <Shield className="w-3 h-3 text-[#1b74e4]" />
          <span>{role === "coach" ? "Coach Portal" : "Institution Admin"}</span>
        </span>

        {role !== "coach" && (
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
            <span>Create Staff / Coach Logins</span>
          </Link>
        )}
      </div>
    </div>
  );
}
