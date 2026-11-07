import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

const LIPS_DEFAULT_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

export async function GET(request) {
  try {
    const supabase = getAdminClient();
    const { searchParams } = new URL(request.url);
    const requestedSchoolId = searchParams.get("school_id") || LIPS_DEFAULT_ID;
    const filterSport = searchParams.get("sport") || "all";
    const filterProgramme = searchParams.get("programme") || "all";
    const fromDate = searchParams.get("from");
    const toDate = searchParams.get("to");

    // 1. Fetch School Details
    let { data: institution } = await supabase
      .from("institutions")
      .select("id, name, institution_code, city, district, logo_url")
      .eq("id", requestedSchoolId)
      .maybeSingle();

    if (!institution) {
      const { data: fallbackSchool } = await supabase
        .from("institutions")
        .select("id, name, institution_code, city, district, logo_url")
        .ilike("name", "%Little India%")
        .maybeSingle();
      institution = fallbackSchool;
    }

    const schoolId = institution?.id || LIPS_DEFAULT_ID;

    // 2. Fetch Enrolled Students for Little India Public School
    const { data: players, error: pError } = await supabase
      .from("players")
      .select("id, name, primary_sport, tags, status, school_id")
      .eq("school_id", schoolId);

    if (pError) {
      return NextResponse.json({ error: pError.message }, { status: 500 });
    }

    const students = players || [];
    let footballStudents = 0;
    let khoKhoStudents = 0;
    let swimmingStudents = 0;
    let scholarshipCount = 0;
    let standardCount = 0;

    students.forEach((p) => {
      const s = (p.primary_sport || "football").toLowerCase().replace(/[\s-]/g, "");
      if (s === "football") footballStudents++;
      else if (s === "khokho") khoKhoStudents++;
      else if (s === "swimming") swimmingStudents++;

      const tags = Array.isArray(p.tags) ? p.tags.map((t) => String(t).toLowerCase().trim()) : [];
      if (tags.includes("scholarship")) scholarshipCount++;
      else if (tags.includes("standard batch") || tags.includes("standard")) standardCount++;
    });

    // 3. Query real charges and payments
    const [chargesRes, paymentsRes] = await Promise.all([
      supabase
        .from("student_fee_charges")
        .select("id, player_id, sport, amount, billing_period, status")
        .eq("school_id", schoolId)
        .neq("status", "cancelled"),
      supabase
        .from("student_fee_payments")
        .select("id, player_id, amount, received_on, status")
        .eq("school_id", schoolId)
        .eq("status", "received"),
    ]);

    const charges = chargesRes.data || [];
    const payments = paymentsRes.data || [];

    const totalBilled = charges.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
    const totalCollected = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const totalOutstanding = Math.max(0, totalBilled - totalCollected);
    const collectionRate = totalBilled > 0 ? Math.min(100, Math.round((totalCollected / totalBilled) * 100)) : 0;

    // Collection by sport
    const sportMetrics = {
      football: { collected: 0, billed: 0 },
      khokho: { collected: 0, billed: 0 },
      swimming: { collected: 0, billed: 0 },
    };

    const playerSportMap = new Map();
    students.forEach((p) => {
      const s = (p.primary_sport || "football").toLowerCase().replace(/[\s-]/g, "");
      playerSportMap.set(p.id, s);
    });

    charges.forEach((c) => {
      const s = (c.sport || playerSportMap.get(c.player_id) || "football").toLowerCase().replace(/[\s-]/g, "");
      if (sportMetrics[s]) {
        sportMetrics[s].billed += Number(c.amount) || 0;
      }
    });

    payments.forEach((p) => {
      const s = playerSportMap.get(p.player_id) || "football";
      if (sportMetrics[s]) {
        sportMetrics[s].collected += Number(p.amount) || 0;
      }
    });

    return NextResponse.json({
      isConfigured: true,
      institution,
      filterApplied: {
        sport: filterSport,
        programme: filterProgramme,
        from: fromDate,
        to: toDate,
      },
      metrics: {
        feesCollected: totalCollected,
        outstandingFees: totalOutstanding,
        collectionRate,
        monthlyTrend: [
          { month: "Aug", collected: 0, outstanding: 0 },
          { month: "Sep", collected: 0, outstanding: 0 },
          { month: "Oct", collected: totalCollected, outstanding: totalOutstanding },
          { month: "Nov", collected: 0, outstanding: 0 },
        ],
        collectionBySport: [
          {
            sport: "Football",
            icon: "⚽",
            sportKey: "football",
            collected: sportMetrics.football.collected,
            outstanding: Math.max(0, sportMetrics.football.billed - sportMetrics.football.collected),
            rate: sportMetrics.football.billed > 0 ? Math.min(100, Math.round((sportMetrics.football.collected / sportMetrics.football.billed) * 100)) : 0,
            enrolledStudents: footballStudents,
          },
          {
            sport: "Kho Kho",
            icon: "🏃",
            sportKey: "khokho",
            collected: sportMetrics.khokho.collected,
            outstanding: Math.max(0, sportMetrics.khokho.billed - sportMetrics.khokho.collected),
            rate: sportMetrics.khokho.billed > 0 ? Math.min(100, Math.round((sportMetrics.khokho.collected / sportMetrics.khokho.billed) * 100)) : 0,
            enrolledStudents: khoKhoStudents,
          },
          {
            sport: "Swimming",
            icon: "🏊",
            sportKey: "swimming",
            collected: sportMetrics.swimming.collected,
            outstanding: Math.max(0, sportMetrics.swimming.billed - sportMetrics.swimming.collected),
            rate: sportMetrics.swimming.billed > 0 ? Math.min(100, Math.round((sportMetrics.swimming.collected / sportMetrics.swimming.billed) * 100)) : 0,
            enrolledStudents: swimmingStudents,
          },
        ],
      },
      studentDistribution: {
        total: students.length,
        football: footballStudents,
        khokho: khoKhoStudents,
        swimming: swimmingStudents,
        scholarship: scholarshipCount,
        standard: standardCount,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load financial trends" },
      { status: 500 }
    );
  }
}
