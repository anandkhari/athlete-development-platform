
import React from "react";
import Link from "next/link";
import { Users, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function CoachesSection({ data }) {
  const coaches = data?.coaches || [];

  // Fallback demo coaches if database has 0 coaches assigned yet
  const displayCoaches =
    coaches.length > 0
      ? coaches
      : [
          {
            id: "coach-anas",
            name: "Mohammed Anas",
            email: "anas@lips.edu.in",
            sport: "Football",
            sessionsConducted: 0,
          },
          {
            id: "coach-farhan",
            name: "Coach Farhan",
            email: "farhan@lips.edu.in",
            sport: "Kho Kho",
            sessionsConducted: 0,
          },
        ];

  const getInitials = (name) => {
    if (!name) return "CO";

    const parts = name.trim().split(" ");

    if (parts.length >= 2) {
      return (
        parts[0][0] + parts[parts.length - 1][0]
      ).toUpperCase();
    }

    return name.slice(0, 2).toUpperCase();
  };

  const getSportBadgeStyle = (sport) => {
    const s = (sport || "").toLowerCase();

    if (s.includes("foot")) {
      return "bg-blue-50 text-[#258cf4] border-blue-100";
    }

    if (s.includes("kho")) {
      return "bg-purple-50 text-purple-600 border-purple-100";
    }

    if (s.includes("swim")) {
      return "bg-cyan-50 text-cyan-600 border-cyan-100";
    }

    return "bg-slate-100 text-slate-700 border-slate-200";
  };

  const getAvatarBg = (sport) => {
    const s = (sport || "").toLowerCase();

    if (s.includes("foot")) {
      return "bg-blue-50 text-blue-900 border-blue-100";
    }

    if (s.includes("kho")) {
      return "bg-purple-50 text-purple-900 border-purple-100";
    }

    if (s.includes("swim")) {
      return "bg-cyan-50 text-cyan-900 border-cyan-100";
    }

    return "bg-slate-100 text-slate-800 border-slate-200";
  };

  return (
    <div className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
      <div>
        {/* Section Header */}
        <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#258cf4]">
              <Users className="h-5 w-5 stroke-[2.2]" />
            </div>

            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Coaches
            </h2>
          </div>

          <Link
            href="/admin/coaches"
            className="flex items-center gap-1 text-sm font-semibold text-[#1b74e4] transition-colors hover:text-[#155fc0] hover:underline"
          >
            <span>View All Coaches</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Coaches List */}
        <div className="space-y-4">
          {displayCoaches.map((coach) => {
            const initials = getInitials(coach.name);
            const sportLabel = coach.sport || "Football";
            const sessionsCount = coach.sessionsConducted ?? 0;

            return (
              <div
                key={coach.id}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-transparent p-3 transition-all hover:border-slate-100 hover:bg-slate-50/80"
              >
                {/* Avatar & Coach Information */}
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tracking-wide shadow-2xs transition-transform group-hover:scale-105 overflow-hidden",
                      getAvatarBg(sportLabel)
                    )}
                  >
                    {coach.photo_url ? (
                      <img src={coach.photo_url} alt={coach.name} className="h-full w-full object-cover" />
                    ) : (
                      initials
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-[15px] font-semibold leading-snug text-slate-900">
                      {coach.name}
                    </h3>

                    <p className="truncate text-xs font-normal text-slate-500">
                      {coach.email || "coach@lips.edu.in"}
                    </p>
                  </div>
                </div>

                {/* Sport Badge & Sessions */}
                <div className="flex shrink-0 items-center gap-3">
                  <span
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium shadow-2xs",
                      getSportBadgeStyle(sportLabel)
                    )}
                  >
                    {sportLabel}
                  </span>

                  <div className="min-w-[50px] text-right">
                    <span className="block text-lg font-bold leading-tight tabular-nums text-slate-900">
                      {sessionsCount}
                    </span>

                    <span className="block text-[11px] font-medium text-slate-500">
                      Sessions
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Link */}
      <div className="mt-6 border-t border-slate-100 pt-4 text-center">
        <Link
          href="/admin/coaches"
          className="text-xs font-medium text-slate-500 transition-colors hover:text-[#258cf4]"
        >
          Manage training staff & sports assignments →
        </Link>
      </div>
    </div>
  );
}

export default CoachesSection;
