"use client";
import { useSessionsBase } from "@/lib/useSessionsBase";

import React, { useState, useEffect } from "react";
import { CheckCircle2, ChevronDown, Save, Brain, Zap, Target, ShieldAlert, ArrowRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter, useParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

const qualitativeMetrics = [
  { key: "balance_stability", label: "Balance & Stability", icon: Zap },
  { key: "motor_reaction", label: "Motor Reaction", icon: Brain },
  { key: "positioning_sense", label: "Positioning Sense", icon: Target },
  { key: "pressure_management", label: "Pressure Management", icon: ShieldAlert },
  { key: "adaptation", label: "Adaptation", icon: ArrowRight },
];

export default function QualitativeLogging() {
  const router = useRouter();
  const sessionsBase = useSessionsBase();
  const params = useParams();
  const sessionId = params.id;

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const [activeRoster, setActiveRoster] = useState([]);
  const [expandedPlayer, setExpandedPlayer] = useState(null);
  const [ratings, setRatings] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchQualitativeData = async () => {
      // 1. Fetch present players for this session
      const { data: attendance, error } = await supabase
        .from("session_attendance")
        .select(`
          player_id,
          players (id, name, jersey_number, position)
        `)
        .eq("session_id", sessionId)
        .eq("present", true);

      // 2. Fetch existing qualitative rating records for this session
      const { data: existingRatings } = await supabase
        .from("session_qualitative_ratings")
        .select("*")
        .eq("session_id", sessionId);

      const existingMap = {};
      (existingRatings || []).forEach((item) => {
        existingMap[item.player_id] = {
          balance_stability: item.balance_stability ?? null,
          motor_reaction: item.motor_reaction ?? null,
          positioning_sense: item.positioning_sense ?? null,
          pressure_management: item.pressure_management ?? null,
          adaptation: item.adaptation ?? null,
        };
      });

      if (!error && attendance) {
        const mappedRoster = attendance.map((record) => {
          const pid = record.players.id;
          const hasExisting = Boolean(existingMap[pid]);
          return {
            ...record.players,
            jersey: record.players.jersey_number,
            status: hasExisting ? "completed" : "pending",
          };
        }).sort((a, b) => (a.jersey || 0) - (b.jersey || 0));

        setActiveRoster(mappedRoster);
        setRatings(existingMap);

        const firstPending = mappedRoster.find((p) => p.status === "pending");
        if (firstPending) {
          setExpandedPlayer(firstPending.id);
        } else if (mappedRoster.length > 0) {
          setExpandedPlayer(mappedRoster[0].id);
        }
      }
      setIsLoading(false);
    };

    fetchQualitativeData();
  }, [supabase, sessionId]);

  const handleRatingSelect = (playerId, metricKey, value) => {
    setRatings((prev) => ({
      ...prev,
      [playerId]: { ...prev[playerId], [metricKey]: value },
    }));
  };

  const handleSavePlayer = async (playerId) => {
    setIsSaving(true);
    const pr = ratings[playerId] || {};

    const payload = {
      session_id: sessionId,
      player_id: playerId,
      balance_stability: pr.balance_stability ? Number(pr.balance_stability) : null,
      motor_reaction: pr.motor_reaction ? Number(pr.motor_reaction) : null,
      positioning_sense: pr.positioning_sense ? Number(pr.positioning_sense) : null,
      pressure_management: pr.pressure_management ? Number(pr.pressure_management) : null,
      adaptation: pr.adaptation ? Number(pr.adaptation) : null,
    };

    // Try upsert first
    let { error } = await supabase
      .from("session_qualitative_ratings")
      .upsert(payload, { onConflict: "session_id, player_id" });

    // Fallback: Check existing if upsert fails
    if (error) {
      const { data: existing } = await supabase
        .from("session_qualitative_ratings")
        .select("id")
        .eq("session_id", sessionId)
        .eq("player_id", playerId)
        .maybeSingle();

      if (existing?.id) {
        const res = await supabase
          .from("session_qualitative_ratings")
          .update(payload)
          .eq("id", existing.id);
        error = res.error;
      } else {
        const res = await supabase
          .from("session_qualitative_ratings")
          .insert(payload);
        error = res.error;
      }
    }

    setIsSaving(false);

    if (!error) {
      setActiveRoster((prev) =>
        prev.map((p) => (p.id === playerId ? { ...p, status: "completed" } : p))
      );
      const nextPlayer = activeRoster.find(
        (p) => p.id !== playerId && p.status === "pending"
      );
      if (nextPlayer) setExpandedPlayer(nextPlayer.id);
    } else {
      console.error("Save qualitative failed:", error?.message || error);
      alert(`Save failed: ${error?.message || "Check Database connection"}`);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex justify-center items-center h-screen bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  const completedCount = activeRoster.filter((p) => p.status === "completed").length;

  return (
    <div className="flex-1 p-4 sm:p-8 bg-slate-50 min-h-screen font-sans overflow-y-auto pb-24">
      {/* Header */}
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Qualitative Ratings
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Evaluate behavioral and cognitive responses
          </p>
        </div>
        <div className="text-right">
          <span className="text-2xl font-bold text-emerald-600">
            {completedCount}/{activeRoster.length}
          </span>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">
            Completed
          </p>
        </div>
      </div>

      {/* Player List Accordion */}
      <div className="space-y-4 max-w-3xl">
        {activeRoster.map((player) => {
          const isExpanded = expandedPlayer === player.id;
          const isCompleted = player.status === "completed";
          const playerRatings = ratings[player.id] || {};

          return (
            <div
              key={player.id}
              className={cn(
                "bg-white rounded-xl border shadow-sm transition-all overflow-hidden",
                isExpanded
                  ? "border-emerald-500 ring-1 ring-emerald-500/20"
                  : "border-slate-200"
              )}
            >
              {/* Accordion Header */}
              <div
                onClick={() => setExpandedPlayer(isExpanded ? null : player.id)}
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border",
                      isCompleted
                        ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                        : "bg-slate-100 text-slate-500 border-slate-200"
                    )}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      `#${player.jersey || "-"}`
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{player.name}</h3>
                    <p className="text-xs text-slate-500">{player.position}</p>
                  </div>
                </div>
                <ChevronDown
                  className={cn(
                    "w-5 h-5 text-slate-400 transition-transform",
                    isExpanded && "rotate-180"
                  )}
                />
              </div>

              {/* Expanded Rating Controls */}
              {isExpanded && (
                <div className="p-4 pt-0 border-t border-slate-100 bg-slate-50/50">
                  <div className="space-y-4 mt-4">
                    {qualitativeMetrics.map((metric) => {
                      const Icon = metric.icon;
                      const currentValue = playerRatings[metric.key];

                      return (
                        <div
                          key={metric.key}
                          className="bg-white p-3 sm:p-4 rounded-lg border border-slate-200"
                        >
                          <div className="flex items-center gap-2 mb-3">
                            <Icon className="w-4 h-4 text-emerald-500" />
                            <label className="text-sm font-bold text-slate-700">
                              {metric.label}
                            </label>
                          </div>

                          {/* Segmented 1-5 Control */}
                          <div className="flex gap-2 w-full">
                            {[1, 2, 3, 4, 5].map((val) => (
                              <button
                                key={val}
                                onClick={() =>
                                  handleRatingSelect(player.id, metric.key, val)
                                }
                                className={cn(
                                  "flex-1 py-2 rounded-md text-sm font-bold border transition-all",
                                  currentValue === val
                                    ? "bg-emerald-500 border-emerald-500 text-white shadow-sm"
                                    : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 hover:border-slate-300"
                                )}
                              >
                                {val}
                              </button>
                            ))}
                          </div>
                          <div className="flex justify-between mt-1 px-1">
                            <span className="text-[10px] text-slate-400 font-medium">
                              Needs Work (1)
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              Exceptional (5)
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    disabled={isSaving}
                    onClick={() => handleSavePlayer(player.id)}
                    className="mt-6 w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-3 rounded-lg text-sm font-bold transition-all disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" /> Save & Next Player
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Final Action Bar */}
      <div className="mt-8 max-w-3xl flex flex-col sm:flex-row items-center justify-between gap-3">
        <button
          onClick={() => router.push(`${sessionsBase}/${sessionId}/log`)}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all cursor-pointer"
        >
          ← Back to Technical Skills
        </button>

        <button
          onClick={() => router.push(`${sessionsBase}/${sessionId}`)}
          className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-3 rounded-xl text-sm font-bold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          Finish Assessments & Return to Session <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}