import { supabase } from "@/lib/supabase";

export const INSTITUTION_TYPES = [
  { value: "school", label: "School" },
  { value: "sports_academy", label: "Sports Academy" },
  { value: "sports_club", label: "Sports Club" },
  { value: "other", label: "Other" },
];

export const INSTITUTION_STATUSES = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

/**
 * Generates an uppercase unique code from an institution name
 * e.g., "Delhi Public School" -> "DPS-48"
 */
export function generateCodeFromName(name = "") {
  if (!name.trim()) return "";
  const words = name
    .trim()
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);

  let prefix = "";
  if (words.length === 0) {
    prefix = "LIPS";
  } else if (words.length === 1) {
    prefix = words[0].slice(0, 4).toUpperCase();
  } else if (words.length === 2) {
    prefix = (words[0].slice(0, 2) + words[1].slice(0, 2)).toUpperCase();
  } else {
    prefix = words.slice(0, 4).map((w) => w[0]).join("").toUpperCase();
  }

  if (prefix.length < 3) prefix = (prefix + "LIPS").slice(0, 4);
  const randomSuffix = Math.floor(10 + Math.random() * 90);
  return `${prefix}-${randomSuffix}`;
}

/**
 * Calculates high-level metrics from a list of institutions
 */
export function calculateInstitutionMetrics(institutions = []) {
  const total = institutions.length;
  const active = institutions.filter((i) => i.status === "active").length;
  const inactive = institutions.filter((i) => i.status === "inactive").length;
  const schools = institutions.filter((i) => i.institution_type === "school").length;
  const academies = institutions.filter((i) => i.institution_type === "sports_academy").length;

  return {
    total,
    active,
    inactive,
    schools,
    academies,
  };
}

/**
 * Fetches all institutions via the admin API route (ensures RLS compliance)
 */
export async function fetchInstitutions() {
  try {
    const res = await fetch("/api/admin/institutions", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      return { data: json.data || [], error: null };
    }

    // Fallback to direct client
    const { data, error } = await supabase
      .from("institutions")
      .select("*")
      .order("created_at", { ascending: false });

    return { data: data || [], error: error?.message || null };
  } catch (err) {
    // If running in an environment without relative fetch, fallback to client
    try {
      const { data, error } = await supabase
        .from("institutions")
        .select("*")
        .order("created_at", { ascending: false });
      return { data: data || [], error: error?.message || null };
    } catch {
      return { data: [], error: err.message || "Failed to load institutions" };
    }
  }
}

/**
 * Fetches a single institution by ID
 */
export async function fetchInstitutionById(id) {
  try {
    const res = await fetch(`/api/admin/institutions?id=${encodeURIComponent(id)}`, { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      return { data: json.data || null, error: null };
    }

    const { data, error } = await supabase
      .from("institutions")
      .select("*")
      .eq("id", id)
      .single();

    return { data, error: error?.message || null };
  } catch (err) {
    try {
      const { data, error } = await supabase
        .from("institutions")
        .select("*")
        .eq("id", id)
        .single();
      return { data, error: error?.message || null };
    } catch {
      return { data: null, error: err.message || "Failed to fetch institution" };
    }
  }
}

/**
 * Creates a new institution via the API route to ensure RLS compliance
 */
export async function createInstitution(institutionData) {
  try {
    const res = await fetch("/api/admin/institutions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(institutionData),
    });

    const json = await res.json();
    if (!res.ok) {
      return { data: null, error: json.error || "Failed to create institution" };
    }

    return { data: json.data, error: null };
  } catch (err) {
    return { data: null, error: err.message || "Failed to create institution" };
  }
}

/**
 * Updates an institution by ID via the API route
 */
export async function updateInstitution(id, updates) {
  try {
    const res = await fetch("/api/admin/institutions", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ id, ...updates }),
    });

    const json = await res.json();
    if (!res.ok) {
      return { data: null, error: json.error || "Failed to update institution" };
    }

    return { data: json.data, error: null };
  } catch (err) {
    return { data: null, error: err.message || "Failed to update institution" };
  }
}

/**
 * Deactivates an institution (sets status to 'inactive' without deleting linked records)
 */
export async function deactivateInstitution(id) {
  return updateInstitution(id, { status: "inactive" });
}

/**
 * Reactivates an institution (sets status to 'active')
 */
export async function reactivateInstitution(id) {
  return updateInstitution(id, { status: "active" });
}

/**
 * Uploads an image file from the device to Supabase Storage ('institution-logos' bucket)
 * and returns the public CDN URL to store in public.institutions.logo_url
 */
export async function uploadInstitutionLogo(file) {
  try {
    if (!file) return { publicUrl: null, error: "No file selected." };

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/admin/institutions/upload-logo", {
      method: "POST",
      body: formData,
    });

    const json = await res.json();
    if (!res.ok) {
      return { publicUrl: null, error: json.error || "Failed to upload logo." };
    }

    return { publicUrl: json.publicUrl, error: null };
  } catch (err) {
    return { publicUrl: null, error: err.message || "Failed to upload logo." };
  }
}

