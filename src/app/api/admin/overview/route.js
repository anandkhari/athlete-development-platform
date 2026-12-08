import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, STAFF_ROLES } from "@/lib/server/authContext";

export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: STAFF_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;

    // 1. Fetch Institution Details strictly for caller's verified schoolId
    const { data: institution } = await supabase
      .from("institutions")
      .select("*")
      .eq("id", schoolId)
      .maybeSingle();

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
      let attendance = [];
      for (let from = 0; ; from += 1000) {
        const { data } = await supabase
          .from("session_attendance")
          .select("id, present")
          .in("session_id", sessionIds)
          .order("id", { ascending: true })
          .range(from, from + 999);
        if (!data) break;
        attendance = attendance.concat(data);
        if (data.length < 1000) break;
      }

      if (attendance.length > 0) {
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
