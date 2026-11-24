import { NextResponse } from "next/server";
import { currentUser, clerkClient } from "@clerk/nextjs/server";
import { resolveUserTenantContext, getAdminSupabase } from "@/lib/server/authContext";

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
  if (words.length === 1) {
    prefix = words[0].slice(0, 4).toUpperCase();
  } else if (words.length === 2) {
    prefix = (words[0].slice(0, 2) + words[1].slice(0, 2)).toUpperCase();
  } else if (words.length > 2) {
    prefix = words
      .slice(0, 4)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
  }
  if (prefix.length < 3) prefix = (prefix + "SCH").slice(0, 4);
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${suffix}`;
}

export async function GET(request) {
  try {
    const context = await resolveUserTenantContext(request);
    return NextResponse.json(context);
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to resolve user context" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const supabase = getAdminSupabase();
    const clerkUser = await currentUser();
    if (!clerkUser) {
      return NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      );
    }

    const context = await resolveUserTenantContext(request);
    const body = await request.json();
    const { action } = body;
    const isProd = process.env.NODE_ENV === "production";

    // 1. Self-Service Institution Registration (only for unassigned users or super_admin)
    if (action === "register_institution") {
      if (!context.needsOnboarding && !context.isSuperAdmin) {
        return NextResponse.json(
          { error: "Your account is already assigned to an institution." },
          { status: 403 }
        );
      }

      const {
        name,
        institution_type = "school",
        institution_code,
        city,
        district,
        state,
        contact_phone,
        contact_email,
        address_line,
        logo_url,
      } = body;

      if (!name || !name.trim()) {
        return NextResponse.json({ error: "Institution name is required." }, { status: 400 });
      }

      const primaryEmail =
        contact_email?.trim().toLowerCase() ||
        clerkUser?.emailAddresses?.[0]?.emailAddress?.toLowerCase() ||
        null;

      const finalCode =
        institution_code && institution_code.trim()
          ? institution_code.trim().toUpperCase()
          : generateInstitutionCode(name);

      // Normalize institution_type for DB constraint ('school', 'sports_academy', 'sports_club', 'other')
      const validTypes = ["school", "sports_academy", "sports_club", "other"];
      const normalizedType = validTypes.includes(institution_type) ? institution_type : "school";

      const { data: newInst, error: instErr } = await supabase
        .from("institutions")
        .insert([
          {
            institution_code: finalCode,
            name: name.trim(),
            institution_type: normalizedType,
            contact_email: primaryEmail,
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

      // Seed default assessment parameters for this new institution
      try {
        const paramRows = DEFAULT_PARAMETERS_TEMPLATE.map((p) => ({
          ...p,
          school_id: newInst.id,
          is_active: true,
        }));
        await supabase.from("assessment_parameters").insert(paramRows);
      } catch (_) {}

      // Bind current Clerk user as school_admin of this new institution
      try {
        const client = await clerkClient();
        const existingMeta = clerkUser.publicMetadata || {};
        await client.users.updateUserMetadata(clerkUser.id, {
          publicMetadata: {
            ...existingMeta,
            role: existingMeta.role === "super_admin" ? "super_admin" : "school_admin",
            school_id: newInst.id,
            school_name: newInst.name,
          },
        });
      } catch (_) {}

      const response = NextResponse.json({
        success: true,
        institution: newInst,
        schoolId: newInst.id,
        role: context.isSuperAdmin ? "super_admin" : "school_admin",
      });

      response.cookies.set("lips_active_school_id", newInst.id, {
        path: "/",
        httpOnly: true,
        secure: isProd,
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });

      return response;
    }

    // 2. Join an Existing Institution via Institution Code
    // SECURITY: Self-service join_by_code can NEVER grant school_admin or super_admin.
    if (action === "join_by_code") {
      if (!context.needsOnboarding && !context.isSuperAdmin) {
        return NextResponse.json(
          { error: "Your account is already assigned to an institution." },
          { status: 403 }
        );
      }

      const { institution_code, sport = "football", phone } = body;
      const assignedRole = "coach";

      if (!institution_code || !institution_code.trim()) {
        return NextResponse.json({ error: "Institution code is required." }, { status: 400 });
      }

      const cleanCode = institution_code.trim().toUpperCase();
      const { data: inst, error: findErr } = await supabase
        .from("institutions")
        .select("*")
        .ilike("institution_code", cleanCode)
        .maybeSingle();

      if (findErr || !inst) {
        return NextResponse.json(
          { error: `No institution found with code "${cleanCode}". Please check the code.` },
          { status: 404 }
        );
      }

      const primaryEmail =
        clerkUser?.emailAddresses?.[0]?.emailAddress?.toLowerCase() || null;
      const fullName =
        [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(" ").trim() ||
        primaryEmail?.split("@")[0] ||
        "Staff Member";

      let coachId = null;
      if (primaryEmail) {
        const { data: existingCoach } = await supabase
          .from("coaches")
          .select("id")
          .eq("school_id", inst.id)
          .ilike("email", primaryEmail)
          .maybeSingle();

        if (existingCoach) {
          coachId = existingCoach.id;
        } else {
          const { data: createdCoach } = await supabase
            .from("coaches")
            .insert([
              {
                school_id: inst.id,
                name: fullName,
                email: primaryEmail,
                phone: phone || null,
                sport: sport || "football",
                is_active: true,
              },
            ])
            .select("id")
            .single();
          coachId = createdCoach?.id || null;
        }
      }

      try {
        const client = await clerkClient();
        const existingMeta = clerkUser.publicMetadata || {};
        await client.users.updateUserMetadata(clerkUser.id, {
          publicMetadata: {
            ...existingMeta,
            role: existingMeta.role === "super_admin" ? "super_admin" : assignedRole,
            school_id: inst.id,
            school_name: inst.name,
            coach_id: coachId || undefined,
            sport: sport || "football",
          },
        });
      } catch (_) {}

      const response = NextResponse.json({
        success: true,
        institution: inst,
        schoolId: inst.id,
        role: assignedRole,
      });

      response.cookies.set("lips_active_school_id", inst.id, {
        path: "/",
        httpOnly: true,
        secure: isProd,
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });

      return response;
    }

    // 3. Switch Active Institution — STRICTLY RESTRICTED TO PLATFORM SUPER ADMINS
    if (action === "switch_institution") {
      if (!context.isSuperAdmin) {
        return NextResponse.json(
          { error: "Forbidden: Only platform super administrators can switch institutions." },
          { status: 403 }
        );
      }

      const { school_id } = body;
      if (!school_id) {
        return NextResponse.json({ error: "school_id is required" }, { status: 400 });
      }

      const { data: inst } = await supabase
        .from("institutions")
        .select("*")
        .eq("id", school_id)
        .maybeSingle();

      if (!inst) {
        return NextResponse.json({ error: "Institution not found" }, { status: 404 });
      }

      try {
        const client = await clerkClient();
        const existingMeta = clerkUser.publicMetadata || {};
        await client.users.updateUserMetadata(clerkUser.id, {
          publicMetadata: {
            ...existingMeta,
            school_id: inst.id,
            school_name: inst.name,
          },
        });
      } catch (_) {}

      const response = NextResponse.json({
        success: true,
        institution: inst,
        schoolId: inst.id,
      });

      response.cookies.set("lips_active_school_id", inst.id, {
        path: "/",
        httpOnly: true,
        secure: isProd,
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });

      return response;
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to process institution onboarding request" },
      { status: 500 }
    );
  }
}
