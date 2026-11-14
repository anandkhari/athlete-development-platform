import { supabase } from "@/lib/supabase";

export const POSITIONS = [
  { value: "FW", label: "Forward (FW)" },
  { value: "MID", label: "Midfielder (MID)" },
  { value: "CB", label: "Center Back (CB)" },
  { value: "GK", label: "Goalkeeper (GK)" },
  { value: "DEF", label: "Defender (DEF)" },
  { value: "WING", label: "Winger (WING)" },
];

export const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

export const GUARDIAN_RELATIONS = [
  { value: "Father", label: "Father" },
  { value: "Mother", label: "Mother" },
  { value: "Guardian", label: "Guardian" },
  { value: "Other", label: "Other" },
];

export const STUDENT_STATUSES = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"];

export const SPORTS = [
  { value: "all", label: "All Sports" },
  { value: "football", label: "Football" },
  { value: "khokho", label: "Kho Kho" },
  { value: "swimming", label: "Swimming" },
];

export const PRIMARY_SPORTS_OPTIONS = [
  { value: "football", label: "Football" },
  { value: "khokho", label: "Kho Kho" },
  { value: "swimming", label: "Swimming" },
];

export const PROGRAMMES = [
  { value: "all", label: "All Programmes" },
  { value: "scholarship", label: "Scholarship Batch" },
  { value: "standard", label: "Standard Batch (Paid)" },
];

/**
 * Normalizes sport codes (e.g. 'khokho' -> 'Kho Kho', 'football' -> 'Football')
 */
export function formatSportName(sport) {
  if (!sport) return "Football";
  const s = String(sport).toLowerCase().trim();
  if (s === "khokho" || s === "kho kho" || s === "kho-kho") return "Kho Kho";
  if (s === "swimming") return "Swimming";
  if (s === "football") return "Football";
  return sport.charAt(0).toUpperCase() + sport.slice(1);
}

/**
 * Returns programme info from a student's tags array.
 * Scholarship students use tag 'Scholarship' (displays as 'Scholarship Batch').
 * Standard students use tag 'Standard Batch' (displays as 'Standard Batch (Paid)').
 */
export function getStudentProgramme(tags) {
  if (!Array.isArray(tags) || tags.length === 0) return null;
  const lowerTags = tags.map((t) => String(t).toLowerCase().trim());
  if (lowerTags.includes("scholarship")) {
    return {
      type: "scholarship",
      label: "Scholarship Batch",
      tag: "Scholarship",
    };
  }
  if (lowerTags.includes("standard batch") || lowerTags.includes("standard")) {
    return {
      type: "standard",
      label: "Standard Batch (Paid)",
      tag: "Standard Batch",
    };
  }
  return null;
}

/**
 * Checks if a player belongs to a given programme ('scholarship' | 'standard' | 'all')
 */
export function isStudentInProgramme(player, programme) {
  if (!player || !programme || programme === "all") return true;
  const tags = Array.isArray(player.tags)
    ? player.tags.map((t) => String(t).toLowerCase().trim())
    : typeof player.tags === "string"
    ? [player.tags.toLowerCase().trim()]
    : [];

  if (programme === "scholarship") {
    return tags.includes("scholarship");
  }
  if (programme === "standard") {
    return tags.includes("standard batch") || tags.includes("standard");
  }
  return true;
}


/**
 * Helper to update tags array when selecting a programme
 */
export function syncProgrammeTag(existingTags = [], selectedProgramme) {
  const current = Array.isArray(existingTags) ? [...existingTags] : [];
  const filtered = current.filter((t) => {
    const lower = String(t).toLowerCase().trim();
    return lower !== "scholarship" && lower !== "standard batch" && lower !== "standard";
  });

  if (selectedProgramme === "scholarship") {
    filtered.unshift("Scholarship");
  } else if (selectedProgramme === "standard") {
    filtered.unshift("Standard Batch");
  }

  return filtered;
}

/**
 * Calculates current age from a date of birth string (YYYY-MM-DD)
 */
export function calculateAge(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  if (isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

/**
 * Fetches all players/students with linked institution data
 */
export async function fetchPlayers(schoolId = "all") {
  try {
    const url = schoolId && schoolId !== "all" 
      ? `/api/admin/players?school_id=${encodeURIComponent(schoolId)}` 
      : "/api/admin/players";

    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      return { data: json.data || [], error: null };
    }

    // Direct client fallback
    let query = supabase
      .from("players")
      .select("*, institutions(id, name, institution_code, institution_type)")
      .order("name", { ascending: true });

    if (schoolId && schoolId !== "all") {
      query = query.eq("school_id", schoolId);
    }

    const { data, error } = await query;
    return { data: data || [], error: error?.message || null };
  } catch (err) {
    try {
      const { data, error } = await supabase
        .from("players")
        .select("*, institutions(id, name, institution_code, institution_type)")
        .order("name", { ascending: true });
      return { data: data || [], error: error?.message || null };
    } catch {
      return { data: [], error: err.message || "Failed to load students" };
    }
  }
}

/**
 * Fetches a single player/student by ID
 */
export async function fetchPlayerById(id) {
  try {
    const res = await fetch(`/api/admin/players?id=${encodeURIComponent(id)}`, { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      return { data: json.data || null, error: null };
    }

    const { data, error } = await supabase
      .from("players")
      .select("*, institutions(id, name, institution_code, institution_type)")
      .eq("id", id)
      .single();

    return { data, error: error?.message || null };
  } catch (err) {
    try {
      const { data, error } = await supabase
        .from("players")
        .select("*, institutions(id, name, institution_code, institution_type)")
        .eq("id", id)
        .single();
      return { data, error: error?.message || null };
    } catch {
      return { data: null, error: err.message || "Failed to load student profile" };
    }
  }
}

/**
 * Creates a new student / athlete
 */
export async function createPlayer(studentData) {
  try {
    const res = await fetch("/api/admin/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(studentData),
    });

    const json = await res.json();
    if (!res.ok) {
      return { data: null, error: json.error || "Failed to create student" };
    }

    return { data: json.data, error: null };
  } catch (err) {
    return { data: null, error: err.message || "Failed to create student" };
  }
}

/**
 * Updates a student / athlete
 */
export async function updatePlayer(id, updates) {
  try {
    const res = await fetch("/api/admin/players", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...updates }),
    });

    const json = await res.json();
    if (!res.ok) {
      return { data: null, error: json.error || "Failed to update student" };
    }

    return { data: json.data, error: null };
  } catch (err) {
    return { data: null, error: err.message || "Failed to update student" };
  }
}

/**
 * Deactivates a student / athlete
 */
export async function deactivatePlayer(id) {
  return updatePlayer(id, { status: "inactive" });
}

/**
 * Reactivates a student / athlete
 */
export async function reactivatePlayer(id) {
  return updatePlayer(id, { status: "active" });
}

/**
 * Checks whether a student can be permanently deleted (no fee/training history)
 */
export async function fetchPlayerDeletionImpact(id) {
  try {
    const res = await fetch(`/api/admin/players/deletion-impact?id=${encodeURIComponent(id)}`);
    const json = await res.json();
    if (!res.ok) {
      return { data: null, error: json.error || "Failed to check student records" };
    }
    return { data: json, error: null };
  } catch (err) {
    return { data: null, error: err.message || "Failed to check student records" };
  }
}

/**
 * Permanently deletes a student with no history (also removes their photo)
 */
export async function deletePlayer(id) {
  try {
    const res = await fetch(`/api/admin/players?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      return { data: null, error: json.error || "Failed to delete student" };
    }
    return { data: json, error: null };
  } catch (err) {
    return { data: null, error: err.message || "Failed to delete student" };
  }
}

/**
 * Uploads student portrait photo to Supabase Storage
 */
export async function uploadStudentPhoto(file) {
  try {
    if (!file) return { publicUrl: null, error: "No image file selected." };

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/admin/institutions/upload-logo", {
      method: "POST",
      body: formData,
    });

    const json = await res.json();
    if (!res.ok) {
      return { publicUrl: null, error: json.error || "Failed to upload photo." };
    }

    return { publicUrl: json.publicUrl, error: null };
  } catch (err) {
    return { publicUrl: null, error: err.message || "Failed to upload photo." };
  }
}
