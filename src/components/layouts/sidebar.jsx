"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  UserCheck,
  Receipt,
  CalendarCheck,
  Waves,
  Wallet,
  Trophy,
  BarChart3,
  Settings,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { useInstitution } from "@/context/InstitutionContext";

function getSchoolInitials(name = "") {
  const words = (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "SC";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function SoccerBallIcon({ className = "w-5 h-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <polygon
        points="12 8 8.5 10.5 9.8 14.5 14.2 14.5 15.5 10.5 12 8"
        fill="currentColor"
        fillOpacity="0.25"
      />
      <path d="M12 2v6" />
      <path d="M2.5 8.5l6 2" />
      <path d="M5 19.5l4.8-5" />
      <path d="M19 19.5l-4.8-5" />
      <path d="M21.5 8.5l-6 2" />
    </svg>
  );
}

function WhistleIcon({ className = "w-5 h-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M11 5a6 6 0 1 0 6 6v-1h4a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-4.3A5.98 5.98 0 0 0 11 5z" />
      <circle cx="11" cy="11" r="2" />
      <path d="M17 9h4" />
    </svg>
  );
}

const navItems = [
  {
    name: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    name: "Students",
    href: "/admin/players",
    icon: Users,
  },
  {
    name: "Registrations",
    href: "/admin/registrations",
    icon: UserPlus,
  },
  {
    name: "Fees",
    href: "/admin/fees",
    icon: Receipt,
  },
  {
    name: "Expenses",
    href: "/admin/expenses",
    icon: Wallet,
  },
  {
    name: "Programs",
    href: "/admin/sessions",
    icon: Trophy,
  },
  {
    name: "Attendance",
    href: "/admin/attendance",
    icon: CalendarCheck,
  },
  {
    name: "Swimming Tests",
    href: "/admin/swimming-tests",
    icon: Waves,
  },
  {
    name: "Coaches",
    href: "/admin/coaches",
    icon: WhistleIcon,
  },
  {
    name: "Access",
    href: "/admin/users",
    icon: UserCheck,
  },
  {
    name: "Analytics",
    href: "/admin/analytics",
    icon: BarChart3,
    matchPaths: ["/admin/analytics", "/admin/trends"],
  },
];

const settingsItem = {
  name: "Settings",
  href: "/admin/institutions",
  icon: Settings,
};

export default function Sidebar() {
  const pathname = usePathname();
  const { institution } = useInstitution();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openSubmenus, setOpenSubmenus] = useState({});

  const activeSchoolName = institution?.name || "Little India Public School";
  const activeSchoolCode = institution?.institution_code || "LIPS";
  const activeSchoolCity = institution?.city || "Mongam";
  const activeLogoUrl = institution?.logo_url || "/lips-sports-academy-logo.png";

  const isItemActive = (item) => {
    if (item.matchPaths) {
      return item.matchPaths.some(
        (path) => pathname === path || pathname?.startsWith(`${path}/`)
      );
    }
    return (
      pathname === item.href ||
      (item.href !== "/admin" && pathname?.startsWith(item.href))
    );
  };

  const toggleSubmenu = (name, active) => {
    setOpenSubmenus((prev) => ({
      ...prev,
      [name]: !(prev[name] ?? active),
    }));
  };

  const isSubItemActive = (sub) => {
    return (
      pathname === sub.href ||
      (sub.href === "/admin/trends" && pathname === "/admin/analytics")
    );
  };

  return (
    <>
      {/* MOBILE TOP BAR */}
      <div className="fixed left-0 right-0 top-0 z-50 flex items-center justify-between border-b border-white/10 bg-[#0d141e] px-4 py-3 md:hidden">
        <Link href="/admin" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1 overflow-hidden shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/lips-sports-academy-logo.png"
              alt="LIPS Sports Academy"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <p className="text-xs font-bold text-white tracking-tight truncate max-w-[180px]">
              {activeSchoolName}
            </p>
            <p className="text-[10px] text-slate-400">
              {activeSchoolCity} • {activeSchoolCode}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <UserButton afterSignOutUrl="/" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-xl p-2 text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* MOBILE DRAWER */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="flex h-full w-72 flex-col overflow-y-auto bg-[#0d141e] px-4 pb-6 pt-20 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <div className="flex items-center gap-2.5">
                {activeLogoUrl ? (
                  <img
                    src={activeLogoUrl}
                    alt={activeSchoolName}
                    className="h-8 w-8 rounded-lg object-contain bg-white p-0.5 shrink-0"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#258cf4]/20 text-[11px] font-black text-[#258cf4] shrink-0">
                    {getSchoolInitials(activeSchoolName)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    {activeSchoolName}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    {activeSchoolCity} • {activeSchoolCode}
                  </p>
                </div>
              </div>
            </div>

            <nav className="flex flex-1 flex-col gap-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isItemActive(item);
                const hasSubItems = Boolean(item.subItems?.length);

                return (
                  <div key={item.name}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors",
                        active
                          ? "bg-[#258cf4] text-white shadow-sm shadow-[#258cf4]/30"
                          : "text-slate-300 hover:bg-white/5 hover:text-white"
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.name}</span>
                    </Link>

                    {hasSubItems && (
                      <div className="ml-5 mt-1 space-y-1 border-l border-white/10 pl-3">
                        {item.subItems.map((sub) => {
                          const SubIcon = sub.icon;
                          const subActive = isSubItemActive(sub);
                          return (
                            <Link
                              key={sub.name}
                              href={sub.href}
                              onClick={() => setMobileMenuOpen(false)}
                              className={cn(
                                "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] transition-colors",
                                subActive
                                  ? "bg-white/10 font-bold text-[#258cf4]"
                                  : "text-slate-400 hover:text-white"
                              )}
                            >
                              <SubIcon className="w-3.5 h-3.5" />
                              <span>{sub.name}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="pt-3 mt-3 border-t border-white/10 space-y-1.5">
                <Link
                  href={settingsItem.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors",
                    isItemActive(settingsItem)
                      ? "bg-[#258cf4] text-white"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  )}
                >
                  <Settings className="w-4 h-4 shrink-0" />
                  <span>School Settings</span>
                </Link>
                <Link
                  href="/"
                  target="_blank"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-emerald-400 hover:bg-white/5 transition-colors"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>View Public Website</span>
                </Link>
              </div>
            </nav>
          </aside>
        </div>
      )}

      {/* DESKTOP MATCHLY-INSPIRED SPORTS SIDEBAR */}
      <aside className="relative z-30 hidden h-screen w-[88px] shrink-0 flex-col items-center border-r border-white/5 bg-[#0b1118] py-5 text-white md:flex selection:bg-[#258cf4] select-none">
        {/* BRAND ICON: Official LIPS Sports Academy Emblem */}
        <Link
          href="/admin"
          title="Little India Public School — LIPS Sports Academy"
          className="mb-6 flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1.5 transition-all hover:scale-105 active:scale-95 shadow-sm overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/lips-sports-academy-logo.png"
            alt="LIPS Sports Academy"
            className="w-full h-full object-contain"
          />
        </Link>

        {/* PRIMARY ICON NAVIGATION */}
        <nav className="flex w-full flex-1 flex-col items-center gap-2 overflow-y-auto overflow-x-hidden px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item);
            const hasSubItems = Boolean(item.subItems?.length);
            const expanded = openSubmenus[item.name] ?? active;

            return (
              <div
                key={item.name}
                className="relative flex w-full flex-col items-center"
              >
                <Link
                  href={item.href}
                  title={item.name}
                  onClick={() => {
                    if (hasSubItems) {
                      setOpenSubmenus((prev) => ({
                        ...prev,
                        [item.name]: true,
                      }));
                    }
                  }}
                  className={cn(
                    "group relative flex min-h-[58px] w-full flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 transition-all duration-200 cursor-pointer",
                    active
                      ? "text-[#258cf4] bg-[#258cf4]/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]"
                      : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                  )}
                >
                  {/* Subtle active left pill indicator */}
                  {active && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#258cf4]" />
                  )}

                  <Icon
                    className={cn(
                      "w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110",
                      active ? "text-[#258cf4]" : "text-slate-400 group-hover:text-white"
                    )}
                  />

                  <span
                    className={cn(
                      "max-w-full truncate text-center text-[10px] font-semibold tracking-tight leading-none",
                      active ? "text-[#258cf4]" : "text-slate-400 group-hover:text-white"
                    )}
                  >
                    {item.name}
                  </span>
                </Link>

                {/* Submenu toggle button for analytics if active */}
                {hasSubItems && active && (
                  <button
                    type="button"
                    onClick={() => toggleSubmenu(item.name, active)}
                    className="absolute right-1 top-1 rounded p-0.5 text-slate-500 hover:text-white"
                    title="Toggle submenu"
                    aria-label="Toggle submenu"
                  >
                    {expanded ? (
                      <ChevronDown size={10} />
                    ) : (
                      <ChevronRight size={10} />
                    )}
                  </button>
                )}

                {/* Submenu links */}
                {hasSubItems && expanded && (
                  <div className="mt-1 flex w-full flex-col items-center gap-1 border-t border-white/5 py-1">
                    {item.subItems.map((sub) => {
                      const subActive = isSubItemActive(sub);
                      const SubIcon = sub.icon;
                      return (
                        <Link
                          key={sub.name}
                          href={sub.href}
                          title={sub.name}
                          className={cn(
                            "flex w-full flex-col items-center gap-0.5 rounded-lg py-1.5 transition-colors",
                            subActive
                              ? "text-[#258cf4] font-bold"
                              : "text-slate-500 hover:text-slate-200"
                          )}
                        >
                          <SubIcon className="w-3.5 h-3.5" />
                          <span className="max-w-full truncate px-0.5 text-center text-[8px] leading-tight">
                            {sub.name}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* BOTTOM SECTION: PUBLIC WEBSITE, SETTINGS & AVATAR */}
        <div className="mt-auto flex w-full flex-col items-center gap-2 border-t border-white/10 px-2 pt-3">
          <Link
            href="/"
            target="_blank"
            title="Open Little India Sports Website"
            className="group relative flex min-h-[46px] w-full flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-emerald-400/90 hover:bg-white/5 hover:text-emerald-300 transition-colors cursor-pointer"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            <span className="text-[9px] font-bold tracking-tight text-center leading-none">
              Website
            </span>
          </Link>

          <Link
            href={settingsItem.href}
            title="School Settings"
            className={cn(
              "group relative flex min-h-[46px] w-full flex-col items-center justify-center gap-1 rounded-2xl py-1.5 transition-colors cursor-pointer",
              isItemActive(settingsItem)
                ? "text-[#258cf4] bg-[#258cf4]/10"
                : "text-slate-400 hover:bg-white/5 hover:text-white"
            )}
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span className="text-[9px] font-bold tracking-tight text-center leading-none">
              Settings
            </span>
          </Link>

          {/* User Button Sign-out trigger */}
          <div className="flex items-center justify-center pt-1 pb-1">
            <UserButton
              afterSignOutUrl="/"
              appearance={{
                elements: {
                  avatarBox: "h-8 w-8 ring-1 ring-white/20 hover:ring-[#258cf4]/70 transition-all",
                  userButtonTrigger: "rounded-full focus:outline-none",
                  userButtonPopoverCard: "bg-[#0d141e] border border-white/10 text-white shadow-2xl",
                },
              }}
            />
          </div>
        </div>
      </aside>
    </>
  );
}
