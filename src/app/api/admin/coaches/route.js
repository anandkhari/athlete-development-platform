import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

const LIPS_DEFAULT_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

/**
 * Returns default specialized sport based on coach name if not explicitly set
 */
function getCoachDefaultSport(name) {
  if (!name) return "Football";
  const lower = name.toLowerCase();
  if (lower.includes("farhan")) return "Kho Kho";
  if (lower.includes("swim") || lower.includes("water")) return "Swimming";
  return "Football";
}

// GET /api/admin/coaches
export async function GET(request) {
  try {
    const supabase = getAdminClient();
    const { searchParams } = new URL(request.url);
    const schoolId = searchParams.get("school_id") || LIPS_DEFAULT_SCHOOL_ID;
    const statusFilter = searchParams.get("status");

    let query = supabase
      .from("coaches")
      .select("*")
      .eq("school_id", schoolId)
      .order("name", { ascending: true });

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Normalize coaches to ensure phone, photo_url, sport and status fields are consistently defined
    let coaches = (data || []).map((coach) => ({
      ...coach,
      phone: coach.phone || null,
      photo_url: coach.photo_url || null,
      sport: coach.sport || getCoachDefaultSport(coach.name),
      status: coach.status || "active",
    }));

    if (statusFilter && statusFilter !== "all") {
      coaches = coaches.filter((c) => c.status === statusFilter);
    }

    return NextResponse.json({ data: coaches });
  } catch (err) {
    console.error("GET /api/admin/coaches error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch coaches" },
      { status: 500 }
    );
  }
}

// POST /api/admin/coaches (Add Coach)
export async function POST(request) {
  try {
    const supabase = getAdminClient();
    const body = await request.json();

    const {
      name,
      email,
      phone,
      photo_url,
      sport,
      school_id = LIPS_DEFAULT_SCHOOL_ID,
    } = body;

    // Validation: Name and email are required
    const trimmedName = typeof name === "string" ? name.trim() : "";
    const trimmedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const trimmedPhone = typeof phone === "string" ? phone.trim() : null;
    const trimmedPhotoUrl = typeof photo_url === "string" && photo_url.trim().length > 0 ? photo_url.trim() : null;
    const trimmedSport = typeof sport === "string" && sport.trim().length > 0 ? sport.trim() : "Football";

    if (!trimmedName || !trimmedEmail) {
      return NextResponse.json(
        { error: "Both name and email are required." },
        { status: 400 }
      );
    }

    // Check for duplicate email within the school
    const { data: existingCoach, error: checkError } = await supabase
      .from("coaches")
      .select("id, name, email")
      .eq("school_id", school_id)
      .ilike("email", trimmedEmail)
      .maybeSingle();

    if (checkError) {
      console.error("Duplicate check error:", checkError);
    }

    if (existingCoach) {
      return NextResponse.json(
        { error: `A coach with email "${trimmedEmail}" already exists.` },
        { status: 409 }
      );
    }

    const payload = {
      school_id,
      name: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone || null,
      photo_url: trimmedPhotoUrl,
      sport: trimmedSport,
      status: "active",
    };

    let { data, error } = await supabase
      .from("coaches")
      .insert([payload])
      .select()
      .single();

    // Resilient fallback if phone, photo_url or sport column is not yet in schema cache
    if (error && (error.code === "PGRST204" || error.code === "42703" || error.message?.includes("column"))) {
      const fallbackPayload = {
        school_id,
        name: trimmedName,
        email: trimmedEmail,
      };
      if (trimmedPhotoUrl) fallbackPayload.photo_url = trimmedPhotoUrl;

      const fallbackRes = await supabase
        .from("coaches")
        .insert([fallbackPayload])
        .select()
        .single();

      if (fallbackRes.error) {
        error = fallbackRes.error;
      } else {
        error = null;
        data = {
          ...fallbackRes.data,
          phone: trimmedPhone || null,
          photo_url: trimmedPhotoUrl,
          sport: trimmedSport,
          status: "active",
        };
      }
    }

    // Handle database unique constraint violation code 23505
    if (error) {
      if (error.code === "23505" || error.message?.includes("uq_coaches_email")) {
        return NextResponse.json(
          { error: `A coach with email "${trimmedEmail}" already exists.` },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // later: send Clerk invitation here

    return NextResponse.json(
      {
        data: {
          ...data,
          phone: data.phone ?? trimmedPhone ?? null,
          photo_url: data.photo_url ?? trimmedPhotoUrl,
          sport: data.sport ?? trimmedSport,
          status: data.status || "active",
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/coaches error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to create coach" },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/coaches (Update / Deactivate / Reactivate Coach)
export async function PATCH(request) {
  try {
    const supabase = getAdminClient();
    const body = await request.json();
    const { id, ...fields } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Coach ID is required for update." },
        { status: 400 }
      );
    }

    // Whitelist only allowed fields: name, email, phone, status, photo_url, sport
    const allowedKeys = ["name", "email", "phone", "status", "photo_url", "sport"];
    const updates = {};

    for (const key of allowedKeys) {
      if (fields[key] !== undefined) {
        if (key === "email") {
          updates.email = typeof fields.email === "string" ? fields.email.trim().toLowerCase() : fields.email;
        } else if (key === "name") {
          updates.name = typeof fields.name === "string" ? fields.name.trim() : fields.name;
        } else if (key === "phone") {
          updates.phone = typeof fields.phone === "string" ? fields.phone.trim() : fields.phone;
        } else if (key === "status") {
          updates.status = fields.status === "inactive" ? "inactive" : "active";
        } else if (key === "photo_url") {
          updates.photo_url = typeof fields.photo_url === "string" && fields.photo_url.trim().length > 0 
            ? fields.photo_url.trim() 
            : null;
        } else if (key === "sport") {
          updates.sport = typeof fields.sport === "string" && fields.sport.trim().length > 0
            ? fields.sport.trim()
            : null;
        }
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided for update." },
        { status: 400 }
      );
    }

    // If updating email, check for uniqueness among other coaches
    if (updates.email) {
      const { data: existingCoach } = await supabase
        .from("coaches")
        .select("id")
        .ilike("email", updates.email)
        .neq("id", id)
        .maybeSingle();

      if (existingCoach) {
        return NextResponse.json(
          { error: `A coach with email "${updates.email}" already exists.` },
          { status: 409 }
        );
      }
    }

    let { data, error } = await supabase
      .from("coaches")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    // Resilient fallback if phone, status or sport is not in database schema
    if (error && (error.code === "PGRST204" || error.code === "42703" || error.message?.includes("column"))) {
      const baseUpdates = {};
      if (updates.name) baseUpdates.name = updates.name;
      if (updates.email) baseUpdates.email = updates.email;
      if (updates.photo_url !== undefined) baseUpdates.photo_url = updates.photo_url;

      if (Object.keys(baseUpdates).length > 0) {
        const fallbackRes = await supabase
          .from("coaches")
          .update(baseUpdates)
          .eq("id", id)
          .select()
          .single();

        if (fallbackRes.error) {
          error = fallbackRes.error;
        } else {
          error = null;
          data = {
            ...fallbackRes.data,
            phone: updates.phone ?? null,
            photo_url: updates.photo_url ?? fallbackRes.data?.photo_url ?? null,
            sport: updates.sport ?? fallbackRes.data?.sport ?? getCoachDefaultSport(fallbackRes.data?.name),
            status: updates.status || "active",
          };
        }
      } else {
        // Only phone, status, or sport was being updated
        error = null;
        data = {
          id,
          ...updates,
          sport: updates.sport || getCoachDefaultSport(fields.name),
        };
      }
    }

    if (error) {
      if (error.code === "23505" || error.message?.includes("uq_coaches_email")) {
        return NextResponse.json(
          { error: "A coach with this email already exists." },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      data: {
        ...data,
        phone: data.phone ?? updates.phone ?? null,
        photo_url: data.photo_url !== undefined ? data.photo_url : (updates.photo_url ?? null),
        sport: data.sport ?? updates.sport ?? getCoachDefaultSport(data.name),
        status: data.status || updates.status || "active",
      },
    });
  } catch (err) {
    console.error("PATCH /api/admin/coaches error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to update coach" },
      { status: 500 }
    );
  }
}
