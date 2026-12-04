import { parsePlayerParam } from "@/lib/playerSlug";

/**
 * Resolves either a full UUID or a readable "<name-slug>-<8hex>" param
 * into the canonical players.id UUID using an indexed UUID range lookup.
 */
export async function resolvePlayerUuid(supabase, rawParam) {
  const parsed = parsePlayerParam(rawParam);
  if (parsed.type === "invalid") return null;
  if (parsed.type === "uuid") return parsed.uuid;

  const low = `${parsed.prefix}-0000-0000-0000-000000000000`;
  const high = `${parsed.prefix}-ffff-ffff-ffff-ffffffffffff`;

  const { data } = await supabase
    .from("players")
    .select("id")
    .gte("id", low)
    .lte("id", high)
    .limit(1)
    .maybeSingle();

  return data?.id || null;
}
