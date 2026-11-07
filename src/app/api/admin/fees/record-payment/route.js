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
const VALID_PAYMENT_METHODS = ["cash", "upi", "bank_transfer", "card", "cheque", "other"];

/**
 * Generates an official unique receipt number (e.g. LIPS-RCP-202611-0001)
 */
async function generateUniqueReceiptNumber(supabase, schoolId, dateStr) {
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

// POST /api/admin/fees/record-payment
export async function POST(request) {
  try {
    const supabase = getAdminClient();
    const body = await request.json();

    const schoolId = body.school_id || body.schoolId || LIPS_DEFAULT_SCHOOL_ID;
    const playerId = body.player_id || body.playerId;
    const targetChargeId = body.charge_id || body.chargeId || null;
    const amount = body.amount;
    const paymentDate = body.payment_date || body.paymentDate || new Date().toISOString().split("T")[0];
    const paymentMethod = body.payment_method || body.paymentMethod || "cash";
    const referenceNumber = body.reference_number || body.referenceNumber || null;
    const notes = body.notes || "";
    const billingPeriod = body.billing_period || `${paymentDate.slice(0, 7)}-01`;

    // 1. Validation
    if (!playerId) {
      return NextResponse.json({ error: "Student ID is required." }, { status: 400 });
    }

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json(
        { error: "Actual amount received must be greater than zero." },
        { status: 400 }
      );
    }

    const cleanMethod = typeof paymentMethod === "string" ? paymentMethod.trim().toLowerCase() : "cash";
    if (!VALID_PAYMENT_METHODS.includes(cleanMethod)) {
      return NextResponse.json(
        { error: `Invalid payment method "${paymentMethod}". Allowed: Cash, UPI, Bank Transfer, Card, Cheque, Other.` },
        { status: 400 }
      );
    }

    // Verify student exists
    const { data: student, error: studentErr } = await supabase
      .from("players")
      .select("id, name, jersey_number, primary_sport, grade_class, tags")
      .eq("id", playerId)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (studentErr || !student) {
      return NextResponse.json({ error: "Student athlete record not found." }, { status: 404 });
    }

    // Verify student is not scholarship (100% funded)
    const eligibility = classifyStudentFeeEligibility(student.tags);
    if (eligibility.status === "scholarship") {
      return NextResponse.json(
        { error: `Payment rejected: Student "${student.name}" is enrolled in Scholarship Training (100% funded) and does not pay programme fees.` },
        { status: 400 }
      );
    }

    // 2. Identify target charge
    let charge = null;
    if (targetChargeId) {
      const { data: chg } = await supabase
        .from("student_fee_charges")
        .select("*")
        .eq("id", targetChargeId)
        .maybeSingle();
      charge = chg;
    } else {
      // Find charge matching billing_period
      const { data: chg } = await supabase
        .from("student_fee_charges")
        .select("*")
        .eq("player_id", playerId)
        .eq("billing_period", billingPeriod)
        .neq("status", "cancelled")
        .maybeSingle();
      charge = chg;
    }

    const chargeAmount = charge ? Number(charge.amount) : 0;

    // 3. Generate unique sequential receipt number
    const receiptNumber = await generateUniqueReceiptNumber(supabase, schoolId, paymentDate);

    // 4. Save payment record
    const metaNotes = {
      billing_period: billingPeriod,
      charge_id: charge?.id || null,
      original_notes: typeof notes === "string" && notes.trim() ? notes.trim() : null,
      recorded_at: new Date().toISOString(),
    };

    const paymentPayload = {
      school_id: schoolId,
      player_id: playerId,
      amount: numAmount,
      received_on: paymentDate,
      payment_method: cleanMethod,
      reference_number: typeof referenceNumber === "string" && referenceNumber.trim() ? referenceNumber.trim() : null,
      receipt_number: receiptNumber,
      notes: JSON.stringify(metaNotes),
      status: "received",
    };

    const { data: paymentRecord, error: paymentError } = await supabase
      .from("student_fee_payments")
      .insert(paymentPayload)
      .select()
      .single();

    if (paymentError) {
      console.error("Payment insert error:", paymentError);
      return NextResponse.json({ error: paymentError.message || "Failed to record payment." }, { status: 500 });
    }

    // 5. Link payment to the target charge via allocation
    if (charge) {
      await supabase.from("student_fee_payment_allocations").insert({
        school_id: schoolId,
        payment_id: paymentRecord.id,
        charge_id: charge.id,
        amount: numAmount,
        allocation_type: "apply",
        reason: `Payment allocation via ${cleanMethod.toUpperCase()}`,
      });
    }

    // 6. Calculate total payments for this charge to return updated outstanding & excess
    let totalPaidForCharge = numAmount;
    if (charge) {
      const { data: allAllocations } = await supabase
        .from("student_fee_payment_allocations")
        .select("amount")
        .eq("charge_id", charge.id);

      totalPaidForCharge = (allAllocations || []).reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
    }

    const outstanding = Math.max(0, chargeAmount - totalPaidForCharge);
    const excess = Math.max(0, totalPaidForCharge - chargeAmount);

    let resultingStatus = "unpaid";
    if (totalPaidForCharge === 0) {
      resultingStatus = chargeAmount === 0 ? "paid" : "unpaid";
    } else if (totalPaidForCharge < chargeAmount) {
      resultingStatus = "partially_paid";
    } else if (totalPaidForCharge === chargeAmount) {
      resultingStatus = "paid";
    } else {
      resultingStatus = "excess";
    }

    const monthDate = new Date(billingPeriod);
    const monthLabel = !isNaN(monthDate.getTime())
      ? monthDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })
      : billingPeriod;

    const studentFormattedId = student.jersey_number
      ? `LIPS-${String(student.jersey_number).padStart(4, "0")}`
      : `LIPS-${student.id.slice(0, 4).toUpperCase()}`;

    const receiptData = {
      receipt_number: receiptNumber,
      payment_id: paymentRecord.id,
      payment_date: paymentDate,
      received_on: paymentDate,
      amount_received: numAmount,
      payment_method: cleanMethod,
      reference_number: paymentRecord.reference_number,
      notes: typeof notes === "string" ? notes.trim() : "",
      billing_month: monthLabel,
      billing_period: billingPeriod,
      charge_amount: chargeAmount,
      total_paid: totalPaidForCharge,
      outstanding,
      excess,
      resulting_status: resultingStatus,
      student: {
        id: student.id,
        name: student.name,
        student_id: studentFormattedId,
        sport: student.primary_sport,
        grade_class: student.grade_class,
      },
    };

    return NextResponse.json({
      success: true,
      data: paymentRecord,
      receipt: receiptData,
      financials: {
        charge_amount: chargeAmount,
        amount_received: numAmount,
        total_paid: totalPaidForCharge,
        outstanding,
        excess,
        status: resultingStatus,
      },
      message: `Payment of ₹${numAmount.toLocaleString("en-IN")} recorded successfully under receipt ${receiptNumber}.${excess > 0 ? ` (Excess received: ₹${excess.toLocaleString("en-IN")})` : ""}`,
    }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/fees/record-payment error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to record payment." },
      { status: 500 }
    );
  }
}
