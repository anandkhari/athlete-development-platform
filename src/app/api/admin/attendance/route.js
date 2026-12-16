import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, STAFF_ROLES } from "@/lib/server/authContext";

function normalizeSport(s) {
  if (!s) return "";
  const lower = String(s).trim().toLowerCase().replace(/[\s-]/g, "");
  if (lower === "soccer") return "football";
  return lower;
}

function inProgramme(tags, programme) {
  if (!programme || programme === "all") return true;
  const t = (Array.isArray(tags) ? tags : []).map((x) => String(x).toLowerCase().trim());
  if (programme === "scholarship") return t.includes("scholarship");
  if (programme === "standard") return t.includes("standard batch") || t.includes("standard");
  return true;
}

// GET /api/admin/attendance?sport=football&programme=standard&month=2026-12
// Player-centric register: works even when sessions have no batch link or wrong notes.
export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: STAFF_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const sport = normalizeSport(searchParams.get("sport") || "football");
    const programme = searchParams.get("programme") || "all";
    const month = searchParams.get("month") || new Date().toISOString().slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return NextResponse.json({ error: "month must be YYYY-MM" }, { status: 400 });
    }
    const [y, m] = month.split("-").map(Number);
    const start = `${month}-01`;
    const end = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
    const schoolId = context.schoolId;

    const { data: players, error: pErr } = await supabase
      .from("players")
      .select("id, name, primary_sport, tags, status")
      .eq("school_id", schoolId);
    if (pErr) throw pErr;

    const allPlayers = players || [];
    const playerSportById = new Map(
      allPlayers.map((p) => [p.id, normalizeSport(p.primary_sport)])
    );

    const pool = allPlayers.filter(
      (p) => normalizeSport(p.primary_sport) === sport && inProgramme(p.tags, programme)
    );
    const poolIdSet = new Set(pool.map((p) => p.id));
    if (poolIdSet.size === 0) {
      return NextResponse.json({ month, dates: [], students: [] });
    }

    const { data: sessions, error: sErr } = await supabase
      .from("sessions")
      .select("id, session_date, session_type")
      .eq("school_id", schoolId)
      .gte("session_date", start)
      .lt("session_date", end);
    if (sErr) throw sErr;

    const sessionIds = (sessions || []).map((s) => s.id);
    // Fetch all attendance for this month's sessions (paginated past 1,000-row cap)
    let allMonthRecords = [];
    if (sessionIds.length > 0) {
      const PAGE = 1000;
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabase
          .from("session_attendance")
          .select("id, session_id, player_id, present")
          .in("session_id", sessionIds)
          .order("id", { ascending: true })
          .range(from, from + PAGE - 1);
        if (error) throw error;
        if (!data) break;
        allMonthRecords = allMonthRecords.concat(data);
        if (data.length < PAGE) break;
      }
    }

    // Determine each session's true sport by majority of its attendees
    // (prevents a student who switched sports from leaking another sport's session into this register)
    const sportTallyBySession = new Map();
    for (const r of allMonthRecords) {
      const sp = playerSportById.get(r.player_id);
      if (!sp) continue;
      if (!sportTallyBySession.has(r.session_id)) {
        sportTallyBySession.set(r.session_id, {});
      }
      const tally = sportTallyBySession.get(r.session_id);
      tally[sp] = (tally[sp] || 0) + 1;
    }

    const majoritySportBySession = new Map();
    sportTallyBySession.forEach((tally, sessId) => {
      let bestSport = null;
      let bestCount = -1;
      for (const [sp, cnt] of Object.entries(tally)) {
        if (cnt > bestCount) {
          bestCount = cnt;
          bestSport = sp;
        }
      }
      majoritySportBySession.set(sessId, bestSport);
    });

    // Only keep records for students in the selected pool from sessions belonging to this sport
    const records = allMonthRecords.filter(
      (r) => poolIdSet.has(r.player_id) && majoritySportBySession.get(r.session_id) === sport
    );

    // Only sessions that belong to this sport AND involve this batch become columns
    const usedSessionIds = new Set(records.map((r) => r.session_id));
    const columns = (sessions || [])
      .filter((s) => usedSessionIds.has(s.id))
      .sort((a, b) => a.session_date.localeCompare(b.session_date))
      .map((s) => ({ id: s.id, date: s.session_date, type: s.session_type || "training" }));

    const byKey = new Map(records.map((r) => [`${r.player_id}|${r.session_id}`, r.present]));
    const students = pool
      .map((p) => {
        const marks = {};
        let present = 0,
          absent = 0,
          unmarked = 0;
        for (const c of columns) {
          const v = byKey.get(`${p.id}|${c.id}`);
          if (v === true) { marks[c.id] = "P"; present++; }
          else if (v === false) { marks[c.id] = "A"; absent++; }
          else { marks[c.id] = null; unmarked++; }
        }
        const total = columns.length;
        return {
          id: p.id,
          name: p.name,
          inactive: p.status === "inactive",
          marks,
          present,
          absent,
          unmarked,
          pct: total ? Math.round((present / total) * 100) : 0,
        };
      })
      .filter((s) => !s.inactive || s.present + s.absent > 0)
      .sort((a, b) => a.name.localeCompare(b.name));

    return NextResponse.json({ month, dates: columns, students });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to load attendance" }, { status: 500 });
  }
}
