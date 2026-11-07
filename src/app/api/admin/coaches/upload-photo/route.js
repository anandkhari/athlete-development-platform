import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

export async function POST(request) {
  try {
    const supabase = getAdminClient();
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    // Validate MIME types
    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid image format. Supported formats: PNG, JPG, JPEG, WEBP." },
        { status: 400 }
      );
    }

    // File size limit: 5MB
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size exceeds the maximum limit of 5MB." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Sanitize extension and base filename
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const sanitizedBase = file.name
      .replace(/\.[^/.]+$/, "")
      .replace(/[^a-zA-Z0-9-_]/g, "_")
      .slice(0, 30);
    const fileName = `coach-${Date.now()}-${sanitizedBase}.${ext}`;

    // Target bucket: coach-photos
    let bucketName = "coach-photos";
    let { data, error } = await supabase.storage
      .from(bucketName)
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: true,
      });

    // Resilient fallback to institution-logos or student-photos if coach-photos has bucket permission issue
    if (error) {
      console.warn("Upload to coach-photos failed, trying fallback bucket:", error.message);
      bucketName = "institution-logos";
      const fallbackRes = await supabase.storage
        .from(bucketName)
        .upload(fileName, buffer, {
          contentType: file.type,
          upsert: true,
        });

      if (fallbackRes.error) {
        return NextResponse.json(
          { error: `Storage upload failed: ${fallbackRes.error.message}` },
          { status: 500 }
        );
      }
      data = fallbackRes.data;
    }

    // Generate public CDN URL
    const { data: publicUrlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(data.path);

    const publicUrl = publicUrlData?.publicUrl;

    return NextResponse.json({
      publicUrl,
      path: data.path,
      bucket: bucketName,
    });
  } catch (err) {
    console.error("POST /api/admin/coaches/upload-photo error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to process photo upload." },
      { status: 500 }
    );
  }
}

