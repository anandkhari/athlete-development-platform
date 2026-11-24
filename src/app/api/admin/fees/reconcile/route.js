import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES } from "@/lib/server/authContext";

async function buildReconciliationPlan(supabase, schoolId, playerId = null) {
  let balanceQuery = supabase
    .from("v_student_fee_account_balances")
    .select("*")
    .eq("school_id", schoolId)
    .gt("available_credit", 0);

  if (playerId) {
    balanceQuery = balanceQuery.eq("player_id", playerId);
  }

  const { data: accountsWithCredit, error: accError } = await balanceQuery;
  if (accError) {
    throw new Error(accError.message);
  }

  if (!accountsWithCredit || accountsWithCredit.length === 0) {
    return {
      reconcilable_count: 0,
      candidates: [],
      message: "No students currently have unallocated available credit.",
    };
  }

  const candidatePlayerIds = accountsWithCredit.map((a) => a.player_id);

  const { data: outstandingCharges, error: chgError } = await supabase
    .from("v_student_fee_charge_balances")
    .select("*")
    .eq("school_id", schoolId)
    .in("player_id", candidatePlayerIds)
    .gt("outstanding_amount", 0)
    .order("billing_period", { ascending: true })
    .order("due_date", { ascending: true })
    .order("created_at", { ascending: true });

  if (chgError) {
    throw new Error(chgError.message);
  }

  const chargesByPlayer = new Map();
  (outstandingCharges || []).forEach((c) => {
    if (!chargesByPlayer.has(c.player_id)) chargesByPlayer.set(c.player_id, []);
    chargesByPlayer.get(c.player_id).push(c);
  });

  const { data: payments } = await supabase
    .from("student_fee_payments")
    .select("id, player_id, amount, received_on, receipt_number")
    .eq("school_id", schoolId)
    .in("player_id", candidatePlayerIds)
    .eq("status", "received")
    .order("received_on", { ascending: true })
    .order("created_at", { ascending: true });

  const paymentIds = (payments || []).map((p) => p.id);
  const allocatedSumByPayment = new Map();
  if (paymentIds.length > 0) {
    const { data: allocs } = await supabase
      .from("student_fee_payment_allocations")
      .select("payment_id, amount")
      .eq("school_id", schoolId)
      .in("payment_id", paymentIds);
    (allocs || []).forEach((al) => {
      allocatedSumByPayment.set(
        al.payment_id,
        (allocatedSumByPayment.get(al.payment_id) || 0) + (Number(al.amount) || 0)
      );
    });
  }

  const { data: players } = await supabase
    .from("players")
    .select("id, name, jersey_number, primary_sport, grade_class")
    .eq("school_id", schoolId)
    .in("id", candidatePlayerIds);

  const playerMap = new Map((players || []).map((p) => [p.id, p]));
  const candidates = [];

  for (const acc of accountsWithCredit) {
    const pId = acc.player_id;
    const playerCharges = chargesByPlayer.get(pId) || [];
    const totalOutstanding = playerCharges.reduce((sum, c) => sum + Number(c.outstanding_amount || 0), 0);
    if (totalOutstanding <= 0) continue;

    const player = playerMap.get(pId);
    const studentPayments = (payments || []).filter((p) => p.player_id === pId);
    const paymentsWithUnallocated = studentPayments
      .map((p) => {
        const allocated = allocatedSumByPayment.get(p.id) || 0;
        const unallocated = Math.max(0, Number(p.amount) - allocated);
        return { ...p, allocated_previously: allocated, unallocated_credit: unallocated };
      })
      .filter((p) => p.unallocated_credit > 0);

    const plannedAllocations = [];
    let totalAmountToApply = 0;

    for (const chg of playerCharges) {
      let chargeRemaining = Number(chg.outstanding_amount) || 0;
      if (chargeRemaining <= 0) continue;

      for (const pay of paymentsWithUnallocated) {
        if (pay.unallocated_credit <= 0) continue;
        if (chargeRemaining <= 0) break;

        const toApply = Math.min(pay.unallocated_credit, chargeRemaining);
        plannedAllocations.push({
          payment_id: pay.id,
          receipt_number: pay.receipt_number,
          payment_date: pay.received_on,
          charge_id: chg.charge_id,
          charge_description: chg.description,
          charge_due_date: chg.due_date,
          charge_outstanding_before: chargeRemaining,
          amount_to_allocate: toApply,
          charge_outstanding_after: chargeRemaining - toApply,
        });

        pay.unallocated_credit -= toApply;
        chargeRemaining -= toApply;
        totalAmountToApply += toApply;
      }
    }

    if (plannedAllocations.length > 0) {
      const availableCreditBefore = Number(acc.available_credit) || 0;
      candidates.push({
        player_id: pId,
        name: player?.name || "Unknown",
        student_id: player?.jersey_number
          ? `LIPS-${String(player.jersey_number).padStart(4, "0")}`
          : `LIPS-${pId.slice(0, 4).toUpperCase()}`,
        primary_sport: player?.primary_sport,
        grade_class: player?.grade_class,
        available_credit_before: availableCreditBefore,
        total_outstanding_before: totalOutstanding,
        amount_to_reconcile: totalAmountToApply,
        remaining_excess_credit: Math.max(0, availableCreditBefore - totalAmountToApply),
        remaining_outstanding_after: Math.max(0, totalOutstanding - totalAmountToApply),
        planned_allocations: plannedAllocations,
        payments_used: paymentsWithUnallocated.map((p) => ({
          id: p.id,
          receipt_number: p.receipt_number,
          received_on: p.received_on,
          amount: p.amount,
        })),
      });
    }
  }

  return { reconcilable_count: candidates.length, candidates };
}

export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const playerId = searchParams.get("player_id");

    const result = await buildReconciliationPlan(supabase, context.schoolId, playerId);
    return NextResponse.json(result);
  } catch (err) {
    console.error("GET /api/admin/fees/reconcile error:", err);
    return NextResponse.json(
      { error: "Failed to preview credit reconciliation." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();

    const schoolId = context.schoolId;
    const playerId = body.player_id || body.playerId || null;
    const isPreview = Boolean(body.preview);

    const planData = await buildReconciliationPlan(supabase, schoolId, playerId);
    const candidates = planData.candidates || [];

    if (candidates.length === 0) {
      return NextResponse.json({
        success: false,
        message: "No outstanding charges or available credit found to reconcile.",
        candidates: [],
      });
    }

    if (isPreview) {
      return NextResponse.json({
        preview: true,
        reconcilable_count: candidates.length,
        candidates,
      });
    }

    const allocationRowsToInsert = [];
    let totalAllocatedSum = 0;

    for (const c of candidates) {
      for (const alloc of c.planned_allocations) {
        allocationRowsToInsert.push({
          school_id: schoolId,
          payment_id: alloc.payment_id,
          charge_id: alloc.charge_id,
          amount: alloc.amount_to_allocate,
          allocation_type: "apply",
          reason: `Credit reconciliation from receipt ${alloc.receipt_number}`,
        });
        totalAllocatedSum += alloc.amount_to_allocate;
      }
    }

    if (allocationRowsToInsert.length > 0) {
      const { data: insertedAllocations, error: insertError } = await supabase
        .from("student_fee_payment_allocations")
        .insert(allocationRowsToInsert)
        .select();

      if (insertError) {
        console.error("student_fee_payment_allocations insert error:", insertError);
        return NextResponse.json({ error: "Failed to save credit allocations." }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        allocations_count: insertedAllocations?.length || allocationRowsToInsert.length,
        total_allocated_amount: totalAllocatedSum,
        students_reconciled: candidates.length,
        message: `Successfully allocated ₹${totalAllocatedSum.toLocaleString("en-IN")} of existing credit across outstanding charges for ${candidates.length} student(s).`,
      });
    }

    return NextResponse.json({
      success: true,
      allocations_count: 0,
      total_allocated_amount: 0,
      message: "Nothing to reconcile.",
    });
  } catch (err) {
    console.error("POST /api/admin/fees/reconcile error:", err);
    return NextResponse.json(
      { error: "Failed to apply credit reconciliation." },
      { status: 500 }
    );
  }
}
