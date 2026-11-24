import { NextResponse } from "next/server";
import { getPlayerDeletionImpact } from "@/lib/server/playerDeletion";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES } from "@/lib/server/authContext";

// GET /api/admin/players/deletion-impact?id=<uuid>
// Reports whether a player can be permanently deleted, or has history and should be deactivated.
export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const id = new URL(request.url).searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Student ID is required." }, { status: 400 });
    }

    const supabase = getAdminSupabase();
    // Strictly verify player belongs to caller's institution before exposing deletion impact
    const { data: ownedPlayer } = await supabase
      .from("players")
      .select("id")
      .eq("id", id)
      .eq("school_id", context.schoolId)
      .maybeSingle();

    if (!ownedPlayer) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const impact = await getPlayerDeletionImpact(supabase, id);
    if (!impact.player) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    return NextResponse.json({
      canDelete: impact.canDelete,
      linked: impact.linked,
      status: impact.player.status,
    });
  } catch (err) {
    return NextResponse.json({ error: "Failed to check student records" }, { status: 500 });
  }
}
