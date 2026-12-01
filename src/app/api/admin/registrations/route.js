import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES } from "@/lib/server/authContext";
import { removePlayerPhoto } from "@/lib/server/playerDeletion";

function hasTag(tags, target) {
  if (!Array.isArray(tags)) return false;
  const lower = target.toLowerCase();
  return tags.some((t) => String(t).toLowerCase().trim() === lower);
}

/**
 * GET /api/admin/registrations
 * Returns all online website registrations for the caller's institution,
 * separated into pending approval and approved lists.
 */
export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;

    const { data: players, error } = await supabase
      .from("players")
      .select(
        "id, name, primary_sport, position, date_of_birth, gender, grade_class, photo_url, status, tags, guardian_name, guardian_relation, guardian_phone, emergency_phone, guardian_email, medical_notes, created_at"
      )
      .eq("school_id", schoolId)
      .contains("tags", ["Online Registration"])
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const list = players || [];
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const enriched = list.map((p) => {
      const isPending =
        p.status !== "active" || hasTag(p.tags, "Pending Approval");
      const isAdult =
        hasTag(p.tags, "Adult Batch") ||
        String(p.grade_class || "").toLowerCase().trim() === "adult" ||
        String(p.guardian_relation || "").toLowerCase().trim() === "self";
      const timeTag = Array.isArray(p.tags)
        ? p.tags.find((t) => String(t).startsWith("Time:"))
        : null;
      const preferredTime = timeTag ? String(timeTag).replace(/^Time:\s*/i, "").trim() : null;

      return {
        ...p,
        applicant_type: isAdult ? "adult" : "child",
        whatsapp_phone: p.emergency_phone || p.guardian_phone || null,
        preferred_time: preferredTime,
        approval_status: isPending ? "pending" : "approved",
      };
    });

    const pendingCount = enriched.filter((r) => r.approval_status === "pending").length;
    const approvedCount = enriched.filter((r) => r.approval_status === "approved").length;
    const thisWeekCount = enriched.filter(
      (r) => r.created_at && new Date(r.created_at) >= weekAgo
    ).length;

    return NextResponse.json({
      registrations: enriched,
      summary: {
        total: enriched.length,
        pending: pendingCount,
        approved: approvedCount,
        thisWeek: thisWeekCount,
      },
    });
  } catch (err) {
    console.error("GET /api/admin/registrations error:", err);
    return NextResponse.json(
      { error: "Failed to load registrations." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/registrations
 * Approves and activates a pending registration inside the caller's institution.
 * Body: { player_id, programme?: "standard" | "scholarship" }
 */
export async function PATCH(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;
    const body = await request.json();
    const playerId = body.player_id || body.id;
    const programme = body.programme === "scholarship" ? "scholarship" : "standard";

    if (!playerId) {
      return NextResponse.json({ error: "player_id is required." }, { status: 400 });
    }

    const { data: existing, error: fetchErr } = await supabase
      .from("players")
      .select("id, name, tags, status")
      .eq("id", playerId)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: "Registration not found." }, { status: 404 });
    }

    const isAdultReg = hasTag(existing.tags, "Adult Batch");
    const cleanedTags = (Array.isArray(existing.tags) ? existing.tags : []).filter((t) => {
      const lower = String(t).toLowerCase().trim();
      return (
        lower !== "pending approval" &&
        lower !== "standard batch" &&
        lower !== "standard" &&
        lower !== "scholarship" &&
        lower !== "adult batch"
      );
    });

    const primaryBatchTag = isAdultReg
      ? "Adult Batch"
      : programme === "scholarship"
      ? "Scholarship"
      : "Standard Batch";

    const nextTags = [primaryBatchTag, ...cleanedTags];
    if (!nextTags.some((t) => String(t).toLowerCase() === "online registration")) {
      nextTags.push("Online Registration");
    }

    const { data: updated, error: updErr } = await supabase
      .from("players")
      .update({
        status: "active",
        tags: nextTags,
        updated_at: new Date().toISOString(),
      })
      .eq("id", playerId)
      .eq("school_id", schoolId)
      .select("id, name, status, tags")
      .single();

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `${updated.name} has been approved and activated!`,
      player: updated,
    });
  } catch (err) {
    console.error("PATCH /api/admin/registrations error:", err);
    return NextResponse.json(
      { error: "Failed to approve registration." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/registrations?id=<playerId>
 * Rejects & deletes an unapproved pending registration safely.
 */
export async function DELETE(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;
    const { searchParams } = new URL(request.url);
    const playerId = searchParams.get("id");

    if (!playerId) {
      return NextResponse.json({ error: "Registration id is required." }, { status: 400 });
    }

    const { data: existing, error: fetchErr } = await supabase
      .from("players")
      .select("id, name, status, tags, photo_url")
      .eq("id", playerId)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: "Registration not found." }, { status: 404 });
    }

    // Safety guard: only allow deleting unapproved/pending online registrations from this endpoint
    const isPending =
      existing.status !== "active" || hasTag(existing.tags, "Pending Approval");
    if (!isPending) {
      return NextResponse.json(
        { error: "Active students cannot be deleted here. Use the Student Roster deletion workflow." },
        { status: 400 }
      );
    }

    // Clean up any initial assessment rows linked to this unapproved registration
    await supabase.from("assessment_results").delete().eq("player_id", playerId);

    const { error: delErr } = await supabase
      .from("players")
      .delete()
      .eq("id", playerId)
      .eq("school_id", schoolId);

    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 500 });
    }

    if (existing.photo_url) {
      try {
        await removePlayerPhoto(supabase, existing.photo_url);
      } catch {
        // Non-blocking storage cleanup
      }
    }

    return NextResponse.json({
      success: true,
      message: `Registration for ${existing.name} was rejected and removed.`,
    });
  } catch (err) {
    console.error("DELETE /api/admin/registrations error:", err);
    return NextResponse.json(
      { error: "Failed to reject registration." },
      { status: 500 }
    );
  }
}
