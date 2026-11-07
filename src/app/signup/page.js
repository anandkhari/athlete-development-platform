"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  User,
  Mail,
  Phone,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  School,
  Trophy,
  Shield,
  Sparkles,
  Info,
  Check
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function InstitutionSignupPage() {
  const router = useRouter();

  // Institution Details State (Directly mapped to public.institutions columns)
  const [institutionData, setInstitutionData] = useState({
    name: "",
    institution_type: "school", // 'school' | 'sports_academy'
    contact_email: "",
    contact_phone: "",
    address_line: "",
    city: "",
    district: "",
    state: "",
    postal_code: "",
    country: "India", // Defaulted to India per DB schema and requirements
  });

  // Administrator Account Credentials State (Kept strictly separate for future Supabase Auth integration)
  const [adminData, setAdminData] = useState({
    admin_name: "",
    admin_email: "",
    password: "",
    confirm_password: "",
  });

  const [useContactAsLogin, setUseContactAsLogin] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // UI Flow State (UI-only implementation, no database mutation)
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  // Sync admin email with contact email if checkbox is checked
  const handleContactEmailChange = (val) => {
    setInstitutionData((prev) => ({ ...prev, contact_email: val }));
    if (useContactAsLogin) {
      setAdminData((prev) => ({ ...prev, admin_email: val }));
    }
  };

  const handleToggleSyncEmail = (checked) => {
    setUseContactAsLogin(checked);
    if (checked && institutionData.contact_email) {
      setAdminData((prev) => ({ ...prev, admin_email: institutionData.contact_email }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage("");

    // Client-side validations
    if (!institutionData.name.trim()) {
      setErrorMessage("Please enter the official name of the institution.");
      return;
    }

    if (!adminData.admin_name.trim()) {
      setErrorMessage("Please enter the administrator's full name.");
      return;
    }

    if (!adminData.admin_email.trim()) {
      setErrorMessage("Please enter the administrator login email.");
      return;
    }

    if (!adminData.password) {
      setErrorMessage("Please create a secure password for your administrator account.");
      return;
    }

    if (adminData.password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }

    if (adminData.password !== adminData.confirm_password) {
      setErrorMessage("Passwords do not match. Please verify both password fields.");
      return;
    }

    setIsSubmitting(true);

    // Simulate onboarding workflow (UI-only; Supabase Auth & DB creation will occur in future phase)
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-white flex flex-col justify-between">
      {/* 1. TOP HEADER */}
      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <Building2 className="w-5 h-5 text-slate-950 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-white flex items-center gap-1.5">
                LIPS <span className="text-emerald-400 font-medium text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">TRACKER</span>
              </span>
              <p className="text-[10px] text-slate-400 font-medium tracking-wider uppercase">Institution Registration</p>
            </div>
          </Link>

          {/* Navigation link to Login */}
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="text-slate-400 hidden sm:inline">Already have an institution account?</span>
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 hover:text-white transition-colors flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* 2. MAIN REGISTRATION BODY */}
      <main className="flex-1 py-10 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
        {!isSuccess ? (
          <div className="space-y-8">
            {/* Header Title Banner */}
            <div className="text-center sm:text-left space-y-2 border-b border-slate-800/80 pb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold tracking-wide uppercase">
                <Sparkles className="w-3.5 h-3.5" />
                Institutional Self-Service Onboarding
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Register Your Institution
              </h1>
              <p className="text-sm text-slate-400 max-w-2xl">
                Set up your school or sports academy profile to track student-athlete attendance, 10-skill radar analytics, and longitudinal performance.
              </p>
            </div>

            {/* Error Notification */}
            {errorMessage && (
              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-medium flex items-center gap-3 animate-in fade-in">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* SECTION A: INSTITUTION PROFILE (Mapped to public.institutions) */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl relative overflow-hidden">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white tracking-tight">
                      1. Institution Profile
                    </h2>
                    <p className="text-xs text-slate-400">
                      Core organizational identity and campus location details.
                    </p>
                  </div>
                </div>

                {/* Name & Type */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      Institution Name <span className="text-emerald-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Greenwood High International School"
                      value={institutionData.name}
                      onChange={(e) =>
                        setInstitutionData({ ...institutionData, name: e.target.value })
                      }
                      className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-colors placeholder:text-slate-600"
                    />
                    <span className="text-[11px] text-slate-500">Official registered name of school or sports academy.</span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      Institution Type <span className="text-emerald-400">*</span>
                    </label>
                    <select
                      value={institutionData.institution_type}
                      onChange={(e) =>
                        setInstitutionData({ ...institutionData, institution_type: e.target.value })
                      }
                      className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-3.5 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                    >
                      <option value="school">School / Academic</option>
                      <option value="sports_academy">Sports Academy</option>
                    </select>
                    <span className="text-[11px] text-slate-500">Adapts your sports dashboard.</span>
                  </div>
                </div>

                {/* Contact Email & Contact Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      Official Contact Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        placeholder="sports.department@school.edu"
                        value={institutionData.contact_email}
                        onChange={(e) => handleContactEmailChange(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-colors placeholder:text-slate-600"
                      />
                    </div>
                    <span className="text-[11px] text-slate-500">Primary inquiry and institutional communication email.</span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      Official Contact Phone
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={institutionData.contact_phone}
                        onChange={(e) =>
                          setInstitutionData({ ...institutionData, contact_phone: e.target.value })
                        }
                        className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-colors placeholder:text-slate-600"
                      />
                    </div>
                    <span className="text-[11px] text-slate-500">Office or sports department helpline number.</span>
                  </div>
                </div>

                {/* Campus Address Line */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 block">
                    Campus / Ground Address
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      placeholder="e.g. Survey No. 45/2, Sarjapur Main Road, Varthur Hobli"
                      value={institutionData.address_line}
                      onChange={(e) =>
                        setInstitutionData({ ...institutionData, address_line: e.target.value })
                      }
                      className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-colors placeholder:text-slate-600"
                    />
                  </div>
                </div>

                {/* City, District, State */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">City</label>
                    <input
                      type="text"
                      placeholder="e.g. Bangalore"
                      value={institutionData.city}
                      onChange={(e) =>
                        setInstitutionData({ ...institutionData, city: e.target.value })
                      }
                      className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-colors placeholder:text-slate-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">District</label>
                    <input
                      type="text"
                      placeholder="e.g. Bangalore Urban"
                      value={institutionData.district}
                      onChange={(e) =>
                        setInstitutionData({ ...institutionData, district: e.target.value })
                      }
                      className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-colors placeholder:text-slate-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">State</label>
                    <input
                      type="text"
                      placeholder="e.g. Karnataka"
                      value={institutionData.state}
                      onChange={(e) =>
                        setInstitutionData({ ...institutionData, state: e.target.value })
                      }
                      className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-colors placeholder:text-slate-600"
                    />
                  </div>
                </div>

                {/* Postal Code & Country */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">Postal / PIN Code</label>
                    <input
                      type="text"
                      placeholder="e.g. 560087"
                      value={institutionData.postal_code}
                      onChange={(e) =>
                        setInstitutionData({ ...institutionData, postal_code: e.target.value })
                      }
                      className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-colors placeholder:text-slate-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-300 block">Country</label>
                      <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        Default
                      </span>
                    </div>
                    <input
                      type="text"
                      readOnly
                      value={institutionData.country}
                      className="w-full bg-slate-950/60 border border-slate-800 text-slate-400 rounded-xl px-4 py-3 text-sm cursor-not-allowed"
                    />
                  </div>
                </div>

                {/* Auto-Code Note */}
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-start gap-2.5 text-xs text-slate-400">
                  <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Institution Code:</strong> Your unique institutional identifier (e.g. <code>SCH-9412</code>) will be generated automatically upon registration. You do not need to create one.
                  </span>
                </div>
              </div>

              {/* SECTION B: ADMINISTRATOR CREDENTIALS (Separated for Supabase Auth) */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl relative overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-slate-800 flex-wrap gap-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white tracking-tight">
                        2. Administrator Account
                      </h2>
                      <p className="text-xs text-slate-400">
                        Primary account credentials to manage coaches, students, and session logs.
                      </p>
                    </div>
                  </div>

                  <span className="text-[11px] font-semibold text-cyan-400 bg-cyan-500/10 px-2.5 py-1 rounded-full border border-cyan-500/20">
                    Primary Portal Admin
                  </span>
                </div>

                {/* Administrator Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 block">
                    Administrator Full Name <span className="text-cyan-400">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Rajeshwari Kumar"
                      value={adminData.admin_name}
                      onChange={(e) =>
                        setAdminData({ ...adminData, admin_name: e.target.value })
                      }
                      className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-cyan-500 transition-colors placeholder:text-slate-600"
                    />
                  </div>
                  <span className="text-[11px] text-slate-500">Name of the Principal, Athletic Director, or Head of Sports.</span>
                </div>

                {/* Login Email */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300 block">
                      Admin Login Email <span className="text-cyan-400">*</span>
                    </label>

                    {institutionData.contact_email && (
                      <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-400 hover:text-white select-none">
                        <input
                          type="checkbox"
                          checked={useContactAsLogin}
                          onChange={(e) => handleToggleSyncEmail(e.target.checked)}
                          className="rounded border-slate-700 bg-slate-950 text-emerald-500 focus:ring-0"
                        />
                        <span>Same as institution contact email</span>
                      </label>
                    )}
                  </div>

                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      placeholder="admin.sports@institution.com"
                      value={adminData.admin_email}
                      onChange={(e) =>
                        setAdminData({ ...adminData, admin_email: e.target.value })
                      }
                      className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-cyan-500 transition-colors placeholder:text-slate-600"
                    />
                  </div>
                  <span className="text-[11px] text-slate-500">This will be your shared login credential on the LIPS platform.</span>
                </div>

                {/* Password & Confirm Password */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      Password <span className="text-cyan-400">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="••••••••••••"
                        value={adminData.password}
                        onChange={(e) =>
                          setAdminData({ ...adminData, password: e.target.value })
                        }
                        className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl pl-10 pr-10 py-3 text-sm focus:outline-none focus:border-cyan-500 transition-colors placeholder:text-slate-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <span className="text-[11px] text-slate-500">Minimum 8 characters with numbers or symbols.</span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 block">
                      Confirm Password <span className="text-cyan-400">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        placeholder="••••••••••••"
                        value={adminData.confirm_password}
                        onChange={(e) =>
                          setAdminData({ ...adminData, confirm_password: e.target.value })
                        }
                        className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl pl-10 pr-10 py-3 text-sm focus:outline-none focus:border-cyan-500 transition-colors placeholder:text-slate-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {adminData.confirm_password && (
                      <p className={cn(
                        "text-[11px] font-semibold flex items-center gap-1 mt-1",
                        adminData.password === adminData.confirm_password ? "text-emerald-400" : "text-rose-400"
                      )}>
                        {adminData.password === adminData.confirm_password ? (
                          <>
                            <Check className="w-3 h-3" /> Passwords match
                          </>
                        ) : (
                          "Passwords do not match"
                        )}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* SUBMIT BUTTON */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-base shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    "Registering Institution..."
                  ) : (
                    <>
                      Complete Institution Registration
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
                <p className="text-center text-xs text-slate-500 mt-3">
                  By registering, you agree to the LIPS Youth Sports Platform data safety and privacy guidelines.
                </p>
              </div>
            </form>
          </div>
        ) : (
          /* SUCCESS CONFIRMATION SCREEN (UI Prototype) */
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-12 text-center space-y-6 shadow-2xl animate-in zoom-in-95">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                Registration Successful
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Welcome to LIPS Sports Tracker
              </h2>
              <p className="text-sm text-slate-400 max-w-lg mx-auto">
                <strong>{institutionData.name}</strong> has been registered as an active {institutionData.institution_type === "school" ? "School" : "Sports Academy"}.
              </p>
            </div>

            {/* Registration Summary Card */}
            <div className="max-w-md mx-auto p-5 rounded-2xl bg-slate-950 border border-slate-800 text-left space-y-2.5 text-xs text-slate-300">
              <div className="flex justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-500">Institution:</span>
                <span className="font-bold text-white">{institutionData.name}</span>
              </div>
              <div className="flex justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-500">Type:</span>
                <span className="font-semibold text-emerald-400 capitalize">{institutionData.institution_type.replace("_", " ")}</span>
              </div>
              <div className="flex justify-between pb-2 border-b border-slate-800">
                <span className="text-slate-500">Location:</span>
                <span>{institutionData.city || "Bangalore"}, {institutionData.country}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Administrator:</span>
                <span className="font-semibold text-cyan-400">{adminData.admin_name} ({adminData.admin_email})</span>
              </div>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/login"
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
              >
                Proceed to Portal Login
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setIsSuccess(false);
                  setInstitutionData({
                    name: "",
                    institution_type: "school",
                    contact_email: "",
                    contact_phone: "",
                    address_line: "",
                    city: "",
                    district: "",
                    state: "",
                    postal_code: "",
                    country: "India",
                  });
                  setAdminData({
                    admin_name: "",
                    admin_email: "",
                    password: "",
                    confirm_password: "",
                  });
                }}
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold transition-colors"
              >
                Register Another Institution
              </button>
            </div>
          </div>
        )}
      </main>

      {/* 3. FOOTER */}
      <footer className="p-6 text-center text-slate-600 text-xs border-t border-slate-900 mt-12">
        &copy; 2026 LIPS Sports Analytics Platform. Multi-institution youth sports management.
      </footer>
    </div>
  );
}
