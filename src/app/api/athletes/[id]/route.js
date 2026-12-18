import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/server/authContext";
import { resolvePlayerUuid } from "@/lib/server/resolvePlayerId";
import { buildSwimmingCardSummary } from "@/lib/swimmingMetrics";

function computeAge(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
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
  if (gradeClass) {
    const num = parseInt(String(gradeClass).replace(/\D/g, ""), 10);
    if (!Number.isNaN(num)) {
      if (num <= 4) return "U10";
      if (num <= 6) return "U12";
      if (num <= 8) return "U14";
      return "U16";
    }
  }
  return "U14";
}

function normalizeSportLabel(raw) {
  const lower = String(raw || "football").trim().toLowerCase().replace(/[\s-]/g, "");
  if (lower.includes("kho")) return { key: "khokho", label: "Kho Kho" };
  if (lower.includes("swim")) return { key: "swimming", label: "Swimming" };
  if (lower.includes("badminton")) return { key: "badminton", label: "Badminton" };
  return { key: "football", label: "Football" };
}

function formatPositionLabel(rawPos) {
  if (!rawPos) return null;
  const upper = String(rawPos).trim().toUpperCase();
  if (upper === "MF" || upper === "MID") return "Midfielder";
  if (upper === "DF" || upper === "DEF") return "Defender";
  if (upper === "FW" || upper === "ST") return "Forward";
  if (upper === "GK") return "Goalkeeper";
  return String(rawPos).trim();
}

function toNum(v) {
  return v !== null && v !== undefined && v !== "" && !Number.isNaN(Number(v))
    ? Number(v)
    : null;
}

export async function GET(_request, { params }) {
  try {
    const resolvedParams = await params;
    const rawParam = resolvedParams?.id;

    const supabase = getAdminSupabase();
    const playerId = await resolvePlayerUuid(supabase, rawParam);

    if (!playerId) {
      return NextResponse.json({ error: "Athlete not found." }, { status: 404 });
    }

    // Fetch strictly public-safe athlete profile fields + assessment results + physical benchmarks
    const [
      { data: player, error: playerErr },
      { data: assessRows, error: assessErr },
      { data: physTests },
    ] = await Promise.all([
      supabase
        .from("players")
        .select(
          "id, name, jersey_number, position, date_of_birth, photo_url, gender, grade_class, primary_sport, tags, status, institutions(name)"
        )
        .eq("id", playerId)
        .maybeSingle(),
      supabase
        .from("assessment_results")
        .select(
          "metric_value, recorded_at, assessment_parameters!inner(code, name, category, unit, sport)"
        )
        .eq("player_id", playerId)
        .order("recorded_at", { ascending: false }),
      supabase
        .from("physical_tests_monthly")
        .select(
          "test_date, sprint_20m, agility_t_test, endurance_level, endurance_distance, strength_pushups, strength_core_hold"
        )
        .eq("player_id", playerId)
        .order("test_date", { ascending: false })
        .limit(1),
    ]);

    if (playerErr) {
      return NextResponse.json({ error: playerErr.message }, { status: 500 });
    }
    if (!player) {
      return NextResponse.json({ error: "Athlete not found." }, { status: 404 });
    }
    const isSwimPlayer = String(player.primary_sport || "").toLowerCase().includes("swim");
    const playerTagsLower = Array.isArray(player.tags)
      ? player.tags.map((t) => String(t).toLowerCase().trim())
      : [];
    const isPendingLead = playerTagsLower.includes("pending approval");
    const canViewPassport = player.status === "active" || (isSwimPlayer && !isPendingLead);
    if (!canViewPassport) {
      return NextResponse.json({ error: "Athlete not found." }, { status: 404 });
    }
    if (assessErr) {
      console.error("Assessment fetch warning:", assessErr.message);
    }

    // Group assessment results by parameter code (already sorted newest -> oldest)
    const latestByCode = {};
    const historyByCode = {};
    (assessRows || []).forEach((row) => {
      const code = row.assessment_parameters?.code;
      const val = toNum(row.metric_value);
      if (!code || val === null) return;

      if (latestByCode[code] === undefined) {
        latestByCode[code] = val;
      }
      if (!historyByCode[code]) {
        historyByCode[code] = [];
      }
      historyByCode[code].push({
        value: val,
        recorded_at: row.recorded_at,
      });
    });

    // Anthropometrics (Height + growth delta, Weight, BMI)
    const heightCm = latestByCode.height_cm ?? null;
    let heightDeltaCm = null;
    if (historyByCode.height_cm && historyByCode.height_cm.length >= 2) {
      const newest = historyByCode.height_cm[0].value;
      const oldest = historyByCode.height_cm[historyByCode.height_cm.length - 1].value;
      const diff = Number((newest - oldest).toFixed(1));
      if (diff !== 0) {
        heightDeltaCm = diff;
      }
    }

    const weightKg = latestByCode.weight_kg ?? null;
    let bmi = latestByCode.bmi ?? null;
    if (bmi === null && heightCm && weightKg && heightCm > 0) {
      const hMeters = heightCm / 100;
      bmi = Number((weightKg / (hMeters * hMeters)).toFixed(1));
    } else if (bmi !== null) {
      bmi = Number(bmi.toFixed(1));
    }

    // Core Ratings (1-10 scale)
    const speed = latestByCode.speed ?? null;
    const acceleration = latestByCode.acceleration ?? null;
    const stamina = latestByCode.stamina ?? null;
    const strength = latestByCode.strength ?? null;
    const dribbling = latestByCode.dribbling ?? null;
    const ballControl = latestByCode.ball_control ?? null;
    const passing = latestByCode.passing ?? null;
    const shoot = latestByCode.shoot ?? null;
    const tackle = latestByCode.tackle ?? null;
    const breathHold = latestByCode.breath_hold ?? null;

    const sportInfo = normalizeSportLabel(player.primary_sport);
    const isSwimming = sportInfo.key === "swimming";

    // Swimming Real-Unit Old Record vs New Record (Speed in sec, Stamina in m, Breath Hold in sec)
    const buildSwimPair = (code) => {
      const list = historyByCode[code] || [];
      return {
        latest: list[0]?.value ?? null,
        latest_date: list[0]?.recorded_at ?? null,
        previous: list[1]?.value ?? null,
        previous_date: list[1]?.recorded_at ?? null,
      };
    };
    const swimRecords = isSwimming
      ? {
          speed: buildSwimPair("swim_speed_sec"),
          stamina: buildSwimPair("swim_stamina_m"),
          breath_hold: buildSwimPair("swim_breath_hold_sec"),
        }
      : null;

    // Build chronological date-by-date swimming history across the year (newest -> oldest)
    const swimHistory = [];
    if (isSwimming) {
      const byDate = new Map();
      [
        ["swim_speed_sec", "speed"],
        ["swim_stamina_m", "stamina"],
        ["swim_breath_hold_sec", "breath_hold"],
      ].forEach(([code, field]) => {
        (historyByCode[code] || []).forEach((item) => {
          const dateStr = String(item.recorded_at || "").slice(0, 10);
          if (!dateStr) return;
          if (!byDate.has(dateStr)) {
            byDate.set(dateStr, { date: dateStr, speed: null, stamina: null, breath_hold: null });
          }
          const entry = byDate.get(dateStr);
          if (entry[field] === null) entry[field] = item.value;
        });
      });
      swimHistory.push(
        ...Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date))
      );
    }
    const swimSummary = isSwimming ? buildSwimmingCardSummary(swimRecords) : null;

    const avgPair = (a, b) => {
      if (a !== null && b !== null) return Math.round(((a + b) / 2) * 10);
      if (a !== null) return Math.round(a * 10);
      if (b !== null) return Math.round(b * 10);
      return null;
    };

    const pac = avgPair(speed, acceleration);
    const sho = shoot !== null ? Math.round(shoot * 10) : null;
    const pas = passing !== null ? Math.round(passing * 10) : null;
    const dri = avgPair(dribbling, ballControl);
    const def = tackle !== null ? Math.round(tackle * 10) : null;
    const phy = avgPair(stamina, strength);

    const pillars = isSwimming
      ? [
          {
            code: "SPD",
            name: "Speed",
            value:
              swimSummary?.scores?.spd ??
              (speed !== null ? Math.round(speed * 10) : null),
          },
          {
            code: "STA",
            name: "Stamina",
            value:
              swimSummary?.scores?.sta ??
              (stamina !== null ? Math.round(stamina * 10) : null),
          },
          {
            code: "BRH",
            name: "Breath Hold",
            value:
              swimSummary?.scores?.brh ??
              (breathHold !== null ? Math.round(breathHold * 10) : null),
          },
        ]
      : [
          { code: "PAC", name: "Pace", value: pac },
          { code: "SHO", name: "Shooting", value: sho },
          { code: "PAS", name: "Passing", value: pas },
          { code: "DRI", name: "Dribbling", value: dri },
          { code: "DEF", name: "Defending", value: def },
          { code: "PHY", name: "Physical", value: phy },
        ];

    const validPillars = pillars.filter((p) => p.value !== null);
    const overallRating =
      validPillars.length > 0
        ? Math.round(
            validPillars.reduce((sum, p) => sum + p.value, 0) / validPillars.length
          )
        : null;

    // Top 3 Strengths & 3 Growth Focus areas (from pillars so they match the radar chart)
    const sortedPillars = [...validPillars].sort((a, b) => b.value - a.value);
    const topStrengths = sortedPillars.slice(0, 3);
    const growthFocus =
      sortedPillars.length > 3
        ? [...sortedPillars.slice(-3)].sort((a, b) => a.value - b.value)
        : [...sortedPillars].reverse();

    // Detailed Athletic & Technical Ratings (1-10 scale)
    const athleticRatings = isSwimming
      ? [
          { key: "speed", name: "Speed", score: speed },
          { key: "stamina", name: "Stamina", score: stamina },
          { key: "breath_hold", name: "Breath Hold", score: breathHold },
        ].filter((r) => r.score !== null)
      : [
          { key: "speed", name: "Speed", score: speed },
          { key: "acceleration", name: "Acceleration", score: acceleration },
          { key: "stamina", name: "Stamina", score: stamina },
          { key: "strength", name: "Strength", score: strength },
        ].filter((r) => r.score !== null);

    const technicalRatings = isSwimming
      ? []
      : [
          { key: "dribbling", name: "Dribbling", score: dribbling },
          { key: "ball_control", name: "Ball Control", score: ballControl },
          { key: "passing", name: "Passing", score: passing },
          { key: "shoot", name: "Shooting", score: shoot },
          { key: "tackle", name: "Tackling", score: tackle },
        ].filter((r) => r.score !== null);

    // Fitness Benchmarks (only non-null recorded values)
    const latestPhys = physTests?.[0] || {};
    const pushups = latestByCode.strength_pushups ?? toNum(latestPhys.strength_pushups);
    const coreHold = latestByCode.strength_core_hold ?? toNum(latestPhys.strength_core_hold);
    const sprint20m = latestByCode.sprint_20m ?? toNum(latestPhys.sprint_20m);
    const agilityTTest = latestByCode.agility_t_test ?? toNum(latestPhys.agility_t_test);
    const enduranceDist =
      latestByCode.endurance_distance ?? toNum(latestPhys.endurance_distance);

    const fitnessBenchmarks = [
      pushups !== null
        ? { key: "pushups", label: "Push-ups", value: `${Math.round(pushups)} reps` }
        : null,
      coreHold !== null
        ? { key: "core_hold", label: "Core Hold", value: `${Math.round(coreHold)} sec` }
        : null,
      sprint20m !== null
        ? { key: "sprint_20m", label: "20m Sprint", value: `${sprint20m} sec` }
        : null,
      agilityTTest !== null
        ? { key: "agility_t_test", label: "Agility T-Test", value: `${agilityTTest} sec` }
        : null,
      enduranceDist !== null
        ? { key: "endurance_distance", label: "Endurance", value: `${Math.round(enduranceDist)} m` }
        : null,
    ].filter(Boolean);

    const ageYears = computeAge(player.date_of_birth);
    const ageCategory = deriveAgeCategory(player.grade_class, player.date_of_birth);

    return NextResponse.json({
      athlete: {
        id: player.id,
        name: player.name,
        institution_name: player.institutions?.name || "Little India Public School",
        academy_label: "LIPS Sports Academy",
        sport_key: sportInfo.key,
        sport_label: sportInfo.label,
        position: formatPositionLabel(player.position),
        jersey_number: player.jersey_number || null,
        grade_class: player.grade_class || null,
        age_years: ageYears,
        age_category: ageCategory,
        photo_url: player.photo_url || null,
        overall_rating: overallRating,
        swim_records: swimRecords,
      },
      physical: {
        height_cm: heightCm,
        height_delta_cm: heightDeltaCm,
        weight_kg: weightKg,
        bmi,
      },
      performance: {
        has_ratings: validPillars.length > 0,
        overall_rating: overallRating,
        pillars,
        top_strengths: topStrengths,
        growth_focus: growthFocus,
        athletic_ratings: athleticRatings,
        technical_ratings: technicalRatings,
        swim_records: swimRecords,
        swim_history: isSwimming ? swimHistory : [],
      },
      fitness_benchmarks: fitnessBenchmarks,
    });
  } catch (err) {
    console.error("GET /api/athletes/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to load athlete passport." },
      { status: 500 }
    );
  }
}
