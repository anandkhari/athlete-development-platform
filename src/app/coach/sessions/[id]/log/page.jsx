"use client";
import { useSessionsBase } from "@/lib/useSessionsBase";

import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { createBrowserClient } from '@supabase/ssr';
import { useParams, useRouter } from "next/navigation";

const IconCheckCircle2 = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const IconChevronDown = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const IconSave = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" />
    <path d="M17 21v-8H7v8" />
    <path d="M7 3v5h8" />
  </svg>
);

const IconLoader2 = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M21 12a9 9 0 1 1-9-9" />
  </svg>
);

const IconArrowRight = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

const IconActivity = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M3 12h4l2-6 4 12 2-6h6" />
  </svg>
);

const IconShield = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 3 5 6v6c0 5 3.5 8.5 7 9 3.5-.5 7-4 7-9V6l-7-3Z" />
  </svg>
);

const IconCrosshair = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 2v4" />
    <path d="M12 18v4" />
    <path d="M2 12h4" />
    <path d="M18 12h4" />
    <circle cx="12" cy="12" r="4" />
  </svg>
);

const IconFootprints = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M4 16c0-2.5 2-4 4-4s4 1.5 4 4c0 2.5-2 4-4 4s-4-1.5-4-4Z" />
    <path d="M12 8c0-2.5 2-4 4-4s4 1.5 4 4c0 2.5-2 4-4 4s-4-1.5-4-4Z" />
  </svg>
);

export default function SessionLogging() {
  const params = useParams();
  const router = useRouter();
  const sessionsBase = useSessionsBase();
  const sessionId = params.id;
  
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const [activeRoster, setActiveRoster] = useState([]);
  const [expandedPlayer, setExpandedPlayer] = useState(null);
  const [formData, setFormData] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchSessionPlayers = async () => {
      // 1. Fetch players marked present for this session
      const { data: attendance, error } = await supabase
        .from('session_attendance')
        .select(`
          player_id,
          players (id, name, jersey_number, position)
        `)
        .eq('session_id', sessionId)
        .eq('present', true);

      // 2. Fetch existing logged technical skills for this session to hydrate inputs
      const { data: existingSkills } = await supabase
        .from('session_technical_skills')
        .select('*')
        .eq('session_id', sessionId);

      const existingMap = {};
      (existingSkills || []).forEach(item => {
        existingMap[item.player_id] = {
          drive_time: item.drive_control_time ?? "",
          drive_rating: item.drive_control_rating ?? "",
          defend_percent: item.defend_ball_percent ?? "",
          receive_percent: item.receive_ball_percent ?? "",
          pass_percent: item.pass_accuracy_percent ?? "",
          dribble_time: item.dribbling_feint_time ?? "",
          feint_count: item.dribbling_feint_count ?? "",
          shoot_percent: item.shooting_accuracy ?? "",
          header_percent: item.header_accuracy ?? "",
          tackle_percent: item.tackle_success ?? "",
          right_percent: item.right_foot_accuracy ?? "",
          left_percent: item.left_foot_accuracy ?? "",
        };
      });

      if (!error && attendance) {
        // Map roster and set status to completed if existing skill log exists
        const mappedRoster = attendance.map(record => {
          const pid = record.players.id;
          const hasExisting = Boolean(existingMap[pid]);
          return {
            ...record.players,
            jersey: record.players.jersey_number,
            status: hasExisting ? "completed" : "pending" 
          };
        }).sort((a, b) => a.jersey - b.jersey);
        
        setActiveRoster(mappedRoster);
        setFormData(existingMap);

        // Expand first pending player, or first player if all are completed
        const firstPending = mappedRoster.find(p => p.status === "pending");
        if (firstPending) {
          setExpandedPlayer(firstPending.id);
        } else if (mappedRoster.length > 0) {
          setExpandedPlayer(mappedRoster[0].id);
        }
      }
      setIsLoading(false);
    };

    fetchSessionPlayers();
  }, [supabase, sessionId]);

  const handleInputChange = (playerId, field, value) => {
    setFormData(prev => ({
      ...prev,
      [playerId]: { ...prev[playerId], [field]: value }
    }));
  };

  const handleSavePlayer = async (playerId) => {
    setIsSaving(true);
    const pd = formData[playerId] || {};

    const parseVal = (v) => (v !== "" && v !== undefined && v !== null ? Number(v) : null);

    const payload = {
      session_id: sessionId,
      player_id: playerId,
      drive_control_time: parseVal(pd.drive_time),
      drive_control_rating: parseVal(pd.drive_rating),
      defend_ball_percent: parseVal(pd.defend_percent),
      receive_ball_percent: parseVal(pd.receive_percent),
      pass_accuracy_percent: parseVal(pd.pass_percent),
      dribbling_feint_time: parseVal(pd.dribble_time),
      dribbling_feint_count: parseVal(pd.feint_count),
      shooting_accuracy: parseVal(pd.shoot_percent),
      header_accuracy: parseVal(pd.header_percent),
      tackle_success: parseVal(pd.tackle_percent),
      right_foot_accuracy: parseVal(pd.right_percent),
      left_foot_accuracy: parseVal(pd.left_percent),
    };

    // Try upsert first
    let { error } = await supabase
      .from('session_technical_skills')
      .upsert(payload, { onConflict: 'session_id, player_id' });

    // Fallback: If upsert failed due to missing UNIQUE constraint on session_id, player_id
    if (error) {
      console.warn("Upsert warning/error, attempting insert/update fallback...", error.message || error);
      
      const { data: existing } = await supabase
        .from('session_technical_skills')
        .select('id')
        .eq('session_id', sessionId)
        .eq('player_id', playerId)
        .maybeSingle();

      if (existing?.id) {
        const res = await supabase
          .from('session_technical_skills')
          .update(payload)
          .eq('id', existing.id);
        error = res.error;
      } else {
        const res = await supabase
          .from('session_technical_skills')
          .insert(payload);
        error = res.error;
      }
    }

    setIsSaving(false);

    if (!error) {
      setActiveRoster(prev => prev.map(p => 
        p.id === playerId ? { ...p, status: "completed" } : p
      ));
      const nextPlayer = activeRoster.find(p => p.id !== playerId && p.status === "pending");
      if (nextPlayer) setExpandedPlayer(nextPlayer.id);
    } else {
      console.error("Save failed:", error?.message || error?.details || JSON.stringify(error));
      alert(`Save failed: ${error?.message || "Check Supabase table constraints"}`);
    }
  };

  if (isLoading) return <div className="flex-1 flex justify-center items-center h-screen"><IconLoader2 className="w-8 h-8 animate-spin text-emerald-500" /></div>;

  const completedCount = activeRoster.filter(p => p.status === "completed").length;

  // Helper for rendering input rows consistently
  const InputRow = ({ label, field, placeholder, type = "number", min, max, step, playerId }) => (
    <div className="flex items-center justify-between bg-white p-2.5 rounded-lg border border-slate-200">
      <label className="text-[13px] font-medium text-slate-700">{label}</label>
      <input 
        type={type} 
        min={min} max={max} step={step}
        value={formData[playerId]?.[field] || ''}
        onChange={(e) => handleInputChange(playerId, field, e.target.value === '' ? '' : parseFloat(e.target.value))}
        placeholder={placeholder} 
        className="w-16 text-right px-2 py-1 text-sm border border-slate-200 rounded outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 bg-slate-50" 
      />
    </div>
  );

  return (
    <div className="flex-1 p-4 sm:p-8 bg-slate-50 min-h-screen font-sans pb-24">
      
      {/* Top Navigation */}
      <div className="mb-4">
        <button
          onClick={() => router.push(`${sessionsBase}/${sessionId}`)}
          className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <span className="mr-1">←</span> Back to Session Overview
        </button>
      </div>

      <div className="mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Technical Data (Optional)</h1>
          <p className="text-slate-500 text-sm mt-1">Log sport-specific skills when conducting evaluations</p>
        </div>
        <div className="text-right">
          <span className="text-2xl font-bold text-emerald-500">{completedCount}/{activeRoster.length}</span>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Completed</p>
        </div>
      </div>

      <div className="space-y-3 max-w-3xl">
        {activeRoster.map((player) => {
          const isExpanded = expandedPlayer === player.id;
          const isCompleted = player.status === "completed";

          return (
            <div key={player.id} className={cn(
              "bg-white rounded-xl border shadow-sm transition-all overflow-hidden",
              isExpanded ? "border-emerald-500 ring-1 ring-emerald-500/20" : "border-slate-200"
            )}>
              <div 
                onClick={() => setExpandedPlayer(isExpanded ? null : player.id)}
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border",
                    isCompleted ? "bg-emerald-50 text-emerald-600 border-emerald-200" : "bg-slate-100 text-slate-500 border-slate-200"
                  )}>
                    {isCompleted ? <IconCheckCircle2 className="w-5 h-5" /> : `#${player.jersey}`}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{player.name}</h3>
                    <p className="text-xs text-slate-500">{player.position}</p>
                  </div>
                </div>
                <IconChevronDown className={cn("w-5 h-5 text-slate-400 transition-transform", isExpanded && "rotate-180")} />
              </div>

              {isExpanded && (
                <div className="p-4 pt-0 border-t border-slate-100 bg-slate-50/50">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 mt-4">
                    
                    {/* Group 1: Agility & Control */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1.5 mb-2"><IconActivity className="w-3.5 h-3.5"/> Control & Agility</h4>
                      <InputRow playerId={player.id} label="Drive Time (Sec)" field="drive_time" placeholder="12.5" step="0.1" />
                      <InputRow playerId={player.id} label="Drive Touch (1-5)" field="drive_rating" placeholder="4" min="1" max="5" />
                      <InputRow playerId={player.id} label="Dribble Time (Sec)" field="dribble_time" placeholder="8.0" step="0.1" />
                      <InputRow playerId={player.id} label="Feint Count" field="feint_count" placeholder="3" />
                    </div>

                    {/* Group 2: Possession & Passing */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1.5 mb-2"><IconShield className="w-3.5 h-3.5"/> Possession (%)</h4>
                      <InputRow playerId={player.id} label="Defend Ball" field="defend_percent" placeholder="75" min="0" max="100" />
                      <InputRow playerId={player.id} label="Receive Ball" field="receive_percent" placeholder="85" min="0" max="100" />
                      <InputRow playerId={player.id} label="Pass Accuracy" field="pass_percent" placeholder="90" min="0" max="100" />
                      <InputRow playerId={player.id} label="Tackle Success" field="tackle_percent" placeholder="70" min="0" max="100" />
                    </div>

                    {/* Group 3: Finishing */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1.5 mb-2"><IconCrosshair className="w-3.5 h-3.5"/> Finishing (%)</h4>
                      <InputRow playerId={player.id} label="Shooting Conv." field="shoot_percent" placeholder="50" min="0" max="100" />
                      <InputRow playerId={player.id} label="Header Accuracy" field="header_percent" placeholder="60" min="0" max="100" />
                    </div>

                    {/* Group 4: Foot Metrics */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1.5 mb-2"><IconFootprints className="w-3.5 h-3.5"/> Composite (%)</h4>
                      <InputRow playerId={player.id} label="Right Foot" field="right_percent" placeholder="80" min="0" max="100" />
                      <InputRow playerId={player.id} label="Left Foot" field="left_percent" placeholder="75" min="0" max="100" />
                    </div>

                  </div>

                  <button 
                    onClick={() => handleSavePlayer(player.id)}
                    disabled={isSaving}
                    className="mt-6 w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-500 text-white px-4 py-3.5 rounded-xl text-sm font-bold transition-all shadow-sm"
                  >
                    {isSaving ? <IconLoader2 className="w-4 h-4 animate-spin" /> : <IconSave className="w-4 h-4" />}
                    Save & Next Player
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      {/* Sticky Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 px-4 lg:px-8 z-10 shadow-md">
        <button 
          onClick={() => router.push(`${sessionsBase}/${sessionId}`)}
          className="w-full sm:w-auto px-6 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-sm font-bold transition-all cursor-pointer"
        >
          Finish & Return to Session
        </button>

        <button 
          onClick={() => router.push(`${sessionsBase}/${sessionId}/qualitative`)}
          className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-3 rounded-xl text-sm font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
        >
          Proceed to Qualitative Ratings <IconArrowRight className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
}