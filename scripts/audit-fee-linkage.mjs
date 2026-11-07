import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const LIPS_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

async function audit() {
  console.log("===============================================================================");
  console.log("AUDIT 1: fee_structures");
  console.log("===============================================================================");
  const { data: structures, error: structErr } = await supabase
    .from("fee_structures")
    .select("*")
    .eq("school_id", LIPS_SCHOOL_ID);

  if (structErr) {
    console.log("Error querying fee_structures:", structErr);
  } else {
    console.log(`Total fee structures found for LIPS (${LIPS_SCHOOL_ID}):`, structures.length);
    structures.forEach((s) => {
      console.log(`- ID: ${s.id}`);
      console.log(`  Name: ${s.name}`);
      console.log(`  Sport: ${s.sport}`);
      console.log(`  Batch/Programme: ${s.batch_name} / ${s.programme}`);
      console.log(`  Billing Type: ${s.billing_type}`);
      console.log(`  Default Amount: ${s.default_amount}`);
      console.log(`  Standard Sessions: ${s.standard_sessions}`);
      console.log(`  Effective: ${s.effective_from} to ${s.effective_until || 'ongoing'}`);
      console.log(`  Active: ${s.is_active}`);
    });
  }

  // Also check if any fee structures exist for other school_ids
  const { data: allStructs } = await supabase.from("fee_structures").select("id, school_id, name");
  console.log("Total fee structures across all institutions:", allStructs ? allStructs.length : 0);

  console.log("\n===============================================================================");
  console.log("AUDIT 2: Student Classification & Cohorts in players table");
  console.log("===============================================================================");
  const { data: players, error: pErr } = await supabase
    .from("players")
    .select("id, name, school_id, primary_sport, grade_class, tags, status")
    .eq("school_id", LIPS_SCHOOL_ID);

  if (pErr) {
    console.log("Error querying players:", pErr);
  } else {
    console.log(`Total players for LIPS: ${players.length}`);
    const bySportAndProg = {};
    players.forEach((p) => {
      const sport = (p.primary_sport || "unknown").toLowerCase();
      const tags = Array.isArray(p.tags) ? p.tags.map(t => String(t).toLowerCase()) : [];
      let prog = "unclassified";
      if (tags.includes("scholarship") && (tags.includes("standard batch") || tags.includes("standard"))) {
        prog = "ambiguous";
      } else if (tags.includes("scholarship")) {
        prog = "scholarship";
      } else if (tags.includes("standard batch") || tags.includes("standard")) {
        prog = "standard";
      }

      const key = `${sport} | ${prog}`;
      bySportAndProg[key] = (bySportAndProg[key] || 0) + 1;
    });

    console.log("Breakdown by Sport & Programme:");
    Object.entries(bySportAndProg).sort().forEach(([k, v]) => {
      console.log(`  ${k}: ${v}`);
    });
  }

  console.log("\n===============================================================================");
  console.log("AUDIT 3: student_fee_assignments table");
  console.log("===============================================================================");
  const { data: assignments, error: assignErr } = await supabase
    .from("student_fee_assignments")
    .select("*")
    .limit(100);

  if (assignErr) {
    console.log("Error querying student_fee_assignments:", assignErr.message, assignErr.code);
  } else {
    console.log(`Total student_fee_assignments records: ${assignments.length}`);
    if (assignments.length > 0) {
      console.log("Sample assignments:", assignments.slice(0, 5));
    }
  }

  console.log("\n===============================================================================");
  console.log("AUDIT 4: student_fee_charges table");
  console.log("===============================================================================");
  const { data: charges, error: chgErr } = await supabase
    .from("student_fee_charges")
    .select("*")
    .eq("school_id", LIPS_SCHOOL_ID);

  if (chgErr) {
    console.log("Error querying student_fee_charges:", chgErr.message, chgErr.code);
  } else {
    console.log(`Total student_fee_charges for LIPS: ${charges.length}`);
    const byBillingPeriod = {};
    charges.forEach((c) => {
      const bp = c.billing_period || "none";
      byBillingPeriod[bp] = (byBillingPeriod[bp] || 0) + 1;
    });
    console.log("Charges grouped by billing_period:", byBillingPeriod);
    if (charges.length > 0) {
      console.log("Sample charge:", charges[0]);
    }
  }

  console.log("\n===============================================================================");
  console.log("AUDIT 5: student_fee_payments & allocations");
  console.log("===============================================================================");
  const { data: payments, error: payErr } = await supabase
    .from("student_fee_payments")
    .select("*")
    .eq("school_id", LIPS_SCHOOL_ID);

  if (payErr) {
    console.log("Error querying student_fee_payments:", payErr.message);
  } else {
    console.log(`Total payments for LIPS: ${payments.length}`);
    payments.forEach((p) => {
      console.log(`  Payment ID: ${p.id}, Player: ${p.player_id}, Amount: ${p.amount}, Date: ${p.received_on}, Status: ${p.status}`);
    });
  }

  const { data: allocs, error: allocErr } = await supabase
    .from("student_fee_payment_allocations")
    .select("*")
    .eq("school_id", LIPS_SCHOOL_ID);

  if (allocErr) {
    console.log("Error querying student_fee_payment_allocations:", allocErr.message);
  } else {
    console.log(`Total payment allocations for LIPS: ${allocs.length}`);
    allocs.forEach((a) => {
      console.log(`  Alloc ID: ${a.id}, Payment: ${a.payment_id}, Charge: ${a.charge_id}, Amount: ${a.amount}`);
    });
  }

  console.log("\n===============================================================================");
  console.log("AUDIT 6: Views v_student_fee_account_balances & v_student_fee_charge_balances");
  console.log("===============================================================================");
  const { data: acctBalances, error: acctErr } = await supabase
    .from("v_student_fee_account_balances")
    .select("*")
    .eq("school_id", LIPS_SCHOOL_ID);

  if (acctErr) {
    console.log("Error querying v_student_fee_account_balances:", acctErr.message);
  } else {
    console.log(`Total records in v_student_fee_account_balances: ${acctBalances.length}`);
    acctBalances.forEach((b) => {
      console.log(`  Player: ${b.player_id}`);
      console.log(`    Total Charges: ${b.total_charges}`);
      console.log(`    Payments Received: ${b.total_payments_received}`);
      console.log(`    Applied To Charges: ${b.total_applied_to_charges}`);
      console.log(`    Outstanding Amount: ${b.outstanding_amount}`);
      console.log(`    Available Credit: ${b.available_credit}`);
    });
  }

  const { data: chgBalances, error: chgBalErr } = await supabase
    .from("v_student_fee_charge_balances")
    .select("*")
    .eq("school_id", LIPS_SCHOOL_ID);

  if (chgBalErr) {
    console.log("Error querying v_student_fee_charge_balances:", chgBalErr.message);
  } else {
    console.log(`Total records in v_student_fee_charge_balances: ${chgBalances.length}`);
  }
}

audit();
