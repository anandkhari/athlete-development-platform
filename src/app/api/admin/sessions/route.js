import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, STAFF_ROLES } from "@/lib/server/authContext";

/**
 * Normalizes sport string to standard code ('football', 'khokho', 'swimming', 'general')
 */
function normalizeSport(s) {
  if (!s) return null;
  const lower = String(s).trim().toLowerCase().replace(/[\s-]/g, "");
  if (lower === "football" || lower === "soccer") return "football";
  if (lower === "khokho") return "khokho";
  if (lower === "swimming") return "swimming";
  return lower;
}

// GET /api/admin/sessions?session_id=... OR ?month=YYYY-MM
export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: STAFF_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("session_id");
    const schoolId = context.schoolId;
    const sportFilter = searchParams.get("sport"); // 'all', 'football', 'khokho', 'swimming'

    // Case 1: Fetch single session with full attendance & player details (scoped strictly to schoolId)
    if (sessionId) {
      const { data: session, error: sessErr } = await supabase
        .from("sessions")
        .select(`
          *,
          coaches (id, name, email)
        `)
        .eq("id", sessionId)
        .eq("school_id", schoolId)
        .maybeSingle();

      if (sessErr || !session) {
        return NextResponse.json({ error: sessErr?.message || "Session not found" }, { status: 404 });
      }

      // Fetch attendance with joined player info
      const { data: attendance, error: attErr } = await supabase
        .from("session_attendance")
        .select(`
          id,
          session_id,
          player_id,
          present,
          created_at,
          players (id, name, jersey_number, position, primary_sport, tags)
        `)
        .eq("session_id", sessionId)
        .order("present", { ascending: false });

      if (attErr) {
        return NextResponse.json({ error: attErr.message }, { status: 500 });
      }

      const attList = attendance || [];
      const presentCount = attList.filter((a) => a.present).length;
      const absentCount = attList.filter((a) => !a.present).length;
      const totalCount = attList.length;
      const attendanceRate = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

      // Determine sport: session.sport or infer from participating players
      let inferredSport = normalizeSport(session.sport);
      if (!inferredSport && attList.length > 0) {
        const firstPlayerSport = attList[0]?.players?.primary_sport;
        inferredSport = normalizeSport(firstPlayerSport);
      }

      return NextResponse.json({
        data: {
          ...session,
          sport: inferredSport || "unassigned",
          attendance: attList,
          stats: {
            total: totalCount,
            present: presentCount,
            absent: absentCount,
            rate: attendanceRate,
          },
        },
      });
    }

    // Case 2: Fetch sessions list for calendar & history
    const { data: sessions, error } = await supabase
      .from("sessions")
      .select(`
        *,
        coaches (id, name, email)
      `)
      .eq("school_id", schoolId)
      .order("session_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const sessionList = sessions || [];

    // Parallel fetch attendance summaries for all sessions to enrich calendar cards (paginated past 1,000-row cap)
    let attendanceMap = {};
    if (sessionList.length > 0) {
      const sessionIds = sessionList.map((s) => s.id);
      let allAtt = [];
      const PAGE = 1000;
      for (let from = 0; ; from += PAGE) {
        const { data: attPage, error: attErr } = await supabase
          .from("session_attendance")
          .select(`
            id,
            session_id,
            present,
            players (primary_sport, tags)
          `)
          .in("session_id", sessionIds)
          .order("id", { ascending: true })
          .range(from, from + PAGE - 1);
        if (attErr || !attPage) break;
        allAtt = allAtt.concat(attPage);
        if (attPage.length < PAGE) break;
      }

      allAtt.forEach((row) => {
        if (!attendanceMap[row.session_id]) {
          attendanceMap[row.session_id] = {
            total: 0,
            present: 0,
            absent: 0,
            sports: new Set(),
            scholarshipCount: 0,
            standardCount: 0,
            scholarshipPresent: 0,
            standardPresent: 0,
          };
        }
        attendanceMap[row.session_id].total += 1;
        if (row.present) attendanceMap[row.session_id].present += 1;
        else attendanceMap[row.session_id].absent += 1;

        if (row.players?.primary_sport) {
          attendanceMap[row.session_id].sports.add(normalizeSport(row.players.primary_sport));
        }

        const tags = Array.isArray(row.players?.tags)
          ? row.players.tags.map((t) => String(t).toLowerCase())
          : typeof row.players?.tags === "string"
          ? [row.players.tags.toLowerCase()]
          : [];

        const isSchol = tags.some((t) => t.includes("scholarship") || t.includes("100% funded"));
        if (isSchol) {
          attendanceMap[row.session_id].scholarshipCount += 1;
          if (row.present) attendanceMap[row.session_id].scholarshipPresent += 1;
        } else {
          attendanceMap[row.session_id].standardCount += 1;
          if (row.present) attendanceMap[row.session_id].standardPresent += 1;
        }
      });
    }

    // Parallel fetch active players to compute authentic programme student counts
    const { data: schoolPlayers } = await supabase
      .from("players")
      .select("id, name, primary_sport, status, tags")
      .eq("school_id", schoolId)
      .eq("status", "active");

    let totalStandardStudents = 0;
    let totalScholarshipStudents = 0;
    const studentsBySport = {
      football: { total: 0, standard: 0, scholarship: 0 },
      khokho: { total: 0, standard: 0, scholarship: 0 },
      swimming: { total: 0, standard: 0, scholarship: 0 },
    };

    (schoolPlayers || []).forEach((p) => {
      const sp = normalizeSport(p.primary_sport);
      const tags = Array.isArray(p.tags) ? p.tags.map((t) => String(t).toLowerCase()) : [];
      const isSchol = tags.some((t) => t.includes("scholarship") || t.includes("100% funded"));

      if (isSchol) totalScholarshipStudents++;
      else totalStandardStudents++;

      if (studentsBySport[sp]) {
        studentsBySport[sp].total++;
        if (isSchol) studentsBySport[sp].scholarship++;
        else studentsBySport[sp].standard++;
      }
    });

    // Enrich sessions with computed sport, attendance, and programme metrics
    const enrichedSessions = sessionList.map((sess) => {
      const att = attendanceMap[sess.id] || {
        total: 0,
        present: 0,
        absent: 0,
        sports: new Set(),
        scholarshipCount: 0,
        standardCount: 0,
        scholarshipPresent: 0,
        standardPresent: 0,
      };
      const rate = att.total > 0 ? Math.round((att.present / att.total) * 100) : 0;

      let sport = normalizeSport(sess.sport);
      if (!sport && att.sports.size > 0) {
        sport = Array.from(att.sports)[0];
      }

      const noteText = String(sess.notes || "").toLowerCase();
      const typeText = String(sess.session_type || "").toLowerCase();

      // Scholarship indicator: either attending scholarship students or labelled scholarship
      const isScholarship =
        att.scholarshipCount > 0 ||
        noteText.includes("scholarship") ||
        typeText.includes("scholarship");

      // Standard Training indicator: either standard batch students, or regular training session
      const isStandard =
        att.standardCount > 0 ||
        noteText.includes("standard") ||
        typeText === "training" ||
        typeText === "standard" ||
        typeText === "friendly";

      return {
        ...sess,
        sport: sport || "unassigned",
        stats: {
          total: att.total,
          present: att.present,
          absent: att.absent,
          rate,
          scholarshipTotal: att.scholarshipCount,
          scholarshipPresent: att.scholarshipPresent,
          standardTotal: att.standardCount,
          standardPresent: att.standardPresent,
        },
        programmes: {
          scholarship: att.scholarshipCount,
          standard: att.standardCount,
        },
        isScholarship,
        isStandard,
      };
    });

    // Apply sport filter if specified
    const filtered = enrichedSessions.filter((sess) => {
      if (!sportFilter || sportFilter === "all") return true;
      return sess.sport === normalizeSport(sportFilter);
    });

    return NextResponse.json({
      data: filtered,
      meta: {
        total_active_students: (schoolPlayers || []).length,
        standard_students: totalStandardStudents,
        scholarship_students: totalScholarshipStudents,
        students_by_sport: studentsBySport,
        sports: ["football", "khokho", "swimming"],
      },
    });
  } catch (err) {
    console.error("GET /api/admin/sessions error:", err);
    return NextResponse.json({ error: err.message || "Failed to load sessions" }, { status: 500 });
  }
}

// POST /api/admin/sessions (Create Session & Attendance)
export async function POST(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: STAFF_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();

    const {
      coach_id = null,
      session_date = new Date().toISOString().split("T")[0],
      session_type = "training",
      sport = "football",
      notes = null,
      attendance = [], // [ { player_id, present } ]
    } = body;

    const school_id = context.schoolId;

    if (!school_id) {
      return NextResponse.json({ error: "school_id is required." }, { status: 400 });
    }

    if (!session_date) {
      return NextResponse.json({ error: "session_date is required." }, { status: 400 });
    }

    const normalizedSportCode = normalizeSport(sport) || "football";

    // 1. Prepare session payload (supporting sport column if present)
    const sessionInsertPayload = {
      school_id,
      coach_id: coach_id || null,
      session_date,
      session_type,
      notes: notes ? String(notes).trim() : null,
      sport: normalizedSportCode,
    };

    // Try insert with sport column
    let { data: session, error: sessErr } = await supabase
      .from("sessions")
      .insert(sessionInsertPayload)
      .select("*")
      .single();

    // Fallback if sport column not yet added to PostgreSQL table
    if (sessErr && sessErr.message?.includes("sport")) {
      console.warn("Sessions table missing sport column; executing fallback insert...");
      delete sessionInsertPayload.sport;
      const fallbackRes = await supabase
        .from("sessions")
        .insert(sessionInsertPayload)
        .select("*")
        .single();
      session = fallbackRes.data;
      sessErr = fallbackRes.error;
    }

    if (sessErr || !session) {
      return NextResponse.json({ error: sessErr?.message || "Failed to create session" }, { status: 500 });
    }

    // 2. Insert attendance records for matching sport athletes
    let insertedAttendance = [];
    if (Array.isArray(attendance) && attendance.length > 0) {
      const payload = attendance.map((item) => ({
        session_id: session.id,
        player_id: item.player_id,
        present: Boolean(item.present),
      }));

      const { data: attData, error: attErr } = await supabase
        .from("session_attendance")
        .insert(payload)
        .select("id, session_id, player_id, present");

      if (attErr) {
        console.error("Attendance insertion error:", attErr);
      } else {
        insertedAttendance = attData || [];
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        ...session,
        sport: normalizedSportCode,
        attendanceCount: insertedAttendance.length,
      },
    });
  } catch (err) {
    console.error("POST /api/admin/sessions error:", err);
    return NextResponse.json({ error: err.message || "Failed to create session" }, { status: 500 });
  }
}

// PUT /api/admin/sessions (Edit Session Details & Attendance)
export async function PUT(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: STAFF_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;
    const body = await request.json();

    const session_id = body.session_id || body.sessionId;
    const {
      coach_id,
      session_date,
      session_type,
      sport,
      notes,
      attendance = [], // [ { player_id, present } ]
    } = body;

    if (!session_id) {
      return NextResponse.json({ error: "session_id is required for update." }, { status: 400 });
    }

    // Verify session belongs to caller's institution before modifying
    const { data: ownedSession } = await supabase
      .from("sessions")
      .select("id")
      .eq("id", session_id)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (!ownedSession) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    const normalizedSportCode = normalizeSport(sport);

    // 1. Update session record
    const sessionUpdatePayload = {
      updated_at: new Date().toISOString(),
    };
    if (coach_id !== undefined) sessionUpdatePayload.coach_id = coach_id || null;
    if (session_date) sessionUpdatePayload.session_date = session_date;
    if (session_type) sessionUpdatePayload.session_type = session_type;
    if (notes !== undefined) sessionUpdatePayload.notes = notes ? String(notes).trim() : null;
    if (normalizedSportCode) sessionUpdatePayload.sport = normalizedSportCode;

    let { data: updatedSession, error: updateErr } = await supabase
      .from("sessions")
      .update(sessionUpdatePayload)
      .eq("id", session_id)
      .select("*")
      .single();

    // Fallback if sport column not present
    if (updateErr && updateErr.message?.includes("sport")) {
      delete sessionUpdatePayload.sport;
      const fb = await supabase
        .from("sessions")
        .update(sessionUpdatePayload)
        .eq("id", session_id)
        .select("*")
        .single();
      updatedSession = fb.data;
      updateErr = fb.error;
    }

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message || "Failed to update session." }, { status: 500 });
    }

    // 2. Synchronize attendance records safely
    if (Array.isArray(attendance)) {
      const targetPlayerIds = attendance.map((a) => a.player_id);

      // Remove attendance for students no longer in this session's sport roster
      if (targetPlayerIds.length > 0) {
        await supabase
          .from("session_attendance")
          .delete()
          .eq("session_id", session_id)
          .not("player_id", "in", `(${targetPlayerIds.join(",")})`);
      }

      // 1. Fetch all existing attendance for this session in ONE query
      const { data: existingRows } = await supabase
        .from("session_attendance")
        .select("id, player_id")
        .eq("session_id", session_id);

      const existingMap = new Map();
      (existingRows || []).forEach((row) => {
        existingMap.set(row.player_id, row.id);
      });

      // 2. Identify updates and inserts
      const updatePromises = [];
      const inserts = [];

      for (const item of attendance) {
        const existingId = existingMap.get(item.player_id);
        if (existingId) {
          updatePromises.push(
            supabase
              .from("session_attendance")
              .update({ present: Boolean(item.present) })
              .eq("id", existingId)
          );
        } else {
          inserts.push({
            session_id,
            player_id: item.player_id,
            present: Boolean(item.present),
          });
        }
      }

      await Promise.all([
        ...updatePromises,
        inserts.length > 0 ? supabase.from("session_attendance").insert(inserts) : Promise.resolve(),
      ]);
    }

    return NextResponse.json({
      success: true,
      message: "Session and attendance updated successfully.",
      data: updatedSession,
    });
  } catch (err) {
    console.error("PUT /api/admin/sessions error:", err);
    return NextResponse.json({ error: err.message || "Failed to edit session" }, { status: 500 });
  }
}

// PATCH /api/admin/sessions (Alias for PUT to update session/attendance)
export async function PATCH(request) {
  return PUT(request);
}

// DELETE /api/admin/sessions?session_id=...
export async function DELETE(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: STAFF_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const schoolId = context.schoolId;
    const { searchParams } = new URL(request.url);
    let sessionId = searchParams.get("session_id") || searchParams.get("id");

    // Also support JSON body if passed
    if (!sessionId && request.headers.get("content-type")?.includes("application/json")) {
      try {
        const body = await request.json();
        sessionId = body.session_id || body.sessionId || body.id;
      } catch (e) {
        // ignore parse error if body is empty
      }
    }

    if (!sessionId) {
      return NextResponse.json({ error: "session_id is required." }, { status: 400 });
    }

    // 1. Fetch the target session strictly within caller's institution
    const { data: session, error: fetchErr } = await supabase
      .from("sessions")
      .select("id, school_id, session_date, session_type, coach_id, coaches (id, name)")
      .eq("id", sessionId)
      .eq("school_id", schoolId)
      .maybeSingle();

    if (fetchErr) {
      return NextResponse.json({ error: fetchErr.message }, { status: 500 });
    }

    if (!session) {
      return NextResponse.json({ error: "Session not found or already deleted." }, { status: 404 });
    }

    // 2. Restrict deletion to the session's institution
    if (schoolId && session.school_id && session.school_id !== schoolId) {
      return NextResponse.json(
        { error: "Unauthorized: You do not have permission to delete sessions from another institution." },
        { status: 403 }
      );
    }

    // 3. Atomically remove dependent records in order to respect FK constraints
    // a. Qualitative ratings
    const { error: qualErr } = await supabase
      .from("session_qualitative_ratings")
      .delete()
      .eq("session_id", sessionId);

    if (qualErr) {
      console.warn("Notice deleting qualitative ratings:", qualErr.message);
    }

    // b. Technical skills
    const { error: techErr } = await supabase
      .from("session_technical_skills")
      .delete()
      .eq("session_id", sessionId);

    if (techErr) {
      console.warn("Notice deleting technical skills:", techErr.message);
    }

    // c. Session attendance
    const { error: attErr } = await supabase
      .from("session_attendance")
      .delete()
      .eq("session_id", sessionId);

    if (attErr) {
      console.error("Failed to delete session attendance:", attErr);
      return NextResponse.json(
        { error: `Failed to remove session attendance records: ${attErr.message}` },
        { status: 500 }
      );
    }

    // 4. Delete the session record itself
    const { error: delErr } = await supabase
      .from("sessions")
      .delete()
      .eq("id", sessionId);

    if (delErr) {
      console.error("Failed to delete session:", delErr);
      return NextResponse.json({ error: delErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Training session and all associated attendance, technical skills, and qualitative ratings were deleted successfully.",
      deletedId: sessionId,
      sessionDate: session.session_date,
      sport: session.sport || session.session_type || "training",
    });
  } catch (err) {
    console.error("DELETE /api/admin/sessions error:", err);
    return NextResponse.json({ error: err.message || "Failed to delete session" }, { status: 500 });
  }
}

