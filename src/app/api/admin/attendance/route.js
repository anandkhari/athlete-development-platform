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

    const pool = (players || []).filter(
      (p) => normalizeSport(p.primary_sport) === sport && inProgramme(p.tags, programme)
    );
    const ids = pool.map((p) => p.id);
    if (ids.length === 0) {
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
    let records = [];
    for (let i = 0; i < sessionIds.length; i += 200) {
      const { data, error } = await supabase
        .from("session_attendance")
        .select("session_id, player_id, present")
        .in("session_id", sessionIds.slice(i, i + 200))
        .in("player_id", ids);
      if (error) throw error;
      records = records.concat(data || []);
    }

    // Only sessions that involve this group become columns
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
