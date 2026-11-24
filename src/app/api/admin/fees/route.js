import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES } from "@/lib/server/authContext";

const VALID_SPORTS = ["all", "football", "khokho", "swimming"];
const VALID_BILLING_TYPES = ["monthly", "one_time", "per_session"];

/**
 * Maps Postgres constraint errors to plain-language user messages
 */
function translateDbError(error) {
  if (!error) return "An unexpected database error occurred.";

  const msg = error.message || "";
  const code = error.code || "";

  if (code === "23505" || msg.includes("unique constraint") || msg.includes("duplicate key")) {
    return "A fee structure with this name and effective date already exists for this institution.";
  }

  if (msg.includes("fee_structures_billing_type_check")) {
    return "Invalid billing type. Please choose Monthly, One-time, or Per-session.";
  }

  if (msg.includes("fee_structures_sport_check") || msg.includes("sport")) {
    return "Invalid sport. Supported sports are All Sports, Football, Kho Kho, or Swimming.";
  }

  if (msg.includes("default_amount") || msg.includes("check constraint")) {
    return "Default amount must be a non-negative number (0 or greater).";
  }

  if (msg.includes("violates foreign key constraint")) {
    return "The referenced institution does not exist in the database.";
  }

  return msg || "Database operation failed. Please check your inputs.";
}

// GET /api/admin/fees
export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const schoolId = context.schoolId;
    const sport = searchParams.get("sport");
    const billingType = searchParams.get("billing_type");
    const status = searchParams.get("status");
    const search = searchParams.get("search");

    let query = supabase
      .from("fee_structures")
      .select("*")
      .eq("school_id", schoolId)
      .neq("name", "__LIPS_EXPENSE_CONFIG__")
      .order("created_at", { ascending: false });

    if (sport && sport !== "all") {
      query = query.eq("sport", sport.toLowerCase());
    }

    if (billingType && billingType !== "all") {
      query = query.eq("billing_type", billingType.toLowerCase());
    }

    if (status === "active") {
      query = query.eq("is_active", true);
    } else if (status === "inactive") {
      query = query.eq("is_active", false);
    }

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      query = query.or(`name.ilike.${term},description.ilike.${term},batch_name.ilike.${term}`);
    }

    const { data, error } = await query;

    if (error) {
      console.error("GET /api/admin/fees error:", error);
      return NextResponse.json(
        { error: translateDbError(error) },
        { status: 500 }
      );
    }

    const feeStructures = data || [];

    // Fetch assignment counts per structure
    const { data: assignments } = await supabase
      .from("student_fee_assignments")
      .select("fee_structure_id")
      .eq("school_id", schoolId);

    const assignmentCounts = new Map();
    (assignments || []).forEach((a) => {
      assignmentCounts.set(a.fee_structure_id, (assignmentCounts.get(a.fee_structure_id) || 0) + 1);
    });

    const enrichedFeeStructures = feeStructures.map((s) => ({
      ...s,
      assigned_students_count: assignmentCounts.get(s.id) || 0,
    }));

    // Calculate summary statistics across all structures for this school
    const { data: allStructures } = await supabase
      .from("fee_structures")
      .select("id, is_active")
      .eq("school_id", schoolId);

    const allList = allStructures || [];
    const total = allList.length;
    const active = allList.filter((s) => s.is_active).length;
    const inactive = total - active;

    // Build standard fees by sport for Section A
    const standardFeesBySport = {};
    ["football", "khokho", "swimming"].forEach((sp) => {
      const matching = (data || []).find(
        (s) => s.sport?.toLowerCase() === sp && s.billing_type === "monthly" && s.is_active
      );
      standardFeesBySport[sp] = {
        sport: sp,
        label: sp === "khokho" ? "Kho Kho" : sp.charAt(0).toUpperCase() + sp.slice(1),
        programme: matching?.programme || "Standard",
        monthly_fee: matching ? Number(matching.default_amount) : null,
        structure_id: matching?.id || null,
        is_configured: Boolean(matching),
      };
    });

    return NextResponse.json({
      data: enrichedFeeStructures,
      standard_fees: standardFeesBySport,
      summary: {
        total,
        active,
        inactive,
      },
    });
  } catch (err) {
    console.error("GET /api/admin/fees unhandled error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch fee structures." },
      { status: 500 }
    );
  }
}

// PUT /api/admin/fees (Configure Standard Monthly Fee for a Sport)
export async function PUT(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();

    const school_id = context.schoolId;
    const sport = (body.sport || "").toLowerCase().trim();
    const numAmount = Number(body.amount);
    const programme = body.programme || "Standard";

    if (!sport || !VALID_SPORTS.includes(sport)) {
      return NextResponse.json(
        { error: `Invalid sport "${sport}". Allowed sports: Football, Kho Kho, Swimming, or All.` },
        { status: 400 }
      );
    }

    if (isNaN(numAmount) || numAmount < 0) {
      return NextResponse.json(
        { error: "Monthly fee amount must be a valid non-negative number." },
        { status: 400 }
      );
    }

    // Check if an active monthly fee structure already exists for this sport
    const { data: existing } = await supabase
      .from("fee_structures")
      .select("*")
      .eq("school_id", school_id)
      .eq("sport", sport)
      .eq("billing_type", "monthly")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let updatedStructure;
    if (existing) {
      const { data, error } = await supabase
        .from("fee_structures")
        .update({
          default_amount: numAmount,
          programme: programme,
        })
        .eq("id", existing.id)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: translateDbError(error) }, { status: 500 });
      }
      updatedStructure = data;
    } else {
      const sportLabel = sport === "khokho" ? "Kho Kho" : sport.charAt(0).toUpperCase() + sport.slice(1);
      const { data, error } = await supabase
        .from("fee_structures")
        .insert({
          school_id,
          name: `${sportLabel} Standard Monthly Training Fee`,
          sport,
          billing_type: "monthly",
          programme: programme,
          batch_name: "Standard Batch",
          default_amount: numAmount,
          effective_from: "2026-01-01",
          is_active: true,
          description: `Standard recurring monthly training fee for ${sportLabel} athletes.`,
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: translateDbError(error) }, { status: 500 });
      }
      updatedStructure = data;
    }

    return NextResponse.json({
      success: true,
      message: `Standard monthly fee for ${sport.charAt(0).toUpperCase() + sport.slice(1)} set to ₹${numAmount.toLocaleString("en-IN")}.`,
      data: updatedStructure,
    });
  } catch (err) {
    console.error("PUT /api/admin/fees error:", err);
    return NextResponse.json({ error: err.message || "Failed to update standard fee." }, { status: 500 });
  }
}

// POST /api/admin/fees (Create Fee Structure)
export async function POST(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();

    const school_id = context.schoolId;
    const {
      name,
      description,
      sport = "all",
      batch_name,
      programme,
      billing_type,
      default_amount,
      standard_sessions,
      effective_from,
      effective_until,
      is_active = true,
    } = body;

    // 1. Validate required fields
    const trimmedName = typeof name === "string" ? name.trim() : "";
    if (!trimmedName) {
      return NextResponse.json(
        { error: "Fee structure name is required." },
        { status: 400 }
      );
    }

    const cleanSport = typeof sport === "string" ? sport.trim().toLowerCase() : "all";
    if (!VALID_SPORTS.includes(cleanSport)) {
      return NextResponse.json(
        { error: `Invalid sport "${sport}". Allowed values: All, Football, Kho Kho, Swimming.` },
        { status: 400 }
      );
    }

    const cleanBillingType = typeof billing_type === "string" ? billing_type.trim().toLowerCase() : "";
    if (!VALID_BILLING_TYPES.includes(cleanBillingType)) {
      return NextResponse.json(
        { error: `Invalid billing type "${billing_type}". Allowed values: Monthly, One-time, Per-session.` },
        { status: 400 }
      );
    }

    const numAmount = Number(default_amount);
    if (isNaN(numAmount) || numAmount < 0) {
      return NextResponse.json(
        { error: "Default amount must be a valid number greater than or equal to 0." },
        { status: 400 }
      );
    }

    const cleanEffectiveFrom = typeof effective_from === "string" ? effective_from.trim() : "";
    if (!cleanEffectiveFrom) {
      return NextResponse.json(
        { error: "Effective From date is required." },
        { status: 400 }
      );
    }

    let cleanEffectiveUntil = typeof effective_until === "string" && effective_until.trim() ? effective_until.trim() : null;
    if (cleanEffectiveUntil && cleanEffectiveUntil < cleanEffectiveFrom) {
      return NextResponse.json(
        { error: "Effective Until date cannot be earlier than Effective From date." },
        { status: 400 }
      );
    }

    let cleanStandardSessions = null;
    if (standard_sessions !== undefined && standard_sessions !== null && standard_sessions !== "") {
      const numSessions = parseInt(standard_sessions, 10);
      if (isNaN(numSessions) || numSessions < 0) {
        return NextResponse.json(
          { error: "Standard sessions must be a non-negative whole number." },
          { status: 400 }
        );
      }
      cleanStandardSessions = numSessions;
    }

    // 2. Proactive duplicate check within institution
    const { data: existingDuplicate } = await supabase
      .from("fee_structures")
      .select("id, name, effective_from")
      .eq("school_id", school_id)
      .ilike("name", trimmedName)
      .eq("effective_from", cleanEffectiveFrom)
      .maybeSingle();

    if (existingDuplicate) {
      return NextResponse.json(
        {
          error: `A fee structure named "${trimmedName}" effective from ${cleanEffectiveFrom} already exists for this institution.`,
        },
        { status: 409 }
      );
    }

    // 3. Assemble clean payload matching schema
    const payload = {
      school_id,
      name: trimmedName,
      description: typeof description === "string" && description.trim() ? description.trim() : null,
      sport: cleanSport,
      batch_name: typeof batch_name === "string" && batch_name.trim() ? batch_name.trim() : null,
      programme: typeof programme === "string" && programme.trim() ? programme.trim() : null,
      billing_type: cleanBillingType,
      default_amount: numAmount,
      standard_sessions: cleanStandardSessions,
      effective_from: cleanEffectiveFrom,
      effective_until: cleanEffectiveUntil,
      is_active: Boolean(is_active),
    };

    const { data, error } = await supabase
      .from("fee_structures")
      .insert(payload)
      .select()
      .single();

    if (error) {
      console.error("POST /api/admin/fees DB error:", error);
      return NextResponse.json(
        { error: translateDbError(error) },
        { status: error.code === "23505" ? 409 : 500 }
      );
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/fees unhandled error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to create fee structure." },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/fees (Update / Activate / Deactivate Fee Structure)
export async function PATCH(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;
    const body = await request.json();
    const { id, ...fields } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Fee structure ID is required." },
        { status: 400 }
      );
    }

    // Verify existing record strictly belongs to caller's institution
    const { data: existing, error: fetchError } = await supabase
      .from("fee_structures")
      .select("*")
      .eq("id", id)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Fee structure not found." },
        { status: 404 }
      );
    }

    const updates = {};

    // Validate fields if provided
    if (fields.name !== undefined) {
      const trimmed = typeof fields.name === "string" ? fields.name.trim() : "";
      if (!trimmed) {
        return NextResponse.json(
          { error: "Fee structure name cannot be empty." },
          { status: 400 }
        );
      }
      updates.name = trimmed;
    }

    if (fields.description !== undefined) {
      updates.description = typeof fields.description === "string" && fields.description.trim() ? fields.description.trim() : null;
    }

    if (fields.sport !== undefined) {
      const cleanSport = typeof fields.sport === "string" ? fields.sport.trim().toLowerCase() : "all";
      if (!VALID_SPORTS.includes(cleanSport)) {
        return NextResponse.json(
          { error: `Invalid sport "${fields.sport}". Allowed values: All, Football, Kho Kho, Swimming.` },
          { status: 400 }
        );
      }
      updates.sport = cleanSport;
    }

    if (fields.billing_type !== undefined) {
      const cleanType = typeof fields.billing_type === "string" ? fields.billing_type.trim().toLowerCase() : "";
      if (!VALID_BILLING_TYPES.includes(cleanType)) {
        return NextResponse.json(
          { error: `Invalid billing type "${fields.billing_type}". Allowed values: Monthly, One-time, Per-session.` },
          { status: 400 }
        );
      }
      updates.billing_type = cleanType;
    }

    if (fields.batch_name !== undefined) {
      updates.batch_name = typeof fields.batch_name === "string" && fields.batch_name.trim() ? fields.batch_name.trim() : null;
    }

    if (fields.programme !== undefined) {
      updates.programme = typeof fields.programme === "string" && fields.programme.trim() ? fields.programme.trim() : null;
    }

    if (fields.default_amount !== undefined) {
      const numAmount = Number(fields.default_amount);
      if (isNaN(numAmount) || numAmount < 0) {
        return NextResponse.json(
          { error: "Default amount must be a non-negative number." },
          { status: 400 }
        );
      }
      updates.default_amount = numAmount;
    }

    if (fields.standard_sessions !== undefined) {
      if (fields.standard_sessions === null || fields.standard_sessions === "") {
        updates.standard_sessions = null;
      } else {
        const num = parseInt(fields.standard_sessions, 10);
        if (isNaN(num) || num < 0) {
          return NextResponse.json(
            { error: "Standard sessions must be a non-negative whole number." },
            { status: 400 }
          );
        }
        updates.standard_sessions = num;
      }
    }

    if (fields.effective_from !== undefined) {
      const cleanFrom = typeof fields.effective_from === "string" ? fields.effective_from.trim() : "";
      if (!cleanFrom) {
        return NextResponse.json(
          { error: "Effective From date cannot be empty." },
          { status: 400 }
        );
      }
      updates.effective_from = cleanFrom;
    }

    if (fields.effective_until !== undefined) {
      const cleanUntil = typeof fields.effective_until === "string" && fields.effective_until.trim() ? fields.effective_until.trim() : null;
      const compareFrom = updates.effective_from || existing.effective_from;
      if (cleanUntil && cleanUntil < compareFrom) {
        return NextResponse.json(
          { error: "Effective Until date cannot be earlier than Effective From date." },
          { status: 400 }
        );
      }
      updates.effective_until = cleanUntil;
    }

    if (fields.is_active !== undefined) {
      updates.is_active = Boolean(fields.is_active);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided for update." },
        { status: 400 }
      );
    }

    // Check for duplicate conflict if name or effective_from changed
    const targetName = updates.name || existing.name;
    const targetEffectiveFrom = updates.effective_from || existing.effective_from;

    if (updates.name || updates.effective_from) {
      const { data: conflict } = await supabase
        .from("fee_structures")
        .select("id")
        .eq("school_id", existing.school_id)
        .ilike("name", targetName)
        .eq("effective_from", targetEffectiveFrom)
        .neq("id", id)
        .maybeSingle();

      if (conflict) {
        return NextResponse.json(
          {
            error: `Another fee structure named "${targetName}" with effective date ${targetEffectiveFrom} already exists.`,
          },
          { status: 409 }
        );
      }
    }

    const { data, error } = await supabase
      .from("fee_structures")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("PATCH /api/admin/fees DB error:", error);
      return NextResponse.json(
        { error: translateDbError(error) },
        { status: error.code === "23505" ? 409 : 500 }
      );
    }

    return NextResponse.json({ data });
  } catch (err) {
    console.error("PATCH /api/admin/fees unhandled error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to update fee structure." },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/fees
export async function DELETE(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Fee structure ID is required." },
        { status: 400 }
      );
    }

    // Soft-deactivate strictly within caller's institution
    const { data, error } = await supabase
      .from("fee_structures")
      .update({ is_active: false })
      .eq("id", id)
      .eq("school_id", context.schoolId)
      .select()
      .single();

    if (error) {
      console.error("DELETE /api/admin/fees error:", error);
      return NextResponse.json(
        { error: translateDbError(error) },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: "Fee structure has been deactivated to preserve financial integrity.",
      data,
    });
  } catch (err) {
    console.error("DELETE /api/admin/fees unhandled error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to deactivate fee structure." },
      { status: 500 }
    );
  }
}
