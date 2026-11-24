import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES } from "@/lib/server/authContext";

/**
 * Generates an official unique receipt number (e.g. LIPS-RCP-202610-0002)
 */
async function generateReceiptNumber(supabase, schoolId, dateStr) {
  const dateObj = new Date(dateStr);
  const yearMonth = isNaN(dateObj.getTime())
    ? new Date().toISOString().slice(0, 7).replace("-", "")
    : `${dateObj.getFullYear()}${String(dateObj.getMonth() + 1).padStart(2, "0")}`;

  const prefix = `LIPS-RCP-${yearMonth}-`;

  try {
    const { count } = await supabase
      .from("student_fee_payments")
      .select("id", { count: "exact", head: true })
      .eq("school_id", schoolId)
      .ilike("receipt_number", `${prefix}%`);

    const nextSeq = (count || 0) + 1;
    const candidate = `${prefix}${String(nextSeq).padStart(4, "0")}`;

    const { data: existing } = await supabase
      .from("student_fee_payments")
      .select("id")
      .eq("receipt_number", candidate)
      .maybeSingle();

    if (existing) {
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      return `${prefix}${randomSuffix}`;
    }

    return candidate;
  } catch {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}${randomSuffix}`;
  }
}

// GET /api/admin/players/payments?player_id=...
export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const playerId = searchParams.get("player_id");
    const schoolId = context.schoolId;
    const includeVoided = searchParams.get("include_voided") === "true";

    if (!playerId) {
      // If no player_id, return payment totals grouped by player
      const { data: payments, error } = await supabase
        .from("student_fee_payments")
        .select("id, player_id, amount, received_on, payment_method, reference_number, receipt_number, notes, status, created_at")
        .eq("school_id", schoolId)
        .eq("status", "received")
        .order("created_at", { ascending: false });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      const totalsMap = {};
      (payments || []).forEach((p) => {
        const amt = Number(p.amount) || 0;
        totalsMap[p.player_id] = (totalsMap[p.player_id] || 0) + amt;
      });

      return NextResponse.json({
        success: true,
        data: {
          payments: payments || [],
          totals_by_player: totalsMap,
        },
      });
    }

    // Fetch payments for a specific student strictly within this institution
    let query = supabase
      .from("student_fee_payments")
      .select("*")
      .eq("school_id", schoolId)
      .eq("player_id", playerId);

    if (!includeVoided) {
      // Exclude voided and refunded by default from active list, or include with status flag
      query = query.neq("status", "voided");
    }

    const { data: rawPayments, error } = await query
      .order("received_on", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Enrich payments with parsed month and audit trail
    const enrichedPayments = (rawPayments || []).map((p) => {
      let meta = {};
      let plainNotes = p.notes || "";
      try {
        if (p.notes && p.notes.startsWith("{")) {
          meta = JSON.parse(p.notes);
          plainNotes = meta.original_notes || "";
        }
      } catch {}

      const targetMonth = meta.billing_period || (p.received_on ? p.received_on.slice(0, 7) + "-01" : "2026-10-01");
      const monthDate = new Date(targetMonth);
      const monthLabel = !isNaN(monthDate.getTime())
        ? monthDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })
        : targetMonth;

      return {
        ...p,
        billing_period: targetMonth,
        month_label: monthLabel,
        plain_notes: plainNotes,
        audit_trail: meta.audit_trail || [],
        voided_at: meta.voided_at || null,
        void_reason: meta.void_reason || null,
        is_voided: p.status === "voided" || p.status === "refunded",
      };
    });

    const activePayments = enrichedPayments.filter((p) => p.status === "received");
    const totalPaid = activePayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const lastPaymentDate = activePayments.length > 0 ? activePayments[0].received_on : null;

    return NextResponse.json({
      success: true,
      data: {
        player_id: playerId,
        total_paid: totalPaid,
        total_transactions: activePayments.length,
        last_payment_date: lastPaymentDate,
        payments: enrichedPayments,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to fetch student payments" },
      { status: 500 }
    );
  }
}

// POST /api/admin/players/payments
export async function POST(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();

    const playerId = body.player_id || body.playerId;
    const schoolId = context.schoolId;
    const rawAmount = body.amount;
    const paymentDate = body.received_on || body.payment_date || body.paymentDate;
    const paymentMethod = body.payment_method || body.paymentMethod || "cash";
    const referenceNumber = body.reference_number || body.referenceNumber;
    const notes = body.notes;
    const allowDuplicate = Boolean(body.allow_duplicate);
    const adminName = context.fullName || body.admin_name || "Admin";

    // 1. Validation
    if (!playerId) {
      return NextResponse.json(
        { error: "Student ID is required to record a payment." },
        { status: 400 }
      );
    }

    const numAmount = Number(rawAmount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json(
        { error: "Payment amount must be a positive number greater than 0." },
        { status: 400 }
      );
    }

    // Verify student exists AND belongs to caller's institution
    const { data: student, error: studentErr } = await supabase
      .from("players")
      .select("id, name, school_id, primary_sport")
      .eq("id", playerId)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (studentErr || !student) {
      return NextResponse.json(
        { error: "Student record not found in the database." },
        { status: 404 }
      );
    }

    const cleanDate = typeof paymentDate === "string" && paymentDate.trim()
      ? paymentDate.trim()
      : new Date().toISOString().split("T")[0];

    const targetBillingPeriod = body.billing_period || `${cleanDate.slice(0, 7)}-01`;

    const cleanMethod = typeof paymentMethod === "string" && paymentMethod.trim()
      ? paymentMethod.trim().toLowerCase()
      : "cash";

    const cleanRef = typeof referenceNumber === "string" && referenceNumber.trim()
      ? referenceNumber.trim()
      : null;

    const cleanNotes = typeof notes === "string" && notes.trim()
      ? notes.trim()
      : null;

    const effectiveSchoolId = student.school_id || schoolId;

    // 2. Duplicate Check
    if (!allowDuplicate) {
      const { data: existingPayments } = await supabase
        .from("student_fee_payments")
        .select("id, receipt_number, amount, received_on, notes, status")
        .eq("player_id", playerId)
        .eq("status", "received");

      const duplicate = (existingPayments || []).find((p) => {
        let meta = {};
        try {
          if (p.notes && p.notes.startsWith("{")) meta = JSON.parse(p.notes);
        } catch {}
        const m = meta.billing_period || (p.received_on ? p.received_on.slice(0, 7) + "-01" : "");
        return m === targetBillingPeriod;
      });

      if (duplicate) {
        return NextResponse.json(
          {
            duplicate_detected: true,
            is_duplicate: true,
            existing_payment_id: duplicate.id,
            existing_receipt: duplicate.receipt_number,
            existing_amount: Number(duplicate.amount),
            existing_date: duplicate.received_on,
            target_month: targetBillingPeriod,
            existing_payment: duplicate,
            error: `A payment of ₹${Number(duplicate.amount).toLocaleString("en-IN")} has already been recorded for this month under receipt ${duplicate.receipt_number}.`,
          },
          { status: 409 }
        );
      }
    }

    // 3. Generate Receipt Number
    const receiptNumber = await generateReceiptNumber(supabase, effectiveSchoolId, cleanDate);

    // 4. Build Structured Metadata in notes
    const structuredNotes = {
      billing_period: targetBillingPeriod,
      original_notes: cleanNotes,
      audit_trail: [
        {
          action: "CREATED",
          timestamp: new Date().toISOString(),
          amount: numAmount,
          received_on: cleanDate,
          by: adminName,
        },
      ],
    };

    // 5. Insert Payment Record
    const paymentPayload = {
      school_id: effectiveSchoolId,
      player_id: playerId,
      amount: numAmount,
      received_on: cleanDate,
      payment_method: cleanMethod,
      reference_number: cleanRef,
      receipt_number: receiptNumber,
      notes: JSON.stringify(structuredNotes),
      status: "received",
      recorded_by: adminName,
    };

    const { data: insertedPayment, error: insertErr } = await supabase
      .from("student_fee_payments")
      .insert(paymentPayload)
      .select()
      .single();

    if (insertErr) {
      console.error("Payment insert error:", insertErr);
      return NextResponse.json(
        { error: insertErr.message || "Failed to record payment in database." },
        { status: 500 }
      );
    }

    // 6. Link to matching monthly charge in student_fee_payment_allocations if available
    const { data: matchingCharge } = await supabase
      .from("student_fee_charges")
      .select("id, amount, status")
      .eq("player_id", playerId)
      .eq("billing_period", targetBillingPeriod)
      .eq("status", "active")
      .maybeSingle();

    if (matchingCharge) {
      await supabase.from("student_fee_payment_allocations").insert({
        school_id: effectiveSchoolId,
        payment_id: insertedPayment.id,
        charge_id: matchingCharge.id,
        allocation_type: "apply",
        amount: Math.min(numAmount, Number(matchingCharge.amount)),
        reason: `Payment allocation via ${cleanMethod.toUpperCase()}`,
        recorded_by: adminName,
      });
    }

    // 7. Calculate Updated Total Paid for Student (only 'received' status)
    const { data: allPayments } = await supabase
      .from("student_fee_payments")
      .select("amount")
      .eq("player_id", playerId)
      .eq("status", "received");

    const newTotalPaid = (allPayments || []).reduce(
      (sum, p) => sum + (Number(p.amount) || 0),
      0
    );

    return NextResponse.json({
      success: true,
      message: `Payment of ₹${numAmount.toLocaleString("en-IN")} recorded successfully for ${student.name}.`,
      payment: insertedPayment,
      total_paid: newTotalPaid,
      student: {
        id: student.id,
        name: student.name,
      },
    });
  } catch (err) {
    console.error("POST payment error:", err);
    return NextResponse.json(
      { error: err.message || "An unexpected error occurred while recording payment." },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/players/payments
// Body: { payment_id, amount, received_on, billing_period, payment_method, reference_number, notes, admin_name }
export async function PATCH(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;
    const body = await request.json();

    const paymentId = body.payment_id || body.id;
    if (!paymentId) {
      return NextResponse.json({ error: "Payment ID is required." }, { status: 400 });
    }

    // Verify existing payment belongs to caller's institution
    const { data: existing, error: existErr } = await supabase
      .from("student_fee_payments")
      .select("id, player_id, amount, received_on, payment_method, reference_number, receipt_number, notes, status")
      .eq("id", paymentId)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (existErr || !existing) {
      return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
    }

    if (existing.status === "voided") {
      return NextResponse.json({ error: "Cannot edit a voided payment. Please restore or record a new payment." }, { status: 400 });
    }

    let existingMeta = {};
    let existingPlainNotes = existing.notes || "";
    try {
      if (existing.notes && existing.notes.startsWith("{")) {
        existingMeta = JSON.parse(existing.notes);
        existingPlainNotes = existingMeta.original_notes || "";
      }
    } catch {}

    const adminName = body.admin_name || "Admin";
    const updatePayload = {};
    const oldValues = {
      amount: Number(existing.amount),
      received_on: existing.received_on,
      billing_period: existingMeta.billing_period || (existing.received_on ? existing.received_on.slice(0, 7) + "-01" : "2026-10-01"),
      payment_method: existing.payment_method,
      reference_number: existing.reference_number,
      notes: existingPlainNotes,
    };

    if (body.amount !== undefined) {
      const numAmount = Number(body.amount);
      if (isNaN(numAmount) || numAmount <= 0) {
        return NextResponse.json({ error: "Valid positive payment amount required." }, { status: 400 });
      }
      updatePayload.amount = numAmount;
    }

    if (body.received_on !== undefined && body.received_on.trim()) {
      updatePayload.received_on = body.received_on.trim();
    }

    if (body.payment_method !== undefined && body.payment_method.trim()) {
      updatePayload.payment_method = body.payment_method.trim().toLowerCase();
    }

    if (body.reference_number !== undefined) {
      updatePayload.reference_number = body.reference_number ? body.reference_number.trim() : null;
    }

    const updatedBillingPeriod = body.billing_period || existingMeta.billing_period || (updatePayload.received_on || existing.received_on).slice(0, 7) + "-01";
    const updatedPlainNotes = body.notes !== undefined ? (body.notes ? body.notes.trim() : "") : existingPlainNotes;

    // Build updated audit trail
    const auditTrail = Array.isArray(existingMeta.audit_trail) ? [...existingMeta.audit_trail] : [];
    auditTrail.push({
      action: "EDITED",
      timestamp: new Date().toISOString(),
      by: adminName,
      old_values: oldValues,
      new_values: {
        amount: updatePayload.amount !== undefined ? updatePayload.amount : oldValues.amount,
        received_on: updatePayload.received_on !== undefined ? updatePayload.received_on : oldValues.received_on,
        billing_period: updatedBillingPeriod,
        payment_method: updatePayload.payment_method !== undefined ? updatePayload.payment_method : oldValues.payment_method,
        reference_number: updatePayload.reference_number !== undefined ? updatePayload.reference_number : oldValues.reference_number,
        notes: updatedPlainNotes,
      },
    });

    const newMeta = {
      ...existingMeta,
      billing_period: updatedBillingPeriod,
      original_notes: updatedPlainNotes,
      audit_trail: auditTrail,
    };

    updatePayload.notes = JSON.stringify(newMeta);

    const { data: updated, error: updateErr } = await supabase
      .from("student_fee_payments")
      .update(updatePayload)
      .eq("id", paymentId)
      .select()
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    // Update allocation amount if linked
    if (updatePayload.amount !== undefined) {
      await supabase
        .from("student_fee_payment_allocations")
        .update({ amount: updatePayload.amount })
        .eq("payment_id", paymentId);
    }

    // Calculate new total paid for the student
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
      message: `Payment ${existing.receipt_number || ""} updated successfully.`,
      payment: updated,
      total_paid: newTotalPaid,
    });
  } catch (err) {
    console.error("PATCH payment error:", err);
    return NextResponse.json({ error: err.message || "Failed to update payment." }, { status: 500 });
  }
}

// DELETE /api/admin/players/payments?payment_id=...
// Reversible soft-reversal using native 'voided' status
export async function DELETE(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;
    const { searchParams } = new URL(request.url);
    const paymentId = searchParams.get("payment_id") || searchParams.get("id");
    const reason = searchParams.get("reason") || "Reversed by administrator";
    const adminName = context.fullName || searchParams.get("admin_name") || "Admin";

    if (!paymentId) {
      return NextResponse.json({ error: "Payment ID is required to reverse payment." }, { status: 400 });
    }

    const { data: existing, error: existErr } = await supabase
      .from("student_fee_payments")
      .select("id, player_id, amount, receipt_number, notes, status")
      .eq("id", paymentId)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (existErr || !existing) {
      return NextResponse.json({ error: "Payment record not found." }, { status: 404 });
    }

    if (existing.status === "voided") {
      return NextResponse.json({ error: "Payment is already voided." }, { status: 400 });
    }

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

    // Soft-reverse using native 'voided' status
    const { error: updErr } = await supabase
      .from("student_fee_payments")
      .update({
        status: "voided",
        notes: JSON.stringify(updatedMeta),
      })
      .eq("id", paymentId);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    // Delete or de-allocate corresponding allocation row so the monthly charge returns to unpaid
    await supabase
      .from("student_fee_payment_allocations")
      .delete()
      .eq("payment_id", paymentId);

    // Recalculate total paid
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
      message: `Payment receipt ${existing.receipt_number || paymentId} of ₹${Number(existing.amount).toLocaleString("en-IN")} was reversed successfully.`,
      payment_id: paymentId,
      player_id: existing.player_id,
      total_paid: newTotalPaid,
      receipt_number: existing.receipt_number,
    });
  } catch (err) {
    console.error("DELETE / reverse payment error:", err);
    return NextResponse.json({ error: err.message || "Failed to reverse payment." }, { status: 500 });
  }
}
