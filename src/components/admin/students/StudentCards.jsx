"use client";

import React from "react";
import Link from "next/link";
import { Edit2, Power, IndianRupee } from "lucide-react";
import { formatSportName, getStudentProgramme } from "@/lib/players";
import { cn } from "@/lib/utils";

export function StudentCards({
  players = [],
  onEdit,
  onToggleStatus,
  onRecordPayment,
}) {
  const getSportEmoji = (sport) => {
    const s = String(sport || "").toLowerCase().replace(/[\s-]/g, "");
    if (s === "khokho") return "🏃";
    if (s === "swimming") return "🏊";
    return "⚽";
  };

  const getSportBadgeClass = (sport) => {
    const s = (sport || "").toLowerCase();
    if (s.includes("foot")) return "bg-blue-50 text-[#258cf4] border-blue-100";
    if (s.includes("kho")) return "bg-amber-50 text-amber-600 border-amber-100";
    if (s.includes("swim")) return "bg-cyan-50 text-cyan-600 border-cyan-100";
    return "bg-slate-50 text-slate-700 border-slate-200";
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 p-5">
      {players.map((player) => {
        const isActive = player.status === "active";
        const prog = getStudentProgramme(player.tags);
        const emoji = getSportEmoji(player.primary_sport);
        const sportName = formatSportName(player.primary_sport);
        const totalPaid = Number(player.total_paid || 0);

        return (
          <div
            key={player.id}
            className={cn(
              "bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between items-center text-center group",
              !isActive && "opacity-60 bg-slate-50/50"
            )}
          >
            {/* Top-to-Bottom Card Content */}
            <div className="flex flex-col items-center w-full">
              {/* Photo or Initials */}
              <div className="mb-4">
                {player.photo_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={player.photo_url}
                    alt={player.name}
                    className="w-24 h-24 rounded-3xl object-cover border-2 border-white shadow-sm ring-1 ring-slate-100"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="w-24 h-24 rounded-3xl bg-blue-50 border-2 border-white text-[#258cf4] ring-1 ring-blue-100 flex items-center justify-center font-black text-xl uppercase shadow-sm">
                    {player.name ? player.name.slice(0, 2) : "ST"}
                  </div>
                )}
              </div>

              {/* Student Name */}
              <Link
                href={`/admin/players/${player.id}`}
                className={cn(
                  "font-bold text-base hover:text-[#258cf4] transition-colors line-clamp-1 mb-1 tracking-tight",
                  isActive ? "text-slate-900" : "text-slate-500"
                )}
                title={player.name}
              >
                {player.name}
              </Link>

              {/* Class */}
              <p className="text-xs text-slate-500 mb-2 font-medium">
                Class {player.grade_class || "—"}
              </p>

              {/* Sport Badge */}
              <div className="mb-2.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border shadow-2xs",
                    getSportBadgeClass(player.primary_sport)
                  )}
                >
                  <span>{emoji}</span>
                  <span>{sportName}</span>
                </span>
              </div>

              {/* Programme badge */}
              <div className="mb-2">
                {prog?.type === "scholarship" ? (
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-100">
                    Scholarship
                  </span>
                ) : prog?.type === "standard" ? (
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-100">
                    Standard
                  </span>
                ) : null}
              </div>

              {/* Financial status pill */}
              <div className="mt-1 mb-4 flex items-center justify-center gap-1.5 flex-wrap">
                <span
                  className={cn(
                    "font-mono font-bold text-xs",
                    totalPaid > 0 ? "text-slate-900" : "text-slate-400 font-medium"
                  )}
                >
                  ₹{totalPaid.toLocaleString("en-IN")}
                </span>

                {player.fee_status === "credit" && (
                  <span className="font-sans font-bold text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full whitespace-nowrap">
                    +₹{Math.abs(Number(player.balance || 0)).toLocaleString("en-IN")} Advance
                  </span>
                )}
                {player.fee_status === "due" && (
                  <span className="font-sans font-bold text-[10px] text-rose-700 bg-rose-50 border border-rose-200/80 px-2 py-0.5 rounded-full whitespace-nowrap">
                    Due: ₹{Number(player.balance || 0).toLocaleString("en-IN")}
                  </span>
                )}
                {player.fee_status === "settled" && (
                  <span className="font-sans font-bold text-[10px] text-teal-700 bg-teal-50 border border-teal-200/80 px-2 py-0.5 rounded-full whitespace-nowrap">
                    Settled
                  </span>
                )}
                {player.fee_status === "scholarship" && (
                  <span className="font-sans font-medium text-[10px] text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full whitespace-nowrap">
                    Funded
                  </span>
                )}
              </div>
            </div>

            {/* Bottom Actions Row */}
            <div className="w-full pt-3.5 border-t border-slate-100 flex items-center justify-center gap-2">
              {onRecordPayment && (
                <button
                  type="button"
                  onClick={() => onRecordPayment(player)}
                  title="Record Payment"
                  className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors cursor-pointer"
                >
                  <IndianRupee className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onEdit(player)}
                title="Edit Student Profile"
                className="p-2 text-slate-400 hover:text-[#258cf4] hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onToggleStatus(player)}
                title={isActive ? "Deactivate" : "Activate"}
                className={cn(
                  "p-2 rounded-xl transition-colors cursor-pointer",
                  isActive
                    ? "text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    : "text-slate-400 hover:text-[#258cf4] hover:bg-blue-50"
                )}
              >
                <Power className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default StudentCards;
