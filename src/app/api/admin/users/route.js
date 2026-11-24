import { NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES } from "@/lib/server/authContext";

const ALLOWED_SCHOOL_ROLES = ["school_admin", "coach"];

/**
 * GET /api/admin/users
 * Lists all accounts (Clerk users + database coaches/admins) strictly for the caller's active institution
 */
export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const requestedSchoolId = searchParams.get("school_id");

    // Non-super-admins are strictly locked to their own institution
    const schoolId =
      context.isSuperAdmin && requestedSchoolId ? requestedSchoolId : context.schoolId;

    // 1. Fetch institution details & coaches from Supabase
    const [{ data: institution }, { data: dbCoaches }] = await Promise.all([
      supabase.from("institutions").select("*").eq("id", schoolId).maybeSingle(),
      supabase
        .from("coaches")
        .select("*")
        .eq("school_id", schoolId)
        .order("created_at", { ascending: false }),
    ]);

    // 2. Fetch Clerk users
    let clerkUsers = [];
    try {
      const client = await clerkClient();
      const res = await client.users.getUserList({ limit: 100 });
      clerkUsers = Array.isArray(res) ? res : res?.data || [];
    } catch (_) {
      clerkUsers = [];
    }

    const memberMap = new Map();

    // Map Clerk users strictly belonging to THIS institution (never expose platform super_admins to school admins)
    for (const u of clerkUsers) {
      const email = (
        u.emailAddresses?.find((e) => e.id === u.primaryEmailAddressId)?.emailAddress ||
        u.emailAddresses?.[0]?.emailAddress ||
        ""
      )
        .trim()
        .toLowerCase();

      const meta = u.publicMetadata || {};
      const userSchoolId = meta.school_id || null;
      const userRole = meta.role || null;

      if (userRole === "super_admin") {
        continue;
      }

      const isSchoolContact =
        institution?.contact_email &&
        email &&
        institution.contact_email.trim().toLowerCase() === email;
      const matchedCoach = (dbCoaches || []).find(
        (c) => c.email && c.email.trim().toLowerCase() === email
      );

      if (userSchoolId === schoolId || isSchoolContact || Boolean(matchedCoach)) {
        const resolvedRole =
          userRole && ALLOWED_SCHOOL_ROLES.includes(userRole)
            ? userRole
            : isSchoolContact
            ? "school_admin"
            : matchedCoach
            ? "coach"
            : "school_admin";

        const fullName =
          [u.firstName, u.lastName].filter(Boolean).join(" ").trim() ||
          matchedCoach?.name ||
          email.split("@")[0] ||
          "User";

        memberMap.set(email || u.id, {
          id: u.id,
          clerkUserId: u.id,
          coachId: matchedCoach?.id || meta.coach_id || null,
          name: fullName,
          email,
          phone: matchedCoach?.phone || meta.phone || null,
          role: resolvedRole,
          sport: matchedCoach?.sport || meta.sport || "all",
          school_id: schoolId,
          school_name: institution?.name || meta.school_name || "Institution",
          hasClerkAccount: true,
          lastSignInAt: u.lastSignInAt || null,
          createdAt: u.createdAt || null,
          imageUrl: u.imageUrl || null,
        });
      }
    }

    // Include any coaches in Supabase who haven't activated a Clerk login yet
    for (const c of dbCoaches || []) {
      const email = (c.email || "").trim().toLowerCase();
      const key = email || `coach-${c.id}`;
      if (!memberMap.has(key)) {
        memberMap.set(key, {
          id: `coach-${c.id}`,
          clerkUserId: null,
          coachId: c.id,
          name: c.name,
          email: c.email || "",
          phone: c.phone || null,
          role: "coach",
          sport: c.sport || "football",
          school_id: c.school_id,
          school_name: institution?.name || "Institution",
          hasClerkAccount: false,
          lastSignInAt: null,
          createdAt: c.created_at,
          imageUrl: c.photo_url || null,
        });
      }
    }

    // Include institution primary contact email if not already in map
    if (institution?.contact_email) {
      const contactEmail = institution.contact_email.trim().toLowerCase();
      if (!memberMap.has(contactEmail)) {
        memberMap.set(contactEmail, {
          id: `admin-${institution.id}`,
          clerkUserId: null,
          coachId: null,
          name: `${institution.name} Admin`,
          email: contactEmail,
          phone: institution.contact_phone || null,
          role: "school_admin",
          sport: "all",
          school_id: institution.id,
          school_name: institution.name,
          hasClerkAccount: false,
          lastSignInAt: null,
          createdAt: institution.created_at,
          imageUrl: institution.logo_url || null,
        });
      }
    }

    return NextResponse.json({
      users: Array.from(memberMap.values()),
      institution,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to fetch team members" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/users
 * Creates a school_admin or coach account strictly within the caller's institution.
 * SECURITY:
 * - Strictly blocks creating/promoting super_admin via this endpoint.
 * - Never overwrites an existing Clerk user's password or hijacks a user from another school.
 */
export async function POST(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();

    const {
      name,
      email,
      password,
      role: rawRole = "coach",
      sport = "football",
      phone = "",
      school_id: requestedSchoolId,
    } = body;

    // Strictly whitelist school-level roles only (NEVER super_admin)
    if (!ALLOWED_SCHOOL_ROLES.includes(rawRole)) {
      return NextResponse.json(
        { error: "Forbidden: Only 'school_admin' and 'coach' accounts can be created here." },
        { status: 403 }
      );
    }
    const role = rawRole;

    // Non-super-admins are strictly locked to their own institution
    const targetSchoolId =
      context.isSuperAdmin && requestedSchoolId ? requestedSchoolId : context.schoolId;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Full name is required." }, { status: 400 });
    }
    if (!email || !email.trim()) {
      return NextResponse.json({ error: "Email address is required." }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const nameParts = name.trim().split(/\s+/);
    const firstName = nameParts[0] || "User";
    const lastName = nameParts.slice(1).join(" ") || "";

    // Fetch target institution
    const { data: inst } = await supabase
      .from("institutions")
      .select("*")
      .eq("id", targetSchoolId)
      .maybeSingle();

    if (!inst) {
      return NextResponse.json({ error: "Institution not found." }, { status: 404 });
    }

    const schoolName = inst.name;

    // Check existing Clerk user BEFORE mutating anything to prevent cross-tenant account takeover
    const client = await clerkClient();
    const existingList = await client.users.getUserList({ emailAddress: [cleanEmail] });
    const existingUsers = Array.isArray(existingList)
      ? existingList
      : existingList?.data || [];

    if (existingUsers.length > 0) {
      const existingUser = existingUsers[0];
      const existingRole = existingUser.publicMetadata?.role;
      const existingSchoolId = existingUser.publicMetadata?.school_id;

      // Never allow hijacking a super_admin or a user belonging to another institution
      if (existingRole === "super_admin") {
        return NextResponse.json(
          { error: "Cannot modify a platform super administrator account from this page." },
          { status: 403 }
        );
      }
      if (existingSchoolId && existingSchoolId !== targetSchoolId) {
        return NextResponse.json(
          { error: "This email already belongs to another institution's account." },
          { status: 409 }
        );
      }
    }

    // 1. If role is 'coach', ensure a record exists in public.coaches for this school
    let coachId = null;
    if (role === "coach") {
      const { data: existingCoach } = await supabase
        .from("coaches")
        .select("id")
        .eq("school_id", targetSchoolId)
        .ilike("email", cleanEmail)
        .maybeSingle();

      if (existingCoach) {
        coachId = existingCoach.id;
        await supabase
          .from("coaches")
          .update({
            name: name.trim(),
            phone: phone?.trim() || null,
            sport: sport || "football",
            is_active: true,
          })
          .eq("id", coachId)
          .eq("school_id", targetSchoolId);
      } else {
        const { data: createdCoach, error: coachErr } = await supabase
          .from("coaches")
          .insert([
            {
              school_id: targetSchoolId,
              name: name.trim(),
              email: cleanEmail,
              phone: phone?.trim() || null,
              sport: sport || "football",
              is_active: true,
            },
          ])
          .select("id")
          .single();

        if (!coachErr && createdCoach) {
          coachId = createdCoach.id;
        }
      }
    } else if (role === "school_admin" && !inst.contact_email) {
      await supabase
        .from("institutions")
        .update({ contact_email: cleanEmail })
        .eq("id", targetSchoolId);
    }

    // 2. Create or link Clerk account (WITHOUT overwriting passwords of existing users)
    let clerkAccount = null;
    let clerkStatusNote = null;

    try {
      const metadataPayload = {
        role,
        school_id: targetSchoolId,
        school_name: schoolName,
        sport: role === "coach" ? sport : "all",
        phone: phone?.trim() || undefined,
        coach_id: coachId || undefined,
      };

      if (existingUsers.length > 0) {
        const existingUser = existingUsers[0];
        clerkAccount = await client.users.updateUserMetadata(existingUser.id, {
          publicMetadata: {
            ...(existingUser.publicMetadata || {}),
            ...metadataPayload,
          },
        });
        clerkStatusNote =
          "Linked existing account to this institution (existing password preserved).";
      } else {
        const createPayload = {
          emailAddress: [cleanEmail],
          firstName,
          lastName,
          publicMetadata: metadataPayload,
        };
        if (password && password.trim().length >= 8) {
          createPayload.password = password.trim();
        } else {
          createPayload.skipPasswordRequirement = true;
        }
        clerkAccount = await client.users.createUser(createPayload);
        clerkStatusNote = "Created new Clerk login account.";
      }
    } catch (clerkErr) {
      const clerkMsg =
        clerkErr?.errors?.[0]?.longMessage ||
        clerkErr?.errors?.[0]?.message ||
        clerkErr?.message ||
        "Clerk user creation warning";

      if (password && clerkMsg.toLowerCase().includes("password")) {
        return NextResponse.json({ error: `Password error: ${clerkMsg}` }, { status: 400 });
      }
      clerkStatusNote = `Pre-authorized in school database (${clerkMsg}). User can sign up with ${cleanEmail} to claim access.`;
    }

    return NextResponse.json({
      success: true,
      message: clerkStatusNote,
      user: {
        id: clerkAccount?.id || `coach-${coachId || Date.now()}`,
        clerkUserId: clerkAccount?.id || null,
        coachId,
        name: name.trim(),
        email: cleanEmail,
        role,
        sport,
        school_id: targetSchoolId,
        school_name: schoolName,
        hasClerkAccount: Boolean(clerkAccount),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to create user account" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/users
 * Updates a user's school-level role ('school_admin' | 'coach') or sport strictly within the caller's institution.
 */
export async function PATCH(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();
    const { clerkUserId, coachId, email, role, sport } = body;

    if (role && !ALLOWED_SCHOOL_ROLES.includes(role)) {
      return NextResponse.json(
        { error: "Forbidden: Role must be 'school_admin' or 'coach'." },
        { status: 403 }
      );
    }

    const targetSchoolId = context.schoolId;

    if (clerkUserId) {
      const client = await clerkClient();
      const existing = await client.users.getUser(clerkUserId);
      const existingMeta = existing.publicMetadata || {};

      // Never allow modifying a super_admin or a user from another institution
      if (existingMeta.role === "super_admin") {
        return NextResponse.json(
          { error: "Forbidden: Cannot modify a platform super administrator." },
          { status: 403 }
        );
      }
      if (!context.isSuperAdmin && existingMeta.school_id && existingMeta.school_id !== targetSchoolId) {
        return NextResponse.json(
          { error: "Forbidden: User belongs to a different institution." },
          { status: 403 }
        );
      }

      await client.users.updateUserMetadata(clerkUserId, {
        publicMetadata: {
          ...existingMeta,
          role: role || existingMeta.role || "coach",
          school_id: existingMeta.school_id || targetSchoolId,
          sport: sport || existingMeta.sport || "football",
        },
      });
    }

    if (coachId && sport) {
      await supabase
        .from("coaches")
        .update({ sport })
        .eq("id", coachId)
        .eq("school_id", targetSchoolId);
    }

    return NextResponse.json({ success: true, email, role, school_id: targetSchoolId });
  } catch (err) {
    const msg =
      err?.errors?.[0]?.longMessage || err?.errors?.[0]?.message || "Update failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
