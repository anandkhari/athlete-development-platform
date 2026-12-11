import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, STAFF_ROLES } from "@/lib/server/authContext";

const MEASURED_CODES = [
  "height_cm",
  "weight_kg",
  "bmi",
  "sprint_20m",
  "agility_t_test",
  "endurance_level",
  "endurance_distance",
  "strength_pushups",
  "strength_core_hold",
  "dribbling",
  "passing",
  "speed",
  "stamina",
  "tackle",
  "ball_control",
  "shoot",
  "strength",
  "acceleration",
  "breath_hold",
  "swim_speed_sec",
  "swim_stamina_m",
  "swim_breath_hold_sec",
];

/**
 * Dynamically resolves assessment_parameters UUIDs for the target school (multi-tenant safe).
 * Auto-creates the global swimming `breath_hold` parameter if it has not been seeded yet.
 */
async function resolveParamMapForSchool(supabase, schoolId) {
  const { data: params } = await supabase
    .from("assessment_parameters")
    .select("id, code, school_id")
    .in("code", MEASURED_CODES)
    .or(`school_id.eq.${schoolId},school_id.is.null`);

  const map = {};
  // Prefer institution-specific parameter if both global (school_id IS NULL) and school-specific exist
  (params || []).forEach((p) => {
    if (!map[p.code] || p.school_id === schoolId) {
      map[p.code] = p.id;
    }
  });

  const autoSwimParams = [
    {
      code: "breath_hold",
      name: "Breath Hold",
      sport: "swimming",
      category: "fitness",
      unit: "rating_1_10",
      input_type: "rating_scale",
      validation_rules: { min: 1, max: 10 },
      ranking_direction: "higher_is_better",
      display_order: 600,
    },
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

  for (const def of autoSwimParams) {
    if (!map[def.code]) {
      const { data: inserted, error: insErr } = await supabase
        .from("assessment_parameters")
        .insert({
          school_id: null,
          is_active: true,
          ...def,
        })
        .select("id")
        .single();
      if (insErr) {
        console.error(`Failed to seed assessment_parameter ${def.code}:`, insErr.message);
      } else if (inserted?.id) {
        map[def.code] = inserted.id;
      }
    }
  }

  return map;
}

export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: STAFF_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const playerId = searchParams.get("player_id");

    if (!playerId) {
      return NextResponse.json({ error: "player_id is required" }, { status: 400 });
    }

    // Verify player belongs to caller's institution
    const { data: ownedPlayer } = await supabase
      .from("players")
      .select("id")
      .eq("id", playerId)
      .eq("school_id", context.schoolId)
      .maybeSingle();

    if (!ownedPlayer) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const { data: results, error } = await supabase
      .from("assessment_results")
      .select("*, assessment_parameters(*), assessment_events(*)")
      .eq("player_id", playerId)
      .order("recorded_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: "Failed to fetch measurements" }, { status: 500 });
    }

    return NextResponse.json({ data: results || [] });
  } catch (err) {
    return NextResponse.json({ error: "Failed to fetch measurements" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: STAFF_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;
    const body = await request.json();

    const items = Array.isArray(body.items) ? body.items : [body];
    if (!items.length) {
      return NextResponse.json({ error: "No measurement data provided" }, { status: 400 });
    }

    // Multi-tenant dynamic lookup of assessment_parameters for this school
    const paramIdsByCode = await resolveParamMapForSchool(supabase, schoolId);
    const recordedResults = [];

    for (const item of items) {
      const {
        player_id,
        height_cm,
        weight_kg,
        sprint_20m,
        agility_t_test,
        endurance_level,
        endurance_distance,
        strength_pushups,
        strength_core_hold,
        dribbling,
        passing,
        speed,
        stamina,
        tackle,
        ball_control,
        shoot,
        strength,
        acceleration,
        breath_hold,
        swim_speed_sec,
        swim_stamina_m,
        swim_breath_hold_sec,
        measurement_date,
        coach_id,
        notes,
      } = item;

      if (!player_id) continue;

      // 1. Verify player exists AND strictly belongs to caller's institution
      const { data: player, error: pErr } = await supabase
        .from("players")
        .select("id, school_id, primary_sport, name")
        .eq("id", player_id)
        .eq("school_id", schoolId)
        .maybeSingle();

      if (pErr || !player) {
        continue;
      }

      const dateStr = measurement_date || new Date().toISOString().split("T")[0];
      const sport = player.primary_sport || "football";

      // 2. Find or create an assessment_event for this date & school
      const eventTitle = "Physical & Anthropometric Measurements";
      let eventId = null;

      const { data: existingEvent } = await supabase
        .from("assessment_events")
        .select("id")
        .eq("school_id", schoolId)
        .eq("event_date", dateStr)
        .eq("title", eventTitle)
        .maybeSingle();

      if (existingEvent?.id) {
        eventId = existingEvent.id;
      } else {
        const { data: newEvent, error: evErr } = await supabase
          .from("assessment_events")
          .insert({
            school_id: schoolId,
            coach_id: coach_id || context.coachId || null,
            event_date: dateStr,
            sport,
            title: eventTitle,
            notes: notes || "Recorded via Student Profile Measurement Form",
          })
          .select("id")
          .single();

        if (evErr) {
          return NextResponse.json({ error: "Failed to create assessment event" }, { status: 500 });
        }
        eventId = newEvent.id;
      }

      // 3. Prepare parameters to insert using dynamic school parameter IDs
      const rowsToInsert = [];
      const effectiveCoachId = coach_id || context.coachId || null;

      const parsedHeight =
        height_cm !== undefined && height_cm !== null && height_cm !== ""
          ? parseFloat(height_cm)
          : null;
      const parsedWeight =
        weight_kg !== undefined && weight_kg !== null && weight_kg !== ""
          ? parseFloat(weight_kg)
          : null;

      if (parsedHeight !== null && !isNaN(parsedHeight) && paramIdsByCode.height_cm) {
        rowsToInsert.push({
          event_id: eventId,
          player_id: player.id,
          parameter_id: paramIdsByCode.height_cm,
          metric_value: parsedHeight,
          coach_id: effectiveCoachId,
          is_valid: true,
          recorded_at: new Date().toISOString(),
        });
      }

      if (parsedWeight !== null && !isNaN(parsedWeight) && paramIdsByCode.weight_kg) {
        rowsToInsert.push({
          event_id: eventId,
          player_id: player.id,
          parameter_id: paramIdsByCode.weight_kg,
          metric_value: parsedWeight,
          coach_id: effectiveCoachId,
          is_valid: true,
          recorded_at: new Date().toISOString(),
        });
      }

      if (
        parsedHeight !== null &&
        parsedWeight !== null &&
        parsedHeight > 0 &&
        parsedWeight > 0 &&
        paramIdsByCode.bmi
      ) {
        const heightM = parsedHeight / 100;
        const bmiVal = parseFloat((parsedWeight / (heightM * heightM)).toFixed(1));
        let bmiStatus = "Normal";
        if (bmiVal < 18.5) bmiStatus = "Underweight";
        else if (bmiVal < 25) bmiStatus = "Normal";
        else if (bmiVal < 30) bmiStatus = "Overweight";
        else bmiStatus = "Obese";

        rowsToInsert.push({
          event_id: eventId,
          player_id: player.id,
          parameter_id: paramIdsByCode.bmi,
          metric_value: bmiVal,
          metric_text: bmiStatus,
          coach_id: effectiveCoachId,
          is_valid: true,
          recorded_at: new Date().toISOString(),
        });
      }

      const additionalParams = [
        { key: "sprint_20m", val: sprint_20m },
        { key: "agility_t_test", val: agility_t_test },
        { key: "endurance_level", val: endurance_level },
        { key: "endurance_distance", val: endurance_distance },
        { key: "strength_pushups", val: strength_pushups },
        { key: "strength_core_hold", val: strength_core_hold },
        { key: "dribbling", val: dribbling },
        { key: "passing", val: passing },
        { key: "speed", val: speed },
        { key: "stamina", val: stamina },
        { key: "tackle", val: tackle },
        { key: "ball_control", val: ball_control },
        { key: "shoot", val: shoot },
        { key: "strength", val: strength },
        { key: "acceleration", val: acceleration },
        { key: "breath_hold", val: breath_hold },
        { key: "swim_speed_sec", val: swim_speed_sec },
        { key: "swim_stamina_m", val: swim_stamina_m },
        { key: "swim_breath_hold_sec", val: swim_breath_hold_sec },
      ];

      const recordedTimestamp = `${dateStr}T${new Date().toISOString().split("T")[1]}`;

      for (const ap of additionalParams) {
        const paramId = paramIdsByCode[ap.key];
        if (paramId && ap.val !== undefined && ap.val !== null && ap.val !== "") {
          const num = parseFloat(ap.val);
          if (!isNaN(num)) {
            rowsToInsert.push({
              event_id: eventId,
              player_id: player.id,
              parameter_id: paramId,
              metric_value: num,
              coach_id: effectiveCoachId,
              is_valid: true,
              recorded_at: recordedTimestamp,
            });
          }
        }
      }

      if (rowsToInsert.length > 0) {
        const paramIds = rowsToInsert.map((r) => r.parameter_id);
        await supabase
          .from("assessment_results")
          .delete()
          .eq("event_id", eventId)
          .eq("player_id", player.id)
          .in("parameter_id", paramIds);

        const { error: insErr } = await supabase.from("assessment_results").insert(rowsToInsert);
        if (insErr) {
          return NextResponse.json({ error: "Failed to save assessment results" }, { status: 500 });
        }
        recordedResults.push({ player_id: player.id, name: player.name, count: rowsToInsert.length });
      }

      const hasPhysicalTest = [
        sprint_20m,
        agility_t_test,
        endurance_level,
        endurance_distance,
        strength_pushups,
        strength_core_hold,
      ].some((v) => v !== undefined && v !== null && v !== "");

      if (hasPhysicalTest) {
        await supabase.from("physical_tests_monthly").insert({
          player_id: player.id,
          test_date: dateStr,
          sprint_20m: sprint_20m ? parseFloat(sprint_20m) : null,
          agility_t_test: agility_t_test ? parseFloat(agility_t_test) : null,
          endurance_level: endurance_level ? parseInt(endurance_level, 10) : null,
          endurance_distance: endurance_distance ? parseFloat(endurance_distance) : null,
          strength_pushups: strength_pushups ? parseInt(strength_pushups, 10) : null,
          strength_core_hold: strength_core_hold ? parseInt(strength_core_hold, 10) : null,
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Successfully saved measurements for ${recordedResults.length} student(s)`,
      data: recordedResults,
    });
  } catch (err) {
    return NextResponse.json({ error: "Failed to process measurements" }, { status: 500 });
  }
}
