/**
 * Fee Structures Management Library
 * Defines constants, validation helpers, formatters, and client API wrappers.
 */

export const LIPS_DEFAULT_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

export const SPORTS = [
  { value: "all", label: "All Sports", icon: "🏆" },
  { value: "football", label: "Football", icon: "⚽" },
  { value: "khokho", label: "Kho Kho", icon: "🏃" },
  { value: "swimming", label: "Swimming", icon: "🏊" },
];

export const BILLING_TYPES = [
  { 
    value: "monthly", 
    label: "Monthly", 
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200/60",
    description: "Recurring monthly tuition fee",
  },
  { 
    value: "one_time", 
    label: "One-time", 
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200/60",
    description: "One-off admission or registration fee",
  },
  { 
    value: "per_session", 
    label: "Per-session", 
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200/60",
    description: "Pay-as-you-train session fee",
  },
];

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash", icon: "💵" },
  { value: "upi", label: "UPI", icon: "📱", description: "GPay, PhonePe, Paytm, BHIM" },
  { value: "bank_transfer", label: "Bank Transfer", icon: "🏦", description: "NEFT, RTGS, IMPS" },
  { value: "card", label: "Card", icon: "💳", description: "Debit / Credit Card" },
  { value: "cheque", label: "Cheque / DD", icon: "📝", description: "Cheque or Demand Draft" },
  { value: "other", label: "Other", icon: "⚡", description: "Direct counter settlement" },
];

export const PAYMENT_STATUS_OPTIONS = [
  { value: "all", label: "All Payment Statuses" },
  { value: "unpaid", label: "Unpaid" },
  { value: "partially_paid", label: "Partially Paid" },
  { value: "paid", label: "Paid" },
  { value: "credit", label: "Credit Balance" },
];

/**
 * Classifies a student's fee eligibility based strictly on their database tags.
 * - 'standard': Standard Training batch (Paid cohort). Eligible for fee management.
 * - 'scholarship': Scholarship Training batch (100% funded). Excluded from fee operations.
 * - 'review_required': Missing or ambiguous programme classification. Flagged for review; NEVER treated as Standard.
 */
export function classifyStudentFeeEligibility(tags) {
  if (!Array.isArray(tags) || tags.length === 0) {
    return {
      eligible: false,
      status: "review_required",
      label: "Review Required",
      programme: null,
      reason: "Missing programme classification tag",
    };
  }

  const cleanTags = tags.map((t) => String(t || "").toLowerCase().trim()).filter(Boolean);
  const hasScholarship = cleanTags.some((t) => t === "scholarship" || t.includes("scholarship"));
  const hasStandard = cleanTags.some((t) => t === "standard batch" || t === "standard" || t.includes("standard"));

  if (hasScholarship && hasStandard) {
    return {
      eligible: false,
      status: "review_required",
      label: "Review Required",
      programme: "ambiguous",
      reason: "Ambiguous / conflicting programme tags (Scholarship + Standard)",
    };
  }

  if (hasScholarship) {
    return {
      eligible: false,
      status: "scholarship",
      label: "Scholarship Training",
      programme: "scholarship",
      tag: "Scholarship",
      reason: "Scholarship Training students are 100% funded and do not pay programme fees.",
    };
  }

  if (hasStandard) {
    return {
      eligible: true,
      status: "standard",
      label: "Standard Training",
      programme: "standard",
      tag: "Standard Batch",
      reason: "Standard Training (Paid cohort)",
    };
  }

  return {
    eligible: false,
    status: "review_required",
    label: "Review Required",
    programme: null,
    reason: "No recognised programme classification tag found",
  };
}

/**
 * Checks whether a student is strictly classified as Standard Training
 */
export function isStandardTrainingStudent(player) {
  if (!player) return false;
  const tags = player.tags || (player.players && player.players.tags);
  const eligibility = classifyStudentFeeEligibility(tags);
  return eligibility.status === "standard";
}


/**
 * Calculates live payment allocation across outstanding charges (FIFO order)
 */
export function calculateAllocationPreview({
  amount = 0,
  outstandingCharges = [],
  existingCredit = 0,
}) {
  const numAmount = Math.max(0, Number(amount) || 0);
  const totalOutstanding = outstandingCharges.reduce(
    (sum, chg) => sum + (Number(chg.outstanding_amount) || 0),
    0
  );

  let unallocated = numAmount;
  const allocations = [];

  for (const chg of outstandingCharges) {
    const chargeOutstanding = Number(chg.outstanding_amount) || 0;
    if (chargeOutstanding <= 0) continue;

    const toApply = Math.min(unallocated, chargeOutstanding);
    allocations.push({
      charge_id: chg.charge_id || chg.id,
      description: chg.description || `${chg.sport || "Sport"} Training Fee`,
      billing_period: chg.billing_period,
      due_date: chg.due_date,
      outstanding_before: chargeOutstanding,
      applied: toApply,
      remaining: chargeOutstanding - toApply,
      is_fully_paid: toApply >= chargeOutstanding,
    });

    unallocated -= toApply;
  }

  const amountApplied = numAmount - unallocated;
  const remainingOutstanding = Math.max(0, totalOutstanding - amountApplied);
  const excessCredit = Math.max(0, unallocated);

  // Derive resulting payment status
  let resultingStatus = "unpaid";
  if (totalOutstanding === 0) {
    resultingStatus = numAmount > 0 || existingCredit > 0 ? "credit" : "paid";
  } else if (remainingOutstanding === 0) {
    resultingStatus = excessCredit > 0 ? "credit" : "paid";
  } else if (amountApplied > 0) {
    resultingStatus = "partially_paid";
  } else {
    resultingStatus = "unpaid";
  }

  return {
    actualAmount: numAmount,
    amountApplied,
    remainingOutstanding,
    excessCredit,
    totalOutstanding,
    allocations,
    resultingStatus,
  };
}

export const SUGGESTED_TEMPLATES = [
  {
    name: "Football Academy Monthly Fee",
    sport: "football",
    billing_type: "monthly",
    default_amount: 1500,
    standard_sessions: 16,
    batch_name: "Standard Batch",
    programme: "Standard",
    description: "Regular monthly training fee for football academy squad (4 sessions/week).",
  },
  {
    name: "Kho Kho Monthly Training Fee",
    sport: "khokho",
    billing_type: "monthly",
    default_amount: 1200,
    standard_sessions: 12,
    batch_name: "Standard Batch",
    programme: "Standard",
    description: "Monthly squad training and conditioning fee for Kho Kho athletes.",
  },
  {
    name: "Swimming Aquatic Conditioning Fee",
    sport: "swimming",
    billing_type: "monthly",
    default_amount: 2000,
    standard_sessions: 12,
    batch_name: "Standard Batch",
    programme: "Standard",
    description: "Monthly aquatic training and pool facility access fee.",
  },
  {
    name: "Sports Academy Admission Fee",
    sport: "all",
    billing_type: "one_time",
    default_amount: 1000,
    standard_sessions: null,
    batch_name: null,
    programme: "Admission",
    description: "One-time enrolment and kit registration fee for new student athletes.",
  },
];

/**
 * Format currency in Indian Rupee format (e.g. ₹1,500)
 */
export function formatCurrency(amount) {
  if (amount === null || amount === undefined || isNaN(amount)) return "₹0";
  const num = Number(amount);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Format ISO date string into readable format (e.g., "24 Oct 2026")
 */
export function formatDisplayDate(dateStr) {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

/**
 * Client-side API caller to fetch all fee structures
 */
export async function fetchFeeStructures(params = {}) {
  const query = new URLSearchParams();
  if (params.school_id) query.set("school_id", params.school_id);
  if (params.sport && params.sport !== "all") query.set("sport", params.sport);
  if (params.billing_type && params.billing_type !== "all") query.set("billing_type", params.billing_type);
  if (params.status && params.status !== "all") query.set("status", params.status);
  if (params.search) query.set("search", params.search);

  const res = await fetch(`/api/admin/fees?${query.toString()}`, {
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to fetch fee structures.");
  }
  return json;
}

/**
 * Client-side API caller to create a fee structure
 */
export async function createFeeStructure(payload) {
  const res = await fetch("/api/admin/fees", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to create fee structure.");
  }
  return json.data;
}

/**
 * Client-side API caller to update a fee structure
 */
export async function updateFeeStructure(id, payload) {
  const res = await fetch("/api/admin/fees", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, ...payload }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to update fee structure.");
  }
  return json.data;
}

export const STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

/**
 * Client-side API caller to toggle active status (soft-activate / deactivate)
 */
export async function toggleFeeStructureStatus(id, isActive) {
  return updateFeeStructure(id, { is_active: isActive });
}

/**
 * Client-side API caller to fetch student fees and account balances
 */
export async function fetchStudentFees(params = {}) {
  const query = new URLSearchParams();
  if (params.school_id) query.set("school_id", params.school_id);
  if (params.sport && params.sport !== "all") query.set("sport", params.sport);
  if (params.status && params.status !== "all") query.set("status", params.status);
  if (params.search) query.set("search", params.search);

  const res = await fetch(`/api/admin/fees/student-fees?${query.toString()}`, {
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to fetch student fees.");
  }
  return json;
}

/**
 * Client-side API caller to record a student payment
 */
export async function recordStudentPayment(payload) {
  const res = await fetch("/api/admin/fees/record-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    const err = new Error(json.error || "Failed to record payment.");
    err.status = res.status;
    err.data = json;
    throw err;
  }
  return json;
}

/**
 * Client-side API caller to generate standard monthly charges for active students
 */
export async function generateMonthlyCharges(payload) {
  const res = await fetch("/api/admin/fees/student-fees", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to generate monthly charges.");
  }
  return json;
}

/**
 * Client-side API caller to preview monthly charge generation without committing
 */
export async function previewMonthlyCharges(payload) {
  const res = await fetch("/api/admin/fees/student-fees", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, preview: true }),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to preview monthly charges.");
  }
  return json;
}

/**
 * Client-side API caller to preview fee assignments for a fee structure
 */
export async function previewFeeAssignments({ school_id = LIPS_DEFAULT_SCHOOL_ID, fee_structure_id }) {
  const query = new URLSearchParams({
    school_id,
    fee_structure_id,
    preview: "true",
  });
  const res = await fetch(`/api/admin/fees/assignments?${query.toString()}`, {
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to preview fee assignments.");
  }
  return json;
}

/**
 * Client-side API caller to assign fee structures to eligible students
 */
export async function commitFeeAssignments(payload) {
  const res = await fetch("/api/admin/fees/assignments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to assign fee structure.");
  }
  return json;
}

/**
 * Client-side API caller to preview credit reconciliation
 */
export async function previewCreditReconciliation(params = {}) {
  const query = new URLSearchParams();
  if (params.school_id) query.set("school_id", params.school_id);
  if (params.player_id) query.set("player_id", params.player_id);

  const res = await fetch(`/api/admin/fees/reconcile?${query.toString()}`, {
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to preview credit reconciliation.");
  }
  return json;
}

/**
 * Client-side API caller to commit credit reconciliation
 */
export async function commitCreditReconciliation(payload) {
  const res = await fetch("/api/admin/fees/reconcile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.error || "Failed to apply credit reconciliation.");
  }
  return json;
}


