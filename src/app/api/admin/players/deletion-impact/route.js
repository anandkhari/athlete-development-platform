import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPlayerDeletionImpact } from "@/lib/server/playerDeletion";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

// GET /api/admin/players/deletion-impact?id=<uuid>
// Reports whether a player can be permanently deleted, or has history and should be deactivated.
export async function GET(request) {
  try {
    const id = new URL(request.url).searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Student ID is required." }, { status: 400 });
    }

    const impact = await getPlayerDeletionImpact(getAdminClient(), id);
    if (!impact.player) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    return NextResponse.json({
      canDelete: impact.canDelete,
      linked: impact.linked,
      status: impact.player.status,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to check student records" }, { status: 500 });
  }
}
