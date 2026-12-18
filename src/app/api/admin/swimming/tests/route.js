import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, STAFF_ROLES } from "@/lib/server/authContext";
import { parseSwimTimeToSeconds } from "@/lib/swimmingMetrics";

const SWIM_PARAM_DEFS = [
  {
    code: "swim_speed_sec",
    name: "Swimming Speed (25m)",
    sport: "swimming",
    category: "fitness",
    unit: "sec",
    input_type: "decimal",
    validation_rules: { min: 1, max: 300 },
    ranking_direction: "lower_is_better",
    display_order: 601,
  },
  {
    code: "swim_stamina_m",
    name: "Swimming Stamina (Max Distance)",
    sport: "swimming",
    category: "fitness",
    unit: "m",
    input_type: "decimal",
    validation_rules: { min: 0, max: 5000 },
    ranking_direction: "higher_is_better",
    display_order: 602,
  },
  {
    code: "swim_breath_hold_sec",
    name: "Swimming Breath Hold",
    sport: "swimming",
    category: "fitness",
    unit: "sec",
    input_type: "decimal",
    validation_rules: { min: 0, max: 300 },
    ranking_direction: "higher_is_better",
    display_order: 603,
  },
];

const SWIM_CODES = SWIM_PARAM_DEFS.map((d) => d.code);

async function resolveSwimParams(supabase, schoolId) {
  const { data: params } = await supabase
    .from("assessment_parameters")
    .select("id, code, school_id")
    .in("code", SWIM_CODES)
    .or(`school_id.eq.${schoolId},school_id.is.null`);

  const map = {};
  (params || []).forEach((p) => {
    if (!map[p.code] || p.school_id === schoolId) {
      map[p.code] = p.id;
    }
  });

  for (const def of SWIM_PARAM_DEFS) {
    if (!map[def.code]) {
      const { data: inserted, error: insErr } = await supabase
        .from("assessment_parameters")
        .insert({ school_id: null, is_active: true, ...def })
        .select("id")
        .single();
      if (insErr) {
        console.error(`Failed to seed ${def.code}:`, insErr.message);
      } else if (inserted?.id) {
        map[def.code] = inserted.id;
      }
    }
  }
  return map;
}

function getBatchLabel(tags) {
  const arr = Array.isArray(tags) ? tags.map((t) => String(t).toLowerCase().trim()) : [];
  if (arr.includes("scholarship")) return "Scholarship";
  if (arr.includes("adult batch")) return "Adult Batch";
  return "Standard";
}

// GET /api/admin/swimming/tests
// Returns all active swimming students + their full chronological test history across the year
export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: STAFF_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;

    const { data: allPlayers, error: pErr } = await supabase
      .from("players")
      .select("id, name, grade_class, gender, primary_sport, tags, status, photo_url")
      .eq("school_id", schoolId)
      .order("name", { ascending: true });

    if (pErr) {
      return NextResponse.json({ error: pErr.message }, { status: 500 });
    }

    // Include active AND inactive enrolled swimmers (exclude unapproved Pending Approval website leads)
    const swimmers = (allPlayers || []).filter((p) => {
      if (!String(p.primary_sport || "").toLowerCase().includes("swim")) return false;
      if (p.status === "active") return true;
      const tags = Array.isArray(p.tags)
        ? p.tags.map((t) => String(t).toLowerCase().trim())
        : [];
      return !tags.includes("pending approval");
    });

    if (swimmers.length === 0) {
      return NextResponse.json({ swimmers: [], testDates: [] });
    }

    const swimmerIds = swimmers.map((s) => s.id);
    const paramMap = await resolveSwimParams(supabase, schoolId);
    const paramIds = Object.values(paramMap).filter(Boolean);

    let results = [];
    if (paramIds.length > 0) {
      for (let from = 0; ; from += 1000) {
        const { data: pageRows, error: resErr } = await supabase
          .from("assessment_results")
          .select("id, player_id, parameter_id, metric_value, recorded_at, event_id, assessment_events(event_date, title, notes)")
          .in("player_id", swimmerIds)
          .in("parameter_id", paramIds)
          .order("recorded_at", { ascending: false })
          .range(from, from + 999);
        if (resErr || !pageRows) break;
        results = results.concat(pageRows);
        if (pageRows.length < 1000) break;
      }
    }

    const codeByParamId = {};
    Object.entries(paramMap).forEach(([code, id]) => {
      codeByParamId[id] = code;
    });

    // Group results by player_id -> date (YYYY-MM-DD)
    const historyByPlayer = new Map();
    const allDatesMap = new Map(); // date -> label

    results.forEach((row) => {
      const code = codeByParamId[row.parameter_id];
      if (!code || row.metric_value === null || row.metric_value === undefined) return;
      const dateStr =
        row.assessment_events?.event_date ||
        String(row.recorded_at || "").slice(0, 10);
      if (!dateStr) return;

      const label =
        row.assessment_events?.notes &&
        !row.assessment_events.notes.startsWith("Recorded via")
          ? row.assessment_events.notes
          : "";

      if (!allDatesMap.has(dateStr) || (label && !allDatesMap.get(dateStr))) {
        allDatesMap.set(dateStr, label);
      }

      if (!historyByPlayer.has(row.player_id)) {
        historyByPlayer.set(row.player_id, new Map());
      }
      const pMap = historyByPlayer.get(row.player_id);
      if (!pMap.has(dateStr)) {
        pMap.set(dateStr, {
          date: dateStr,
          label,
          speed: null,
          stamina: null,
          breath_hold: null,
        });
      }
      const entry = pMap.get(dateStr);
      if (label && !entry.label) entry.label = label;
      const numVal = Number(row.metric_value);
      if (code === "swim_speed_sec" && entry.speed === null) entry.speed = numVal;
      if (code === "swim_stamina_m" && entry.stamina === null) entry.stamina = numVal;
      if (code === "swim_breath_hold_sec" && entry.breath_hold === null) entry.breath_hold = numVal;
    });

    const mappedSwimmers = swimmers.map((s) => {
      const dateEntries = Array.from(historyByPlayer.get(s.id)?.values() || []).sort((a, b) =>
        b.date.localeCompare(a.date)
      );
      return {
        id: s.id,
        name: s.name,
        grade_class: s.grade_class || null,
        gender: s.gender || null,
        batch: getBatchLabel(s.tags),
        inactive: s.status !== "active",
        photo_url: s.photo_url || null,
        history: dateEntries, // sorted newest -> oldest
      };
    });

    const testDates = Array.from(allDatesMap.entries())
      .map(([date, label]) => ({ date, label }))
      .sort((a, b) => b.date.localeCompare(a.date));

    return NextResponse.json({
      swimmers: mappedSwimmers,
      testDates,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load swimming test records." },
      { status: 500 }
    );
  }
}

// POST /api/admin/swimming/tests
// Body: { entries: [{ player_id, date, label?, speed?, stamina?, breath_hold? }] }
export async function POST(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: STAFF_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;
    const body = await request.json();
    const entries = Array.isArray(body?.entries) ? body.entries : [];

    if (entries.length === 0) {
      return NextResponse.json({ error: "No swimming test entries provided." }, { status: 400 });
    }

    // Verify all player_ids belong to this school
    const playerIds = Array.from(new Set(entries.map((e) => e.player_id).filter(Boolean)));
    const { data: validPlayers } = await supabase
      .from("players")
      .select("id")
      .eq("school_id", schoolId)
      .in("id", playerIds);
    const validPlayerSet = new Set((validPlayers || []).map((p) => p.id));

    const paramMap = await resolveSwimParams(supabase, schoolId);
    const eventCache = new Map(); // dateStr -> eventId
    let savedCount = 0;

    for (const item of entries) {
      if (!validPlayerSet.has(item.player_id)) continue;
      const dateStr = String(item.date || "").trim().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) continue;

      const speedSec =
        item.speed !== undefined && item.speed !== null && String(item.speed).trim() !== ""
          ? parseSwimTimeToSeconds(item.speed)
          : null;
      const staminaM =
        item.stamina !== undefined && item.stamina !== null && String(item.stamina).trim() !== ""
          ? parseFloat(item.stamina)
          : null;
      const breathSec =
        item.breath_hold !== undefined &&
        item.breath_hold !== null &&
        String(item.breath_hold).trim() !== ""
          ? parseSwimTimeToSeconds(item.breath_hold)
          : null;

      const metrics = [
        { code: "swim_speed_sec", val: speedSec },
        { code: "swim_stamina_m", val: Number.isFinite(staminaM) && staminaM >= 0 ? staminaM : null },
        { code: "swim_breath_hold_sec", val: breathSec },
      ].filter((m) => m.val !== null && paramMap[m.code]);

      if (metrics.length === 0) continue;

      // Get or create assessment_event for this date
      let eventId = eventCache.get(dateStr);
      if (!eventId) {
        const eventTitle = "Swimming Performance Test";
        const { data: existingEvent } = await supabase
          .from("assessment_events")
          .select("id, notes")
          .eq("school_id", schoolId)
          .eq("event_date", dateStr)
          .eq("sport", "swimming")
          .eq("title", eventTitle)
          .maybeSingle();

        if (existingEvent?.id) {
          eventId = existingEvent.id;
          if (item.label && item.label.trim() && item.label.trim() !== existingEvent.notes) {
            await supabase
              .from("assessment_events")
              .update({ notes: item.label.trim() })
              .eq("id", eventId);
          }
        } else {
          const { data: newEvent, error: evErr } = await supabase
            .from("assessment_events")
            .insert({
              school_id: schoolId,
              coach_id: context.coachId || null,
              event_date: dateStr,
              sport: "swimming",
              title: eventTitle,
              notes: item.label?.trim() || "",
            })
            .select("id")
            .single();
          if (evErr || !newEvent?.id) {
            return NextResponse.json(
              { error: evErr?.message || "Failed to create swimming test event." },
              { status: 500 }
            );
          }
          eventId = newEvent.id;
        }
        eventCache.set(dateStr, eventId);
      }

      // Remove any existing rows for this player + date + swimming metrics to prevent duplicates
      const metricParamIds = metrics.map((m) => paramMap[m.code]);
      const { data: sameDateEvents } = await supabase
        .from("assessment_events")
        .select("id")
        .eq("school_id", schoolId)
        .eq("event_date", dateStr);
      const sameDateEventIds = (sameDateEvents || []).map((e) => e.id);

      if (sameDateEventIds.length > 0) {
        await supabase
          .from("assessment_results")
          .delete()
          .eq("player_id", item.player_id)
          .in("event_id", sameDateEventIds)
          .in("parameter_id", metricParamIds);
      }

      const recordedTimestamp = `${dateStr}T12:00:00.000Z`;
      const rows = metrics.map((m) => ({
        event_id: eventId,
        player_id: item.player_id,
        parameter_id: paramMap[m.code],
        metric_value: m.val,
        coach_id: context.coachId || null,
        is_valid: true,
        recorded_at: recordedTimestamp,
      }));

      const { error: insErr } = await supabase.from("assessment_results").insert(rows);
      if (insErr) {
        return NextResponse.json({ error: insErr.message }, { status: 500 });
      }
      savedCount += 1;
    }

    return NextResponse.json({ success: true, savedCount });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to save swimming test entries." },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/swimming/tests?player_id=...&date=YYYY-MM-DD
export async function DELETE(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: STAFF_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;
    const { searchParams } = new URL(request.url);
    const playerId = searchParams.get("player_id");
    const dateStr = searchParams.get("date");

    if (!playerId || !dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return NextResponse.json(
        { error: "player_id and date (YYYY-MM-DD) are required." },
        { status: 400 }
      );
    }

    const { data: ownedPlayer } = await supabase
      .from("players")
      .select("id")
      .eq("id", playerId)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (!ownedPlayer) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const paramMap = await resolveSwimParams(supabase, schoolId);
    const paramIds = Object.values(paramMap).filter(Boolean);

    const { data: dateEvents } = await supabase
      .from("assessment_events")
      .select("id")
      .eq("school_id", schoolId)
      .eq("event_date", dateStr);
    const eventIds = (dateEvents || []).map((e) => e.id);

    if (eventIds.length > 0 && paramIds.length > 0) {
      await supabase
        .from("assessment_results")
        .delete()
        .eq("player_id", playerId)
        .in("event_id", eventIds)
        .in("parameter_id", paramIds);
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to delete swimming test record." },
      { status: 500 }
    );
  }
}
