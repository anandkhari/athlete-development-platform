import { getAdminSupabase } from "@/lib/server/authContext";
import { getPlayerProfileUrl } from "@/lib/playerSlug";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://lipssportsacademy.in";
const LIPS_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

export default async function sitemap() {
  const now = new Date();

  const staticRoutes = [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/athletes`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/register`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/register/kids`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/register/adults`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/elite-football`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  let athleteRoutes = [];
  try {
    const supabase = getAdminSupabase();
    const { data: players } = await supabase
      .from("players")
      .select("id, name, updated_at")
      .eq("school_id", LIPS_SCHOOL_ID)
      .eq("status", "active");

    athleteRoutes = (players || []).map((p) => ({
      url: `${SITE_URL}${getPlayerProfileUrl(p)}`,
      lastModified: p.updated_at ? new Date(p.updated_at) : now,
      changeFrequency: "weekly",
      priority: 0.7,
    }));
  } catch {
    // Gracefully fall back to static routes if DB is unreachable at build time
  }

  return [...staticRoutes, ...athleteRoutes];
}
