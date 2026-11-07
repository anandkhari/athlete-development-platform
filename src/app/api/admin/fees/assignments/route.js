import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { classifyStudentFeeEligibility } from "@/lib/fees";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

const LIPS_DEFAULT_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

/**
 * GET /api/admin/fees/assignments
 * Fetch fee assignments for a school, optionally filtered by fee_structure_id or player_id.
 * If ?preview=true&fee_structure_id=..., computes a preview of eligible students for that structure.
 */
export async function GET(request) {
  try {
    const supabase = getAdminClient();
    const { searchParams } = new URL(request.url);

    const schoolId = searchParams.get("school_id") || LIPS_DEFAULT_SCHOOL_ID;
    const feeStructureId = searchParams.get("fee_structure_id");
    const playerId = searchParams.get("player_id");
    const isPreview = searchParams.get("preview") === "true";

    // If preview requested for a specific structure
    if (isPreview && feeStructureId) {
      const { data: structure, error: structErr } = await supabase
        .from("fee_structures")
        .select("*")
        .eq("id", feeStructureId)
        .eq("school_id", schoolId)
        .maybeSingle();

      if (structErr || !structure) {
        return NextResponse.json(
          { error: "Fee structure not found." },
          { status: 404 }
        );
      }

      // Fetch all active players for this school
      const { data: players, error: playersErr } = await supabase
        .from("players")
        .select("id, name, jersey_number, primary_sport, grade_class, tags, status")
        .eq("school_id", schoolId)
        .eq("status", "active")
        .order("name", { ascending: true });

      if (playersErr) {
        return NextResponse.json({ error: playersErr.message }, { status: 500 });
      }

      // Fetch existing assignments for this structure
      const { data: existingAssignments } = await supabase
        .from("student_fee_assignments")
        .select("*")
        .eq("school_id", schoolId)
        .eq("fee_structure_id", feeStructureId);

      const existingPlayerIds = new Set((existingAssignments || []).map((a) => a.player_id));

      const eligibleToAssign = [];
      const alreadyAssigned = [];
      let scholarshipExcluded = 0;
      let reviewRequired = 0;
      let mismatchedSport = 0;

      for (const p of players || []) {
        const eligibility = classifyStudentFeeEligibility(p.tags);

        if (eligibility.status === "scholarship") {
          scholarshipExcluded++;
          continue;
        }

        if (eligibility.status !== "standard") {
          reviewRequired++;
          continue;
        }

        // Match sport (or all sports)
        const sportMatches =
          structure.sport === "all" ||
          p.primary_sport?.toLowerCase() === structure.sport?.toLowerCase();

        if (!sportMatches) {
          mismatchedSport++;
          continue;
        }

        const studentInfo = {
          player_id: p.id,
          name: p.name,
          student_id: p.jersey_number
            ? `LIPS-${String(p.jersey_number).padStart(4, "0")}`
            : `LIPS-${p.id.slice(0, 4).toUpperCase()}`,
          primary_sport: p.primary_sport,
          batch: eligibility.label,
          default_amount: structure.default_amount,
        };

        if (existingPlayerIds.has(p.id)) {
          const assign = existingAssignments.find((a) => a.player_id === p.id);
          alreadyAssigned.push({
            ...studentInfo,
            assignment_id: assign.id,
            custom_amount: assign.custom_amount,
            effective_from: assign.effective_from,
            effective_until: assign.effective_until,
          });
        } else {
          eligibleToAssign.push(studentInfo);
        }
      }

      return NextResponse.json({
        preview: true,
        structure: {
          id: structure.id,
          name: structure.name,
          sport: structure.sport,
          default_amount: structure.default_amount,
          billing_type: structure.billing_type,
          effective_from: structure.effective_from,
          effective_until: structure.effective_until,
        },
        eligible_to_assign: eligibleToAssign,
        already_assigned: alreadyAssigned,
        summary: {
          to_assign_count: eligibleToAssign.length,
          already_assigned_count: alreadyAssigned.length,
          scholarship_excluded: scholarshipExcluded,
          review_required: reviewRequired,
          mismatched_sport: mismatchedSport,
        },
      });
    }

    // Standard list query
    let query = supabase
      .from("student_fee_assignments")
      .select(`
        id,
        school_id,
        player_id,
        fee_structure_id,
        custom_amount,
        effective_from,
        effective_until,
        notes,
        created_at
      `)
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false });

    if (feeStructureId) {
      query = query.eq("fee_structure_id", feeStructureId);
    }

    if (playerId) {
      query = query.eq("player_id", playerId);
    }

    const { data: assignments, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Enhance with player and structure names
    const playerIds = Array.from(new Set((assignments || []).map((a) => a.player_id)));
    const structureIds = Array.from(new Set((assignments || []).map((a) => a.fee_structure_id)));

    const [{ data: players }, { data: structures }] = await Promise.all([
      playerIds.length > 0
        ? supabase.from("players").select("id, name, jersey_number, primary_sport, tags").in("id", playerIds)
        : { data: [] },
      structureIds.length > 0
        ? supabase.from("fee_structures").select("id, name, sport, default_amount, billing_type, is_active").in("id", structureIds)
        : { data: [] },
    ]);

    const playerMap = new Map((players || []).map((p) => [p.id, p]));
    const structMap = new Map((structures || []).map((s) => [s.id, s]));

    const enriched = (assignments || []).map((a) => {
      const p = playerMap.get(a.player_id);
      const s = structMap.get(a.fee_structure_id);
      return {
        ...a,
        player_name: p?.name || "Unknown",
        player_sport: p?.primary_sport,
        student_id: p?.jersey_number
          ? `LIPS-${String(p.jersey_number).padStart(4, "0")}`
          : `LIPS-${a.player_id.slice(0, 4).toUpperCase()}`,
        structure_name: s?.name || "Unknown Structure",
        structure_sport: s?.sport,
        structure_default_amount: s?.default_amount,
        structure_is_active: s?.is_active,
        effective_amount: a.custom_amount !== null ? a.custom_amount : s?.default_amount,
      };
    });

    return NextResponse.json({ data: enriched });
  } catch (err) {
    console.error("GET /api/admin/fees/assignments error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch fee assignments." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/fees/assignments
 * Assigns fee structure(s) to eligible Standard students.
 * Supports:
 * - action = 'assign_structure': Assigns 1 structure to all eligible matching Standard students
 * - action = 'sync_all_active': Assigns all active fee structures to their matching eligible Standard students
 * - action = 'assign_single': Assigns 1 structure to 1 student with optional custom_amount
 * Supports preview=true to inspect before writing.
 */
export async function POST(request) {
  try {
    const supabase = getAdminClient();
    const body = await request.json();

    const schoolId = body.school_id || body.schoolId || LIPS_DEFAULT_SCHOOL_ID;
    const action = body.action || "assign_structure";
    const feeStructureId = body.fee_structure_id || body.feeStructureId;
    const playerId = body.player_id || body.playerId;
    const customAmount = body.custom_amount !== undefined && body.custom_amount !== null && body.custom_amount !== ""
      ? Number(body.custom_amount)
      : null;
    const isPreview = Boolean(body.preview);
    const notes = body.notes || "Standard programme fee assignment";

    // Fetch active fee structures for this school
    let structureQuery = supabase
      .from("fee_structures")
      .select("*")
      .eq("school_id", schoolId)
      .eq("is_active", true);

    if (feeStructureId) {
      structureQuery = structureQuery.eq("id", feeStructureId);
    }

    const { data: structures, error: structErr } = await structureQuery;

    if (structErr || !structures || structures.length === 0) {
      return NextResponse.json(
        { error: "No active fee structures found matching criteria." },
        { status: 404 }
      );
    }

    // Fetch active players in this school
    let playerQuery = supabase
      .from("players")
      .select("id, name, jersey_number, primary_sport, tags, status")
      .eq("school_id", schoolId)
      .eq("status", "active");

    if (playerId) {
      playerQuery = playerQuery.eq("id", playerId);
    }

    const { data: players, error: playersErr } = await playerQuery;

    if (playersErr || !players) {
      return NextResponse.json({ error: playersErr?.message || "Failed to fetch players." }, { status: 500 });
    }

    // Fetch existing assignments to prevent duplicates
    const { data: existingAssignments } = await supabase
      .from("student_fee_assignments")
      .select("id, player_id, fee_structure_id, custom_amount, effective_from, effective_until")
      .eq("school_id", schoolId);

    const existingKeySet = new Set(
      (existingAssignments || []).map((a) => `${a.player_id}::${a.fee_structure_id}`)
    );

    const assignmentsToInsert = [];
    const skippedAlreadyAssigned = [];
    let scholarshipExcluded = 0;
    let reviewRequired = 0;
    let mismatchedSport = 0;

    for (const p of players) {
      const eligibility = classifyStudentFeeEligibility(p.tags);

      // Strictly exclude Scholarship and Review Required
      if (eligibility.status === "scholarship") {
        scholarshipExcluded++;
        continue;
      }
      if (eligibility.status !== "standard") {
        reviewRequired++;
        continue;
      }

      // Check matching structures
      for (const s of structures) {
        const sportMatches =
          s.sport === "all" ||
          p.primary_sport?.toLowerCase() === s.sport?.toLowerCase();

        if (!sportMatches) {
          mismatchedSport++;
          continue;
        }

        const key = `${p.id}::${s.id}`;
        if (existingKeySet.has(key)) {
          skippedAlreadyAssigned.push({
            player_id: p.id,
            name: p.name,
            structure_name: s.name,
            sport: s.sport,
          });
          continue;
        }

        assignmentsToInsert.push({
          school_id: schoolId,
          player_id: p.id,
          fee_structure_id: s.id,
          custom_amount: playerId ? customAmount : null,
          effective_from: s.effective_from || new Date().toISOString().split("T")[0],
          effective_until: s.effective_until || null,
          notes: `${notes} (${s.name})`,
        });
      }
    }

    // If preview mode, return without writing
    if (isPreview) {
      return NextResponse.json({
        preview: true,
        to_assign_count: assignmentsToInsert.length,
        already_assigned_count: skippedAlreadyAssigned.length,
        scholarship_excluded: scholarshipExcluded,
        review_required: reviewRequired,
        assignments_to_insert: assignmentsToInsert,
        skipped_already_assigned: skippedAlreadyAssigned,
      });
    }

    // Commit to database
    let insertedData = [];
    if (assignmentsToInsert.length > 0) {
      const { data, error: insertError } = await supabase
        .from("student_fee_assignments")
        .insert(assignmentsToInsert)
        .select();

      if (insertError) {
        console.error("student_fee_assignments insert error:", insertError);
        return NextResponse.json({ error: insertError.message }, { status: 500 });
      }
      insertedData = data || [];
    }

    return NextResponse.json({
      success: true,
      assigned_count: insertedData.length,
      already_assigned_count: skippedAlreadyAssigned.length,
      scholarship_excluded: scholarshipExcluded,
      review_required: reviewRequired,
      message: `Successfully linked ${insertedData.length} eligible Standard students to fee structures (${scholarshipExcluded} Scholarship students preserved/excluded).`,
      data: insertedData,
    });
  } catch (err) {
    console.error("POST /api/admin/fees/assignments error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to assign fee structures." },
      { status: 500 }
    );
  }
}
