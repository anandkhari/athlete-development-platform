import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

const LIPS_DEFAULT_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";

export async function GET(request) {
  try {
    const supabase = getAdminClient();
    const { searchParams } = new URL(request.url);
    const requestedSchoolId = searchParams.get("school_id") || LIPS_DEFAULT_ID;

    // 1. Fetch Institution Details
    let { data: institution } = await supabase
      .from("institutions")
      .select("*")
      .eq("id", requestedSchoolId)
      .maybeSingle();

    if (!institution) {
      // Fallback: look for Little India Public School by name
      const { data: fallbackSchool } = await supabase
        .from("institutions")
        .select("*")
        .ilike("name", "%Little India%")
        .maybeSingle();

      institution = fallbackSchool;
    }

    if (!institution) {
      // Default to first institution if still not found
      const { data: firstSchool } = await supabase
        .from("institutions")
        .select("*")
        .limit(1)
        .maybeSingle();

      institution = firstSchool;
    }

    const schoolId = institution?.id;

    // 2. Fetch Students for this Institution
    const { data: players, error: pError } = await supabase
      .from("players")
      .select("id, name, grade_class, jersey_number, position, primary_sport, tags, photo_url, status, created_at")
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false });

    if (pError) {
      return NextResponse.json({ error: pError.message }, { status: 500 });
    }

    const studentList = players || [];
    const totalStudents = studentList.length;

    // Calculate Sport & Programme Breakdown
    const sports = {
      football: 0,
      khokho: 0,
      swimming: 0,
      other: 0,
    };

    const programmes = {
      scholarship: 0,
      standard: 0,
      unassigned: 0,
    };

    studentList.forEach((player) => {
      // Sport
      const s = (player.primary_sport || "football").toLowerCase().replace(/[\s-]/g, "");
      if (s === "football") sports.football++;
      else if (s === "khokho") sports.khokho++;
      else if (s === "swimming") sports.swimming++;
      else sports.other++;

      // Programme
      const tags = Array.isArray(player.tags) ? player.tags.map((t) => String(t).toLowerCase().trim()) : [];
      if (tags.includes("scholarship")) {
        programmes.scholarship++;
      } else if (tags.includes("standard batch") || tags.includes("standard")) {
        programmes.standard++;
      } else {
        programmes.unassigned++;
      }
    });

    // 3. Fetch Coaches for this Institution
    const { data: coaches } = await supabase
      .from("coaches")
      .select("id, name, email, created_at")
      .eq("school_id", schoolId);

    const coachList = coaches || [];
    const totalCoaches = coachList.length;

    // 4. Fetch Sessions for this Institution
    const { data: sessions } = await supabase
      .from("sessions")
      .select("id, session_date, session_type, notes, coach_id, created_at")
      .eq("school_id", schoolId)
      .order("session_date", { ascending: false });

    const sessionList = sessions || [];
    const totalSessions = sessionList.length;

    // 5. Fetch Attendance summary if sessions exist
    let totalAttendanceRecords = 0;
    let presentAttendanceRecords = 0;
    let averageAttendance = 0;

    if (totalSessions > 0) {
      const sessionIds = sessionList.map((s) => s.id);
      const { data: attendance } = await supabase
        .from("session_attendance")
        .select("id, present")
        .in("session_id", sessionIds);

      if (attendance && attendance.length > 0) {
        totalAttendanceRecords = attendance.length;
        presentAttendanceRecords = attendance.filter((a) => a.present).length;
        averageAttendance = Math.round((presentAttendanceRecords / totalAttendanceRecords) * 100);
      }
    }

    return NextResponse.json({
      institution,
      metrics: {
        totalStudents,
        totalCoaches,
        totalSessions,
        totalAttendanceRecords,
        presentAttendanceRecords,
        averageAttendance,
        sports,
        programmes,
      },
      recentStudents: studentList.slice(0, 6),
      recentSessions: sessionList.slice(0, 5),
      coaches: coachList,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load institution overview" },
      { status: 500 }
    );
  }
}
