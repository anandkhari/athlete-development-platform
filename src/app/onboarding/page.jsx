"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  KeyRound,
  ArrowRight,
  Loader2,
  Phone,
  Mail,
  Sparkles,
  ImagePlus,
  Trash2,
  AlertCircle,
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

export default function OnboardingPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("register"); // 'register' | 'join'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [error, setError] = useState("");
  const [userInfo, setUserInfo] = useState({ email: "", fullName: "" });

  // Register New Institution Form State
  const [instForm, setInstForm] = useState({
    name: "",
    institution_type: "school",
    institution_code: "",
    city: "",
    district: "",
    state: "Kerala",
    contact_phone: "",
    contact_email: "",
    address_line: "",
    logo_url: "",
  });

  const handleLogoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setIsUploadingLogo(true);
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
      setInstForm((prev) => ({ ...prev, logo_url: json.publicUrl }));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsUploadingLogo(false);
      e.target.value = "";
    }
  };

  // Join Existing Institution by Code Form State
  const [joinForm, setJoinForm] = useState({
    institution_code: "",
    role: "coach",
    sport: "football",
    phone: "",
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const mode = params.get("mode");
      if (mode === "join" || mode === "register") {
        setActiveTab(mode);
      }
    }
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data?.email) {
          setUserInfo({ email: data.email, fullName: data.fullName || "" });
          setInstForm((prev) => ({ ...prev, contact_email: data.email }));
        }
      })
      .catch(() => {});
  }, []);

  const handleRegisterInstitution = async (e) => {
    e.preventDefault();
    setError("");
    if (!instForm.name.trim()) {
      setError("Please enter your school, college, or academy name.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register_institution",
          ...instForm,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to register institution.");
      }

      if (typeof window !== "undefined" && json.schoolId) {
        localStorage.setItem("lips_active_school_id", json.schoolId);
      }

      router.push("/admin");
    } catch (err) {
      setError(err.message);
      setIsSubmitting(false);
    }
  };

  const handleJoinByCode = async (e) => {
    e.preventDefault();
    setError("");
    if (!joinForm.institution_code.trim()) {
      setError("Please enter a valid Institution Code (e.g., LIPS-37).");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "join_by_code",
          ...joinForm,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to join institution.");
      }

      if (typeof window !== "undefined" && json.schoolId) {
        localStorage.setItem("lips_active_school_id", json.schoolId);
      }

      router.push(joinForm.role === "coach" ? "/coach" : "/admin");
    } catch (err) {
      setError(err.message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-[#0a1120] font-sans flex flex-col justify-between p-4 sm:p-8">
      {/* Header */}
      <header className="max-w-5xl mx-auto w-full flex items-center justify-between py-2">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <svg
            width="30"
            height="26"
            viewBox="0 0 36 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M2 27.5H7.5L18.5 3H12.5L4.5 21H2V27.5Z" fill="#1152d4" />
            <path d="M14.5 27.5H20.5L31.5 3H25.5L14.5 27.5Z" fill="#1d63eb" />
          </svg>
          <div className="leading-none">
            <div className="text-lg font-black italic tracking-tight text-[#0a1120]">
              LIPS
            </div>
            <div className="text-[10px] font-bold text-slate-600 -mt-0.5">
              Sports Tracker
            </div>
          </div>
        </Link>

        <Link
          href="/admin"
          className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:text-[#1152d4] hover:border-blue-200 transition-colors shadow-2xs"
        >
          Go to Dashboard →
        </Link>
      </header>

      {/* Main Onboarding Card */}
      <main className="flex-1 flex items-center justify-center py-6 sm:py-8">
        <div className="w-full max-w-2xl bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-10 shadow-xl space-y-6">
          <div className="space-y-2 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200/80 text-[#1152d4] text-[11px] font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Self-Service Institution Onboarding</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0a1120]">
              Set Up Your Institution Workspace
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto">
              Register a new school, college, or sports academy to get your own dedicated dashboard,
              or enter an invite code to join an existing institution.
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1.5 bg-slate-100 rounded-2xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setActiveTab("register");
                setError("");
              }}
              className={`py-2.5 px-4 rounded-xl text-xs sm:text-[13px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                activeTab === "register"
                  ? "bg-[#1152d4] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#0a1120]"
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Register New School / Academy</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab("join");
                setError("");
              }}
              className={`py-2.5 px-4 rounded-xl text-xs sm:text-[13px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                activeTab === "join"
                  ? "bg-[#1152d4] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#0a1120]"
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>Join Existing School by Code</span>
            </button>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* TAB 1: REGISTER NEW INSTITUTION */}
          {activeTab === "register" ? (
            <form onSubmit={handleRegisterInstitution} className="space-y-4">
              {/* SCHOOL LOGO UPLOAD & LIVE BRANDING PREVIEW */}
              <div className="rounded-2xl bg-[#f8fafc] border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="relative h-14 w-14 rounded-2xl border border-blue-200 bg-blue-50 flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                    {isUploadingLogo ? (
                      <Loader2 className="w-5 h-5 animate-spin text-[#1152d4]" />
                    ) : instForm.logo_url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={instForm.logo_url}
                        alt="School Logo Preview"
                        className="h-full w-full object-contain bg-white p-1"
                      />
                    ) : (
                      <span className="text-base font-black tracking-tight text-[#1152d4]">
                        {getSchoolInitials(instForm.name)}
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-bold text-[#0a1120]">
                      School / Academy Logo &amp; Branding
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Displayed on your Admin Dashboard header, sidebar &amp; fee receipts (PNG, JPG, WEBP, SVG • Max 5MB)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-xs font-bold text-slate-800 transition-colors cursor-pointer shadow-2xs">
                    {isUploadingLogo ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1152d4]" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <ImagePlus className="w-3.5 h-3.5 text-[#1152d4]" />
                        <span>{instForm.logo_url ? "Change Logo" : "Upload School Logo"}</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                      onChange={handleLogoFileChange}
                      disabled={isUploadingLogo}
                      className="sr-only"
                    />
                  </label>

                  {instForm.logo_url && (
                    <button
                      type="button"
                      onClick={() => setInstForm((prev) => ({ ...prev, logo_url: "" }))}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 transition-colors cursor-pointer"
                      title="Remove uploaded logo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    School / University / Academy Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Delhi Public School or MES College"
                    value={instForm.name}
                    onChange={(e) => setInstForm({ ...instForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#1152d4]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Institution Type *
                  </label>
                  <select
                    value={instForm.institution_type}
                    onChange={(e) =>
                      setInstForm({ ...instForm, institution_type: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:bg-white focus:border-[#1152d4]"
                  >
                    <option value="school">School / High School</option>
                    <option value="sports_academy">Sports Academy</option>
                    <option value="sports_club">College / University Club</option>
                    <option value="other">Other Organization</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">City / Town</label>
                  <input
                    type="text"
                    placeholder="e.g., Malappuram"
                    value={instForm.city}
                    onChange={(e) => setInstForm({ ...instForm, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#1152d4]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">District</label>
                  <input
                    type="text"
                    placeholder="e.g., Malappuram"
                    value={instForm.district}
                    onChange={(e) => setInstForm({ ...instForm, district: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#1152d4]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">State</label>
                  <input
                    type="text"
                    placeholder="e.g., Kerala"
                    value={instForm.state}
                    onChange={(e) => setInstForm({ ...instForm, state: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#1152d4]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Admin Contact Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      placeholder="admin@school.edu"
                      value={instForm.contact_email}
                      onChange={(e) =>
                        setInstForm({ ...instForm, contact_email: e.target.value })
                      }
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#1152d4]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Contact Phone</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      placeholder="+91 98460 00000"
                      value={instForm.contact_phone}
                      onChange={(e) =>
                        setInstForm({ ...instForm, contact_phone: e.target.value })
                      }
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#1152d4]"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#1152d4] hover:bg-[#0d43b3] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md shadow-[#1152d4]/20 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating Your School Workspace...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Institution &amp; Open Admin Dashboard</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            /* TAB 2: JOIN EXISTING INSTITUTION BY CODE */
            <form onSubmit={handleJoinByCode} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Institution Code *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., LIPS-37"
                  value={joinForm.institution_code}
                  onChange={(e) =>
                    setJoinForm({
                      ...joinForm,
                      institution_code: e.target.value.toUpperCase(),
                    })
                  }
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-base font-mono font-bold uppercase tracking-wider text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-[#1152d4]"
                />
                <p className="text-[11px] text-slate-500">
                  Ask your School Admin for the Institution Code (for Little India Public School, use{" "}
                  <strong className="text-[#0a1120] font-mono">LIPS-37</strong>).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Your Role</label>
                  <select
                    value={joinForm.role}
                    onChange={(e) => setJoinForm({ ...joinForm, role: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:bg-white focus:border-[#1152d4]"
                  >
                    <option value="coach">Coach / Trainer</option>
                    <option value="school_admin">School Co-Admin / Coordinator</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Primary Sport</label>
                  <select
                    value={joinForm.sport}
                    onChange={(e) => setJoinForm({ ...joinForm, sport: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:bg-white focus:border-[#1152d4]"
                  >
                    <option value="football">⚽ Football</option>
                    <option value="swimming">🏊 Swimming</option>
                    <option value="khokho">🏃 Kho Kho</option>
                    <option value="all">All Sports</option>
                  </select>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#1152d4] hover:bg-[#0d43b3] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md shadow-[#1152d4]/20 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Joining Institution...</span>
                    </>
                  ) : (
                    <>
                      <span>Join Institution Workspace</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      <footer className="text-center text-xs text-slate-500 py-2">
        Once your institution is created, you can create login accounts for your coaches and staff
        inside <strong className="text-slate-700">Admin → Team &amp; Access</strong>.
      </footer>
    </div>
  );
}
