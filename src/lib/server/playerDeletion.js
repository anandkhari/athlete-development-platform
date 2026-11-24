// Server-only helpers for safe player deletion.
// Used by /api/admin/players (DELETE) and /api/admin/players/deletion-impact (GET).

const PHOTO_BUCKET = "institution-logos";

// Any row in these tables means the player has history and must be deactivated, not deleted.
const LINKED_TABLES = [
  { table: "student_fee_charges", label: "fee charge" },
  { table: "student_fee_payments", label: "payment" },
  { table: "student_fee_assignments", label: "fee assignment" },
  { table: "assessment_results", label: "assessment result" },
  { table: "session_attendance", label: "attendance record" },
  { table: "session_technical_skills", label: "skill rating" },
  { table: "session_qualitative_ratings", label: "qualitative rating" },
  { table: "physical_tests_monthly", label: "physical test" },
  { table: "student_sports", label: "sport enrolment" },
  { table: "student_batch_history", label: "batch history entry" },
];

export async function getPlayerDeletionImpact(supabase, playerId) {
  const { data: player, error } = await supabase
    .from("players")
    .select("id, school_id, name, status, photo_url")
    .eq("id", playerId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!player) return { player: null };

  const results = await Promise.all(
    LINKED_TABLES.map(async ({ table, label }) => {
      const { count, error: countError } = await supabase
        .from(table)
        .select("*", { count: "exact", head: true })
        .eq("player_id", playerId);
      if (countError) throw new Error(`${table}: ${countError.message}`);
      return { table, label, count: count || 0 };
    })
  );

  const linked = results.filter((r) => r.count > 0);
  return {
    player,
    canDelete: linked.length === 0,
    linked: linked.map((r) => ({
      table: r.table,
      count: r.count,
      label: `${r.count} ${r.label}${r.count === 1 ? "" : "s"}`,
    })),
  };
}

// Extracts the storage object path from a Supabase public URL in our photo bucket.
function getPhotoPath(photoUrl) {
  if (!photoUrl) return null;
  const marker = `/storage/v1/object/public/${PHOTO_BUCKET}/`;
  const idx = photoUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(photoUrl.slice(idx + marker.length).split("?")[0]);
}

// Removes the player's photo, but only if no other player, coach or institution
// still points at the same file (the bucket is shared with institution logos).
export async function removePlayerPhoto(supabase, photoUrl) {
  const path = getPhotoPath(photoUrl);
  if (!path) return { removed: false };

  const checks = await Promise.all([
    supabase.from("players").select("id", { count: "exact", head: true }).eq("photo_url", photoUrl),
    supabase.from("coaches").select("id", { count: "exact", head: true }).eq("photo_url", photoUrl),
    supabase.from("institutions").select("id", { count: "exact", head: true }).eq("logo_url", photoUrl),
  ]);
  if (checks.some((c) => c.error || (c.count || 0) > 0)) return { removed: false };

  const { error } = await supabase.storage.from(PHOTO_BUCKET).remove([path]);
  return { removed: !error, error: error?.message };
}
