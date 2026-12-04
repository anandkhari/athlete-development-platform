import { ImageResponse } from "next/og";
import { getAdminSupabase } from "@/lib/server/authContext";
import { resolvePlayerUuid } from "@/lib/server/resolvePlayerId";

export const runtime = "nodejs";

function computeAge(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age >= 0 && age < 100 ? age : null;
}

function deriveAgeCategory(gradeClass, dob) {
  const age = computeAge(dob);
  if (age !== null) {
    if (age <= 10) return "U10";
    if (age <= 12) return "U12";
    if (age <= 14) return "U14";
    return "U16";
  }
  const num = parseInt(String(gradeClass || "").replace(/\D/g, ""), 10);
  if (!Number.isNaN(num)) {
    if (num <= 4) return "U10";
    if (num <= 6) return "U12";
    if (num <= 8) return "U14";
  }
  return "U14";
}

function formatSport(raw) {
  const lower = String(raw || "football").toLowerCase().replace(/[\s-]/g, "");
  if (lower.includes("kho")) return "Kho Kho";
  if (lower.includes("swim")) return "Swimming";
  if (lower.includes("badminton")) return "Badminton";
  return "Football";
}

function formatPosition(raw) {
  if (!raw) return null;
  const u = String(raw).trim().toUpperCase();
  if (u === "MF" || u === "MID") return "Midfielder";
  if (u === "DF" || u === "DEF") return "Defender";
  if (u === "FW" || u === "ST") return "Forward";
  if (u === "GK") return "Goalkeeper";
  return String(raw).trim();
}

export async function GET(_request, { params }) {
  const resolvedParams = await params;
  const playerId = resolvedParams?.id;

  let name = "Student Athlete";
  let sport = "Football";
  let position = null;
  let ageCat = "U14";
  let ageYears = null;
  let heightCm = null;
  let weightKg = null;
  let ovr = null;
  let institutionName = "Little India Public School";

  if (playerId) {
    try {
      const supabase = getAdminSupabase();
      const resolvedId = await resolvePlayerUuid(supabase, playerId);
      if (resolvedId) {
        const [{ data: player }, { data: assessRows }] = await Promise.all([
          supabase
            .from("players")
            .select("name, primary_sport, position, date_of_birth, grade_class, institutions(name)")
            .eq("id", resolvedId)
            .maybeSingle(),
          supabase
            .from("assessment_results")
            .select("metric_value, recorded_at, assessment_parameters!inner(code)")
            .eq("player_id", resolvedId)
            .order("recorded_at", { ascending: false }),
        ]);

      if (player) {
        name = player.name || name;
        sport = formatSport(player.primary_sport);
        position = formatPosition(player.position);
        ageYears = computeAge(player.date_of_birth);
        ageCat = deriveAgeCategory(player.grade_class, player.date_of_birth);
        institutionName = player.institutions?.name || institutionName;
      }

      const latest = {};
      (assessRows || []).forEach((r) => {
        const code = r.assessment_parameters?.code;
        if (code && latest[code] === undefined && r.metric_value !== null) {
          latest[code] = Number(r.metric_value);
        }
      });

      heightCm = latest.height_cm ?? null;
      weightKg = latest.weight_kg ?? null;

      const avgPair = (a, b) => {
        if (a !== undefined && b !== undefined) return Math.round(((a + b) / 2) * 10);
        if (a !== undefined) return Math.round(a * 10);
        if (b !== undefined) return Math.round(b * 10);
        return null;
      };
      const pillars = [
        avgPair(latest.speed, latest.acceleration),
        latest.shoot !== undefined ? Math.round(latest.shoot * 10) : null,
        latest.passing !== undefined ? Math.round(latest.passing * 10) : null,
        avgPair(latest.dribbling, latest.ball_control),
        latest.tackle !== undefined ? Math.round(latest.tackle * 10) : null,
        avgPair(latest.stamina, latest.strength),
      ].filter((v) => v !== null);

      if (pillars.length > 0) {
        ovr = Math.round(pillars.reduce((s, v) => s + v, 0) / pillars.length);
      }
      }
    } catch {
      // Fall back gracefully to branded academy OG card
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "54px 64px",
          background: "linear-gradient(135deg, #031926 0%, #052533 55%, #073d40 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Row: Academy Brand + Passport Pill */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: "26px", fontWeight: 900, letterSpacing: "-0.02em" }}>
              LIPS SPORTS ACADEMY
            </div>
            <div style={{ fontSize: "16px", color: "#94a3b8", marginTop: "4px" }}>
              {institutionName}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "10px 22px",
              borderRadius: "999px",
              background: "rgba(5, 178, 146, 0.18)",
              border: "2px solid rgba(16, 185, 129, 0.55)",
              fontSize: "18px",
              fontWeight: 800,
              color: "#34d399",
            }}
          >
            OFFICIAL ATHLETE PASSPORT
          </div>
        </div>

        {/* Center Row: Athlete Name, Pills & OVR Badge */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: "780px" }}>
            <div
              style={{
                fontSize: "74px",
                fontWeight: 900,
                lineHeight: 1.05,
                letterSpacing: "-0.03em",
              }}
            >
              {name}
            </div>
            <div
              style={{
                width: "84px",
                height: "6px",
                borderRadius: "999px",
                background: "#10b981",
                marginTop: "20px",
              }}
            />
            <div style={{ display: "flex", gap: "14px", marginTop: "24px" }}>
              <div
                style={{
                  padding: "10px 22px",
                  borderRadius: "999px",
                  background: "rgba(16, 185, 129, 0.2)",
                  border: "1.5px solid rgba(16, 185, 129, 0.65)",
                  fontSize: "22px",
                  fontWeight: 700,
                }}
              >
                {sport}
              </div>
              {position && (
                <div
                  style={{
                    padding: "10px 22px",
                    borderRadius: "999px",
                    background: "rgba(255, 255, 255, 0.08)",
                    border: "1.5px solid rgba(255, 255, 255, 0.25)",
                    fontSize: "22px",
                    fontWeight: 700,
                  }}
                >
                  {position}
                </div>
              )}
              <div
                style={{
                  padding: "10px 22px",
                  borderRadius: "999px",
                  background: "rgba(255, 255, 255, 0.08)",
                  border: "1.5px solid rgba(255, 255, 255, 0.25)",
                  fontSize: "22px",
                  fontWeight: 700,
                }}
              >
                {ageCat}
              </div>
            </div>
          </div>

          {ovr !== null && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                width: "210px",
                height: "210px",
                borderRadius: "36px",
                background: "linear-gradient(145deg, #fae18c 0%, #eab308 55%, #b07c18 100%)",
                color: "#171206",
                boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
              }}
            >
              <div style={{ fontSize: "92px", fontWeight: 900, lineHeight: 0.95 }}>
                {ovr}
              </div>
              <div style={{ fontSize: "22px", fontWeight: 800, letterSpacing: "0.14em", marginTop: "6px" }}>
                OVR
              </div>
            </div>
          )}
        </div>

        {/* Bottom Row: Stats + Admissions Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "20px 30px",
            borderRadius: "22px",
            background: "rgba(255, 255, 255, 0.96)",
            color: "#061523",
          }}
        >
          <div style={{ display: "flex", gap: "40px", fontSize: "22px", fontWeight: 800 }}>
            <span>{ageYears !== null ? `Age: ${ageYears} yrs` : `Category: ${ageCat}`}</span>
            {heightCm !== null && <span>Height: {heightCm} cm</span>}
            {weightKg !== null && <span>Weight: {weightKg} kg</span>}
          </div>

          <div style={{ fontSize: "19px", fontWeight: 800, color: "#059669" }}>
            Where Young Talent Is Seen · LIPS
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
