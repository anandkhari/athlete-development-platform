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
 * GET /api/admin/fees/reconcile
 * Finds students who have available credit AND outstanding unpaid charges.
 * Previews the FIFO reconciliation allocations for each student.
 */
export async function GET(request) {
  try {
    const supabase = getAdminClient();
    const { searchParams } = new URL(request.url);

    const schoolId = searchParams.get("school_id") || LIPS_DEFAULT_SCHOOL_ID;
    const playerId = searchParams.get("player_id");

    // 1. Fetch account balances from view for students with available_credit > 0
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
      return NextResponse.json({ error: accError.message }, { status: 500 });
    }

    if (!accountsWithCredit || accountsWithCredit.length === 0) {
      return NextResponse.json({
        reconcilable_count: 0,
        candidates: [],
        message: "No students currently have unallocated available credit.",
      });
    }

    // 2. For each student with credit, fetch their outstanding charges
    const candidatePlayerIds = accountsWithCredit.map((a) => a.player_id);

    const { data: outstandingCharges, error: chgError } = await supabase
      .from("v_student_fee_charge_balances")
      .select("*")
      .in("player_id", candidatePlayerIds)
      .gt("outstanding_amount", 0)
      .order("due_date", { ascending: true })
      .order("created_at", { ascending: true });

    if (chgError) {
      return NextResponse.json({ error: chgError.message }, { status: 500 });
    }

    // Group charges by player_id
    const chargesByPlayer = new Map();
    (outstandingCharges || []).forEach((c) => {
      if (!chargesByPlayer.has(c.player_id)) {
        chargesByPlayer.set(c.player_id, []);
      }
      chargesByPlayer.get(c.player_id).push(c);
    });

    // 3. Fetch original payments for these players to get exact receipt numbers
    const { data: payments, error: payError } = await supabase
      .from("student_fee_payments")
      .select("id, player_id, amount, received_on, payment_method, receipt_number, notes")
      .in("player_id", candidatePlayerIds)
      .order("received_on", { ascending: true })
      .order("created_at", { ascending: true });

    if (payError) {
      return NextResponse.json({ error: payError.message }, { status: 500 });
    }

    // Also fetch existing allocations to know how much has already been allocated per payment
    const paymentIds = (payments || []).map((p) => p.id);
    const { data: existingAllocations } = paymentIds.length > 0
      ? await supabase.from("student_fee_payment_allocations").select("payment_id, amount").in("payment_id", paymentIds)
      : { data: [] };

    const allocatedSumByPayment = new Map();
    (existingAllocations || []).forEach((al) => {
      allocatedSumByPayment.set(al.payment_id, (allocatedSumByPayment.get(al.payment_id) || 0) + Number(al.amount));
    });

    // Fetch player names and details
    const { data: players } = await supabase
      .from("players")
      .select("id, name, jersey_number, primary_sport, grade_class")
      .in("id", candidatePlayerIds);

    const playerMap = new Map((players || []).map((p) => [p.id, p]));

    // Build reconciliation candidates list
    const candidates = [];

    for (const acc of accountsWithCredit) {
      const pId = acc.player_id;
      const playerCharges = chargesByPlayer.get(pId) || [];
      const totalOutstanding = playerCharges.reduce((sum, c) => sum + Number(c.outstanding_amount || 0), 0);

      // Only consider if student actually has outstanding charges to reconcile against
      if (totalOutstanding <= 0) {
        continue;
      }

      const player = playerMap.get(pId);
      const studentPayments = (payments || []).filter((p) => p.player_id === pId);

      // Calculate how much unallocated money each payment still holds
      const paymentsWithUnallocated = studentPayments.map((p) => {
        const allocated = allocatedSumByPayment.get(p.id) || 0;
        const unallocated = Math.max(0, Number(p.amount) - allocated);
        return {
          ...p,
          allocated_previously: allocated,
          unallocated_credit: unallocated,
        };
      }).filter((p) => p.unallocated_credit > 0);

      // Build FIFO allocation plan
      const plannedAllocations = [];
      let totalAmountToApply = 0;

      // Outer loop: charges (oldest first)
      for (const chg of playerCharges) {
        let chargeRemaining = Number(chg.outstanding_amount) || 0;
        if (chargeRemaining <= 0) continue;

        // Inner loop: payments (oldest first)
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
        const remainingExcessCredit = Math.max(0, availableCreditBefore - totalAmountToApply);
        const remainingOutstandingAfter = Math.max(0, totalOutstanding - totalAmountToApply);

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
          remaining_excess_credit: remainingExcessCredit,
          remaining_outstanding_after: remainingOutstandingAfter,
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

    return NextResponse.json({
      reconcilable_count: candidates.length,
      candidates,
    });
  } catch (err) {
    console.error("GET /api/admin/fees/reconcile error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to preview credit reconciliation." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/fees/reconcile
 * Executes credit reconciliation for one or all students.
 * Allocates available credit to outstanding charges in FIFO order using original payments.
 * NEVER creates duplicate payments or duplicate receipts.
 */
export async function POST(request) {
  try {
    const supabase = getAdminClient();
    const body = await request.json();

    const schoolId = body.school_id || body.schoolId || LIPS_DEFAULT_SCHOOL_ID;
    const playerId = body.player_id || body.playerId;
    const isPreview = Boolean(body.preview);

    // Call GET logic internally to get the exact preview / allocation plan
    const url = new URL(`http://localhost/api/admin/fees/reconcile?school_id=${schoolId}${playerId ? `&player_id=${playerId}` : ""}`);
    const getReq = new Request(url);
    const getRes = await GET(getReq);
    const planData = await getRes.json();

    if (!getRes.ok) {
      return NextResponse.json({ error: planData.error || "Failed to generate reconciliation plan." }, { status: 500 });
    }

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

    // Prepare rows for student_fee_payment_allocations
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
        return NextResponse.json({ error: insertError.message }, { status: 500 });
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
      { error: err.message || "Failed to apply credit reconciliation." },
      { status: 500 }
    );
  }
}
