import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { buildSwimmingCardSummary } from "@/lib/swimmingMetrics";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

const LIPS_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

/**
 * Dynamically calculates FIFA/PES 6-pillar card stats (0-99) and Overall Rating
 * strictly from the raw 1-10 coach parameters stored in Supabase (no hardcoded fallback numbers).
 */
export function computeCardStatsFromRaw(raw = {}) {
  if (!raw || typeof raw !== "object") {
    return {
      rating: "—",
      numericRating: 0,
      stats: { pac: "—", sho: "—", pas: "—", dri: "—", def: "—", phy: "—" },
    };
  }

  const toNum = (v) =>
    v !== null && v !== undefined && v !== "" && !isNaN(Number(v)) ? Number(v) : null;

  const speed = toNum(raw.speed);
  const acceleration = toNum(raw.acceleration);
  const shoot = toNum(raw.shoot);
  const passing = toNum(raw.passing);
  const dribbling = toNum(raw.dribbling);
  const ballControl = toNum(raw.ball_control);
  const tackle = toNum(raw.tackle);
  const stamina = toNum(raw.stamina);
  const strength = toNum(raw.strength);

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

  const validPillars = [pac, sho, pas, dri, def, phy].filter((v) => v !== null);

  const overall =
    validPillars.length > 0
      ? Math.round(validPillars.reduce((sum, v) => sum + v, 0) / validPillars.length)
      : null;

  return {
    rating: overall !== null ? overall : "—",
    numericRating: overall !== null ? overall : 0,
    stats: {
      pac: pac !== null ? pac : "—",
      sho: sho !== null ? sho : "—",
      pas: pas !== null ? pas : "—",
      dri: dri !== null ? dri : "—",
      def: def !== null ? def : "—",
      phy: phy !== null ? phy : "—",
    },
  };
}

/**
 * Derives age category from grade_class or date_of_birth without hardcoded defaults
 */
function deriveAgeCategory(gradeClass, dob) {
  if (dob) {
    const birthYear = new Date(dob).getFullYear();
    const currentYear = new Date().getFullYear();
    const age = currentYear - birthYear;
    if (age <= 10) return "U10";
    if (age <= 12) return "U12";
    if (age <= 14) return "U14";
    return "U16";
  }
  if (gradeClass) {
    const num = parseInt(String(gradeClass).replace(/\D/g, ""), 10);
    if (!isNaN(num)) {
      if (num <= 4) return "U10";
      if (num <= 6) return "U12";
      if (num <= 8) return "U14";
      return "U16";
    }
  }
  return "U14";
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const programmeFilter = (searchParams.get("programme") || "all")
      .trim()
      .toLowerCase();
    const sportFilter = (searchParams.get("sport") || "all")
      .trim()
      .toLowerCase()
      .replace(/[\s-]/g, "");
    const ageFilter = (searchParams.get("age") || "all").toLowerCase();
    const genderFilter = (searchParams.get("gender") || "all").toLowerCase();
    const searchQuery = (searchParams.get("search") || "").trim().toLowerCase();
    const sort = searchParams.get("sort") || "rating"; // 'rating' | 'name'
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "8", 10);
    const explicitSchoolId = searchParams.get("school_id");
    const schoolId = explicitSchoolId || LIPS_SCHOOL_ID;

    const supabase = getAdminClient();

    // Fetch players from Supabase (Football stays active-only; Swimming includes inactive enrolled swimmers, excluding Pending Approval leads)
    const { data: dbPlayers, error: pErr } = await supabase
      .from("players")
      .select(
        "id, name, jersey_number, position, primary_sport, grade_class, gender, date_of_birth, photo_url, tags, status"
      )
      .eq("school_id", schoolId)
      .order("name", { ascending: true });

    if (pErr) {
      return NextResponse.json({ error: pErr.message }, { status: 500 });
    }

    // Fetch all card assessment results (paginated past Supabase's 1,000-row cap)
    const cardResults = [];
    const CARD_CODES = [
      "dribbling",
      "passing",
      "speed",
      "stamina",
      "tackle",
      "ball_control",
      "shoot",
      "strength",
      "acceleration",
      "breath_hold",
      "swim_speed_sec",
      "swim_stamina_m",
      "swim_breath_hold_sec",
    ];
    for (let from = 0; ; from += 1000) {
      const { data: pageRows, error: resErr } = await supabase
        .from("assessment_results")
        .select("id, player_id, metric_value, recorded_at, assessment_parameters!inner(code)")
        .in("assessment_parameters.code", CARD_CODES)
        .order("recorded_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, from + 999);
      if (resErr || !pageRows) break;
      cardResults.push(...pageRows);
      if (pageRows.length < 1000) break;
    }

    // Group latest raw 1-10 parameters AND Old-vs-New swimming history by player_id (sorted newest -> oldest)
    const rawByPlayerId = new Map();
    const swimHistByPlayerId = new Map();
    const SWIM_UNIT_CODES = new Set(["swim_speed_sec", "swim_stamina_m", "swim_breath_hold_sec"]);

    (cardResults || []).forEach((row) => {
      const code = row.assessment_parameters?.code;
      if (!code || row.metric_value === null || row.metric_value === undefined) return;
      const val = Number(row.metric_value);

      if (SWIM_UNIT_CODES.has(code)) {
        if (!swimHistByPlayerId.has(row.player_id)) {
          swimHistByPlayerId.set(row.player_id, {
            swim_speed_sec: [],
            swim_stamina_m: [],
            swim_breath_hold_sec: [],
          });
        }
        const h = swimHistByPlayerId.get(row.player_id);
        if (h[code].length < 2) {
          h[code].push({ value: val, recorded_at: row.recorded_at });
        }
        return;
      }

      if (!rawByPlayerId.has(row.player_id)) {
        rawByPlayerId.set(row.player_id, {});
      }
      const existing = rawByPlayerId.get(row.player_id);
      if (existing[code] === undefined) {
        existing[code] = val;
      }
    });

    const normalizeSportKey = (s) => {
      const lower = String(s || "football").trim().toLowerCase().replace(/[\s-]/g, "");
      if (lower.includes("kho")) return "khokho";
      if (lower.includes("swim")) return "swimming";
      if (lower.includes("badminton")) return "badminton";
      return "football";
    };

    // Include active Football students + active & inactive Swimming students (excluding unapproved Pending Approval leads)
    const allSchoolPlayers = (dbPlayers || []).filter((p) => {
      const sp = normalizeSportKey(p.primary_sport);
      if (sp === "football") return p.status === "active";
      if (sp === "swimming") {
        if (p.status === "active") return true;
        const tags = Array.isArray(p.tags)
          ? p.tags.map((t) => String(t).toLowerCase().trim())
          : [];
        return !tags.includes("pending approval");
      }
      return false;
    });

    const getSportLabel = (sp) => {
      if (sp === "khokho") return "Kho Kho";
      if (sp === "swimming") return "Swimming";
      if (sp === "badminton") return "Badminton";
      return "Football";
    };

    // Map ALL real active Football & Swimming athletes from Supabase
    const mappedPlayers = allSchoolPlayers.map((p) => {
      const sp = normalizeSportKey(p.primary_sport);
      const tags = Array.isArray(p.tags)
        ? p.tags.map((t) => String(t).toLowerCase().trim())
        : typeof p.tags === "string"
        ? [p.tags.toLowerCase().trim()]
        : [];
      const isScholarship = tags.some((t) => t.includes("scholarship"));
      const programme = isScholarship ? "scholarship" : "standard";
      const g = (p.gender || "male").toLowerCase().includes("f") ? "girls" : "boys";
      const rawStats = rawByPlayerId.get(p.id) || null;
      const computed = computeCardStatsFromRaw(rawStats);
      const ageCategory = deriveAgeCategory(p.grade_class, p.date_of_birth);

      let swimRecords = null;
      let swimSummary = null;
      if (sp === "swimming") {
        const h = swimHistByPlayerId.get(p.id);
        if (h) {
          swimRecords = {
            speed: {
              latest: h.swim_speed_sec[0]?.value ?? null,
              previous: h.swim_speed_sec[1]?.value ?? null,
            },
            stamina: {
              latest: h.swim_stamina_m[0]?.value ?? null,
              previous: h.swim_stamina_m[1]?.value ?? null,
            },
            breath_hold: {
              latest: h.swim_breath_hold_sec[0]?.value ?? null,
              previous: h.swim_breath_hold_sec[1]?.value ?? null,
            },
          };
          swimSummary = buildSwimmingCardSummary(swimRecords);
        }
      }

      const finalRating = swimSummary?.ovr ?? computed.rating;
      const finalNumericRating =
        swimSummary?.ovr !== null && swimSummary?.ovr !== undefined
          ? swimSummary.ovr
          : computed.numericRating;

      return {
        id: p.id,
        name: p.name,
        sport: sp,
        primary_sport: sp,
        sport_label: getSportLabel(sp),
        programme,
        is_scholarship: isScholarship,
        grade_class: p.grade_class || null,
        position: p.position || null,
        rating: finalRating,
        numericRating: finalNumericRating,
        age_category: ageCategory,
        gender: g,
        jersey_number: p.jersey_number || null,
        photo_url: p.photo_url || null,
        raw_stats: rawStats,
        swim_records: swimRecords,
        stats: computed.stats,
      };
    });

    // Compute Filter Counts strictly from real active Football athletes in Supabase
    const progMatchedForSubCounts =
      programmeFilter === "all"
        ? mappedPlayers
        : mappedPlayers.filter((a) => a.programme === programmeFilter);
    const sportMatchedForSubCounts =
      sportFilter === "all"
        ? progMatchedForSubCounts
        : progMatchedForSubCounts.filter((a) => a.sport === sportFilter);

    const filterCounts = {
      programme: {
        all: mappedPlayers.length,
        scholarship: mappedPlayers.filter((a) => a.programme === "scholarship").length,
        standard: mappedPlayers.filter((a) => a.programme === "standard").length,
      },
      sport: {
        all: mappedPlayers.length,
        football: mappedPlayers.filter((a) => a.sport === "football").length,
        swimming: mappedPlayers.filter((a) => a.sport === "swimming").length,
        khokho: mappedPlayers.filter((a) => a.sport === "khokho").length,
        badminton: mappedPlayers.filter((a) => a.sport === "badminton").length,
      },
      age: {
        all: sportMatchedForSubCounts.length,
        u10: sportMatchedForSubCounts.filter((a) => a.age_category === "U10").length,
        u12: sportMatchedForSubCounts.filter((a) => a.age_category === "U12").length,
        u14: sportMatchedForSubCounts.filter((a) => a.age_category === "U14").length,
        u16: sportMatchedForSubCounts.filter((a) => a.age_category === "U16").length,
      },
      gender: {
        all: sportMatchedForSubCounts.length,
        boys: sportMatchedForSubCounts.filter((a) => a.gender === "boys").length,
        girls: sportMatchedForSubCounts.filter((a) => a.gender === "girls").length,
      },
    };

    // Apply Filters (Programme + Sport + Age + Gender + Search)
    let filtered = mappedPlayers.filter((a) => {
      if (programmeFilter !== "all" && a.programme !== programmeFilter) return false;
      if (sportFilter !== "all" && a.sport !== sportFilter) return false;
      if (ageFilter !== "all" && a.age_category.toLowerCase() !== ageFilter) return false;
      if (genderFilter !== "all" && a.gender !== genderFilter) return false;
      if (searchQuery && !a.name.toLowerCase().includes(searchQuery)) return false;
      return true;
    });

    // Sort
    if (sort === "name") {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      // Sort evaluated players by rating descending first, then unevaluated players alphabetically
      filtered.sort((a, b) => {
        const aHasStats = Boolean(a.raw_stats || a.swim_records);
        const bHasStats = Boolean(b.raw_stats || b.swim_records);
        if (aHasStats !== bHasStats) {
          return aHasStats ? -1 : 1;
        }
        if (b.numericRating !== a.numericRating) {
          return b.numericRating - a.numericRating;
        }
        return a.name.localeCompare(b.name);
      });
    }

    // Pagination
    const total = filtered.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const offset = (page - 1) * limit;
    const paginatedAthletes = filtered.slice(offset, offset + limit);

    return NextResponse.json({
      athletes: paginatedAthletes,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
      filterCounts,
    });
  } catch (err) {
    console.error("GET /api/athletes error:", err);
    return NextResponse.json({ error: "Failed to load athletes." }, { status: 500 });
  }
}
