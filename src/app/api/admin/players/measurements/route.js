import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

// Assessment parameter IDs configured in Supabase
const PARAM_IDS = {
  height_cm: "4e0cbf0f-b6f9-407f-a9d8-5b67fac5b5b1",
  weight_kg: "551ad2cb-4c57-4ba5-ae04-84ce90dddc67",
  bmi: "4274b141-bf7c-4848-974c-870b95d54074",
  sprint_20m: "6932d521-0681-453a-a443-bc80dd539730",
  agility_t_test: "d4b7a4d3-0880-41c3-ac54-f6ad5050de4f",
  endurance_level: "76ff528e-1b3b-482f-a703-b5c522f3fcdc",
  endurance_distance: "215bdab0-bfc1-4baf-b017-e974a0d1c4dd",
  strength_pushups: "ea0564d9-1995-477b-9c4a-ff1f31e75ea0",
  strength_core_hold: "b03d324f-ac03-494e-804b-abd4b2dc5dfc",
};

export async function GET(request) {
  try {
    const supabase = getAdminClient();
    const { searchParams } = new URL(request.url);
    const playerId = searchParams.get("player_id");

    if (!playerId) {
      return NextResponse.json({ error: "player_id is required" }, { status: 400 });
    }

    const { data: results, error } = await supabase
      .from("assessment_results")
      .select("*, assessment_parameters(*), assessment_events(*)")
      .eq("player_id", playerId)
      .order("recorded_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: results || [] });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to fetch measurements" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const supabase = getAdminClient();
    const body = await request.json();

    // Support single player payload or batch items array
    const items = Array.isArray(body.items) ? body.items : [body];

    if (!items.length) {
      return NextResponse.json({ error: "No measurement data provided" }, { status: 400 });
    }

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
        measurement_date,
        coach_id,
        notes,
      } = item;

      if (!player_id) continue;

      // 1. Fetch player to get school_id and primary_sport
      const { data: player, error: pErr } = await supabase
        .from("players")
        .select("id, school_id, primary_sport, name")
        .eq("id", player_id)
        .single();

      if (pErr || !player) {
        console.error("Player lookup failed:", pErr);
        continue;
      }

      const dateStr = measurement_date || new Date().toISOString().split("T")[0];
      const schoolId = player.school_id;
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
            coach_id: coach_id || null,
            event_date: dateStr,
            sport: sport,
            title: eventTitle,
            notes: notes || "Recorded via Student Profile Measurement Form",
          })
          .select("id")
          .single();

        if (evErr) {
          return NextResponse.json({ error: "Failed to create assessment event: " + evErr.message }, { status: 500 });
        }
        eventId = newEvent.id;
      }

      // 3. Prepare parameters to insert
      const rowsToInsert = [];

      const parsedHeight = height_cm !== undefined && height_cm !== null && height_cm !== "" ? parseFloat(height_cm) : null;
      const parsedWeight = weight_kg !== undefined && weight_kg !== null && weight_kg !== "" ? parseFloat(weight_kg) : null;

      // Height
      if (parsedHeight !== null && !isNaN(parsedHeight)) {
        rowsToInsert.push({
          event_id: eventId,
          player_id: player.id,
          parameter_id: PARAM_IDS.height_cm,
          metric_value: parsedHeight,
          coach_id: coach_id || null,
          is_valid: true,
          recorded_at: new Date().toISOString(),
        });
      }

      // Weight
      if (parsedWeight !== null && !isNaN(parsedWeight)) {
        rowsToInsert.push({
          event_id: eventId,
          player_id: player.id,
          parameter_id: PARAM_IDS.weight_kg,
          metric_value: parsedWeight,
          coach_id: coach_id || null,
          is_valid: true,
          recorded_at: new Date().toISOString(),
        });
      }

      // BMI
      if (parsedHeight !== null && parsedWeight !== null && parsedHeight > 0 && parsedWeight > 0) {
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
          parameter_id: PARAM_IDS.bmi,
          metric_value: bmiVal,
          metric_text: bmiStatus,
          coach_id: coach_id || null,
          is_valid: true,
          recorded_at: new Date().toISOString(),
        });
      }

      // Fitness & Athletic Capacity Parameters
      const additionalParams = [
        { key: "sprint_20m", paramId: PARAM_IDS.sprint_20m, val: sprint_20m },
        { key: "agility_t_test", paramId: PARAM_IDS.agility_t_test, val: agility_t_test },
        { key: "endurance_level", paramId: PARAM_IDS.endurance_level, val: endurance_level },
        { key: "endurance_distance", paramId: PARAM_IDS.endurance_distance, val: endurance_distance },
        { key: "strength_pushups", paramId: PARAM_IDS.strength_pushups, val: strength_pushups },
        { key: "strength_core_hold", paramId: PARAM_IDS.strength_core_hold, val: strength_core_hold },
      ];

      for (const ap of additionalParams) {
        if (ap.val !== undefined && ap.val !== null && ap.val !== "") {
          const num = parseFloat(ap.val);
          if (!isNaN(num)) {
            rowsToInsert.push({
              event_id: eventId,
              player_id: player.id,
              parameter_id: ap.paramId,
              metric_value: num,
              coach_id: coach_id || null,
              is_valid: true,
              recorded_at: new Date().toISOString(),
            });
          }
        }
      }

      if (rowsToInsert.length > 0) {
        // Delete any existing entries for these exact parameters in this event for this student to prevent duplicates
        const paramIds = rowsToInsert.map((r) => r.parameter_id);
        await supabase
          .from("assessment_results")
          .delete()
          .eq("event_id", eventId)
          .eq("player_id", player.id)
          .in("parameter_id", paramIds);

        // Insert fresh values
        const { error: insErr } = await supabase.from("assessment_results").insert(rowsToInsert);
        if (insErr) {
          console.error("Error inserting assessment results:", insErr);
          return NextResponse.json({ error: insErr.message }, { status: 500 });
        }
        recordedResults.push({ player_id: player.id, name: player.name, count: rowsToInsert.length });
      }

      // Also record in physical_tests_monthly if fitness parameters are present
      const hasPhysicalTest = [sprint_20m, agility_t_test, endurance_level, endurance_distance, strength_pushups, strength_core_hold].some(
        (v) => v !== undefined && v !== null && v !== ""
      );
      if (hasPhysicalTest) {
        const { error: ptErr } = await supabase.from("physical_tests_monthly").insert({
          player_id: player.id,
          test_date: dateStr,
          sprint_20m: sprint_20m ? parseFloat(sprint_20m) : null,
          agility_t_test: agility_t_test ? parseFloat(agility_t_test) : null,
          endurance_level: endurance_level ? parseInt(endurance_level, 10) : null,
          endurance_distance: endurance_distance ? parseFloat(endurance_distance) : null,
          strength_pushups: strength_pushups ? parseInt(strength_pushups, 10) : null,
          strength_core_hold: strength_core_hold ? parseInt(strength_core_hold, 10) : null,
        });
        if (ptErr) {
          console.warn("physical_tests_monthly insert notice:", ptErr.message);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Successfully saved measurements for ${recordedResults.length} student(s)`,
      data: recordedResults,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to process measurements" }, { status: 500 });
  }
}
