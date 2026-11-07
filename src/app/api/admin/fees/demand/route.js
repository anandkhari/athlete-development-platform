import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

const LIPS_DEFAULT_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

const DEFAULT_RATES = {
  football: 2500,
  khokho: 1000,
  swimming: 1500,
};

// GET /api/admin/fees/demand?month=YYYY-MM&school_id=...
export async function GET(request) {
  try {
    const supabase = getAdminClient();
    const { searchParams } = new URL(request.url);

    const schoolId = searchParams.get("school_id") || LIPS_DEFAULT_SCHOOL_ID;
    const month = searchParams.get("month") || new Date().toISOString().slice(0, 7);
    const billingPeriod = `${month}-01`;

    // Fetch existing charges for this month
    const { data: charges, error: chgErr } = await supabase
      .from("student_fee_charges")
      .select("id, player_id, sport, amount, description, status, created_at")
      .eq("school_id", schoolId)
      .eq("billing_period", billingPeriod);

    if (chgErr) {
      return NextResponse.json({ error: chgErr.message }, { status: 500 });
    }

    // Breakdown by sport
    const sportDemands = {};
    (charges || []).forEach((c) => {
      const s = (c.sport || "general").toLowerCase();
      if (!sportDemands[s]) {
        sportDemands[s] = { count: 0, totalAmount: 0, sampleAmount: c.amount, description: c.description };
      }
      sportDemands[s].count++;
      sportDemands[s].totalAmount += Number(c.amount) || 0;
    });

    const totalDemanded = (charges || []).reduce((acc, c) => acc + (Number(c.amount) || 0), 0);

    return NextResponse.json({
      success: true,
      data: {
        month,
        billing_period: billingPeriod,
        total_charges_count: (charges || []).length,
        total_demanded: totalDemanded,
        by_sport: sportDemands,
        default_rates: DEFAULT_RATES,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to fetch fee demands." },
      { status: 500 }
    );
  }
}

// POST /api/admin/fees/demand
// Body: { month: "YYYY-MM", sport: "football"|"khokho"|"swimming"|"all", amount: 1500, reason: "Reduced sessions" }
export async function POST(request) {
  try {
    const supabase = getAdminClient();
    const body = await request.json();

    const schoolId = body.school_id || LIPS_DEFAULT_SCHOOL_ID;
    const month = body.month || new Date().toISOString().slice(0, 7);
    const sport = (body.sport || "football").toLowerCase().trim();
    const amount = Number(body.amount);
    const reason = body.reason || "";

    if (isNaN(amount) || amount < 0) {
      return NextResponse.json(
        { error: "Please enter a valid non-negative fee amount." },
        { status: 400 }
      );
    }

    const billingPeriod = `${month}-01`;
    const monthDate = new Date(`${month}-01`);
    const monthName = !isNaN(monthDate.getTime())
      ? monthDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })
      : month;

    // 1. Fetch eligible Standard Batch students
    let playerQuery = supabase
      .from("players")
      .select("id, name, primary_sport, tags")
      .eq("school_id", schoolId)
      .eq("status", "active");

    const { data: allPlayers, error: playerErr } = await playerQuery;
    if (playerErr) {
      return NextResponse.json({ error: playerErr.message }, { status: 500 });
    }

    // Filter to Standard Batch students (Scholarship students are 100% funded and excluded)
    const eligibleStudents = (allPlayers || []).filter((p) => {
      const tags = Array.isArray(p.tags) ? p.tags.map((t) => String(t).toLowerCase()) : [];
      const isScholarship = tags.some((t) => t.includes("scholarship"));
      if (isScholarship) return false;

      // Filter by sport if not 'all'
      if (sport !== "all") {
        const studentSport = (p.primary_sport || "").toLowerCase().replace(/[\s-]/g, "");
        const targetSport = sport.replace(/[\s-]/g, "");
        if (studentSport !== targetSport) return false;
      }
      return true;
    });

    if (eligibleStudents.length === 0) {
      return NextResponse.json(
        { error: `No active Standard Batch students found for sport "${sport}".` },
        { status: 400 }
      );
    }

    // 2. Build charge rows
    const defaultDesc = reason
      ? `${monthName} Training Fee (${reason})`
      : `${monthName} ${sport.charAt(0).toUpperCase() + sport.slice(1)} Training Fee`;

    // 3. Remove any existing charge for this month & sport to cleanly overwrite/update
    const playerIds = eligibleStudents.map((s) => s.id);
    await supabase
      .from("student_fee_charges")
      .delete()
      .eq("school_id", schoolId)
      .eq("billing_period", billingPeriod)
      .in("player_id", playerIds);

    // If amount is 0 (fee waived), we've removed charges and can return early
    if (amount === 0) {
      return NextResponse.json({
        success: true,
        message: `Fee waived (set to ₹0) for ${eligibleStudents.length} students for ${monthName}.`,
        students_affected: eligibleStudents.length,
        total_demanded: 0,
      });
    }

    const chargeRows = eligibleStudents.map((student) => ({
      school_id: schoolId,
      player_id: student.id,
      sport: (student.primary_sport || sport).toLowerCase(),
      charge_type: "monthly",
      fee_item_code: "training_fee",
      billing_period: billingPeriod,
      description: defaultDesc,
      amount: amount,
      status: "active",
      calculation_details: {
        month: monthName,
        reason: reason || "Standard monthly demand",
        base_rate: DEFAULT_RATES[student.primary_sport?.toLowerCase()] || 2500,
        adjusted_rate: amount,
      },
    }));

    const { data: inserted, error: insertErr } = await supabase
      .from("student_fee_charges")
      .insert(chargeRows)
      .select();

    if (insertErr) {
      console.error("Error setting month fee demand:", insertErr);
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    const totalBilled = (inserted || []).reduce((sum, c) => sum + (Number(c.amount) || 0), 0);

    return NextResponse.json({
      success: true,
      message: `Successfully set ${monthName} fee to ₹${amount.toLocaleString("en-IN")} across ${inserted.length} Standard Batch students (Total Demand: ₹${totalBilled.toLocaleString("en-IN")}).`,
      month,
      month_name: monthName,
      rate: amount,
      students_billed: inserted.length,
      total_demanded: totalBilled,
    });
  } catch (err) {
    console.error("POST /api/admin/fees/demand error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to set month fee demand." },
      { status: 500 }
    );
  }
}
