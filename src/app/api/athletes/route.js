import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

const LIPS_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

// Featured mock athletes from reference mockups with portrait assets
const FEATURED_ATHLETES = [
  {
    id: "nihal-82",
    name: "Muhammed Nihal",
    sport: "football",
    primary_sport: "football",
    sport_label: "Football",
    position: "FW",
    rating: 82,
    theme: "yellow",
    age_category: "U16",
    gender: "boys",
    jersey_number: 10,
    photo_url: "https://images.unsplash.com/photo-1543351611-58f69d7c1781?auto=format&fit=crop&q=80&w=600",
    stats: { pac: 85, dri: 83, sho: 80, pas: 78, phy: 76 },
  },
  {
    id: "adil-78",
    name: "Adil Rahman",
    sport: "football",
    primary_sport: "football",
    sport_label: "Football",
    position: "GK",
    rating: 78,
    theme: "lime",
    age_category: "U14",
    gender: "boys",
    jersey_number: 1,
    photo_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600",
    stats: { div: 80, han: 77, kic: 74, ref: 81, pos: 76 },
  },
  {
    id: "fathima-76",
    name: "Fathima Hana",
    sport: "swimming",
    primary_sport: "swimming",
    sport_label: "Swimming",
    position: "FRE",
    rating: 76,
    theme: "cyan",
    age_category: "U16",
    gender: "girls",
    jersey_number: 7,
    photo_url: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=600",
    stats: { fre: 78, bac: 76, bre: 74, but: 72, end: 80 },
  },
  {
    id: "ridha-74",
    name: "Ridha Fathima",
    sport: "khokho",
    primary_sport: "khokho",
    sport_label: "Kho Kho",
    position: "RUN",
    rating: 74,
    theme: "orange",
    age_category: "U14",
    gender: "girls",
    jersey_number: 12,
    photo_url: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=600",
    stats: { spd: 77, agi: 75, tag: 72, eva: 72, sta: 74 },
  },
  {
    id: "afnan-77",
    name: "Afnan Shamil",
    sport: "badminton",
    primary_sport: "badminton",
    sport_label: "Badminton",
    position: "SGL",
    rating: 77,
    theme: "blue",
    age_category: "U16",
    gender: "boys",
    jersey_number: 5,
    photo_url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=600",
    stats: { sm: 78, cl: 76, dr: 79, ft: 74, st: 74 },
  },
  {
    id: "ibrahim-75",
    name: "Ibrahim Shahan",
    sport: "football",
    primary_sport: "football",
    sport_label: "Football",
    position: "DF",
    rating: 75,
    theme: "teal",
    age_category: "U14",
    gender: "boys",
    jersey_number: 4,
    photo_url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=600",
    stats: { pac: 78, dri: 76, sho: 73, pas: 75, phy: 72 },
  },
  {
    id: "aayan-80",
    name: "Aayan Rahman",
    sport: "football",
    primary_sport: "football",
    sport_label: "Football",
    position: "MF",
    rating: 80,
    theme: "yellow",
    age_category: "U14",
    gender: "boys",
    jersey_number: 8,
    photo_url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=600",
    stats: { pac: 82, dri: 81, sho: 76, pas: 82, phy: 74 },
  },
  {
    id: "meera-73",
    name: "Meera Saji",
    sport: "swimming",
    primary_sport: "swimming",
    sport_label: "Swimming",
    position: "BAC",
    rating: 73,
    age_category: "U14",
    gender: "girls",
    jersey_number: 9,
    photo_url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=600",
    stats: { fre: 74, bac: 72, bre: 70, but: 70, end: 76 },
  },
  {
    id: "salman-79",
    name: "Salman Faris",
    sport: "football",
    primary_sport: "football",
    sport_label: "Football",
    position: "MF",
    rating: 79,
    age_category: "U16",
    gender: "boys",
    jersey_number: 11,
    photo_url: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=600",
    stats: { pac: 80, dri: 82, sho: 78, pas: 80, phy: 75 },
  },
  {
    id: "anza-75",
    name: "Anza Mariyam",
    sport: "khokho",
    primary_sport: "khokho",
    sport_label: "Kho Kho",
    position: "CHS",
    rating: 75,
    age_category: "U12",
    gender: "girls",
    jersey_number: 14,
    photo_url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600",
    stats: { spd: 76, agi: 74, tag: 73, eva: 75, sta: 72 },
  },
  {
    id: "rayan-76",
    name: "Rayan Ahmed",
    sport: "badminton",
    primary_sport: "badminton",
    sport_label: "Badminton",
    position: "DBL",
    rating: 76,
    age_category: "U14",
    gender: "boys",
    jersey_number: 6,
    photo_url: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&q=80&w=600",
    stats: { sm: 77, cl: 75, dr: 78, ft: 75, st: 74 },
  },
  {
    id: "zayan-72",
    name: "Zayan Bin Haris",
    sport: "football",
    primary_sport: "football",
    sport_label: "Football",
    position: "FW",
    rating: 72,
    age_category: "U10",
    gender: "boys",
    jersey_number: 17,
    photo_url: "https://images.unsplash.com/photo-1480429370139-e0132c086e2a?auto=format&fit=crop&q=80&w=600",
    stats: { pac: 75, dri: 74, sho: 72, pas: 70, phy: 68 },
  },
];

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const sportFilter = (searchParams.get("sport") || "all").toLowerCase();
    const ageFilter = (searchParams.get("age") || "all").toLowerCase();
    const genderFilter = (searchParams.get("gender") || "all").toLowerCase();
    const searchQuery = (searchParams.get("search") || "").trim().toLowerCase();
    const sort = searchParams.get("sort") || "rating"; // 'rating' | 'name'
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "8", 10);

    let allAthletes = [...FEATURED_ATHLETES];

    // Optionally merge in players from Supabase if connected
    try {
      const supabase = getAdminClient();
      const { data: dbPlayers } = await supabase
        .from("players")
        .select("id, name, jersey_number, position, primary_sport, grade_class, gender, date_of_birth, photo_url")
        .eq("school_id", LIPS_SCHOOL_ID)
        .eq("status", "active")
        .limit(40);

      if (dbPlayers && dbPlayers.length > 0) {
        dbPlayers.forEach((p) => {
          if (!allAthletes.some((a) => a.name.toLowerCase() === p.name.toLowerCase())) {
            const sp = (p.primary_sport || "football").toLowerCase();
            const g = (p.gender || "male").toLowerCase().includes("f") ? "girls" : "boys";
            allAthletes.push({
              id: p.id,
              name: p.name,
              sport: sp,
              primary_sport: sp,
              sport_label: sp.charAt(0).toUpperCase() + sp.slice(1),
              position: p.position || "FW",
              rating: 70 + Math.floor(Math.random() * 12),
              age_category: p.grade_class && p.grade_class.includes("10") ? "U16" : "U14",
              gender: g,
              jersey_number: p.jersey_number || 10,
              photo_url: p.photo_url || null,
              stats: {
                pac: 70 + Math.floor(Math.random() * 15),
                dri: 70 + Math.floor(Math.random() * 15),
                sho: 70 + Math.floor(Math.random() * 15),
                pas: 70 + Math.floor(Math.random() * 15),
                phy: 70 + Math.floor(Math.random() * 15),
              },
            });
          }
        });
      }
    } catch (_) {
      // Graceful fallback to rich seeded catalog
    }

    // Compute Filter Counts across full catalog
    const filterCounts = {
      sport: {
        all: allAthletes.length,
        football: allAthletes.filter((a) => a.sport === "football").length,
        swimming: allAthletes.filter((a) => a.sport === "swimming").length,
        khokho: allAthletes.filter((a) => a.sport === "khokho").length,
        badminton: allAthletes.filter((a) => a.sport === "badminton").length,
      },
      age: {
        all: allAthletes.length,
        u10: allAthletes.filter((a) => a.age_category === "U10").length,
        u12: allAthletes.filter((a) => a.age_category === "U12").length,
        u14: allAthletes.filter((a) => a.age_category === "U14").length,
        u16: allAthletes.filter((a) => a.age_category === "U16").length,
      },
      gender: {
        all: allAthletes.length,
        boys: allAthletes.filter((a) => a.gender === "boys").length,
        girls: allAthletes.filter((a) => a.gender === "girls").length,
      },
    };

    // Apply Filters
    let filtered = allAthletes.filter((a) => {
      // Sport
      if (sportFilter !== "all" && a.sport !== sportFilter) return false;
      // Age Category
      if (ageFilter !== "all" && a.age_category.toLowerCase() !== ageFilter) return false;
      // Gender
      if (genderFilter !== "all" && a.gender !== genderFilter) return false;
      // Search
      if (searchQuery && !a.name.toLowerCase().includes(searchQuery)) return false;
      return true;
    });

    // Sort
    if (sort === "name") {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      // Default: Rating descending
      filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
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

