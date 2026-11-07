"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  UserCheck,
  Shield,
  BarChart3,
  ArrowRight,
  Lock,
  Mail,
  ArrowLeft,
  CheckCircle2
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState("coach");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      if (selectedRole === "coach") {
        router.push("/coach");
      } else if (selectedRole === "admin") {
        router.push("/admin");
      } else {
        router.push("/player/1");
      }
    }, 600);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col justify-between selection:bg-emerald-500 selection:text-white">
      {/* Top Header */}
      <header className="p-6 max-w-7xl mx-auto w-full flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Activity className="w-5 h-5 text-slate-950 stroke-[2.5]" />
          </div>
          <span className="text-lg font-black tracking-tight text-white">
            LIPS <span className="text-emerald-400 font-medium text-xs">TRACKER</span>
          </span>
        </Link>

        <Link
          href="/"
          className="text-xs font-semibold text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
      </header>

      {/* Main Login Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-6 relative overflow-hidden">
          
          {/* Subtle Glow */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-2">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">Portal Single Sign-On</h1>
            <p className="text-slate-400 text-xs">Select your role portal to access performance analytics</p>
          </div>

          {/* Role Selector Tabs */}
          <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-950 rounded-2xl border border-slate-800 text-xs font-bold">
            <button
              type="button"
              onClick={() => setSelectedRole("coach")}
              className={`py-2.5 rounded-xl transition-all flex flex-col items-center gap-1 ${
                selectedRole === "coach"
                  ? "bg-emerald-500 text-slate-950 shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <UserCheck className="w-4 h-4" />
              Coach
            </button>
            <button
              type="button"
              onClick={() => setSelectedRole("player")}
              className={`py-2.5 rounded-xl transition-all flex flex-col items-center gap-1 ${
                selectedRole === "player"
                  ? "bg-cyan-500 text-slate-950 shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Player/Parent
            </button>
            <button
              type="button"
              onClick={() => setSelectedRole("admin")}
              className={`py-2.5 rounded-xl transition-all flex flex-col items-center gap-1 ${
                selectedRole === "admin"
                  ? "bg-slate-700 text-white shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Shield className="w-4 h-4" />
              Admin
            </button>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400 block">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    selectedRole === "coach"
                      ? "coach@academy.org"
                      : selectedRole === "admin"
                      ? "admin@academy.org"
                      : "parent@family.com"
                  }
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400 block">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-slate-950 border border-slate-800 text-slate-100 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full font-bold py-3.5 rounded-xl text-sm transition-all flex items-center justify-center gap-2 ${
                selectedRole === "coach"
                  ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20"
                  : selectedRole === "player"
                  ? "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/20"
                  : "bg-slate-800 hover:bg-slate-700 text-white"
              }`}
            >
              {isSubmitting ? (
                "Signing In..."
              ) : (
                <>
                  Enter {selectedRole === "coach" ? "Coach" : selectedRole === "admin" ? "Admin" : "Player"} Portal
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Link to Institution Registration */}
          <div className="pt-2 text-center border-t border-slate-800/60">
            <p className="text-xs text-slate-400">
              New School or Sports Academy?{" "}
              <Link href="/signup" className="text-emerald-400 font-bold hover:underline">
                Register Institution
              </Link>
            </p>
          </div>

          {/* Quick Demo Access Bypass */}
          <div className="pt-4 border-t border-slate-800/80 text-center space-y-2">
            <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider block">
              Quick One-Click Demo Access
            </span>
            <div className="flex justify-center gap-3 text-xs font-bold">
              <Link href="/coach" className="text-emerald-400 hover:underline flex items-center gap-1">
                Coach <ArrowRight className="w-3 h-3" />
              </Link>
              <span className="text-slate-700">•</span>
              <Link href="/player/1" className="text-cyan-400 hover:underline flex items-center gap-1">
                Student <ArrowRight className="w-3 h-3" />
              </Link>
              <span className="text-slate-700">•</span>
              <Link href="/admin" className="text-slate-400 hover:underline flex items-center gap-1">
                Admin <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="p-6 text-center text-slate-600 text-xs border-t border-slate-900">
        &copy; 2026 LIPS Sports Analytics Platform. All portals protected by encryption.
      </footer>
    </div>
  );
}
