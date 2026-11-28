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
  ArrowRight,
  Loader2,
  AlertCircle,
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
    fetch('/api/auth/password-login').catch(() => {});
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
      <div className="min-h-screen bg-[#f4f7fc] flex flex-col items-center justify-center p-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 max-w-md w-full text-center space-y-4 shadow-xl">
          <h2 className="text-xl font-black text-slate-900">
            You are already signed in
          </h2>
          <p className="text-xs text-slate-500">
            Continue directly to your workspace dashboard.
          </p>
          <Link
            href="/admin"
            className="w-full py-3 px-5 rounded-xl bg-[#1152d4] hover:bg-[#0d43b3] text-white text-xs font-bold inline-flex items-center justify-center gap-2"
          >
            <span>Open Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7fc] flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <header className="max-w-6xl mx-auto w-full flex items-center justify-between py-2">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <svg
            width="28"
            height="24"
            viewBox="0 0 36 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M2 27.5H7.5L18.5 3H12.5L4.5 21H2V27.5Z" fill="#1152d4" />
            <path d="M14.5 27.5H20.5L31.5 3H25.5L14.5 27.5Z" fill="#1d63eb" />
          </svg>
          <div className="leading-none">
            <div className="text-lg font-black italic tracking-tight text-slate-950">
              LIPS
            </div>
            <div className="text-[10px] font-bold text-slate-600 -mt-0.5">
              Sports Tracker
            </div>
          </div>
        </Link>

        <Link
          href="/sign-up"
          className="text-xs font-bold text-[#1152d4] hover:underline"
        >
          Need an account? Sign Up →
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center py-6">
        {!useStandardClerkWidget ? (
          <div className="bg-white w-full max-w-md rounded-3xl border border-slate-200/90 shadow-xl p-7 sm:p-8 space-y-6">
            <div className="space-y-1.5 text-center">
              <h1 className="text-2xl font-black text-slate-950 tracking-tight">
                Sign in to LIPS Sports Tracker
              </h1>
              <p className="text-xs text-slate-500">
                Enter your email and password for instant access (no OTP required on new devices)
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
                    placeholder="name@school.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-[#1152d4]"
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
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-[#1152d4]"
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
                className="w-full py-3 px-4 rounded-xl bg-[#1152d4] hover:bg-[#0d43b3] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In Directly</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 text-center space-y-2">
              <button
                type="button"
                onClick={() => setUseStandardClerkWidget(true)}
                className="text-xs font-semibold text-slate-500 hover:text-[#1152d4] transition-colors cursor-pointer"
              >
                Prefer Google Sign-In or Forgot Password? Click here â†’
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 flex flex-col items-center">
            <SignIn fallbackRedirectUrl="/admin" signUpFallbackRedirectUrl="/admin" />
            <button
              type="button"
              onClick={() => setUseStandardClerkWidget(false)}
              className="text-xs font-bold text-[#1152d4] hover:underline cursor-pointer"
            >
              â† Back to Instant Password Login (No OTP)
            </button>
          </div>
        )}
      </main>

      <footer className="text-center text-xs text-slate-400 py-2">
        Â© 2026 LIPS Sports Tracker
      </footer>
    </div>
  );
}

