"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";

const InstitutionContext = createContext({
  isLoading: true,
  isAuthenticated: false,
  needsOnboarding: false,
  userId: null,
  email: null,
  fullName: "",
  role: "school_admin",
  isSuperAdmin: false,
  schoolId: null,
  institution: null,
  allInstitutions: [],
  switchInstitution: async () => {},
  refreshContext: async () => {},
});

export function InstitutionProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState({
    isLoading: true,
    isAuthenticated: false,
    needsOnboarding: false,
    userId: null,
    email: null,
    fullName: "",
    role: "school_admin",
    isSuperAdmin: false,
    schoolId: null,
    institution: null,
    allInstitutions: [],
  });

  const loadContext = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load auth context");
      const data = await res.json();

      if (typeof window !== "undefined") {
        if (data.schoolId) {
          localStorage.setItem("lips_active_school_id", data.schoolId);
        } else {
          localStorage.removeItem("lips_active_school_id");
        }
      }

      setState({
        isLoading: false,
        isAuthenticated: Boolean(data.isAuthenticated),
        needsOnboarding: Boolean(data.needsOnboarding),
        userId: data.userId || null,
        email: data.email || null,
        fullName: data.fullName || "User",
        role: data.role || "school_admin",
        isSuperAdmin: Boolean(data.isSuperAdmin),
        schoolId: data.schoolId || null,
        institution: data.institution || null,
        allInstitutions: data.allInstitutions || [],
      });

      // If signed in and unassigned to any school, immediately redirect to /onboarding
      if (data.isAuthenticated && data.needsOnboarding && pathname !== "/onboarding") {
        router.replace("/onboarding");
      } else if (
        data.isAuthenticated &&
        data.role === "coach" &&
        pathname?.startsWith("/admin")
      ) {
        router.replace("/coach");
      }
    } catch (_) {
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, [pathname, router]);

  useEffect(() => {
    loadContext();
  }, [loadContext]);

  const switchInstitution = useCallback(
    async (newSchoolId) => {
      if (!newSchoolId) return;
      try {
        if (typeof window !== "undefined") {
          localStorage.setItem("lips_active_school_id", newSchoolId);
        }
        const res = await fetch("/api/auth/me", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "switch_institution", school_id: newSchoolId }),
        });
        if (res.ok) {
          await loadContext();
          router.refresh();
          if (typeof window !== "undefined") {
            window.location.reload();
          }
        }
      } catch (err) {
        console.error("Failed to switch institution:", err);
      }
    },
    [loadContext, router]
  );

  // Prevent rendering any Admin dashboard children while checking tenant context or redirecting to /onboarding
  if (state.isLoading || (state.isAuthenticated && state.needsOnboarding && pathname !== "/onboarding")) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#f4f7fc] text-slate-600 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#1b74e4]" />
        <p className="text-xs font-bold tracking-wide uppercase text-slate-500">
          {state.needsOnboarding
            ? "Redirecting to Institution Setup..."
            : "Loading Institution Workspace..."}
        </p>
      </div>
    );
  }

  return (
    <InstitutionContext.Provider
      value={{
        ...state,
        switchInstitution,
        refreshContext: loadContext,
      }}
    >
      {children}
    </InstitutionContext.Provider>
  );
}

export function useInstitution() {
  return useContext(InstitutionContext);
}
