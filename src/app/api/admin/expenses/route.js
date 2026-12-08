import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES } from "@/lib/server/authContext";

const EXPENSE_CONFIG_NAME = "__LIPS_EXPENSE_CONFIG__";
const EXPENSE_CONFIG_BILLING_TYPE = "per_session";

const DEFAULT_RATES = {
  coachSessionFee: 1500,
  refreshmentPerStudent: 20,
  sportCoachFees: {
    football: 1500,
    khokho: 1500,
    swimming: 1500,
  },
  sportRefreshmentFees: {
    football: 20,
    khokho: 20,
    swimming: 20,
  },
};

function normalizeSport(s) {
  if (!s) return null;
  const lower = String(s).trim().toLowerCase().replace(/[\s-]/g, "");
  if (lower === "football" || lower === "soccer") return "football";
  if (lower === "khokho") return "khokho";
  if (lower === "swimming") return "swimming";
  return lower;
}

function isScholarshipPlayer(player) {
  const tags = Array.isArray(player?.tags)
    ? player.tags.map((t) => String(t).toLowerCase())
    : typeof player?.tags === "string"
    ? [player.tags.toLowerCase()]
    : [];
  return tags.some((t) => t.includes("scholarship") || t.includes("100% funded"));
}

async function getStoredExpenseRates(supabase, schoolId) {
  const { data: configRow } = await supabase
    .from("fee_structures")
    .select("*")
    .eq("school_id", schoolId)
    .eq("name", EXPENSE_CONFIG_NAME)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!configRow) {
    return { ...DEFAULT_RATES };
  }

  let parsedDesc = {};
  try {
    if (configRow.description) {
      parsedDesc = JSON.parse(configRow.description);
    }
  } catch {
    parsedDesc = {};
  }

  const coachSessionFee = Number(parsedDesc.coachSessionFee ?? configRow.default_amount ?? DEFAULT_RATES.coachSessionFee);
  const refreshmentPerStudent = Number(parsedDesc.refreshmentPerStudent ?? configRow.standard_sessions ?? DEFAULT_RATES.refreshmentPerStudent);

  return {
    id: configRow.id,
    coachSessionFee,
    refreshmentPerStudent,
    sportCoachFees: {
      football: Number(parsedDesc?.sportCoachFees?.football ?? coachSessionFee),
      khokho: Number(parsedDesc?.sportCoachFees?.khokho ?? coachSessionFee),
      swimming: Number(parsedDesc?.sportCoachFees?.swimming ?? coachSessionFee),
    },
    sportRefreshmentFees: {
      football: Number(parsedDesc?.sportRefreshmentFees?.football ?? refreshmentPerStudent),
      khokho: Number(parsedDesc?.sportRefreshmentFees?.khokho ?? refreshmentPerStudent),
      swimming: Number(parsedDesc?.sportRefreshmentFees?.swimming ?? refreshmentPerStudent),
    },
    useCustomSportRates: Boolean(parsedDesc?.useCustomSportRates),
    updatedAt: configRow.created_at,
  };
}

export async function GET(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const schoolId = context.schoolId;

    // Allow dynamic rate override via query params for instant previewing
    const rates = await getStoredExpenseRates(supabase, schoolId);
    const overrideCoachFee = searchParams.get("coach_fee");
    const overrideRefreshmentFee = searchParams.get("refreshment_fee");

    if (overrideCoachFee !== null && !isNaN(Number(overrideCoachFee))) {
      const val = Number(overrideCoachFee);
      rates.coachSessionFee = val;
      if (!rates.useCustomSportRates) {
        rates.sportCoachFees = { football: val, khokho: val, swimming: val };
      }
    }
    if (overrideRefreshmentFee !== null && !isNaN(Number(overrideRefreshmentFee))) {
      const val = Number(overrideRefreshmentFee);
      rates.refreshmentPerStudent = val;
      if (!rates.useCustomSportRates) {
        rates.sportRefreshmentFees = { football: val, khokho: val, swimming: val };
      }
    }

    // Fetch players, coaches, sessions, and attendance in parallel
    const [playersRes, coachesRes, sessionsRes] = await Promise.all([
      supabase
        .from("players")
        .select("id, name, primary_sport, status, tags, grade_class")
        .eq("school_id", schoolId),
      supabase
        .from("coaches")
        .select("id, name, email, sport, photo_url")
        .eq("school_id", schoolId)
        .order("name", { ascending: true }),
      supabase
        .from("sessions")
        .select("id, session_date, session_type, coach_id, notes, created_at")
        .eq("school_id", schoolId)
        .order("session_date", { ascending: false })
        .order("created_at", { ascending: false }),
    ]);

    const allPlayers = playersRes.data || [];
    const allCoaches = coachesRes.data || [];
    const allSessions = sessionsRes.data || [];

    const playerMap = new Map();
    allPlayers.forEach((p) => playerMap.set(p.id, p));

    const coachMap = new Map();
    allCoaches.forEach((c) => coachMap.set(c.id, c));

    // Compute active roster sizes by Sport & Batch as fallback if a session has 0 attendance rows
    const rosterCounts = {
      football: { total: 0, scholarship: 0, standard: 0 },
      khokho: { total: 0, scholarship: 0, standard: 0 },
      swimming: { total: 0, scholarship: 0, standard: 0 },
    };

    allPlayers
      .filter((p) => p.status === "active")
      .forEach((p) => {
        const sp = normalizeSport(p.primary_sport) || "football";
        const isSchol = isScholarshipPlayer(p);
        if (rosterCounts[sp]) {
          rosterCounts[sp].total++;
          if (isSchol) rosterCounts[sp].scholarship++;
          else rosterCounts[sp].standard++;
        }
      });

    // Fetch all session_attendance for all sessions (paginated to bypass Supabase 1,000-row cap)
    const sessionIds = allSessions.map((s) => s.id);
    let allAttendance = [];
    if (sessionIds.length > 0) {
      const PAGE = 1000;
      for (let from = 0; ; from += PAGE) {
        const { data: attData, error: attErr } = await supabase
          .from("session_attendance")
          .select("id, session_id, player_id, present")
          .in("session_id", sessionIds)
          .order("id", { ascending: true })
          .range(from, from + PAGE - 1);
        if (attErr || !attData) break;
        allAttendance = allAttendance.concat(attData);
        if (attData.length < PAGE) break;
      }
    }

    const attBySession = new Map();
    allAttendance.forEach((a) => {
      if (!attBySession.has(a.session_id)) {
        attBySession.set(a.session_id, []);
      }
      attBySession.get(a.session_id).push(a);
    });

    // Process each session to compute exact batch student count, coach fee, and refreshment cost
    const enrichedSessions = allSessions.map((sess) => {
      const sessAtt = attBySession.get(sess.id) || [];
      let scholarshipStudents = 0;
      let scholarshipPresent = 0;
      let standardStudents = 0;
      let standardPresent = 0;
      const sportsSet = new Set();

      sessAtt.forEach((a) => {
        const player = playerMap.get(a.player_id);
        if (player?.primary_sport) {
          sportsSet.add(normalizeSport(player.primary_sport));
        }
        const isSchol = isScholarshipPlayer(player);
        if (isSchol) {
          scholarshipStudents++;
          if (a.present) scholarshipPresent++;
        } else {
          standardStudents++;
          if (a.present) standardPresent++;
        }
      });

      const noteLower = String(sess.notes || "").toLowerCase();
      let sport = Array.from(sportsSet)[0];
      if (!sport) {
        if (noteLower.includes("kho")) sport = "khokho";
        else if (noteLower.includes("swim")) sport = "swimming";
        else sport = "football";
      }

      // Determine batch type: 'scholarship' | 'standard' | 'combined'
      // Kho Kho scholarship & standard students train together under the same coach as one Full Squad
      let batchType = "combined";
      let batchLabel = "Combined Squad";

      if (sport === "khokho") {
        batchType = "combined";
        batchLabel = "Full Squad";
      } else if (scholarshipStudents > 0 && standardStudents === 0) {
        batchType = "scholarship";
        batchLabel = "Scholarship Batch";
      } else if (standardStudents > 0 && scholarshipStudents === 0) {
        batchType = "standard";
        batchLabel = "Standard Batch";
      } else if (scholarshipStudents === 0 && standardStudents === 0) {
        if (noteLower.includes("scholarship")) {
          batchType = "scholarship";
          batchLabel = "Scholarship Batch";
        } else if (noteLower.includes("standard")) {
          batchType = "standard";
          batchLabel = "Standard Batch";
        }
      } else {
        batchType = "combined";
        batchLabel = "Combined Squad";
      }

      // Batch Student Count (for refreshment calculation: refreshments are ordered for the batch size)
      let batchStudentCount = sessAtt.length;
      if (sport === "khokho" && rosterCounts.khokho) {
        batchStudentCount = Math.max(sessAtt.length, rosterCounts.khokho.total);
      } else if (batchStudentCount === 0 && rosterCounts[sport]) {
        if (batchType === "scholarship") batchStudentCount = rosterCounts[sport].scholarship;
        else if (batchType === "standard") batchStudentCount = rosterCounts[sport].standard;
        else batchStudentCount = rosterCounts[sport].total;
      }

      const presentCount = scholarshipPresent + standardPresent;
      const absentCount = Math.max(0, batchStudentCount - presentCount);

      const coachRate = rates.useCustomSportRates
        ? Number(rates.sportCoachFees?.[sport] ?? rates.coachSessionFee)
        : Number(rates.coachSessionFee);

      const refreshmentRate = rates.useCustomSportRates
        ? Number(rates.sportRefreshmentFees?.[sport] ?? rates.refreshmentPerStudent)
        : Number(rates.refreshmentPerStudent);

      const coachFee = coachRate;
      const refreshmentCost = batchStudentCount * refreshmentRate;
      const totalExpense = coachFee + refreshmentCost;

      const coachObj = sess.coach_id ? coachMap.get(sess.coach_id) : null;
      const monthKey = sess.session_date ? sess.session_date.slice(0, 7) : "Unknown";

      return {
        id: sess.id,
        session_date: sess.session_date,
        month: monthKey,
        sport,
        batchType,
        batchLabel,
        notes: sess.notes,
        coach_id: sess.coach_id || null,
        coach_name: coachObj?.name || "Unassigned Coach",
        batchStudentCount,
        presentCount,
        absentCount,
        scholarshipStudents,
        standardStudents,
        coachRate,
        refreshmentRate,
        coachFee,
        refreshmentCost,
        totalExpense,
      };
    });

    // Build Monthly Summary Map & Lifetime Summary
    const monthlyMap = {};
    const lifetime = {
      totalSessions: 0,
      totalBatchStudentSlots: 0,
      totalPresentStudents: 0,
      totalAbsentStudents: 0,
      totalCoachFees: 0,
      totalRefreshmentCost: 0,
      totalExpense: 0,
      bySport: {
        football: { sessions: 0, scholarshipSessions: 0, standardSessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
        khokho: { sessions: 0, scholarshipSessions: 0, standardSessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
        swimming: { sessions: 0, scholarshipSessions: 0, standardSessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
      },
      byBatch: {
        scholarship: { sessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
        standard: { sessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
        combined: { sessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
      },
      byCoach: {},
    };

    enrichedSessions.forEach((s) => {
      // Lifetime totals
      lifetime.totalSessions += 1;
      lifetime.totalBatchStudentSlots += s.batchStudentCount;
      lifetime.totalPresentStudents += s.presentCount;
      lifetime.totalAbsentStudents += s.absentCount;
      lifetime.totalCoachFees += s.coachFee;
      lifetime.totalRefreshmentCost += s.refreshmentCost;
      lifetime.totalExpense += s.totalExpense;

      if (lifetime.bySport[s.sport]) {
        const sp = lifetime.bySport[s.sport];
        sp.sessions += 1;
        if (s.batchType === "scholarship") sp.scholarshipSessions += 1;
        else if (s.batchType === "standard") sp.standardSessions += 1;
        sp.batchStudents += s.batchStudentCount;
        sp.presentStudents += s.presentCount;
        sp.coachFees += s.coachFee;
        sp.refreshmentCost += s.refreshmentCost;
        sp.totalExpense += s.totalExpense;
      }

      if (lifetime.byBatch[s.batchType]) {
        const bt = lifetime.byBatch[s.batchType];
        bt.sessions += 1;
        bt.batchStudents += s.batchStudentCount;
        bt.presentStudents += s.presentCount;
        bt.coachFees += s.coachFee;
        bt.refreshmentCost += s.refreshmentCost;
        bt.totalExpense += s.totalExpense;
      }

      const coachKey = s.coach_id || "unassigned";
      if (!lifetime.byCoach[coachKey]) {
        lifetime.byCoach[coachKey] = {
          coach_id: s.coach_id,
          coach_name: s.coach_name,
          sessions: 0,
          scholarshipSessions: 0,
          standardSessions: 0,
          batchStudents: 0,
          presentStudents: 0,
          coachFees: 0,
          refreshmentCost: 0,
          totalExpense: 0,
        };
      }
      lifetime.byCoach[coachKey].sessions += 1;
      if (s.batchType === "scholarship") lifetime.byCoach[coachKey].scholarshipSessions += 1;
      if (s.batchType === "standard") lifetime.byCoach[coachKey].standardSessions += 1;
      lifetime.byCoach[coachKey].batchStudents += s.batchStudentCount;
      lifetime.byCoach[coachKey].presentStudents += s.presentCount;
      lifetime.byCoach[coachKey].coachFees += s.coachFee;
      lifetime.byCoach[coachKey].refreshmentCost += s.refreshmentCost;
      lifetime.byCoach[coachKey].totalExpense += s.totalExpense;

      // Monthly bucket
      const m = s.month;
      if (!monthlyMap[m]) {
        const [y, mo] = m.split("-");
        const dateObj = y && mo ? new Date(parseInt(y, 10), parseInt(mo, 10) - 1, 1) : null;
        const label = dateObj
          ? dateObj.toLocaleDateString("en-US", { month: "long", year: "numeric" })
          : m;

        monthlyMap[m] = {
          month: m,
          label,
          totalSessions: 0,
          totalBatchStudentSlots: 0,
          totalPresentStudents: 0,
          totalAbsentStudents: 0,
          totalCoachFees: 0,
          totalRefreshmentCost: 0,
          totalExpense: 0,
          bySport: {
            football: { sessions: 0, scholarshipSessions: 0, standardSessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
            khokho: { sessions: 0, scholarshipSessions: 0, standardSessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
            swimming: { sessions: 0, scholarshipSessions: 0, standardSessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
          },
          byBatch: {
            scholarship: { sessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
            standard: { sessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
            combined: { sessions: 0, batchStudents: 0, presentStudents: 0, coachFees: 0, refreshmentCost: 0, totalExpense: 0 },
          },
          byCoach: {},
        };
      }

      const mb = monthlyMap[m];
      mb.totalSessions += 1;
      mb.totalBatchStudentSlots += s.batchStudentCount;
      mb.totalPresentStudents += s.presentCount;
      mb.totalAbsentStudents += s.absentCount;
      mb.totalCoachFees += s.coachFee;
      mb.totalRefreshmentCost += s.refreshmentCost;
      mb.totalExpense += s.totalExpense;

      if (mb.bySport[s.sport]) {
        const sp = mb.bySport[s.sport];
        sp.sessions += 1;
        if (s.batchType === "scholarship") sp.scholarshipSessions += 1;
        else if (s.batchType === "standard") sp.standardSessions += 1;
        sp.batchStudents += s.batchStudentCount;
        sp.presentStudents += s.presentCount;
        sp.coachFees += s.coachFee;
        sp.refreshmentCost += s.refreshmentCost;
        sp.totalExpense += s.totalExpense;
      }

      if (mb.byBatch[s.batchType]) {
        const bt = mb.byBatch[s.batchType];
        bt.sessions += 1;
        bt.batchStudents += s.batchStudentCount;
        bt.presentStudents += s.presentCount;
        bt.coachFees += s.coachFee;
        bt.refreshmentCost += s.refreshmentCost;
        bt.totalExpense += s.totalExpense;
      }

      if (!mb.byCoach[coachKey]) {
        mb.byCoach[coachKey] = {
          coach_id: s.coach_id,
          coach_name: s.coach_name,
          sessions: 0,
          scholarshipSessions: 0,
          standardSessions: 0,
          batchStudents: 0,
          presentStudents: 0,
          coachFees: 0,
          refreshmentCost: 0,
          totalExpense: 0,
        };
      }
      mb.byCoach[coachKey].sessions += 1;
      if (s.batchType === "scholarship") mb.byCoach[coachKey].scholarshipSessions += 1;
      if (s.batchType === "standard") mb.byCoach[coachKey].standardSessions += 1;
      mb.byCoach[coachKey].batchStudents += s.batchStudentCount;
      mb.byCoach[coachKey].presentStudents += s.presentCount;
      mb.byCoach[coachKey].coachFees += s.coachFee;
      mb.byCoach[coachKey].refreshmentCost += s.refreshmentCost;
      mb.byCoach[coachKey].totalExpense += s.totalExpense;
    });

    const monthlyBreakdown = Object.values(monthlyMap)
      .sort((a, b) => b.month.localeCompare(a.month))
      .map((m) => ({
        ...m,
        byCoachList: Object.values(m.byCoach).sort((a, b) => b.sessions - a.sessions),
      }));

    return NextResponse.json({
      rates,
      rosterCounts,
      lifetime: {
        ...lifetime,
        byCoachList: Object.values(lifetime.byCoach).sort((a, b) => b.sessions - a.sessions),
      },
      monthlyBreakdown,
      sessions: enrichedSessions,
      coaches: allCoaches,
    });
  } catch (err) {
    console.error("GET /api/admin/expenses error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to calculate expenses" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const { context, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const body = await request.json();
    const schoolId = context.schoolId;

    const coachSessionFee = Number(body.coachSessionFee ?? DEFAULT_RATES.coachSessionFee);
    const refreshmentPerStudent = Number(body.refreshmentPerStudent ?? DEFAULT_RATES.refreshmentPerStudent);
    const useCustomSportRates = Boolean(body.useCustomSportRates);

    if (isNaN(coachSessionFee) || coachSessionFee < 0) {
      return NextResponse.json({ error: "Coach session fee must be a valid non-negative number." }, { status: 400 });
    }
    if (isNaN(refreshmentPerStudent) || refreshmentPerStudent < 0) {
      return NextResponse.json({ error: "Refreshment amount per student must be a valid non-negative number." }, { status: 400 });
    }

    const sportCoachFees = {
      football: Number(body?.sportCoachFees?.football ?? coachSessionFee),
      khokho: Number(body?.sportCoachFees?.khokho ?? coachSessionFee),
      swimming: Number(body?.sportCoachFees?.swimming ?? coachSessionFee),
    };

    const sportRefreshmentFees = {
      football: Number(body?.sportRefreshmentFees?.football ?? refreshmentPerStudent),
      khokho: Number(body?.sportRefreshmentFees?.khokho ?? refreshmentPerStudent),
      swimming: Number(body?.sportRefreshmentFees?.swimming ?? refreshmentPerStudent),
    };

    const configMetadata = {
      coachSessionFee,
      refreshmentPerStudent,
      useCustomSportRates,
      sportCoachFees,
      sportRefreshmentFees,
      updatedAt: new Date().toISOString(),
    };

    // Check if an expense_config row already exists in fee_structures
    const { data: existing } = await supabase
      .from("fee_structures")
      .select("id")
      .eq("school_id", schoolId)
      .eq("name", EXPENSE_CONFIG_NAME)
      .limit(1)
      .maybeSingle();

    const safeRefreshmentInt = Math.max(1, Math.round(refreshmentPerStudent || 1));

    if (existing?.id) {
      const { error: updErr } = await supabase
        .from("fee_structures")
        .update({
          default_amount: coachSessionFee,
          standard_sessions: safeRefreshmentInt,
          description: JSON.stringify(configMetadata),
        })
        .eq("id", existing.id);

      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 500 });
      }
    } else {
      const { error: insErr } = await supabase
        .from("fee_structures")
        .insert({
          school_id: schoolId,
          name: EXPENSE_CONFIG_NAME,
          sport: "all",
          batch_name: "Expense Configuration",
          programme: "All",
          billing_type: EXPENSE_CONFIG_BILLING_TYPE,
          default_amount: coachSessionFee,
          standard_sessions: safeRefreshmentInt,
          effective_from: "2026-01-01",
          description: JSON.stringify(configMetadata),
          is_active: false, // keep inactive so it never interferes with student monthly fee structures
        });

      if (insErr) {
        return NextResponse.json({ error: insErr.message }, { status: 500 });
      }
    }

    return NextResponse.json({
      success: true,
      rates: configMetadata,
    });
  } catch (err) {
    console.error("POST /api/admin/expenses error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to save expense configuration" },
      { status: 500 }
    );
  }
}
