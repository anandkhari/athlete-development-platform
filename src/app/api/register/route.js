import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/server/authContext";

const LIPS_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";
const VALID_SPORTS = ["football", "swimming", "khokho", "badminton"];
const VALID_GENDERS = ["male", "female", "other"];
const MIME_TO_EXT = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
};

// Simple in-memory per-IP rate limiter (5 submissions per 15 minutes)
const rateLimitStore = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_SUBMISSIONS_PER_WINDOW = 5;

function checkRateLimit(ip) {
  const now = Date.now();
  const entries = (rateLimitStore.get(ip) || []).filter((ts) => now - ts < WINDOW_MS);
  if (entries.length >= MAX_SUBMISSIONS_PER_WINDOW) {
    return false;
  }
  entries.push(now);
  rateLimitStore.set(ip, entries);
  return true;
}

function computeAge(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age >= 3 && age <= 25 ? age : null;
}

function deriveAgeCategory(gradeClass, dob) {
  const age = computeAge(dob);
  if (age !== null) {
    if (age <= 10) return "U10";
    if (age <= 12) return "U12";
    if (age <= 14) return "U14";
    return "U16";
  }
  const num = parseInt(String(gradeClass || "").replace(/\D/g, ""), 10);
  if (!Number.isNaN(num)) {
    if (num <= 4) return "U10";
    if (num <= 6) return "U12";
    if (num <= 8) return "U14";
  }
  return "U14";
}

function getSportLabel(sp) {
  if (sp === "khokho") return "Kho Kho";
  if (sp === "swimming") return "Swimming";
  if (sp === "badminton") return "Badminton";
  return "Football";
}

export async function POST(request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please wait a few minutes and try again." },
        { status: 429 }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    let fields = {};
    let photoFile = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      for (const [k, v] of formData.entries()) {
        if (k === "photo" && typeof v !== "string") {
          photoFile = v;
        } else if (typeof v === "string") {
          fields[k] = v;
        }
      }
    } else {
      fields = await request.json();
    }

    // Hidden honeypot anti-spam check
    if (fields.website_url && String(fields.website_url).trim() !== "") {
      return NextResponse.json({ success: true, registration: { id: "ok" } });
    }

    const applicantType =
      String(fields.applicant_type || "child").trim().toLowerCase() === "adult"
        ? "adult"
        : "child";
    const isAdult = applicantType === "adult";

    const name = String(fields.name || "").trim();
    const primarySport = String(fields.primary_sport || "football")
      .trim()
      .toLowerCase()
      .replace(/[\s-]/g, "");
    const dateOfBirth = isAdult ? null : String(fields.date_of_birth || "").trim();
    const rawGender = String(fields.gender || "").trim().toLowerCase();
    const gender = VALID_GENDERS.includes(rawGender)
      ? rawGender
      : isAdult
      ? null
      : "male";
    const place = String(fields.place || fields.city || "").trim().slice(0, 100) || null;
    const gradeClass = isAdult
      ? "Adult"
      : String(fields.grade_class || "").trim();
    const position =
      !isAdult && primarySport === "football"
        ? String(fields.position || "").trim().slice(0, 20) || null
        : null;

    const guardianName = isAdult
      ? null
      : String(fields.guardian_name || "").trim();
    const guardianRelation = isAdult
      ? "Self"
      : String(fields.guardian_relation || "Father").trim().slice(0, 30);

    const normalizePhone = (raw) => {
      const digits = String(raw || "").replace(/\D/g, "");
      return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
    };

    const guardianPhone = normalizePhone(fields.guardian_phone);
    const rawWhatsapp = normalizePhone(fields.whatsapp_phone);
    const whatsappPhone = rawWhatsapp || guardianPhone;
    const preferredTime = String(fields.preferred_time || "").trim().slice(0, 60) || null;

    const guardianEmail = String(fields.guardian_email || "").trim().toLowerCase() || null;
    const medicalNotes = String(fields.medical_notes || "").trim().slice(0, 300) || null;

    const heightCm =
      fields.height_cm !== undefined && fields.height_cm !== "" ? parseFloat(fields.height_cm) : null;
    const weightKg =
      fields.weight_kg !== undefined && fields.weight_kg !== "" ? parseFloat(fields.weight_kg) : null;

    // Server-side validation (branched by applicant_type)
    if (name.length < 2 || name.length > 100) {
      return NextResponse.json(
        {
          error: isAdult
            ? "Please enter your full name (2–100 characters)."
            : "Please enter the student's full name (2–100 characters).",
        },
        { status: 400 }
      );
    }
    if (!VALID_SPORTS.includes(primarySport)) {
      return NextResponse.json({ error: "Please select a valid sport." }, { status: 400 });
    }
    if (guardianPhone.length < 10 || guardianPhone.length > 15) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    let adultAge = null;
    if (isAdult) {
      const rawAge = String(fields.age || "").trim();
      if (rawAge) {
        const parsed = parseInt(rawAge, 10);
        if (Number.isNaN(parsed) || parsed < 14 || parsed > 90) {
          return NextResponse.json(
            { error: "Please enter a valid age (14–90 years)." },
            { status: 400 }
          );
        }
        adultAge = parsed;
      }
      if (!preferredTime) {
        return NextResponse.json(
          { error: "Please select your preferred time slot." },
          { status: 400 }
        );
      }
    } else {
      if (!dateOfBirth || computeAge(dateOfBirth) === null) {
        return NextResponse.json(
          { error: "Please enter a valid date of birth (student age 3–25 years)." },
          { status: 400 }
        );
      }
      if (!VALID_GENDERS.includes(gender)) {
        return NextResponse.json({ error: "Please select gender." }, { status: 400 });
      }
      if (!gradeClass) {
        return NextResponse.json(
          { error: "Please select or enter the student's grade/class." },
          { status: 400 }
        );
      }
      if (!guardianName || guardianName.length < 2) {
        return NextResponse.json(
          { error: "Please enter the parent/guardian's name." },
          { status: 400 }
        );
      }
      if (rawWhatsapp && (rawWhatsapp.length < 10 || rawWhatsapp.length > 15)) {
        return NextResponse.json(
          { error: "Please enter a valid 10-digit parent WhatsApp number." },
          { status: 400 }
        );
      }
    }

    if (heightCm !== null && (Number.isNaN(heightCm) || heightCm < 50 || heightCm > 230)) {
      return NextResponse.json({ error: "Height must be between 50 cm and 230 cm." }, { status: 400 });
    }
    if (weightKg !== null && (Number.isNaN(weightKg) || weightKg < 10 || weightKg > 150)) {
      return NextResponse.json({ error: "Weight must be between 10 kg and 150 kg." }, { status: 400 });
    }

    const supabase = getAdminSupabase();

    // Duplicate registration check (same name + same guardian phone in LIPS)
    const { data: existingDup } = await supabase
      .from("players")
      .select("id, name, status")
      .eq("school_id", LIPS_SCHOOL_ID)
      .ilike("name", name)
      .eq("guardian_phone", guardianPhone)
      .maybeSingle();

    if (existingDup) {
      return NextResponse.json(
        {
          error:
            existingDup.status === "active"
              ? `${existingDup.name} is already registered and active at LIPS Sports Academy.`
              : `A registration for ${existingDup.name} is already submitted and awaiting campus approval.`,
        },
        { status: 409 }
      );
    }

    // Optional safe photo upload (strict MIME + 4MB limit, zero SVG)
    let photoUrl = null;
    if (photoFile && photoFile.size > 0) {
      const ext = MIME_TO_EXT[photoFile.type];
      if (!ext) {
        return NextResponse.json(
          { error: "Photo must be a JPG, PNG, or WEBP image." },
          { status: 400 }
        );
      }
      if (photoFile.size > 4 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Photo size must be under 4 MB." },
          { status: 400 }
        );
      }

      const bytes = await photoFile.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const safeBase = name.replace(/[^a-zA-Z0-9]/g, "_").slice(0, 24) || "athlete";
      const filePath = `${LIPS_SCHOOL_ID}/registrations/${Date.now()}-${safeBase}.${ext}`;

      const { data: uploadData, error: uploadErr } = await supabase.storage
        .from("institution-logos")
        .upload(filePath, buffer, {
          contentType: photoFile.type,
          upsert: true,
        });

      if (!uploadErr && uploadData?.path) {
        const { data: pubData } = supabase.storage
          .from("institution-logos")
          .getPublicUrl(uploadData.path);
        photoUrl = pubData?.publicUrl || null;
      }
    }

    // Build structured tags (zero DB schema changes)
    const regTags = isAdult
      ? ["Adult Batch", "Online Registration", "Pending Approval"]
      : ["Standard Batch", "Online Registration", "Pending Approval", "Youth"];
    if (preferredTime) {
      regTags.push(`Time: ${preferredTime}`);
    }

    const effectiveDob =
      dateOfBirth ||
      (isAdult && adultAge ? `${new Date().getFullYear() - adultAge}-01-01` : null);

    // Insert strictly into Little India Public School as Pending Approval (status: 'inactive')
    const { data: created, error: insertErr } = await supabase
      .from("players")
      .insert([
        {
          school_id: LIPS_SCHOOL_ID,
          name,
          primary_sport: primarySport,
          position,
          date_of_birth: effectiveDob,
          gender,
          grade_class: gradeClass,
          photo_url: photoUrl,
          guardian_name: guardianName,
          guardian_relation: guardianRelation,
          guardian_phone: guardianPhone,
          guardian_email: guardianEmail,
          emergency_phone: whatsappPhone,
          city: place,
          medical_notes: medicalNotes,
          status: "inactive",
          tags: regTags,
        },
      ])
      .select("id, name, primary_sport, position, date_of_birth, grade_class, photo_url")
      .single();

    if (insertErr || !created) {
      console.error("POST /api/register insert error:", insertErr);
      return NextResponse.json(
        { error: "Could not save registration. Please try again." },
        { status: 500 }
      );
    }

    // Optionally log initial Height / Weight / BMI into assessment_results
    let computedBmi = null;
    if (heightCm !== null || weightKg !== null) {
      try {
        const { data: params } = await supabase
          .from("assessment_parameters")
          .select("id, code, school_id")
          .in("code", ["height_cm", "weight_kg", "bmi"])
          .or(`school_id.eq.${LIPS_SCHOOL_ID},school_id.is.null`);

        const paramMap = {};
        (params || []).forEach((p) => {
          if (!paramMap[p.code] || p.school_id === LIPS_SCHOOL_ID) {
            paramMap[p.code] = p.id;
          }
        });

        const today = new Date().toISOString().split("T")[0];
        const eventTitle = "Online Registration Baseline";
        let eventId = null;

        const { data: existingEvent } = await supabase
          .from("assessment_events")
          .select("id")
          .eq("school_id", LIPS_SCHOOL_ID)
          .eq("event_date", today)
          .eq("title", eventTitle)
          .maybeSingle();

        if (existingEvent?.id) {
          eventId = existingEvent.id;
        } else {
          const { data: newEv } = await supabase
            .from("assessment_events")
            .insert({
              school_id: LIPS_SCHOOL_ID,
              event_date: today,
              sport: primarySport,
              title: eventTitle,
              notes: "Self-reported during online academy registration",
            })
            .select("id")
            .single();
          eventId = newEv?.id || null;
        }

        if (eventId) {
          const rows = [];
          const nowIso = new Date().toISOString();
          if (heightCm !== null && paramMap.height_cm) {
            rows.push({
              event_id: eventId,
              player_id: created.id,
              parameter_id: paramMap.height_cm,
              metric_value: heightCm,
              is_valid: true,
              recorded_at: nowIso,
            });
          }
          if (weightKg !== null && paramMap.weight_kg) {
            rows.push({
              event_id: eventId,
              player_id: created.id,
              parameter_id: paramMap.weight_kg,
              metric_value: weightKg,
              is_valid: true,
              recorded_at: nowIso,
            });
          }
          if (heightCm && weightKg && heightCm > 0 && paramMap.bmi) {
            computedBmi = Number((weightKg / ((heightCm / 100) * (heightCm / 100))).toFixed(1));
            rows.push({
              event_id: eventId,
              player_id: created.id,
              parameter_id: paramMap.bmi,
              metric_value: computedBmi,
              is_valid: true,
              recorded_at: nowIso,
            });
          }
          if (rows.length > 0) {
            await supabase.from("assessment_results").insert(rows);
          }
        }
      } catch {
        // Non-blocking baseline measurement save
      }
    }

    const ageYears = isAdult ? null : computeAge(created.date_of_birth);
    const ageCategory = isAdult
      ? "Adult"
      : deriveAgeCategory(created.grade_class, created.date_of_birth);

    return NextResponse.json({
      success: true,
      registration: {
        id: created.id,
        applicant_type: applicantType,
        name: created.name,
        institution_name: "Little India Public School",
        academy_label: "LIPS Sports Academy",
        sport_key: primarySport,
        sport_label: getSportLabel(primarySport),
        preferred_time: preferredTime,
        position: created.position,
        age_years: ageYears,
        age_category: ageCategory,
        photo_url: created.photo_url,
        height_cm: heightCm,
        weight_kg: weightKg,
        bmi: computedBmi,
      },
    });
  } catch (err) {
    console.error("POST /api/register error:", err);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
