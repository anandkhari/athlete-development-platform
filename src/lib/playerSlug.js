export const FULL_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SHORT_ID_SUFFIX_REGEX = /(?:^|-)([0-9a-f]{8})$/i;

/**
 * Converts an athlete name + UUID into a clean, readable, collision-free URL slug:
 * e.g. ("Abdul raheem. P", "d76160fb-8254-...") -> "abdul-raheem-p-d76160fb"
 */
export function buildPlayerSlug(name, id) {
  const safeId = String(id || "").trim().toLowerCase();
  if (!safeId) return "";

  const shortId = FULL_UUID_REGEX.test(safeId) ? safeId.slice(0, 8) : safeId;
  const nameSlug = String(name || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  return nameSlug ? `${nameSlug}-${shortId}` : safeId;
}

/**
 * Builds the canonical public Athlete Passport path: /player/<name-slug>-<short-id>
 */
export function getPlayerProfileUrl(playerOrId, maybeName) {
  if (playerOrId && typeof playerOrId === "object") {
    const slug = buildPlayerSlug(playerOrId.name, playerOrId.id);
    return `/player/${slug || playerOrId.id || "1"}`;
  }
  const slug = buildPlayerSlug(maybeName, playerOrId);
  return `/player/${slug || playerOrId || "1"}`;
}

/**
 * Parses a dynamic /player/[id] route param into either:
 * - { type: "uuid", uuid } for legacy full-UUID URLs
 * - { type: "prefix", prefix } for readable slug URLs ending in 8-hex short ID
 * - { type: "invalid" }
 */
export function parsePlayerParam(rawParam) {
  const cleaned = decodeURIComponent(String(rawParam || "").trim()).toLowerCase();
  if (!cleaned) return { type: "invalid" };

  if (FULL_UUID_REGEX.test(cleaned)) {
    return { type: "uuid", uuid: cleaned };
  }

  const match = cleaned.match(SHORT_ID_SUFFIX_REGEX);
  if (match && match[1]) {
    return { type: "prefix", prefix: match[1].toLowerCase() };
  }

  return { type: "invalid" };
}
