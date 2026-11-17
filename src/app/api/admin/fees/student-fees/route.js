import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { classifyStudentFeeEligibility } from "@/lib/fees";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

const LIPS_DEFAULT_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

/**
 * Normalizes sport string (e.g. 'Football Academy' -> 'football')
 */
function normalizeSport(s) {
  if (!s) return "football";
  const lower = String(s).trim().toLowerCase().replace(/[\s-]/g, "");
  if (lower.includes("football") || lower.includes("soccer")) return "football";
  if (lower.includes("kho")) return "khokho";
  if (lower.includes("swim")) return "swimming";
  return lower;
}

function getSportLabel(sport) {
  const s = normalizeSport(sport);
  if (s === "football") return "Football";
  if (s === "khokho") return "Kho Kho";
  if (s === "swimming") return "Swimming";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// GET /api/admin/fees/student-fees?month=YYYY-MM&sport=...&status=...&search=...
export async function GET(request) {
  try {
    const supabase = getAdminClient();
    const { searchParams } = new URL(request.url);

    const schoolId = searchParams.get("school_id") || LIPS_DEFAULT_SCHOOL_ID;
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const selectedMonth = searchParams.get("month") || defaultMonth;
    const billingPeriod = `${selectedMonth}-01`;

    const sportFilter = searchParams.get("sport");
    const statusFilter = searchParams.get("status");
    const search = searchParams.get("search");

    // 1. Fetch independent data simultaneously on the server (Item C: parallelized queries)
    const [
      { data: players, error: playerError },
      { data: feeStructures, error: structErr },
      { data: monthCharges, error: chgErr },
      { data: monthDirectPayments, error: directPayErr },
    ] = await Promise.all([
      supabase
        .from("players")
        .select("id, name, jersey_number, photo_url, primary_sport, grade_class, guardian_name, guardian_phone, emergency_phone, tags, status, created_at")
        .eq("school_id", schoolId)
        .eq("status", "active")
        .order("name", { ascending: true }),
      supabase
        .from("fee_structures")
        .select("*")
        .eq("school_id", schoolId)
        .eq("billing_type", "monthly")
        .eq("is_active", true),
      supabase
        .from("student_fee_charges")
        .select("id, player_id, fee_structure_id, sport, amount, due_date, description, status, calculation_details, created_at")
        .eq("school_id", schoolId)
        .eq("billing_period", billingPeriod)
        .neq("status", "cancelled"),
      supabase
        .from("student_fee_payments")
        .select("id, player_id, amount, received_on, payment_method, reference_number, receipt_number, notes, status")
        .eq("school_id", schoolId)
        .eq("status", "received")
        .ilike("notes", `%"billing_period":"${billingPeriod}"%`),
    ]);

    if (playerError) {
      console.error("GET student-fees players error:", playerError);
      return NextResponse.json({ error: playerError.message }, { status: 500 });
    }

    if (structErr) {
      console.error("GET student-fees structures error:", structErr);
    }

    if (chgErr) {
      console.error("GET student-fees charges error:", chgErr);
    }

    if (directPayErr) {
      console.error("GET student-fees direct payments error:", directPayErr);
    }

    const structureMap = new Map();
    (feeStructures || []).forEach((s) => {
      structureMap.set(normalizeSport(s.sport), s);
    });

    // 2. Filter strictly to Standard Training cohort (Exclude 100% funded Scholarship students)
    const eligibleStandardPlayers = [];
    const scholarshipPlayers = [];

    (players || []).forEach((p) => {
      const eligibility = classifyStudentFeeEligibility(p.tags);
      if (eligibility.status === "scholarship") {
        scholarshipPlayers.push(p);
      } else if (eligibility.status === "standard") {
        eligibleStandardPlayers.push(p);
      } else {
        // Fallback for players without tags: if active and not marked scholarship, treat as standard
        eligibleStandardPlayers.push(p);
      }
    });

    // 3. Calculate Sport-wise Monthly Fee Projection
    // Projected Revenue = Active Standard Students × Standard Monthly Fee
    const sportsPresent = ["football", "khokho", "swimming"];
    eligibleStandardPlayers.forEach((p) => {
      const s = normalizeSport(p.primary_sport);
      if (!sportsPresent.includes(s)) {
        sportsPresent.push(s);
      }
    });

    const projectionBySport = [];
    const missingFeeConfigSports = [];
    let totalProjectedRevenue = 0;

    sportsPresent.forEach((sp) => {
      const matchingStudents = eligibleStandardPlayers.filter(
        (p) => normalizeSport(p.primary_sport) === sp
      );
      const struct = structureMap.get(sp) || structureMap.get("all");
      const standardFee = struct ? Number(struct.default_amount) : null;
      const count = matchingStudents.length;
      const projected = count > 0 && standardFee !== null ? count * standardFee : 0;

      if (count > 0 && standardFee === null) {
        missingFeeConfigSports.push(getSportLabel(sp));
      }

      totalProjectedRevenue += projected;

      projectionBySport.push({
        sport: sp,
        sport_label: getSportLabel(sp),
        active_students: count,
        standard_fee: standardFee,
        has_fee_config: standardFee !== null,
        structure_id: struct?.id || null,
        projected_revenue: projected,
      });
    });

    const chargeMap = new Map();
    const chargeIds = [];
    (monthCharges || []).forEach((c) => {
      chargeMap.set(c.player_id, c);
      chargeIds.push(c.id);
    });

    // 4. Fetch payments recorded against these charges
    // Fetch allocations for these charges
    let allocationsByCharge = new Map();
    let paymentIds = [];

    if (chargeIds.length > 0) {
      const { data: allocs } = await supabase
        .from("student_fee_payment_allocations")
        .select("id, payment_id, charge_id, amount, allocation_type, created_at")
        .in("charge_id", chargeIds);

      (allocs || []).forEach((a) => {
        if (!allocationsByCharge.has(a.charge_id)) {
          allocationsByCharge.set(a.charge_id, []);
        }
        allocationsByCharge.get(a.charge_id).push(a);
        paymentIds.push(a.payment_id);
      });
    }

    // Fetch payments details
    const paymentMap = new Map();
    if (paymentIds.length > 0) {
      const { data: paymentsList } = await supabase
        .from("student_fee_payments")
        .select("id, player_id, amount, received_on, payment_method, reference_number, receipt_number, notes, status")
        .in("id", paymentIds)
        .eq("status", "received");

      (paymentsList || []).forEach((p) => {
        paymentMap.set(p.id, p);
      });
    }

    // Process direct payments fetched in parallel step 1
    const playerDirectPaymentsMap = new Map();
    (monthDirectPayments || []).forEach((p) => {
      if (!playerDirectPaymentsMap.has(p.player_id)) {
        playerDirectPaymentsMap.set(p.player_id, []);
      }
      playerDirectPaymentsMap.get(p.player_id).push(p);
    });

    // 7. Assemble Student Rows with Charges, Payments, Outstanding, and Excess
    let studentsData = eligibleStandardPlayers.map((player) => {
      const sportKey = normalizeSport(player.primary_sport);
      const struct = structureMap.get(sportKey) || structureMap.get("all");
      const standardFee = struct ? Number(struct.default_amount) : null;

      const charge = chargeMap.get(player.id) || null;
      const isCharged = Boolean(charge);
      const chargeAmount = isCharged ? Number(charge.amount) : standardFee;
      const actualChargedAmount = isCharged ? Number(charge.amount) : 0;

      // Collect payments for this charge/month
      let studentPayments = [];
      const paymentSeenIds = new Set();

      if (charge) {
        const allocs = allocationsByCharge.get(charge.id) || [];
        allocs.forEach((a) => {
          const p = paymentMap.get(a.payment_id);
          if (p && !paymentSeenIds.has(p.id)) {
            paymentSeenIds.add(p.id);
            studentPayments.push({
              id: p.id,
              amount: Number(a.amount) || Number(p.amount),
              full_payment_amount: Number(p.amount),
              received_on: p.received_on,
              payment_method: p.payment_method,
              receipt_number: p.receipt_number,
              reference_number: p.reference_number,
              notes: p.notes,
            });
          }
        });
      }

      // Check direct notes payments if not captured via allocations
      const directList = playerDirectPaymentsMap.get(player.id) || [];
      directList.forEach((p) => {
        if (!paymentSeenIds.has(p.id)) {
          paymentSeenIds.add(p.id);
          studentPayments.push({
            id: p.id,
            amount: Number(p.amount),
            full_payment_amount: Number(p.amount),
            received_on: p.received_on,
            payment_method: p.payment_method,
            receipt_number: p.receipt_number,
            reference_number: p.reference_number,
            notes: p.notes,
          });
        }
      });

      const totalPaid = studentPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

      // Calculations:
      // Outstanding = MAX(0, Monthly Charge - Total Payments Received)
      // Excess = MAX(0, Total Payments Received - Monthly Charge)
      let outstanding = 0;
      let excess = 0;
      let paymentStatus = "unbilled";

      if (isCharged) {
        outstanding = Math.max(0, actualChargedAmount - totalPaid);
        excess = Math.max(0, totalPaid - actualChargedAmount);

        if (totalPaid === 0) {
          paymentStatus = actualChargedAmount === 0 ? "paid" : "unpaid";
        } else if (totalPaid < actualChargedAmount) {
          paymentStatus = "partially_paid";
        } else if (totalPaid === actualChargedAmount) {
          paymentStatus = "paid";
        } else {
          paymentStatus = "excess";
        }
      } else {
        paymentStatus = "unbilled";
      }

      const studentIdFormatted = player.jersey_number
        ? `LIPS-${String(player.jersey_number).padStart(4, "0")}`
        : `LIPS-${player.id.slice(0, 4).toUpperCase()}`;

      return {
        id: player.id,
        player_id: player.id,
        name: player.name,
        student_id: studentIdFormatted,
        photo_url: player.photo_url,
        primary_sport: player.primary_sport,
        sport_key: sportKey,
        sport_label: getSportLabel(player.primary_sport),
        grade_class: player.grade_class || "—",
        guardian_name: player.guardian_name || null,
        guardian_phone: player.guardian_phone || player.emergency_phone || null,
        programme: "Standard",
        batch_label: "Standard Training Batch",

        // Charge info
        is_charged: isCharged,
        charge_id: charge?.id || null,
        charge_amount: actualChargedAmount,
        standard_rate: standardFee,
        is_custom_fee: Boolean(charge?.calculation_details?.is_custom),
        custom_reason: charge?.calculation_details?.reason || null,
        charge_description: charge?.description || null,
        due_date: charge?.due_date || null,

        // Payment info
        payments: studentPayments,
        total_paid: totalPaid,
        outstanding,
        excess,
        payment_status: paymentStatus,
      };
    });

    // 8. Apply Filters
    if (sportFilter && sportFilter !== "all") {
      studentsData = studentsData.filter(
        (s) => s.sport_key === normalizeSport(sportFilter)
      );
    }

    if (statusFilter && statusFilter !== "all") {
      studentsData = studentsData.filter((s) => s.payment_status === statusFilter);
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      studentsData = studentsData.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.student_id.toLowerCase().includes(q) ||
          s.grade_class.toLowerCase().includes(q) ||
          (s.guardian_name && s.guardian_name.toLowerCase().includes(q)) ||
          (s.guardian_phone && s.guardian_phone.toLowerCase().includes(q))
      );
    }

    // 9. Compute Summary
    const totalBilled = studentsData.reduce((sum, s) => sum + (s.is_charged ? s.charge_amount : 0), 0);
    const totalCollected = studentsData.reduce((sum, s) => sum + s.total_paid, 0);
    const totalOutstanding = studentsData.reduce((sum, s) => sum + s.outstanding, 0);
    const totalExcess = studentsData.reduce((sum, s) => sum + s.excess, 0);

    const summary = {
      month: selectedMonth,
      billing_period: billingPeriod,
      total_eligible_students: eligibleStandardPlayers.length,
      total_scholarship_excluded: scholarshipPlayers.length,
      total_projected_revenue: totalProjectedRevenue,
      total_billed: totalBilled,
      total_collected: totalCollected,
      total_outstanding: totalOutstanding,
      total_excess: totalExcess,
      billed_count: studentsData.filter((s) => s.is_charged).length,
      unbilled_count: studentsData.filter((s) => !s.is_charged).length,
      paid_count: studentsData.filter((s) => s.payment_status === "paid").length,
      unpaid_count: studentsData.filter((s) => s.payment_status === "unpaid").length,
      partially_paid_count: studentsData.filter((s) => s.payment_status === "partially_paid").length,
      excess_count: studentsData.filter((s) => s.payment_status === "excess").length,
      missing_fee_configs: missingFeeConfigSports,
    };

    return NextResponse.json({
      success: true,
      month: selectedMonth,
      billing_period: billingPeriod,
      projection: {
        by_sport: projectionBySport,
        total_projected_revenue: totalProjectedRevenue,
        total_eligible_students: eligibleStandardPlayers.length,
        missing_fee_configs: missingFeeConfigSports,
      },
      summary,
      students: studentsData,
    });
  } catch (err) {
    console.error("GET /api/admin/fees/student-fees error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to load student fees." },
      { status: 500 }
    );
  }
}

// POST /api/admin/fees/student-fees (Manual Monthly Fee Generation)
// Body: { month: "YYYY-MM", due_date: "YYYY-MM-DD", school_id: "..." }
export async function POST(request) {
  try {
    const supabase = getAdminClient();
    const body = await request.json();

    const schoolId = body.school_id || LIPS_DEFAULT_SCHOOL_ID;
    const month = body.month || new Date().toISOString().slice(0, 7);
    const billingPeriod = `${month}-01`;
    const dueDate = body.due_date || `${month}-15`;

    const monthDate = new Date(`${month}-01`);
    const monthLabel = !isNaN(monthDate.getTime())
      ? monthDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })
      : month;

    // 1. Fetch active monthly fee structures for this school
    const { data: structures, error: structErr } = await supabase
      .from("fee_structures")
      .select("*")
      .eq("school_id", schoolId)
      .eq("billing_type", "monthly")
      .eq("is_active", true);

    if (structErr) {
      return NextResponse.json({ error: structErr.message }, { status: 500 });
    }

    const structureMap = new Map();
    (structures || []).forEach((s) => {
      structureMap.set(normalizeSport(s.sport), s);
    });

    // 2. Fetch active players for this school
    const { data: players, error: playerErr } = await supabase
      .from("players")
      .select("id, name, jersey_number, primary_sport, tags, status")
      .eq("school_id", schoolId)
      .eq("status", "active")
      .order("name", { ascending: true });

    if (playerErr) {
      return NextResponse.json({ error: playerErr.message }, { status: 500 });
    }

    // 3. Filter strictly to Standard Training cohort (Scholarship students 100% excluded)
    const eligibleStudents = (players || []).filter((p) => {
      const eligibility = classifyStudentFeeEligibility(p.tags);
      return eligibility.status !== "scholarship";
    });

    if (eligibleStudents.length === 0) {
      return NextResponse.json(
        { error: "No active Standard Programme students found to bill." },
        { status: 400 }
      );
    }

    // 4. Check existing charges for this billing period to prevent duplicate charges
    const { data: existingCharges, error: chgErr } = await supabase
      .from("student_fee_charges")
      .select("id, player_id, sport, amount")
      .eq("school_id", schoolId)
      .eq("billing_period", billingPeriod)
      .neq("status", "cancelled");

    if (chgErr) {
      return NextResponse.json({ error: chgErr.message }, { status: 500 });
    }

    const existingPlayerIds = new Set((existingCharges || []).map((c) => c.player_id));

    // 5. Build charge rows, skipping duplicates and blocking missing fee structures
    const chargesToInsert = [];
    const skippedDuplicates = [];
    const blockedMissingConfigs = [];
    const assignmentsToSync = [];

    for (const student of eligibleStudents) {
      const sportKey = normalizeSport(student.primary_sport);
      const sportName = getSportLabel(student.primary_sport);

      // Duplicate prevention
      if (existingPlayerIds.has(student.id)) {
        skippedDuplicates.push({
          id: student.id,
          name: student.name,
          sport: sportName,
        });
        continue;
      }

      // Applicable standard fee structure
      const struct = structureMap.get(sportKey) || structureMap.get("all");
      if (!struct) {
        blockedMissingConfigs.push({
          id: student.id,
          name: student.name,
          sport: sportName,
          reason: `No standard fee configured for ${sportName}.`,
        });
        continue;
      }

      const amount = Number(struct.default_amount);

      chargesToInsert.push({
        school_id: schoolId,
        player_id: student.id,
        fee_structure_id: struct.id,
        sport: sportKey,
        fee_item_code: "training_fee",
        charge_type: "monthly",
        billing_period: billingPeriod,
        due_date: dueDate,
        description: `${monthLabel} ${sportName} Training Fee`,
        amount: amount,
        status: "active",
        calculation_details: {
          month: monthLabel,
          sport: sportKey,
          rate: amount,
          structure_name: struct.name,
          structure_id: struct.id,
          generated_at: new Date().toISOString(),
        },
      });

      // Prepare internal assignment sync
      assignmentsToSync.push({
        school_id: schoolId,
        player_id: student.id,
        fee_structure_id: struct.id,
        effective_from: struct.effective_from || billingPeriod,
        notes: `Auto-assigned for ${struct.name}`,
      });
    }

    // 6. Insert new charges
    let insertedRows = [];
    if (chargesToInsert.length > 0) {
      const { data, error: insertError } = await supabase
        .from("student_fee_charges")
        .insert(chargesToInsert)
        .select();

      if (insertError) {
        console.error("student_fee_charges insert error:", insertError);
        return NextResponse.json({ error: insertError.message }, { status: 500 });
      }
      insertedRows = data || [];

      // Auto-sync internal student_fee_assignments for integrity
      try {
        if (assignmentsToSync.length > 0) {
          await supabase
            .from("student_fee_assignments")
            .upsert(assignmentsToSync, { onConflict: "player_id,fee_structure_id", ignoreDuplicates: true });
        }
      } catch (assignSyncErr) {
        // Non-blocking log
        console.warn("Assignment auto-sync warning:", assignSyncErr);
      }
    }

    const totalBilled = insertedRows.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);

    return NextResponse.json({
      success: true,
      charges_generated: insertedRows.length,
      total_billed: totalBilled,
      month: monthLabel,
      billing_period: billingPeriod,
      duplicates_skipped: skippedDuplicates.length,
      blocked_students: blockedMissingConfigs,
      message: `Successfully generated ${insertedRows.length} monthly fee charges for ${monthLabel} totaling ₹${totalBilled.toLocaleString("en-IN")}.${skippedDuplicates.length > 0 ? ` (${skippedDuplicates.length} duplicates skipped)` : ""}${blockedMissingConfigs.length > 0 ? ` (${blockedMissingConfigs.length} students blocked due to missing fee config)` : ""}`,
    });
  } catch (err) {
    console.error("POST /api/admin/fees/student-fees error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to generate monthly charges." },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/fees/student-fees (Edit Individual Student Monthly Charge)
// Body: { charge_id: "...", amount: 1000, reason: "Late admission - joined Nov 15" }
export async function PATCH(request) {
  try {
    const supabase = getAdminClient();
    const body = await request.json();

    const { charge_id, amount, reason, school_id = LIPS_DEFAULT_SCHOOL_ID } = body;

    if (!charge_id) {
      return NextResponse.json(
        { error: "Charge ID is required to edit an individual fee." },
        { status: 400 }
      );
    }

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount < 0) {
      return NextResponse.json(
        { error: "Amount must be a non-negative number." },
        { status: 400 }
      );
    }

    // 1. Fetch existing charge
    const { data: existing, error: existErr } = await supabase
      .from("student_fee_charges")
      .select("*")
      .eq("id", charge_id)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (existErr || !existing) {
      return NextResponse.json(
        { error: "Monthly fee charge record not found." },
        { status: 404 }
      );
    }

    // 2. Fetch payments allocated to this charge to compute resulting balances
    const { data: allocs } = await supabase
      .from("student_fee_payment_allocations")
      .select("amount")
      .eq("charge_id", charge_id);

    const totalPaid = (allocs || []).reduce((sum, a) => sum + (Number(a.amount) || 0), 0);

    // 3. Update charge amount and audit notes
    const calcDetails = {
      ...(existing.calculation_details || {}),
      original_amount: existing.calculation_details?.original_amount || existing.amount,
      is_custom: true,
      custom_amount: numAmount,
      reason: reason || "Individual fee adjustment",
      adjusted_at: new Date().toISOString(),
    };

    const updatePayload = {
      amount: numAmount,
      calculation_details: calcDetails,
    };

    const { data: updatedCharge, error: updateErr } = await supabase
      .from("student_fee_charges")
      .update(updatePayload)
      .eq("id", charge_id)
      .select()
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    // 4. Calculate resulting outstanding or excess
    const newOutstanding = Math.max(0, numAmount - totalPaid);
    const newExcess = Math.max(0, totalPaid - numAmount);

    return NextResponse.json({
      success: true,
      message: `Monthly charge updated to ₹${numAmount.toLocaleString("en-IN")}.`,
      data: updatedCharge,
      financials: {
        charge_amount: numAmount,
        total_paid: totalPaid,
        outstanding: newOutstanding,
        excess: newExcess,
      },
    });
  } catch (err) {
    console.error("PATCH /api/admin/fees/student-fees error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to update individual monthly fee." },
      { status: 500 }
    );
  }
}
