"use client";

import React from "react";
import Link from "next/link";
import { Edit2, Power, IndianRupee } from "lucide-react";
import { formatSportName, getStudentProgramme } from "@/lib/players";
import { cn } from "@/lib/utils";

export function StudentTable({
  players = [],
  onEdit,
  onToggleStatus,
  onRecordPayment,
}) {
  const getSportBadgeClass = (sport) => {
    const s = (sport || "").toLowerCase();
    if (s.includes("foot")) return "bg-blue-50 text-[#258cf4] border-blue-100";
    if (s.includes("kho")) return "bg-amber-50 text-amber-600 border-amber-100";
    if (s.includes("swim")) return "bg-cyan-50 text-cyan-600 border-cyan-100";
    return "bg-slate-50 text-slate-700 border-slate-200";
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="py-4 px-6">Student</th>
              <th className="py-4 px-6">Class</th>
              <th className="py-4 px-6">Sport</th>
              <th className="py-4 px-6">Programme</th>
              <th className="py-4 px-6">Total Paid</th>
              <th className="py-4 px-6 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {players.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                  No student athletes match your current filter.
                </td>
              </tr>
            ) : (
              players.map((player) => {
                const isActive = player.status === "active";
                const prog = getStudentProgramme(player.tags);
                const programmeLabel =
                  prog?.type === "scholarship"
                    ? "Scholarship"
                    : prog?.type === "standard"
                    ? "Standard"
                    : "—";

                return (
                  <tr
                    key={player.id}
                    className={cn(
                      "hover:bg-slate-50/60 transition-colors group",
                      !isActive && "opacity-60 text-slate-400 bg-slate-50/30"
                    )}
                  >
                    {/* 1. Student Avatar & Name */}
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        {player.photo_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={player.photo_url}
                            alt={player.name}
                            className="w-10 h-10 rounded-2xl object-cover border border-slate-200 shadow-2xs shrink-0"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-100 text-[#258cf4] flex items-center justify-center font-bold text-xs uppercase shrink-0 shadow-2xs">
                            {player.name ? player.name.slice(0, 2) : "ST"}
                          </div>
                        )}
                        <div>
                          <Link
                            href={`/admin/players/${player.id}`}
                            className={cn(
                              "font-bold transition-colors hover:text-[#258cf4] block leading-tight",
                              isActive ? "text-slate-900" : "text-slate-500"
                            )}
                          >
                            {player.name}
                          </Link>
                          {player.jersey_number && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              #{player.jersey_number}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* 2. Class */}
                    <td className="py-3.5 px-6 text-slate-600 font-medium text-xs">
                      {player.grade_class || "—"}
                    </td>

                    {/* 3. Sport with clean pill */}
                    <td className="py-3.5 px-6">
                      <span
                        className={cn(
                          "inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold border shadow-2xs",
                          getSportBadgeClass(player.primary_sport)
                        )}
                      >
                        {formatSportName(player.primary_sport)}
                      </span>
                    </td>

                    {/* 4. Programme */}
                    <td className="py-3.5 px-6 text-slate-600 font-medium text-xs">
                      {programmeLabel === "Scholarship" ? (
                        <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-100">
                          Scholarship
                        </span>
                      ) : programmeLabel === "Standard" ? (
                        <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-100">
                          Standard
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>

                    {/* 5. Total Paid & Fee Status */}
                    <td className="py-3.5 px-6">
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span
                          className={cn(
                            "font-mono font-bold text-xs",
                            Number(player.total_paid || 0) > 0
                              ? "text-slate-900"
                              : "text-slate-400 font-medium"
                          )}
                        >
                          ₹{Number(player.total_paid || 0).toLocaleString("en-IN")}
                        </span>

                        {player.fee_status === "credit" && (
                          <span className="font-sans font-bold text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full whitespace-nowrap">
                            +₹{Math.abs(Number(player.balance || 0)).toLocaleString("en-IN")} Adv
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
                    </td>

                    {/* 6. Actions */}
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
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
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default StudentTable;
