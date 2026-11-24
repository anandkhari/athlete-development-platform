import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES } from "@/lib/server/authContext";

// GET /api/admin/institutions
export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    // Non-super-admins can ONLY read their own assigned institution
    if (!context.isSuperAdmin) {
      if (id && id !== context.schoolId) {
        return NextResponse.json(
          { error: "Forbidden: You can only view your own institution." },
          { status: 403 }
        );
      }
      const { data, error } = await supabase
        .from("institutions")
        .select("*")
        .eq("id", context.schoolId)
        .single();

      if (error) {
        return NextResponse.json({ error: "Institution not found." }, { status: 404 });
      }
      return NextResponse.json({ data: id ? data : [data] });
    }

    if (id) {
      const { data, error } = await supabase
        .from("institutions")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        return NextResponse.json({ error: "Institution not found." }, { status: 404 });
      }
      return NextResponse.json({ data });
    }

    const { data, error } = await supabase
      .from("institutions")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: "Failed to fetch institutions." }, { status: 500 });
    }

    return NextResponse.json({ data: data || [] });
  } catch (err) {
    return NextResponse.json({ error: "Failed to fetch institutions" }, { status: 500 });
  }
}

async function generateUniqueCode(supabase, name) {
  const words = (name || "INST")
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);

  let prefix = "";
  if (words.length === 0) {
    prefix = "INST";
  } else if (words.length === 1) {
    prefix = words[0].slice(0, 4).toUpperCase();
  } else if (words.length === 2) {
    prefix = (words[0].slice(0, 2) + words[1].slice(0, 2)).toUpperCase();
  } else {
    prefix = words.slice(0, 4).map((w) => w[0]).join("").toUpperCase();
  }

  if (prefix.length < 3) prefix = (prefix + "LIPS").slice(0, 4);

  for (let attempt = 0; attempt < 5; attempt++) {
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const candidate = `${prefix}-${randomSuffix}`;
    const { data: existing } = await supabase
      .from("institutions")
      .select("id")
      .eq("institution_code", candidate)
      .maybeSingle();

    if (!existing) {
      return candidate;
    }
  }

  return `${prefix}-${Date.now().toString().slice(-4)}`;
}

// POST /api/admin/institutions (Create — Platform Super Admin only)
export async function POST(request) {
  try {
    const { errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ["super_admin"],
      requireSchool: false,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();

    let {
      institution_code,
      name,
      institution_type,
      contact_email,
      contact_phone,
      address_line,
      city,
      district,
      state,
      postal_code,
      country = "India",
      logo_url,
      status = "active",
    } = body;

    // Validation
    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Institution name is required." }, { status: 400 });
    }

    // Auto-generate code if omitted or empty
    if (!institution_code || !institution_code.trim()) {
      institution_code = await generateUniqueCode(supabase, name);
    } else {
      institution_code = institution_code.trim().toUpperCase();
      // Check duplicate code
      const { data: existing } = await supabase
        .from("institutions")
        .select("id")
        .eq("institution_code", institution_code)
        .maybeSingle();

      if (existing) {
        return NextResponse.json(
          { error: `An institution with code "${institution_code}" already exists.` },
          { status: 409 }
        );
      }
    }

    const payload = {
      institution_code: institution_code.trim().toUpperCase(),
      name: name.trim(),
      institution_type,
      contact_email: contact_email?.trim() || null,
      contact_phone: contact_phone?.trim() || null,
      address_line: address_line?.trim() || null,
      city: city?.trim() || null,
      district: district?.trim() || null,
      state: state?.trim() || null,
      postal_code: postal_code?.trim() || null,
      country: country?.trim() || "India",
      logo_url: logo_url?.trim() || null,
      status: status || "active",
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("institutions")
      .insert([payload])
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: `An institution with code "${institution_code}" already exists.` },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to create institution" }, { status: 500 });
  }
}

// PATCH /api/admin/institutions (Update or Deactivate)
export async function PATCH(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: "Institution ID is required for update." }, { status: 400 });
    }

    if (!context.isSuperAdmin && id !== context.schoolId) {
      return NextResponse.json(
        { error: "Forbidden: You can only update your own institution." },
        { status: 403 }
      );
    }

    if (updates.institution_type) {
      const validTypes = ["school", "sports_academy", "sports_club", "other"];
      if (!validTypes.includes(updates.institution_type)) {
        return NextResponse.json(
          { error: `Invalid institution type. Must be one of: ${validTypes.join(", ")}` },
          { status: 400 }
        );
      }
    }

    if (updates.status) {
      const validStatuses = ["active", "inactive"];
      if (!validStatuses.includes(updates.status)) {
        return NextResponse.json(
          { error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` },
          { status: 400 }
        );
      }
    }

    if (updates.institution_code) {
      updates.institution_code = updates.institution_code.trim().toUpperCase();
      // Check duplicate code for another id
      const { data: existing } = await supabase
        .from("institutions")
        .select("id")
        .eq("institution_code", updates.institution_code)
        .neq("id", id)
        .maybeSingle();

      if (existing) {
        return NextResponse.json(
          { error: `An institution with code "${updates.institution_code}" already exists.` },
          { status: 409 }
        );
      }
    }

    const payload = {
      ...updates,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("institutions")
      .update(payload)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "An institution with this code already exists." },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to update institution" }, { status: 500 });
  }
}
