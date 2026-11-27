"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ChevronDown, ArrowRight, LogIn, UserPlus } from "lucide-react";
import { useUser, UserButton } from "@clerk/nextjs";
import { cn } from "@/lib/utils";
import LipsBrandLogo from "./LipsBrandLogo";

export default function AthleteNavbar() {
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useUser();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sportsDropdownOpen, setSportsDropdownOpen] = useState(false);

  const sportsList = [
    { name: "Football", key: "football", icon: "⚽" },
    { name: "Swimming", key: "swimming", icon: "🏊" },
    { name: "Kho Kho", key: "khokho", icon: "🏃" },
    { name: "Badminton", key: "badminton", icon: "🏸" },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#04101b]/95 backdrop-blur-md border-b border-slate-800/80 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        
        {/* Left: New LIPS Geometric Logo */}
        <div className="flex items-center">
          <LipsBrandLogo isDark={true} />
        </div>

        {/* Center: Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-200">
          <Link
            href="/academy"
            className={cn(
              "transition-colors hover:text-white relative py-1",
              pathname === "/academy"
                ? "text-white font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#f1b719] after:rounded-full"
                : "text-slate-300"
            )}
          >
            Academy Home
          </Link>

          <Link
            href="/academy#facilities"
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
            Discover Athletes
          </Link>

          {/* Sports Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setSportsDropdownOpen(true)}
            onMouseLeave={() => setSportsDropdownOpen(false)}
          >
            <button
              type="button"
              onClick={() => setSportsDropdownOpen(!sportsDropdownOpen)}
              className="flex items-center gap-1.5 py-1 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <span>Sports</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {sportsDropdownOpen && (
              <div className="absolute top-full left-0 mt-1 w-48 bg-[#071d2b] border border-slate-700 rounded-2xl shadow-2xl p-2 z-50">
                {sportsList.map((sp) => (
                  <Link
                    key={sp.key}
                    href={`/athletes?sport=${sp.key}`}
                    onClick={() => setSportsDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-[#0c2a3e] hover:text-[#05b292] transition-colors"
                  >
                    <span>{sp.icon}</span>
                    <span>{sp.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

        </nav>

        {/* Right CTA Actions: Sign In & Sign Up */}
        <div className="hidden sm:flex items-center gap-3">
          {isLoaded && isSignedIn ? (
            <div className="flex items-center gap-3">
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
                className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full bg-[#05b292] hover:bg-[#00c49f] text-[#061523] text-xs sm:text-sm font-black tracking-tight shadow-md shadow-[#05b292]/20 hover:shadow-[#05b292]/40 transition-all cursor-pointer active:scale-95"
              >
                <span>Sign Up</span>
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
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileOpen && (
        <div className="md:hidden bg-[#04101b] border-b border-slate-800 px-4 pt-3 pb-6 space-y-3">
          <Link
            href="/academy"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm font-bold text-white hover:bg-slate-800"
          >
            Academy Home
          </Link>
          <Link
            href="/academy#facilities"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm font-bold text-slate-200 hover:bg-slate-800"
          >
            Facilities
          </Link>
          <Link
            href="/athletes"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 rounded-xl text-sm font-bold text-[#05b292] hover:bg-slate-800"
          >
            Discover Athletes
          </Link>
          <div className="pt-2 border-t border-slate-800 space-y-1">
            <span className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Sports
            </span>
            {sportsList.map((sp) => (
              <Link
                key={sp.key}
                href={`/athletes?sport=${sp.key}`}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                <span>{sp.icon}</span>
                <span>{sp.name}</span>
              </Link>
            ))}
          </div>

          {/* Auth buttons for Mobile */}
          <div className="pt-3 border-t border-slate-800">
            {isLoaded && isSignedIn ? (
              <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="text-xs font-bold text-[#05b292] hover:underline"
                >
                  Open Dashboard →
                </Link>
                <UserButton afterSignOutUrl="/" />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/sign-in"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-100 hover:bg-slate-800"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </Link>
                <Link
                  href="/sign-up"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#05b292] text-slate-950 text-xs font-black shadow-md"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Sign Up</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
