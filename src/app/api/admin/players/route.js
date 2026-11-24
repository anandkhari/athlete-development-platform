import { NextResponse } from "next/server";
import { getPlayerDeletionImpact, removePlayerPhoto } from "@/lib/server/playerDeletion";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES, STAFF_ROLES } from "@/lib/server/authContext";

// GET /api/admin/players
export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: STAFF_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const schoolId = context.schoolId;

    if (id) {
      const { data: player, error } = await supabase
        .from("players")
        .select("*, institutions(id, name, institution_code, institution_type, city, district, logo_url)")
        .eq("id", id)
        .eq("school_id", schoolId)
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }

      // Parallel fetch all associated records from Supabase
      const [attRes, techRes, qualRes, physRes, unifiedRes, assessRes, coachesRes, paymentsRes, chargesRes] = await Promise.all([
        supabase
          .from("session_attendance")
          .select("id, present, created_at, session_id, sessions(id, session_date, session_type, notes, coach_id, coaches(id, name))")
          .eq("player_id", id),
        supabase
          .from("session_technical_skills")
          .select("*, sessions(id, session_date, session_type)")
          .eq("player_id", id),
        supabase
          .from("session_qualitative_ratings")
          .select("*, sessions(id, session_date, session_type)")
          .eq("player_id", id),
        supabase
          .from("physical_tests_monthly")
          .select("*")
          .eq("player_id", id)
          .order("test_date", { ascending: true }),
        supabase
          .from("v_unified_assessment_results")
          .select("*")
          .eq("player_id", id)
          .order("assessment_date", { ascending: false }),
        supabase
          .from("assessment_results")
          .select("*, assessment_parameters(*), assessment_events(*)")
          .eq("player_id", id)
          .order("created_at", { ascending: false }),
        supabase
          .from("coaches")
          .select("id, name, email, created_at")
          .eq("school_id", player.school_id),
        supabase
          .from("student_fee_payments")
          .select("*")
          .eq("player_id", id)
          .order("received_on", { ascending: false })
          .order("created_at", { ascending: false }),
        supabase
          .from("student_fee_charges")
          .select("*")
          .eq("player_id", id)
          .eq("status", "active")
          .order("billing_period", { ascending: false })
          .order("created_at", { ascending: false }),
      ]);

      const rawPayments = paymentsRes.data || [];
      const charges = chargesRes.data || [];

      // Parse and enrich payments
      const payments = rawPayments.map((p) => {
        let meta = {};
        let plainNotes = p.notes || "";
        try {
          if (p.notes && p.notes.startsWith("{")) {
            meta = JSON.parse(p.notes);
            plainNotes = meta.original_notes || "";
          }
        } catch {}

        const targetMonth = meta.billing_period || (p.received_on ? p.received_on.slice(0, 7) + "-01" : "2026-10-01");
        const monthDate = new Date(targetMonth);
        const monthLabel = !isNaN(monthDate.getTime())
          ? monthDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })
          : targetMonth;

        return {
          ...p,
          billing_period: targetMonth,
          month_label: monthLabel,
          plain_notes: plainNotes,
          audit_trail: meta.audit_trail || [],
          voided_at: meta.voided_at || null,
          void_reason: meta.void_reason || null,
          is_voided: p.status === "voided" || p.status === "refunded",
        };
      });

      const activePayments = payments.filter((p) => p.status === "received");
      const totalPaid = activePayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const totalCharges = charges.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
      const balance = totalCharges - totalPaid;

      const tags = Array.isArray(player.tags) ? player.tags.map((t) => String(t).toLowerCase()) : [];
      const isScholarship = tags.some((t) => t.includes("scholarship"));

      let feeStatus = "unbilled";
      if (isScholarship) {
        feeStatus = "scholarship";
      } else if (totalCharges === 0 && totalPaid === 0) {
        feeStatus = "unbilled";
      } else if (balance === 0 && totalCharges > 0) {
        feeStatus = "settled";
      } else if (balance < 0) {
        feeStatus = "credit";
      } else {
        feeStatus = "due";
      }

      // Build Month-by-Month breakdown matrix
      const monthsSet = new Set();
      charges.forEach((c) => {
        if (c.billing_period) monthsSet.add(c.billing_period.slice(0, 7));
      });
      activePayments.forEach((p) => {
        if (p.billing_period) monthsSet.add(p.billing_period.slice(0, 7));
      });
      // Ensure at least October 2026 is visible
      monthsSet.add("2026-10");

      const sortedMonths = Array.from(monthsSet).sort().reverse();
      const monthlyBreakdown = sortedMonths.map((mStr) => {
        const mDate = new Date(`${mStr}-01`);
        const label = !isNaN(mDate.getTime())
          ? mDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })
          : mStr;

        const monthCharges = charges.filter((c) => c.billing_period && c.billing_period.startsWith(mStr));
        const monthDemanded = monthCharges.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);

        const monthPayments = activePayments.filter((p) => p.billing_period && p.billing_period.startsWith(mStr));
        const monthPaid = monthPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

        let status = "unpaid";
        if (isScholarship) {
          status = "scholarship";
        } else if (monthDemanded === 0 && monthPaid === 0) {
          status = "unbilled";
        } else if (monthPaid >= monthDemanded && monthDemanded > 0) {
          status = "paid";
        } else if (monthPaid > 0 && monthPaid < monthDemanded) {
          status = "partially_paid";
        } else if (monthPaid > monthDemanded) {
          status = "credit";
        } else {
          status = "unpaid";
        }

        return {
          month: mStr,
          billing_period: `${mStr}-01`,
          month_label: label,
          demanded: monthDemanded,
          paid: monthPaid,
          outstanding: Math.max(0, monthDemanded - monthPaid),
          status,
          payments: monthPayments,
          has_charges: monthCharges.length > 0,
        };
      });

      return NextResponse.json({
        data: {
          ...player,
          attendance: attRes.data || [],
          technical_skills: techRes.data || [],
          qualitative_ratings: qualRes.data || [],
          physical_tests: physRes.data || [],
          unified_assessments: unifiedRes.data || [],
          assessment_results: assessRes.data || [],
          coaches: coachesRes.data || [],
          payments,
          charges,
          total_paid: totalPaid,
          total_charges: totalCharges,
          balance,
          fee_status: feeStatus,
          monthly_breakdown: monthlyBreakdown,
        },
      });
    }

    let query = supabase
      .from("players")
      .select("*, institutions(id, name, institution_code, institution_type)")
      .order("name", { ascending: true });

    let paymentsQuery = supabase
      .from("student_fee_payments")
      .select("player_id, amount")
      .eq("status", "received");

    let chargesQuery = supabase
      .from("student_fee_charges")
      .select("player_id, amount")
      .eq("status", "active");

    if (schoolId && schoolId !== "all") {
      query = query.eq("school_id", schoolId);
      paymentsQuery = paymentsQuery.eq("school_id", schoolId);
      chargesQuery = chargesQuery.eq("school_id", schoolId);
    }

    const [playersResult, paymentsResult, chargesResult, measurementsResult] = await Promise.all([
      query,
      paymentsQuery,
      chargesQuery,
      supabase
        .from("assessment_results")
        .select("player_id, metric_value, recorded_at, assessment_parameters!inner(code)")
        .in("assessment_parameters.code", ["height_cm", "weight_kg", "bmi"])
        .order("recorded_at", { ascending: false }),
    ]);

    if (playersResult.error) {
      return NextResponse.json({ error: playersResult.error.message }, { status: 500 });
    }

    // Map latest physical measurements (height_cm, weight_kg, bmi) by player_id
    const measurementsMap = {};
    (measurementsResult?.data || []).forEach((row) => {
      const code = row.assessment_parameters?.code;
      if (!code || !row.player_id) return;
      if (!measurementsMap[row.player_id]) {
        measurementsMap[row.player_id] = {};
      }
      if (measurementsMap[row.player_id][code] === undefined && row.metric_value !== null) {
        measurementsMap[row.player_id][code] = Number(row.metric_value);
      }
    });

    // Map aggregated total_paid by player_id
    const totalsMap = {};
    (paymentsResult.data || []).forEach((p) => {
      totalsMap[p.player_id] = (totalsMap[p.player_id] || 0) + (Number(p.amount) || 0);
    });

    // Map aggregated total_charges by player_id
    const chargesMap = {};
    (chargesResult.data || []).forEach((c) => {
      chargesMap[c.player_id] = (chargesMap[c.player_id] || 0) + (Number(c.amount) || 0);
    });

    const enrichedPlayers = (playersResult.data || []).map((player) => {
      const total_charges = chargesMap[player.id] || 0;
      const total_paid = totalsMap[player.id] || 0;
      const balance = total_charges - total_paid;

      const tags = Array.isArray(player.tags) ? player.tags.map((t) => String(t).toLowerCase()) : [];
      const isScholarship = tags.some((t) => t.includes("scholarship"));

      let fee_status = "unbilled";
      if (isScholarship) {
        fee_status = "scholarship";
      } else if (total_charges === 0 && total_paid === 0) {
        fee_status = "unbilled";
      } else if (balance === 0 && total_charges > 0) {
        fee_status = "settled";
      } else if (balance < 0) {
        fee_status = "credit";
      } else {
        fee_status = "due";
      }

      const latestMeasurements = measurementsMap[player.id] || {};
      const height_cm = latestMeasurements.height_cm ?? player.height_cm ?? null;
      const weight_kg = latestMeasurements.weight_kg ?? player.weight_kg ?? null;
      const bmi =
        latestMeasurements.bmi ??
        (height_cm && weight_kg && height_cm > 0
          ? Number((weight_kg / ((height_cm / 100) * (height_cm / 100))).toFixed(1))
          : null);

      return {
        ...player,
        height_cm,
        weight_kg,
        bmi,
        total_paid,
        total_charges,
        balance,
        fee_status,
      };
    });

    return NextResponse.json({ data: enrichedPlayers });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to fetch players" }, { status: 500 });
  }
}

// POST /api/admin/players (Create Student / Athlete)
export async function POST(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();

    const {
      name,
      school_id: requestedSchoolId,
      email,
      jersey_number,
      position,
      date_of_birth,
      photo_url,
      gender,
      blood_group,
      medical_notes,
      grade_class,
      status = "active",
      guardian_name,
      guardian_relation = "Father",
      guardian_phone,
      guardian_email,
      emergency_phone,
      address_line,
      city,
      postal_code,
      primary_sport = "football",
      tags = [],
    } = body;

    // Strictly lock school_id to caller's institution (only super_admin may specify another school_id)
    const school_id =
      context.isSuperAdmin && requestedSchoolId ? requestedSchoolId : context.schoolId;

    // Validation
    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Student/Athlete name is required." }, { status: 400 });
    }

    if (!school_id) {
      return NextResponse.json({ error: "Please select an institution." }, { status: 400 });
    }

    // Verify school_id exists
    const { data: instExists } = await supabase
      .from("institutions")
      .select("id")
      .eq("id", school_id)
      .maybeSingle();

    if (!instExists) {
      return NextResponse.json({ error: "Selected institution does not exist." }, { status: 400 });
    }

    // Constraint checks
    const validGenders = ["male", "female", "other"];
    if (gender && !validGenders.includes(gender)) {
      return NextResponse.json(
        { error: `Invalid gender. Must be one of: ${validGenders.join(", ")}` },
        { status: 400 }
      );
    }

    const validStatuses = ["active", "inactive"];
    if (status && !validStatuses.includes(status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` },
        { status: 400 }
      );
    }

    const validRelations = ["Father", "Mother", "Guardian", "Other"];
    if (guardian_relation && !validRelations.includes(guardian_relation)) {
      return NextResponse.json(
        { error: `Invalid guardian relationship. Must be one of: ${validRelations.join(", ")}` },
        { status: 400 }
      );
    }

    const payload = {
      name: name.trim(),
      school_id,
      email: email?.trim() || null,
      jersey_number: jersey_number ? parseInt(jersey_number, 10) : null,
      position: position?.trim() || null,
      date_of_birth: date_of_birth || null,
      photo_url: photo_url?.trim() || null,
      gender: gender || null,
      blood_group: blood_group?.trim() || null,
      medical_notes: medical_notes?.trim() || null,
      grade_class: grade_class?.trim() || null,
      status: status || "active",
      guardian_name: guardian_name?.trim() || null,
      guardian_relation: guardian_relation || "Father",
      guardian_phone: guardian_phone?.trim() || null,
      guardian_email: guardian_email?.trim() || null,
      emergency_phone: emergency_phone?.trim() || null,
      address_line: address_line?.trim() || null,
      city: city?.trim() || null,
      postal_code: postal_code?.trim() || null,
      primary_sport: primary_sport || "football",
      tags: Array.isArray(tags) ? tags : [],
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("players")
      .insert([payload])
      .select("*, institutions(id, name, institution_code, institution_type)")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to create student/player" }, { status: 500 });
  }
}

// PATCH /api/admin/players (Update or Deactivate)
export async function PATCH(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();
    const { id, school_id: _ignoredSchoolId, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: "Student ID is required." }, { status: 400 });
    }

    if (updates.name && !updates.name.trim()) {
      return NextResponse.json({ error: "Student name cannot be empty." }, { status: 400 });
    }

    if (updates.gender) {
      const validGenders = ["male", "female", "other"];
      if (!validGenders.includes(updates.gender)) {
        return NextResponse.json({ error: "Invalid gender value." }, { status: 400 });
      }
    }

    if (updates.status) {
      const validStatuses = ["active", "inactive"];
      if (!validStatuses.includes(updates.status)) {
        return NextResponse.json({ error: "Invalid status value." }, { status: 400 });
      }
    }

    if (updates.jersey_number !== undefined) {
      updates.jersey_number = updates.jersey_number ? parseInt(updates.jersey_number, 10) : null;
    }

    if (updates.tags && !Array.isArray(updates.tags)) {
      updates.tags = [];
    }

    const payload = {
      ...updates,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("players")
      .update(payload)
      .eq("id", id)
      .eq("school_id", context.schoolId)
      .select("*, institutions(id, name, institution_code, institution_type)")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to update student/player" }, { status: 500 });
  }
}

// DELETE /api/admin/players?id=<uuid>
// Permanently deletes a player ONLY when no fee or training history exists.
// Players with history are rejected (409) and should be deactivated instead.
export async function DELETE(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Student ID is required." }, { status: 400 });
    }

    const impact = await getPlayerDeletionImpact(supabase, id);
    if (!impact.player || impact.player.school_id !== context.schoolId) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    if (!impact.canDelete) {
      return NextResponse.json(
        {
          error: "This student has existing records and cannot be deleted. Deactivate the profile instead.",
          linked: impact.linked,
        },
        { status: 409 }
      );
    }

    const { error } = await supabase
      .from("players")
      .delete()
      .eq("id", id)
      .eq("school_id", context.schoolId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Photo cleanup is best-effort; the profile is already gone.
    const photo = await removePlayerPhoto(supabase, impact.player.photo_url);

    return NextResponse.json({ success: true, photoRemoved: photo.removed, message: "Student record removed." });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to remove student" }, { status: 500 });
  }
}
