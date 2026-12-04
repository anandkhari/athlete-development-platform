"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight, LogIn } from "lucide-react";
import { useUser, UserButton } from "@clerk/nextjs";
import { cn } from "@/lib/utils";
import LipsBrandLogo from "./LipsBrandLogo";

export default function AthleteNavbar() {
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useUser();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isHome = pathname === "/" || pathname === "/academy";

  return (
    <header className="sticky top-0 z-50 bg-[#04101b]/95 backdrop-blur-md border-b border-slate-800/80 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Left: Official LIPS Sports Academy Logo */}
        <div className="flex items-center">
          <LipsBrandLogo isDark={true} href="/" />
        </div>

        {/* Center: Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-200">
          <Link
            href="/"
            className={cn(
              "transition-colors hover:text-white relative py-1",
              isHome
                ? "text-white font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#f1b719] after:rounded-full"
                : "text-slate-300"
            )}
          >
            Home
          </Link>

          <Link
            href="/#facilities"
            className="transition-colors hover:text-white relative py-1 text-slate-300"
          >
            Facilities
          </Link>

          <Link
            href="/athletes"
            className={cn(
              "transition-colors hover:text-white relative py-1",
              pathname.startsWith("/athletes")
                ? "text-white font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#f1b719] after:rounded-full"
                : "text-slate-300"
            )}
          >
            Athletes
          </Link>

          <Link
            href="/contact"
            className={cn(
              "transition-colors hover:text-white relative py-1",
              pathname.startsWith("/contact")
                ? "text-white font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#f1b719] after:rounded-full"
                : "text-slate-300"
            )}
          >
            Contact
          </Link>
        </nav>

        {/* Right CTA Actions: Register + Staff Login (or Dashboard if signed in) */}
        <div className="hidden sm:flex items-center gap-3">
          {isLoaded && isSignedIn ? (
            <div className="flex items-center gap-3">
              <Link
                href="/register"
                className="px-3.5 py-2 rounded-full bg-[#05b292]/15 hover:bg-[#05b292]/25 border border-[#05b292]/40 text-[#05bfa5] text-xs font-extrabold transition-colors"
              >
                Register
              </Link>
              <Link
                href="/admin"
                className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-200 hover:text-[#05b292] hover:bg-white/5 transition-colors"
              >
                Dashboard
              </Link>
              <UserButton afterSignOutUrl="/" />
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                href="/sign-in"
                className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                Staff Login
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full bg-[#05b292] hover:bg-[#00c49f] text-[#061523] text-xs sm:text-sm font-black tracking-tight shadow-md shadow-[#05b292]/20 hover:shadow-[#05b292]/40 transition-all cursor-pointer active:scale-95"
              >
                <span>Register</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu toggle */}
        <div className="flex md:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:text-white"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileOpen && (
        <div className="md:hidden bg-[#04101b] border-b border-slate-800 px-4 pt-3 pb-6 space-y-2.5">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-xl text-sm font-bold text-white hover:bg-slate-800"
          >
            Home
          </Link>
          <Link
            href="/#facilities"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-xl text-sm font-bold text-slate-200 hover:bg-slate-800"
          >
            Facilities
          </Link>
          <Link
            href="/athletes"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-xl text-sm font-bold text-[#05b292] hover:bg-slate-800"
          >
            Athletes
          </Link>
          <Link
            href="/contact"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2.5 rounded-xl text-sm font-bold text-slate-200 hover:bg-slate-800"
          >
            Contact
          </Link>
          <Link
            href="/register"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-3 rounded-xl text-sm font-black text-[#061523] bg-[#05b292] text-center"
          >
            Register Now →
          </Link>

          {/* Staff Login / Dashboard for Mobile */}
          <div className="pt-3 border-t border-slate-800">
            {isLoaded && isSignedIn ? (
              <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs font-bold text-[#05b292] hover:underline"
                >
                  Open Staff Dashboard →
                </Link>
                <UserButton afterSignOutUrl="/" />
              </div>
            ) : (
              <Link
                href="/sign-in"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-100 hover:bg-slate-800"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Staff &amp; Coach Login</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
