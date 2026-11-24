import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES } from "@/lib/server/authContext";

// POST /api/admin/players/payments/reverse
// Body: { payment_id, reason, admin_name }
export async function POST(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;
    const body = await request.json();

    const paymentId = body.payment_id || body.id;
    const reason = (body.reason || "").trim();
    const adminName = context.fullName || body.admin_name || "Admin";

    if (!paymentId) {
      return NextResponse.json(
        { error: "Payment ID is required to reverse a payment." },
        { status: 400 }
      );
    }

    if (!reason) {
      return NextResponse.json(
        { error: "A valid reason for reversal is required." },
        { status: 400 }
      );
    }

    // 1. Fetch existing payment strictly within caller's institution
    const { data: existing, error: existErr } = await supabase
      .from("student_fee_payments")
      .select("id, player_id, amount, received_on, receipt_number, notes, status")
      .eq("id", paymentId)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (existErr || !existing) {
      return NextResponse.json(
        { error: "Payment record not found." },
        { status: 404 }
      );
    }

    if (existing.status === "voided") {
      return NextResponse.json(
        { error: "This payment has already been reversed." },
        { status: 400 }
      );
    }

    // 2. Fetch student details for confirmation message
    const { data: student } = await supabase
      .from("players")
      .select("id, name")
      .eq("id", existing.player_id)
      .maybeSingle();

    // 3. Build audit trail and metadata
    let existingMeta = {};
    try {
      if (existing.notes && existing.notes.startsWith("{")) {
        existingMeta = JSON.parse(existing.notes);
      }
    } catch {}

    const auditTrail = Array.isArray(existingMeta.audit_trail) ? [...existingMeta.audit_trail] : [];
    auditTrail.push({
      action: "VOIDED",
      timestamp: new Date().toISOString(),
      reason: reason,
      by: adminName,
      amount: Number(existing.amount),
    });

    const updatedMeta = {
      ...existingMeta,
      voided_at: new Date().toISOString(),
      void_reason: reason,
      voided_by: adminName,
      audit_trail: auditTrail,
    };

    // 4. Update status to 'voided'
    const { error: updErr } = await supabase
      .from("student_fee_payments")
      .update({
        status: "voided",
        notes: JSON.stringify(updatedMeta),
      })
      .eq("id", paymentId);

    if (updErr) {
      return NextResponse.json(
        { error: updErr.message || "Failed to update payment status." },
        { status: 500 }
      );
    }

    // 5. De-allocate matching charge allocation so the month returns to Unpaid
    await supabase
      .from("student_fee_payment_allocations")
      .delete()
      .eq("payment_id", paymentId);

    // 6. Recalculate student's total paid
    const { data: allPayments } = await supabase
      .from("student_fee_payments")
      .select("amount")
      .eq("player_id", existing.player_id)
      .eq("status", "received");

    const newTotalPaid = (allPayments || []).reduce(
      (sum, p) => sum + (Number(p.amount) || 0),
      0
    );

    return NextResponse.json({
      success: true,
      message: `Payment ${existing.receipt_number || ""} of ₹${Number(existing.amount).toLocaleString("en-IN")} for ${student?.name || "student"} was reversed successfully.`,
      payment_id: paymentId,
      player_id: existing.player_id,
      receipt_number: existing.receipt_number,
      amount_reversed: Number(existing.amount),
      new_total_paid: newTotalPaid,
      student_name: student?.name,
    });
  } catch (err) {
    console.error("POST /api/admin/players/payments/reverse error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to reverse payment." },
      { status: 500 }
    );
  }
}
