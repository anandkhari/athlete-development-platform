"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { SignIn, useUser } from "@clerk/nextjs";
import { useSignIn } from "@clerk/nextjs/legacy";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  Loader2,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";

export default function SignInPage() {
  const { isLoaded, signIn, setActive } = useSignIn();
  const { isSignedIn } = useUser();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [useStandardClerkWidget, setUseStandardClerkWidget] = useState(false);

  useEffect(() => {
    fetch("/api/auth/password-login").catch(() => {});
  }, []);

  const handleDirectPasswordLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!isLoaded || !signIn) {
      setError("Authentication service is still initializing. Please wait a second and try again.");
      return;
    }

    setLoading(true);

    try {
      // 1. Verify password on server & obtain a pre-trusted sign-in ticket (bypasses new-device OTP)
      const res = await fetch("/api/auth/password-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.ticket) {
        throw new Error(json.error || "Invalid email address or password.");
      }

      // 2. Consume the server-trusted ticket in Clerk without any OTP prompt
      const attempt = await signIn.create({
        strategy: "ticket",
        ticket: json.ticket,
      });

      if (attempt.status === "complete") {
        await setActive({ session: attempt.createdSessionId });
        window.location.assign(json.redirectUrl || "/admin");
      } else {
        throw new Error("Could not complete sign-in session. Please try again.");
      }
    } catch (err) {
      const msg =
        err?.errors?.[0]?.longMessage ||
        err?.errors?.[0]?.message ||
        err?.message ||
        "Invalid email or password.";
      setError(msg);
      setLoading(false);
    }
  };

  if (isSignedIn) {
    return (
      <div className="min-h-screen bg-[#f4f7f5] flex flex-col items-center justify-center p-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 max-w-md w-full text-center space-y-4 shadow-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/lips-sports-academy-logo.png"
            alt="LIPS Sports Academy"
            className="w-12 h-12 object-contain mx-auto"
          />
          <h2 className="text-xl font-black text-[#061523]">
            You are already signed in
          </h2>
          <p className="text-xs text-slate-500">
            Continue directly to the Little India Public School Sports Dashboard.
          </p>
          <Link
            href="/admin"
            className="w-full py-3.5 px-5 rounded-2xl bg-[#05b292] hover:bg-[#049c80] text-[#061523] text-sm font-black inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-[#061523] flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <header className="max-w-5xl mx-auto w-full flex items-center justify-between py-2">
        <Link href="/" className="inline-flex items-center gap-2.5 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/lips-sports-academy-logo.png"
            alt="LIPS Sports Academy"
            className="w-9 h-9 object-contain shrink-0"
          />
          <div className="leading-tight truncate">
            <div className="text-sm sm:text-base font-black tracking-tight text-[#061523]">
              LIPS Sports Academy
            </div>
            <div className="text-[11px] font-medium text-slate-500 truncate">
              Little India Public School · Malappuram
            </div>
          </div>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Academy</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center py-8">
        {!useStandardClerkWidget ? (
          <div className="bg-white w-full max-w-md rounded-3xl border border-slate-200/90 shadow-[0_14px_40px_-14px_rgba(6,21,35,0.12)] p-6 sm:p-8 space-y-6">
            <div className="space-y-2 text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-extrabold text-emerald-800">
                <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
                <span>Staff &amp; Coach Portal</span>
              </div>
              <h1 className="text-2xl font-black text-[#061523] tracking-tight">
                Little India Public School
              </h1>
              <p className="text-xs text-slate-500 leading-relaxed">
                Sign in with your school admin or coach credentials to manage
                students, attendance, ratings &amp; fees.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleDirectPasswordLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="staff@littleindiapublicschool.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50/70 border border-slate-200 text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-3 rounded-2xl bg-slate-50/70 border border-slate-200 text-base sm:text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#05b292]/25 focus:border-[#05b292]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#061523] hover:bg-[#0d2840] text-white text-sm font-black flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#05bfa5]" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In to Portal</span>
                    <ArrowRight className="w-4 h-4 text-[#05bfa5]" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 text-center space-y-2">
              <button
                type="button"
                onClick={() => setUseStandardClerkWidget(true)}
                className="text-xs font-semibold text-slate-500 hover:text-[#059669] transition-colors cursor-pointer"
              >
                Use Google Sign-In or Reset Password →
              </button>
              <p className="text-[11px] text-slate-400">
                Looking to enroll in sports?{" "}
                <Link href="/register" className="font-bold text-[#059669] hover:underline">
                  Register here
                </Link>
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4 flex flex-col items-center">
            <SignIn fallbackRedirectUrl="/admin" signUpFallbackRedirectUrl="/admin" />
            <button
              type="button"
              onClick={() => setUseStandardClerkWidget(false)}
              className="text-xs font-bold text-[#059669] hover:underline cursor-pointer"
            >
              ← Back to Instant Password Login
            </button>
          </div>
        )}
      </main>

      <footer className="text-center text-xs text-slate-400 py-2">
        © 2026 Little India Public School · LIPS Sports Academy
      </footer>
    </div>
  );
}
