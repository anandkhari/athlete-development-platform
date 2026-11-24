import { NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { getAdminSupabase, requireTenantAuth } from "@/lib/server/authContext";

const DEFAULT_PARAMETERS_TEMPLATE = [
  { code: "height_cm", name: "Height", category: "physical_measurement", sport: "all", unit: "cm", input_type: "decimal", validation_rules: {}, ranking_direction: "not_rankable", display_order: 10 },
  { code: "weight_kg", name: "Weight", category: "physical_measurement", sport: "all", unit: "kg", input_type: "decimal", validation_rules: {}, ranking_direction: "not_rankable", display_order: 20 },
  { code: "bmi", name: "Body Mass Index", category: "physical_measurement", sport: "all", unit: "kg/m²", input_type: "decimal", validation_rules: {}, ranking_direction: "not_rankable", display_order: 30 },
  { code: "sprint_20m", name: "20 m Sprint", category: "fitness", sport: "all", unit: "seconds", input_type: "decimal", validation_rules: {}, ranking_direction: "lower_is_better", display_order: 100 },
  { code: "agility_t_test", name: "Agility T-Test", category: "fitness", sport: "all", unit: "seconds", input_type: "decimal", validation_rules: {}, ranking_direction: "lower_is_better", display_order: 110 },
  { code: "endurance_level", name: "Endurance Level", category: "fitness", sport: "all", unit: "level", input_type: "decimal", validation_rules: {}, ranking_direction: "higher_is_better", display_order: 120 },
  { code: "dribbling", name: "Dribbling", category: "technical_skill", sport: "football", unit: "rating_1_10", input_type: "rating_scale", validation_rules: { min: 1, max: 10 }, ranking_direction: "higher_is_better", display_order: 500 },
  { code: "passing", name: "Passing", category: "technical_skill", sport: "football", unit: "rating_1_10", input_type: "rating_scale", validation_rules: { min: 1, max: 10 }, ranking_direction: "higher_is_better", display_order: 510 },
  { code: "speed", name: "Speed", category: "fitness", sport: "football", unit: "rating_1_10", input_type: "rating_scale", validation_rules: { min: 1, max: 10 }, ranking_direction: "higher_is_better", display_order: 520 },
  { code: "stamina", name: "Stamina", category: "fitness", sport: "football", unit: "rating_1_10", input_type: "rating_scale", validation_rules: { min: 1, max: 10 }, ranking_direction: "higher_is_better", display_order: 530 },
  { code: "tackle", name: "Tackle", category: "technical_skill", sport: "football", unit: "rating_1_10", input_type: "rating_scale", validation_rules: { min: 1, max: 10 }, ranking_direction: "higher_is_better", display_order: 540 },
  { code: "ball_control", name: "Ball Control", category: "technical_skill", sport: "football", unit: "rating_1_10", input_type: "rating_scale", validation_rules: { min: 1, max: 10 }, ranking_direction: "higher_is_better", display_order: 550 },
  { code: "shoot", name: "Shoot", category: "technical_skill", sport: "football", unit: "rating_1_10", input_type: "rating_scale", validation_rules: { min: 1, max: 10 }, ranking_direction: "higher_is_better", display_order: 560 },
  { code: "strength", name: "Strength", category: "fitness", sport: "football", unit: "rating_1_10", input_type: "rating_scale", validation_rules: { min: 1, max: 10 }, ranking_direction: "higher_is_better", display_order: 570 },
  { code: "acceleration", name: "Acceleration", category: "fitness", sport: "football", unit: "rating_1_10", input_type: "rating_scale", validation_rules: { min: 1, max: 10 }, ranking_direction: "higher_is_better", display_order: 580 },
];

function generateInstitutionCode(name = "") {
  const words = (name || "INST")
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  let prefix = "INST";
  if (words.length === 1) prefix = words[0].slice(0, 4).toUpperCase();
  else if (words.length === 2) prefix = (words[0].slice(0, 2) + words[1].slice(0, 2)).toUpperCase();
  else if (words.length > 2) prefix = words.slice(0, 4).map((w) => w[0]).join("").toUpperCase();
  if (prefix.length < 3) prefix = (prefix + "SCH").slice(0, 4);
  return `${prefix}-${Math.floor(100 + Math.random() * 900)}`;
}

/**
 * Helper to create or update a Clerk user account with email, password, and metadata
 */
async function provisionClerkAccount({ email, password, name, role, schoolId, schoolName }) {
  if (!email) return { clerkUser: null, statusNote: "No email provided" };
  const cleanEmail = email.trim().toLowerCase();
  const parts = (name || "School Admin").trim().split(/\s+/);
  const firstName = parts[0] || "School";
  const lastName = parts.slice(1).join(" ") || "Admin";

  const client = await clerkClient();
  const listRes = await client.users.getUserList({ emailAddress: [cleanEmail] });
  const existingUsers = Array.isArray(listRes) ? listRes : listRes?.data || [];

  const publicMetadata = {
    role: role || "school_admin",
    school_id: schoolId,
    school_name: schoolName,
  };

  if (existingUsers.length > 0) {
    const existing = existingUsers[0];
    // SECURITY: Never overwrite an existing super_admin account or silently reset another user's password
    if (existing.publicMetadata?.role === "super_admin") {
      return {
        clerkUser: existing,
        statusNote: "Linked existing Super Admin account (password unchanged)",
      };
    }
    const profilePayload = { firstName, lastName };
    if (password && password.trim().length >= 8) {
      profilePayload.password = password.trim();
    }
    await client.users.updateUser(existing.id, profilePayload);
    const updated = await client.users.updateUserMetadata(existing.id, {
      publicMetadata: {
        ...(existing.publicMetadata || {}),
        ...publicMetadata,
      },
    });
    return { clerkUser: updated, statusNote: "Updated existing Clerk login account" };
  } else {
    const createPayload = {
      emailAddress: [cleanEmail],
      firstName,
      lastName,
      publicMetadata,
    };
    if (password && password.trim().length >= 8) {
      createPayload.password = password.trim();
    } else {
      createPayload.skipPasswordRequirement = true;
    }
    const created = await client.users.createUser(createPayload);
    return { clerkUser: created, statusNote: "Created new Clerk login account" };
  }
}

/**
 * GET /api/super-admin/overview
 * Returns all institutions with student counts, coach counts, fee revenue, and Clerk accounts
 */
export async function GET(request) {
  try {
    const { errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ["super_admin"],
      requireSchool: false,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();

    const [instRes, playersRes, coachesRes, paymentsRes, feeStructRes] = await Promise.all([
      supabase.from("institutions").select("*").order("created_at", { ascending: true }),
      supabase.from("players").select("id, school_id, primary_sport, status"),
      supabase.from("coaches").select("id, school_id, name, email, sport"),
      supabase.from("student_fee_payments").select("id, school_id, amount, status").eq("status", "received"),
      supabase.from("fee_structures").select("id, school_id, sport, default_amount, is_active"),
    ]);

    let clerkUsers = [];
    try {
      const client = await clerkClient();
      const res = await client.users.getUserList({ limit: 100 });
      clerkUsers = Array.isArray(res) ? res : res?.data || [];
    } catch (_) {
      clerkUsers = [];
    }

    const institutions = (instRes.data || []).map((inst) => {
      const schoolPlayers = (playersRes.data || []).filter((p) => p.school_id === inst.id);
      const schoolCoaches = (coachesRes.data || []).filter((c) => c.school_id === inst.id);
      const schoolPayments = (paymentsRes.data || []).filter((pay) => pay.school_id === inst.id);
      const schoolFeeStructs = (feeStructRes.data || []).filter((f) => f.school_id === inst.id);

      const totalCollected = schoolPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
      const sportsSet = new Set();
      schoolPlayers.forEach((p) => {
        if (p.primary_sport) sportsSet.add(p.primary_sport.toLowerCase());
      });
      schoolFeeStructs.forEach((f) => {
        if (f.sport && f.sport !== "all") sportsSet.add(f.sport.toLowerCase());
      });

      // Find linked Clerk admin account
      const linkedClerkAdmin = clerkUsers.find((u) => {
        const uEmail = u.emailAddresses?.[0]?.emailAddress?.toLowerCase();
        const metaSchool = u.publicMetadata?.school_id;
        const metaRole = u.publicMetadata?.role;
        return (
          (inst.contact_email && uEmail === inst.contact_email.toLowerCase()) ||
          (metaSchool === inst.id && metaRole === "school_admin")
        );
      });

      return {
        ...inst,
        studentCount: schoolPlayers.length,
        coachCount: schoolCoaches.length,
        totalCollected,
        sports: Array.from(sportsSet),
        feeStructuresCount: schoolFeeStructs.length,
        adminAccount: linkedClerkAdmin
          ? {
              clerkUserId: linkedClerkAdmin.id,
              email: linkedClerkAdmin.emailAddresses?.[0]?.emailAddress || inst.contact_email,
              name:
                [linkedClerkAdmin.firstName, linkedClerkAdmin.lastName]
                  .filter(Boolean)
                  .join(" ")
                  .trim() || "School Admin",
              lastSignInAt: linkedClerkAdmin.lastSignInAt || null,
            }
          : inst.contact_email
          ? {
              clerkUserId: null,
              email: inst.contact_email,
              name: "Pending Activation",
              lastSignInAt: null,
            }
          : null,
      };
    });

    const formattedClerkUsers = clerkUsers.map((u) => ({
      id: u.id,
      email: u.emailAddresses?.[0]?.emailAddress || "",
      name: [u.firstName, u.lastName].filter(Boolean).join(" ").trim() || "User",
      role: u.publicMetadata?.role || "unassigned",
      school_id: u.publicMetadata?.school_id || null,
      school_name: u.publicMetadata?.school_name || null,
      lastSignInAt: u.lastSignInAt || null,
    }));

    return NextResponse.json({
      institutions,
      clerkUsers: formattedClerkUsers,
      totals: {
        totalInstitutions: institutions.length,
        activeInstitutions: institutions.filter((i) => i.status === "active").length,
        totalStudents: (playersRes.data || []).length,
        totalCoaches: (coachesRes.data || []).length,
        totalPlatformRevenue: (paymentsRes.data || []).reduce(
          (sum, p) => sum + Number(p.amount || 0),
          0
        ),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load Super Admin overview" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/super-admin/overview
 * Creates a brand-new Institution + provisions its Principal/Admin Clerk login account + seeds parameters & fee structures
 */
export async function POST(request) {
  try {
    const { errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ["super_admin"],
      requireSchool: false,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();

    const {
      // Step 1: Institution Identity
      name,
      institution_code,
      institution_type = "school",
      city,
      district,
      state = "Kerala",
      address_line,
      contact_phone,
      logo_url,
      // Step 2: Principal / Admin Login Credentials
      admin_name,
      admin_email,
      admin_password,
      // Step 3: Sports & Fee Setup
      sports = ["football", "swimming", "khokho"],
      fee_rates = { football: 2500, swimming: 1500, khokho: 1000 },
    } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Institution name is required." }, { status: 400 });
    }
    if (!admin_email || !admin_email.trim()) {
      return NextResponse.json(
        { error: "Principal / Admin login email is required." },
        { status: 400 }
      );
    }

    const cleanEmail = admin_email.trim().toLowerCase();
    const finalCode =
      institution_code && institution_code.trim()
        ? institution_code.trim().toUpperCase()
        : generateInstitutionCode(name);

    const validTypes = ["school", "sports_academy", "sports_club", "other"];
    const normalizedType = validTypes.includes(institution_type) ? institution_type : "school";

    // 1. Insert institution in Supabase
    const { data: newInst, error: instErr } = await supabase
      .from("institutions")
      .insert([
        {
          institution_code: finalCode,
          name: name.trim(),
          institution_type: normalizedType,
          contact_email: cleanEmail,
          contact_phone: contact_phone?.trim() || null,
          address_line: address_line?.trim() || null,
          city: city?.trim() || null,
          district: district?.trim() || null,
          state: state?.trim() || null,
          country: "India",
          logo_url: logo_url || null,
          status: "active",
        },
      ])
      .select("*")
      .single();

    if (instErr) {
      return NextResponse.json({ error: instErr.message }, { status: 500 });
    }

    // 2. Seed default assessment parameters for this institution
    try {
      const paramRows = DEFAULT_PARAMETERS_TEMPLATE.map((p) => ({
        ...p,
        school_id: newInst.id,
        is_active: true,
      }));
      await supabase.from("assessment_parameters").insert(paramRows);
    } catch (_) {}

    // 3. Seed initial fee structures for selected sports
    try {
      const today = new Date().toISOString().slice(0, 10);
      const validSports = ["football", "swimming", "khokho"];
      const feeRows = (sports || [])
        .filter((sp) => validSports.includes(sp))
        .map((sp) => ({
          school_id: newInst.id,
          name: `${sp.charAt(0).toUpperCase() + sp.slice(1)} Standard Monthly Fee`,
          sport: sp,
          billing_type: "monthly",
          default_amount: Number(fee_rates?.[sp] || 1500),
          currency: "INR",
          effective_from: today,
          is_active: true,
        }));
      if (feeRows.length > 0) {
        await supabase.from("fee_structures").insert(feeRows);
      }
    } catch (_) {}

    // 4. Provision Clerk login account for the Principal / School Admin
    let clerkNote = "";
    try {
      const { statusNote } = await provisionClerkAccount({
        email: cleanEmail,
        password: admin_password,
        name: admin_name || `${name.trim()} Admin`,
        role: "school_admin",
        schoolId: newInst.id,
        schoolName: newInst.name,
      });
      clerkNote = statusNote;
    } catch (clerkErr) {
      const msg =
        clerkErr?.errors?.[0]?.longMessage ||
        clerkErr?.errors?.[0]?.message ||
        clerkErr?.message ||
        "Clerk error";
      return NextResponse.json(
        { error: `Institution created, but Clerk login setup failed: ${msg}` },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      institution: newInst,
      message: `Created ${newInst.name} (${newInst.institution_code}) and provisioned login for ${cleanEmail}. ${clerkNote}`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to provision institution" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/super-admin/overview
 * Updates an institution's Principal/Admin login email and/or password in Clerk + Supabase
 */
export async function PATCH(request) {
  try {
    const { errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ["super_admin"],
      requireSchool: false,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();
    const { school_id, admin_name, admin_email, admin_password, status, logo_url } = body;

    if (!school_id) {
      return NextResponse.json({ error: "school_id is required" }, { status: 400 });
    }

    const { data: inst } = await supabase
      .from("institutions")
      .select("*")
      .eq("id", school_id)
      .single();

    if (!inst) {
      return NextResponse.json({ error: "Institution not found" }, { status: 404 });
    }

    const updateFields = {};
    if (admin_email && admin_email.trim()) {
      updateFields.contact_email = admin_email.trim().toLowerCase();
    }
    if (status) {
      updateFields.status = status;
    }
    if (logo_url !== undefined) {
      updateFields.logo_url = logo_url || null;
    }

    if (Object.keys(updateFields).length > 0) {
      await supabase.from("institutions").update(updateFields).eq("id", school_id);
    }

    let clerkNote = "Updated institution settings.";
    if (admin_email && admin_email.trim()) {
      const { statusNote } = await provisionClerkAccount({
        email: admin_email.trim().toLowerCase(),
        password: admin_password,
        name: admin_name || `${inst.name} Principal`,
        role: "school_admin",
        schoolId: inst.id,
        schoolName: inst.name,
      });
      clerkNote = statusNote;
    }

    return NextResponse.json({
      success: true,
      message: clerkNote,
    });
  } catch (err) {
    const msg =
      err?.errors?.[0]?.longMessage ||
      err?.errors?.[0]?.message ||
      err?.message ||
      "Failed to update login credentials";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

/**
 * Safely deletes all child records belonging to a school_id before deleting the institution row
 */
async function deleteInstitutionCascade(supabase, schoolId) {
  // 1. Fetch player IDs and event IDs for this school
  const [{ data: players }, { data: events }, { data: sessions }, { data: payments }] =
    await Promise.all([
      supabase.from("players").select("id").eq("school_id", schoolId),
      supabase.from("assessment_events").select("id").eq("school_id", schoolId),
      supabase.from("sessions").select("id").eq("school_id", schoolId),
      supabase.from("student_fee_payments").select("id").eq("school_id", schoolId),
    ]);

  const playerIds = (players || []).map((p) => p.id);
  const eventIds = (events || []).map((e) => e.id);
  const sessionIds = (sessions || []).map((s) => s.id);
  const paymentIds = (payments || []).map((p) => p.id);

  // 2. Delete assessment results
  if (eventIds.length > 0) {
    await supabase.from("assessment_results").delete().in("event_id", eventIds);
  }
  if (playerIds.length > 0) {
    await supabase.from("assessment_results").delete().in("player_id", playerIds);
    await supabase.from("physical_tests_monthly").delete().in("player_id", playerIds);
    await supabase.from("session_attendance").delete().in("player_id", playerIds);
    await supabase.from("session_technical_skills").delete().in("player_id", playerIds);
    await supabase.from("session_qualitative_ratings").delete().in("player_id", playerIds);
  }
  if (sessionIds.length > 0) {
    await supabase.from("session_attendance").delete().in("session_id", sessionIds);
    await supabase.from("session_technical_skills").delete().in("session_id", sessionIds);
    await supabase.from("session_qualitative_ratings").delete().in("session_id", sessionIds);
  }

  // 3. Delete fee allocations, payments, charges, adjustments, assignments, structures
  if (paymentIds.length > 0) {
    await supabase
      .from("student_fee_payment_allocations")
      .delete()
      .in("payment_id", paymentIds);
  }
  await supabase.from("student_fee_payment_allocations").delete().eq("school_id", schoolId);
  await supabase.from("student_fee_payments").delete().eq("school_id", schoolId);
  await supabase.from("student_fee_charges").delete().eq("school_id", schoolId);
  await supabase.from("student_fee_adjustments").delete().eq("school_id", schoolId);
  await supabase.from("student_fee_assignments").delete().eq("school_id", schoolId);
  await supabase.from("fee_structures").delete().eq("school_id", schoolId);

  // 4. Delete assessment events & parameters
  await supabase.from("assessment_events").delete().eq("school_id", schoolId);
  await supabase.from("assessment_parameters").delete().eq("school_id", schoolId);

  // 5. Delete sessions, batches, coaches, players, students
  await supabase.from("sessions").delete().eq("school_id", schoolId);
  await supabase.from("batches").delete().eq("school_id", schoolId);
  await supabase.from("categories").delete().eq("school_id", schoolId);
  await supabase.from("classes").delete().eq("school_id", schoolId);
  await supabase.from("achievements").delete().eq("school_id", schoolId);
  await supabase.from("players").delete().eq("school_id", schoolId);
  await supabase.from("students").delete().eq("school_id", schoolId);
  await supabase.from("coaches").delete().eq("school_id", schoolId);

  // 6. Finally delete the institution itself
  const { error: instDelErr } = await supabase
    .from("institutions")
    .delete()
    .eq("id", schoolId);

  if (instDelErr) {
    throw new Error(instDelErr.message);
  }
}

/**
 * DELETE /api/super-admin/overview?school_id=...
 * Deletes an institution profile and all of its associated records
 */
export async function DELETE(request) {
  try {
    const { errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ["super_admin"],
      requireSchool: false,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const schoolId = searchParams.get("school_id");

    if (!schoolId) {
      return NextResponse.json({ error: "school_id is required" }, { status: 400 });
    }

    const { data: inst } = await supabase
      .from("institutions")
      .select("id, name, institution_code")
      .eq("id", schoolId)
      .maybeSingle();

    if (!inst) {
      return NextResponse.json({ error: "Institution not found" }, { status: 404 });
    }

    await deleteInstitutionCascade(supabase, schoolId);

    return NextResponse.json({
      success: true,
      deletedId: schoolId,
      message: `Deleted institution "${inst.name}" (${inst.institution_code}).`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to delete institution" },
      { status: 500 }
    );
  }
}
