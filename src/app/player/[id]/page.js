"use client";

import React, { useState, useEffect } from "react";
import {
  User,
  Share2,
  Printer,
  Edit,
  CheckCircle2,
  AlertTriangle,
  Zap,
  ShieldCheck,
  Disc,
  CornerUpRight,
  Target,
  CircleDot,
  Flame,
  Footprints,
  Scale,
  Activity,
  Compass,
  Cpu,
  CalendarDays,
  Loader2,
  Trophy,
} from "lucide-react";
import { useParams } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import SkillCard from "@/components/SkillCard";
import TechnicalRadarChart from "@/components/TechnicalRadarChart";
import AttendanceDashboard from "@/components/AttendanceDashboard";

// Font Awesome / Lucide mapping for skill categories
const getSkillIconComponent = (name) => {
  const n = name.toLowerCase();
  if (n.includes("drive") || n.includes("control")) return Zap;
  if (n.includes("defend")) return ShieldCheck;
  if (n.includes("receive")) return Disc;
  if (n.includes("pass")) return CornerUpRight;
  if (n.includes("shoot")) return Target;
  if (n.includes("header")) return CircleDot;
  if (n.includes("tackle")) return Flame;
  if (n.includes("right foot") || n.includes("left foot")) return Footprints;
  if (n.includes("balance") || n.includes("stability")) return Scale;
  if (n.includes("reaction") || n.includes("motor")) return Activity;
  if (n.includes("positioning")) return Compass;
  if (n.includes("pressure")) return Cpu;
  if (n.includes("speed")) return Zap;
  if (n.includes("endurance")) return Activity;
  return CircleDot;
};

export default function StudentDashboardPage() {
  const params = useParams();
  const playerId = params.id;

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const [isLoading, setIsLoading] = useState(true);
  const [playerInfo, setPlayerInfo] = useState(null);
  const [technicalRadarData, setTechnicalRadarData] = useState([]);
  const [skillCategories, setSkillCategories] = useState([]);
  const [insights, setInsights] = useState({
    strengths: [],
    weaknesses: [],
    summary: { strong: 0, dev: 0, practice: 0, total: 0 },
  });
  const [attendanceData, setAttendanceData] = useState(null);
  const [physicalMetrics, setPhysicalMetrics] = useState({
    height_cm: null,
    weight_kg: null,
    bmi: null,
    sprint_20m: null,
    agility_t_test: null,
    endurance_level: null,
  });

  useEffect(() => {
    const fetchPlayerData = async () => {
      if (!playerId) return;

      // 1. Fetch Player Header Info (RPC / fallback table query)
      let player = null;
      try {
        const { data: rpcPlayer } = await supabase.rpc("get_player_stats", { p_id: playerId });
        if (rpcPlayer) player = Array.isArray(rpcPlayer) ? rpcPlayer[0] : rpcPlayer;
      } catch (e) {
        // Fallback to table select
      }

      if (!player) {
        const { data: tblPlayer } = await supabase
          .from("players")
          .select("*, institutions(name)")
          .eq("id", playerId)
          .maybeSingle();
        player = tblPlayer;
      }

      // 2. Fetch Attendance
      const { data: attendance } = await supabase
        .from("session_attendance")
        .select("present, created_at, session_id, sessions(session_date, session_name)")
        .eq("player_id", playerId);

      const totalSessions = attendance?.length || 0;
      const sessionsAttended = attendance?.filter((a) => a.present).length || 0;
      const attendancePercent =
        totalSessions > 0 ? Math.round((sessionsAttended / totalSessions) * 100) : 0;

      let currentStreak = 0;
      let bestStreak = 0;
      let tempStreak = 0;
      const history = (attendance || []).map((a) => {
        const isPresent = Boolean(a.present);
        if (isPresent) {
          tempStreak++;
          if (tempStreak > bestStreak) bestStreak = tempStreak;
        } else {
          tempStreak = 0;
        }
        return {
          present: isPresent,
          date: a.sessions?.session_date || a.created_at,
          session: a.sessions?.session_name || "Training Session",
        };
      });
      currentStreak = tempStreak;

      setAttendanceData({
        total_sessions: totalSessions,
        present_count: sessionsAttended,
        absent_count: totalSessions - sessionsAttended,
        attendance_rate: attendancePercent,
        current_streak: currentStreak,
        best_streak: bestStreak,
        history,
      });

      // 3. Fetch Technical, Qualitative, Physical & Assessment Parameter Stats from Supabase
      const [{ data: techStats }, { data: qualStats }, { data: physTests }, { data: assessRows }] =
        await Promise.all([
          supabase.from("session_technical_skills").select("*").eq("player_id", playerId),
          supabase.from("session_qualitative_ratings").select("*").eq("player_id", playerId),
          supabase
            .from("physical_tests_monthly")
            .select("*")
            .eq("player_id", playerId)
            .order("test_date", { ascending: false }),
          supabase
            .from("assessment_results")
            .select("metric_value, assessment_parameters!inner(code, name, category)")
            .eq("player_id", playerId)
            .order("recorded_at", { ascending: false }),
        ]);

      // Build map of latest assessment_results by parameter code
      const latestParam = {};
      (assessRows || []).forEach((r) => {
        const code = r.assessment_parameters?.code;
        if (code && latestParam[code] === undefined && r.metric_value !== null) {
          latestParam[code] = Number(r.metric_value);
        }
      });

      const latestPhysRow = physTests && physTests.length > 0 ? physTests[0] : null;
      setPhysicalMetrics({
        height_cm: latestParam.height_cm ?? null,
        weight_kg: latestParam.weight_kg ?? null,
        bmi: latestParam.bmi ?? null,
        sprint_20m: latestParam.sprint_20m ?? latestPhysRow?.sprint_20m ?? null,
        agility_t_test: latestParam.agility_t_test ?? latestPhysRow?.agility_t_test ?? null,
        endurance_level: latestParam.endurance_level ?? latestPhysRow?.endurance_level ?? null,
      });

      const getAvg = (arr, key, multiplier = 1) => {
        if (!arr || arr.length === 0) return 0;
        const valid = arr.filter((item) => item[key] != null);
        if (valid.length === 0) return 0;
        const sum = valid.reduce((acc, curr) => acc + curr[key], 0);
        return Math.round((sum / valid.length) * multiplier);
      };

      const toScore100 = (code, fallbackVal = 0) =>
        latestParam[code] !== undefined ? Math.round(latestParam[code] * 10) : fallbackVal;

      const mappedTech = [
        {
          skill: "Ball Control",
          value: toScore100("ball_control", getAvg(techStats, "drive_control_rating", 20)),
        },
        {
          skill: "Dribbling",
          value: toScore100("dribbling", getAvg(techStats, "receive_ball_percent")),
        },
        {
          skill: "Passing",
          value: toScore100("passing", getAvg(techStats, "pass_accuracy_percent")),
        },
        {
          skill: "Shooting",
          value: toScore100("shoot", getAvg(techStats, "shooting_accuracy")),
        },
        {
          skill: "Tackling",
          value: toScore100("tackle", getAvg(techStats, "tackle_success")),
        },
        {
          skill: "Speed",
          value: toScore100("speed", 0),
        },
        {
          skill: "Acceleration",
          value: toScore100("acceleration", 0),
        },
        {
          skill: "Stamina",
          value: toScore100("stamina", 0),
        },
        {
          skill: "Strength",
          value: toScore100("strength", 0),
        },
      ].filter((item) => item.value > 0);

      const mappedQual = [
        { name: "Balance & Stability", score: getAvg(qualStats, "balance_stability", 20) },
        { name: "Motor Reaction", score: getAvg(qualStats, "motor_reaction", 20) },
        { name: "Positioning Sense", score: getAvg(qualStats, "positioning_sense", 20) },
        { name: "Pressure Management", score: getAvg(qualStats, "pressure_management", 20) },
        { name: "Adaptation", score: getAvg(qualStats, "adaptation", 20) },
      ].filter((item) => item.score > 0);

      const realPhysicalSkills = [
        { name: "Speed", score: toScore100("speed", 0) },
        { name: "Acceleration", score: toScore100("acceleration", 0) },
        { name: "Stamina", score: toScore100("stamina", 0) },
        { name: "Strength", score: toScore100("strength", 0) },
      ].filter((item) => item.score > 0);

      const formattedTechSkills = mappedTech.map((t) => ({ name: t.skill, score: t.value }));
      const allTrackedSkills = [...formattedTechSkills, ...mappedQual];
      const sortedSkills = [...allTrackedSkills].sort((a, b) => b.score - a.score);

      const strengths = sortedSkills.slice(0, 3);
      const weaknesses = sortedSkills.slice(-3).reverse();

      const summary = {
        strong: allTrackedSkills.filter((s) => s.score >= 80).length,
        dev: allTrackedSkills.filter((s) => s.score >= 60 && s.score < 80).length,
        practice: allTrackedSkills.filter((s) => s.score < 60).length,
        total: allTrackedSkills.length,
      };

      const avgTechScore =
        mappedTech.length > 0
          ? Math.round(
              mappedTech.reduce((acc, curr) => acc + curr.value, 0) / mappedTech.length
            )
          : 0;

      setPlayerInfo({
        name: player?.name || "Student Athlete",
        jersey: player?.jersey_number || "-",
        position: player?.position || "MID",
        photo_url: player?.photo_url || null,
        institution_name: player?.institutions?.name || "Little India Public School",
        grade_class: player?.grade_class || null,
        attendance: `${sessionsAttended}/${totalSessions}`,
        attendancePercent,
        avgTechScore,
      });

      setTechnicalRadarData(mappedTech);
      setSkillCategories(
        [
          { title: "1. Physical & Athletic Ratings", skills: realPhysicalSkills },
          { title: "2. Technical & Card Skill Ratings", skills: formattedTechSkills },
          { title: "3. Coordinative Capacity (Qualitative)", skills: mappedQual },
        ].filter((cat) => cat.skills.length > 0)
      );

      setInsights({ strengths, weaknesses, summary });
      setIsLoading(false);
    };

    fetchPlayerData();
  }, [supabase, playerId]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!playerInfo) {
    return (
      <div className="min-h-screen flex justify-center items-center text-slate-500 bg-slate-50 font-sans">
        Player profile not found.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] font-sans pb-24 text-slate-800">
      
      {/* Container max 1280px */}
      <div className="max-w-[1280px] mx-auto p-4 sm:p-8 space-y-8">

        {/* 1. HEADER SECTION */}
        <div className="bg-white border border-[#e5e7eb] rounded-2xl p-6 shadow-[0_4px_6px_rgba(0,0,0,0.05)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500 text-white flex items-center justify-center font-bold text-2xl shadow-md overflow-hidden relative border border-slate-200">
              {playerInfo.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={playerInfo.photo_url}
                  alt={playerInfo.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                playerInfo.name.charAt(0)
              )}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-black tracking-tight text-slate-900">{playerInfo.name}</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-extrabold border border-slate-200">
                  #{playerInfo.jersey}
                </span>
                {playerInfo.grade_class && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                    {playerInfo.grade_class}
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-slate-500 mt-1 flex items-center gap-2">
                <span>{playerInfo.position}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                <span>{playerInfo.institution_name}</span>
              </p>
            </div>
          </div>

          {/* Controls: Edit, Share, Print */}
          <div className="flex items-center gap-3 self-end md:self-auto">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors flex items-center gap-2"
            >
              <Printer className="w-4 h-4 text-slate-500" />
              Print
            </button>
            <button
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: playerInfo.name, url: window.location.href });
                } else {
                  navigator.clipboard.writeText(window.location.href);
                  alert("Profile link copied to clipboard!");
                }
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors flex items-center gap-2"
            >
              <Share2 className="w-4 h-4 text-slate-500" />
              Share
            </button>
          </div>
        </div>

        {/* Attendance Dashboard Component */}
        <AttendanceDashboard attendanceData={attendanceData} />

        {/* 2. TOP GRID (3 COLUMNS: Desktop 1280px max = 3 cols, Tablet 768px = 2 cols, Mobile = 1 col) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Card 1: Overview Stats */}
          <div className="bg-white border border-[#e5e7eb] rounded-2xl p-6 shadow-[0_4px_6px_rgba(0,0,0,0.05)] flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-emerald-600" /> Overview Stats
              </h3>
              <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Active
              </span>
            </div>
            
            <div className="space-y-4 py-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 font-medium">Sessions Attended</span>
                <span className="font-bold text-slate-900">{playerInfo.attendance}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 font-medium">Attendance Percentage</span>
                <span className="font-bold text-emerald-600">{playerInfo.attendancePercent}%</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 font-medium">Global Technical Score</span>
                <span className="font-bold text-slate-900">{playerInfo.avgTechScore}%</span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 text-xs text-slate-400">
              Updated via Supabase Data Engine
            </div>
          </div>

          {/* Card 2: Physical Profile & Tests (Real Data from Supabase) */}
          <div className="bg-white border border-[#e5e7eb] rounded-2xl p-6 shadow-[0_4px_6px_rgba(0,0,0,0.05)] flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-600" /> Physical Measurements
              </h3>
              <span className="text-[10px] uppercase font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                Recorded Data
              </span>
            </div>

            <div className="space-y-3 py-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 font-medium">Height</span>
                <span className="font-bold text-slate-900">
                  {physicalMetrics.height_cm !== null ? `${physicalMetrics.height_cm} cm` : "Not recorded"}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 font-medium">Weight</span>
                <span className="font-bold text-slate-900">
                  {physicalMetrics.weight_kg !== null ? `${physicalMetrics.weight_kg} kg` : "Not recorded"}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-500 font-medium">BMI</span>
                <span className="font-bold text-slate-900">
                  {physicalMetrics.bmi !== null ? `${physicalMetrics.bmi} kg/m²` : "Not recorded"}
                </span>
              </div>
              {physicalMetrics.sprint_20m !== null && (
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 font-medium">20m Sprint Speed</span>
                  <span className="font-bold text-slate-900">{physicalMetrics.sprint_20m}s</span>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 text-xs text-slate-400">
              Live Anthropometric & Fitness Record
            </div>
          </div>

          {/* Card 3: SVG Radar Chart */}
          <div className="md:col-span-2 lg:col-span-1">
            <TechnicalRadarChart radarData={technicalRadarData} />
          </div>
        </div>

        {/* 3. INSIGHTS SECTION */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Strengths */}
          <div className="bg-white border border-[#e5e7eb] rounded-2xl p-6 shadow-[0_4px_6px_rgba(0,0,0,0.05)] space-y-3">
            <h3 className="text-sm font-bold text-[#166534] flex items-center gap-2 border-b border-slate-100 pb-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Top Strengths
            </h3>
            {insights.strengths.length > 0 ? (
              <ul className="space-y-2.5">
                {insights.strengths.map((s, i) => (
                  <li key={i} className="flex items-center justify-between text-xs font-semibold text-slate-700 bg-[#dcfce7]/50 p-2 rounded-lg border border-[#bbf7d0]">
                    <span>{s.name}</span>
                    <span className="font-extrabold text-[#166534]">{s.score}%</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400 italic">No evaluated strengths yet.</p>
            )}
          </div>

          {/* Growth Areas */}
          <div className="bg-white border border-[#e5e7eb] rounded-2xl p-6 shadow-[0_4px_6px_rgba(0,0,0,0.05)] space-y-3">
            <h3 className="text-sm font-bold text-[#854d0e] flex items-center gap-2 border-b border-slate-100 pb-3">
              <AlertTriangle className="w-4 h-4 text-amber-600" /> Growth Focus Areas
            </h3>
            {insights.weaknesses.length > 0 ? (
              <ul className="space-y-2.5">
                {insights.weaknesses.map((w, i) => (
                  <li key={i} className="flex items-center justify-between text-xs font-semibold text-slate-700 bg-[#fef08a]/40 p-2 rounded-lg border border-[#fde047]">
                    <span>{w.name}</span>
                    <span className="font-extrabold text-[#854d0e]">{w.score}%</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400 italic">No priority growth areas flagged.</p>
            )}
          </div>

          {/* Summary Stats Badges */}
          <div className="bg-white border border-[#e5e7eb] rounded-2xl p-6 shadow-[0_4px_6px_rgba(0,0,0,0.05)] space-y-3 flex flex-col justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Trophy className="w-4 h-4 text-emerald-600" /> Evaluation Summary
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-3 rounded-xl bg-[#dcfce7] text-[#166534] border border-[#bbf7d0] text-center">
                <p className="text-xl font-black">{insights.summary.strong}</p>
                <p className="text-[10px] font-bold uppercase mt-1">Strong</p>
              </div>
              <div className="p-3 rounded-xl bg-[#f3f4f6] text-[#374151] border border-[#e5e7eb] text-center">
                <p className="text-xl font-black">{insights.summary.dev}</p>
                <p className="text-[10px] font-bold uppercase mt-1">Dev</p>
              </div>
              <div className="p-3 rounded-xl bg-[#fef08a] text-[#854d0e] border border-[#fde047] text-center">
                <p className="text-xl font-black">{insights.summary.practice}</p>
                <p className="text-[10px] font-bold uppercase mt-1">Practice</p>
              </div>
            </div>
          </div>
        </div>

        {/* 4. BOTTOM GRID (3 CARDS / SKILL CATEGORIES) */}
        <div className="space-y-6">
          <h2 className="text-lg font-black text-slate-900 tracking-tight">
            Categorized Skill Metrics & Badges
          </h2>

          <div className="space-y-8">
            {skillCategories.map((category, cIdx) => (
              <div key={cIdx} className="space-y-4">
                <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
                  {category.title}
                </h3>
                
                {/* Auto-wrapping Responsive Grid of Skill Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {category.skills.map((skill, sIdx) => (
                    <SkillCard
                      key={sIdx}
                      name={skill.name}
                      score={skill.score}
                      icon={getSkillIconComponent(skill.name)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
