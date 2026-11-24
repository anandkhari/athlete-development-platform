import { NextResponse } from "next/server";
import { currentUser, clerkClient } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export const DEFAULT_LIPS_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

export const ADMIN_ROLES = ["super_admin", "school_admin"];
export const STAFF_ROLES = ["super_admin", "school_admin", "coach"];

export function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

/**
 * Resolves the current Clerk user, their role ('super_admin' | 'school_admin' | 'coach'),
 * and their active institution (school_id).
 *
 * CRITICAL MULTI-TENANT ISOLATION RULES:
 * 1. Unauthenticated callers ALWAYS fail closed (isAuthenticated: false, role: null, schoolId: null).
 * 2. Signed-in non-super_admin users are strictly locked to their own assignedSchoolId.
 * 3. Query/cookie school_id overrides are ONLY honored for verified super_admin users.
 * 4. Signed-in users without an assignedSchoolId must complete onboarding (schoolId: null).
 */
export async function resolveUserTenantContext(request = null) {
  const supabase = getAdminSupabase();

  let clerkUser = null;
  try {
    clerkUser = await currentUser();
  } catch (_) {
    clerkUser = null;
  }

  // FAIL CLOSED: Unauthenticated callers NEVER receive a role or default schoolId
  if (!clerkUser) {
    return {
      isAuthenticated: false,
      needsOnboarding: false,
      userId: null,
      email: null,
      fullName: null,
      imageUrl: null,
      role: null,
      isSuperAdmin: false,
      schoolId: null,
      institution: null,
      allInstitutions: [],
      coachId: null,
    };
  }

  // Extract optional query/cookie school_id override (ONLY honored for super_admin below)
  let querySchoolId = null;
  if (request) {
    try {
      const { searchParams } = new URL(request.url);
      querySchoolId = searchParams.get("school_id") || null;
    } catch (_) {}
  }

  let cookieSchoolId = null;
  try {
    const cookieStore = await cookies();
    cookieSchoolId = cookieStore.get("lips_active_school_id")?.value || null;
  } catch (_) {}

  // Fetch all institutions
  const { data: institutions } = await supabase
    .from("institutions")
    .select("*")
    .order("created_at", { ascending: true });

  const allInstitutions = institutions || [];
  const defaultInst =
    allInstitutions.find((i) => i.id === DEFAULT_LIPS_SCHOOL_ID) || allInstitutions[0] || null;

  const primaryEmail = (
    clerkUser.emailAddresses?.find((e) => e.id === clerkUser.primaryEmailAddressId)?.emailAddress ||
    clerkUser.emailAddresses?.[0]?.emailAddress ||
    ""
  )
    .trim()
    .toLowerCase();

  const fullName =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ").trim() ||
    primaryEmail.split("@")[0] ||
    "User";

  const meta = clerkUser.publicMetadata || {};
  let role = meta.role || null;
  let assignedSchoolId = meta.school_id || null;
  let coachId = meta.coach_id || null;

  // Verify that assignedSchoolId in Clerk metadata still exists in the database
  if (assignedSchoolId && !allInstitutions.some((i) => i.id === assignedSchoolId)) {
    assignedSchoolId = null;
  }

  // If metadata doesn't have a valid school_id yet, check institutions.contact_email and coaches.email
  if (!assignedSchoolId && primaryEmail) {
    const matchedInst = allInstitutions.find(
      (inst) => inst.contact_email && inst.contact_email.trim().toLowerCase() === primaryEmail
    );

    if (matchedInst) {
      role = role || "school_admin";
      assignedSchoolId = matchedInst.id;
    } else {
      const { data: matchedCoach } = await supabase
        .from("coaches")
        .select("id, school_id, name, sport")
        .ilike("email", primaryEmail)
        .limit(1)
        .maybeSingle();

      if (matchedCoach && allInstitutions.some((i) => i.id === matchedCoach.school_id)) {
        role = role || "coach";
        assignedSchoolId = matchedCoach.school_id;
        coachId = matchedCoach.id;
      }
    }

    // Sync discovered role & school_id into Clerk publicMetadata
    if (assignedSchoolId && role) {
      try {
        const client = await clerkClient();
        await client.users.updateUserMetadata(clerkUser.id, {
          publicMetadata: {
            ...meta,
            role,
            school_id: assignedSchoolId,
            coach_id: coachId || undefined,
          },
        });
      } catch (_) {}
    }
  }

  const isSuperAdmin = role === "super_admin";

  // A signed-in user who is not a super_admin and has no assignedSchoolId MUST complete onboarding
  if (!isSuperAdmin && !assignedSchoolId) {
    return {
      isAuthenticated: true,
      needsOnboarding: true,
      userId: clerkUser.id,
      email: primaryEmail,
      fullName,
      imageUrl: clerkUser.imageUrl || null,
      role: "unassigned",
      isSuperAdmin: false,
      schoolId: null,
      institution: null,
      allInstitutions: [],
      coachId: null,
    };
  }

  // Resolve effective schoolId:
  // - Regular school_admin / coach is strictly locked to their own assignedSchoolId.
  // - super_admin can switch across any institution via querySchoolId or cookieSchoolId.
  let effectiveSchoolId = assignedSchoolId;
  if (isSuperAdmin) {
    const requested = querySchoolId || cookieSchoolId || assignedSchoolId || DEFAULT_LIPS_SCHOOL_ID;
    effectiveSchoolId = allInstitutions.some((i) => i.id === requested)
      ? requested
      : defaultInst?.id || DEFAULT_LIPS_SCHOOL_ID;
  }

  const activeInstitution =
    allInstitutions.find((i) => i.id === effectiveSchoolId) || null;

  return {
    isAuthenticated: true,
    needsOnboarding: false,
    userId: clerkUser.id,
    email: primaryEmail,
    fullName,
    imageUrl: clerkUser.imageUrl || null,
    role: role || "school_admin",
    isSuperAdmin,
    schoolId: activeInstitution?.id || effectiveSchoolId,
    institution: activeInstitution,
    allInstitutions: isSuperAdmin
      ? allInstitutions
      : activeInstitution
      ? [activeInstitution]
      : [],
    coachId,
  };
}

/**
 * Strict server-side authentication, RBAC, and tenant isolation guard for API routes.
 *
 * Usage:
 *   const { context, errorResponse } = await requireTenantAuth(request, { allowedRoles: ADMIN_ROLES });
 *   if (errorResponse) return errorResponse;
 */
export async function requireTenantAuth(
  request,
  { allowedRoles = ADMIN_ROLES, requireSchool = true } = {}
) {
  const context = await resolveUserTenantContext(request);

  if (!context.isAuthenticated) {
    return {
      context: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }

  if (requireSchool && (context.needsOnboarding || !context.schoolId)) {
    return {
      context: null,
      errorResponse: NextResponse.json(
        {
          error: "No institution assigned to this account. Please complete onboarding.",
          needsOnboarding: true,
        },
        { status: 403 }
      ),
    };
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(context.role)) {
    return {
      context: null,
      errorResponse: NextResponse.json(
        { error: "Forbidden: You do not have permission to perform this action." },
        { status: 403 }
      ),
    };
  }

  return { context, errorResponse: null };
}
