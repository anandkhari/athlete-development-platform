import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES } from "@/lib/server/authContext";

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
        { error: "File size exceeds the maximum limit of 5MB." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const sanitizedBase = (file.name || "coach")
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9-_]/g, "_")
      .slice(0, 30);
    const fileName = `${context.schoolId}/coach-${Date.now()}-${sanitizedBase}.${ext}`;

    let bucketName = "coach-photos";
    let { data, error } = await supabase.storage
      .from(bucketName)
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (error) {
      bucketName = "institution-logos";
      const fallbackRes = await supabase.storage
        .from(bucketName)
        .upload(fileName, buffer, {
          contentType: file.type,
          upsert: true,
        });

      if (fallbackRes.error) {
        return NextResponse.json(
          { error: "Storage upload failed." },
          { status: 500 }
        );
      }
      data = fallbackRes.data;
    }

    const { data: publicUrlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(data.path);

    return NextResponse.json({
      publicUrl: publicUrlData?.publicUrl,
      path: data.path,
      bucket: bucketName,
    });
  } catch (err) {
    console.error("POST /api/admin/coaches/upload-photo error:", err);
    return NextResponse.json(
      { error: "Failed to process photo upload." },
      { status: 500 }
    );
  }
}
