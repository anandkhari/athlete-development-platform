import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES } from "@/lib/server/authContext";

// SECURITY: SVG removed to prevent Stored XSS via embedded <script> tags
const MIME_TO_EXT = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
};

export async function POST(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const formData = await request.formData();
    const file = formData.get("file");
    const requestedSchoolId = formData.get("school_id");

    // Non-super-admins can ONLY upload/update logos for their own institution
    const targetSchoolId =
      context.isSuperAdmin && typeof requestedSchoolId === "string" && requestedSchoolId.trim()
        ? requestedSchoolId.trim()
        : context.schoolId;

    if (
      !context.isSuperAdmin &&
      typeof requestedSchoolId === "string" &&
      requestedSchoolId.trim() &&
      requestedSchoolId.trim() !== context.schoolId
    ) {
      return NextResponse.json(
        { error: "Forbidden: You can only update your own institution's logo." },
        { status: 403 }
      );
    }

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const ext = MIME_TO_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Invalid image format. Supported formats: PNG, JPG, JPEG, WEBP." },
        { status: 400 }
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size exceeds maximum limit of 5MB." },
        { status: 400 }
      );
    }

    try {
      const { data: buckets } = await supabase.storage.listBuckets();
      const hasBucket = (buckets || []).some((b) => b.id === "institution-logos");
      if (!hasBucket) {
        await supabase.storage.createBucket("institution-logos", {
          public: true,
          fileSizeLimit: 5 * 1024 * 1024,
          allowedMimeTypes: Object.keys(MIME_TO_EXT),
        });
      }
    } catch (_) {}

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const sanitizedBase = (file.name || "logo")
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9-_]/g, "_")
      .slice(0, 30);
    const fileName = `${targetSchoolId}/logo-${Date.now()}-${sanitizedBase}.${ext}`;

    const { data, error } = await supabase.storage
      .from("institution-logos")
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (error) {
      return NextResponse.json({ error: "Storage upload failed." }, { status: 500 });
    }

    const { data: publicUrlData } = supabase.storage
      .from("institution-logos")
      .getPublicUrl(data.path);

    const publicUrl = publicUrlData?.publicUrl;

    let updatedInstitution = null;
    if (targetSchoolId) {
      const { data: instData, error: updateErr } = await supabase
        .from("institutions")
        .update({
          logo_url: publicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("id", targetSchoolId)
        .select("*")
        .maybeSingle();

      if (updateErr) {
        return NextResponse.json(
          { error: "Logo uploaded, but database update failed." },
          { status: 500 }
        );
      }
      updatedInstitution = instData;
    }

    return NextResponse.json({
      success: true,
      publicUrl,
      path: data.path,
      institution: updatedInstitution,
    });
  } catch (err) {
    console.error("POST /api/admin/institutions/upload-logo error:", err);
    return NextResponse.json(
      { error: "Failed to upload institution logo." },
      { status: 500 }
    );
  }
}
