import { getAdminSupabase } from "@/lib/server/authContext";
import { resolvePlayerUuid } from "@/lib/server/resolvePlayerId";

function formatSport(raw) {
  const lower = String(raw || "football").toLowerCase().replace(/[\s-]/g, "");
  if (lower.includes("kho")) return "Kho Kho";
  if (lower.includes("swim")) return "Swimming";
  if (lower.includes("badminton")) return "Badminton";
  return "Football";
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const rawParam = resolvedParams?.id;

  let title = "Athlete Passport — LIPS Sports Academy";
  let description =
    "Official Student Athlete Passport at Little India Public School Sports Academy. 25m Swimming Pool, Football Turf, Badminton & Kho Kho.";
  let resolvedId = null;

  if (rawParam) {
    try {
      const supabase = getAdminSupabase();
      resolvedId = await resolvePlayerUuid(supabase, rawParam);
      if (resolvedId) {
        const { data: player } = await supabase
          .from("players")
          .select("name, primary_sport, position, institutions(name)")
          .eq("id", resolvedId)
          .maybeSingle();

        if (player?.name) {
          const sport = formatSport(player.primary_sport);
          const inst = player.institutions?.name || "Little India Public School";
          title = `${player.name} — Athlete Passport | LIPS Sports Academy`;
          description = `Explore ${player.name}'s Official ${sport} Athlete Passport at ${inst} — where young talent is coached, tracked, and celebrated.`;
        }
      }
    } catch {
      // Use defaults
    }
  }

  const ogImageUrl = resolvedId
    ? `/api/og/player/${resolvedId}`
    : rawParam
    ? `/api/og/player/${encodeURIComponent(rawParam)}`
    : "/hero-athletes.jpg";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default function PlayerPassportLayout({ children }) {
  return children;
}
