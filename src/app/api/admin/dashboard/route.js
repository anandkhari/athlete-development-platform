import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES } from "@/lib/server/authContext";

/**
 * Normalizes sport string to standard code ('football', 'khokho', 'swimming')
 */
function normalizeSport(s) {
  if (!s) return null;
  const lower = String(s).trim().toLowerCase().replace(/[\s-]/g, "");
  if (lower === "football" || lower === "soccer") return "football";
  if (lower === "khokho") return "khokho";
  if (lower === "swimming") return "swimming";
  return lower;
}

/**
 * Checks if a player matches the programme filter
 */
function matchProgramme(playerTags, programme) {
  if (!programme || programme === "all") return true;
  const tags = Array.isArray(playerTags)
    ? playerTags.map((t) => String(t).toLowerCase())
    : typeof playerTags === "string"
    ? [playerTags.toLowerCase()]
    : [];

  const isScholarship = tags.some((t) => t.includes("scholarship"));
  const isStandard = tags.some((t) => t.includes("standard"));

  if (programme === "scholarship") return isScholarship;
  if (programme === "standard") return isStandard || (!isScholarship && tags.length > 0);
  return true;
}

/**
 * Helper to get date boundaries for YYYY-MM
 */
function getMonthBoundaries(yearMonthStr) {
  const [yearStr, monthStr] = yearMonthStr.split("-");
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);

  const startDate = `${yearStr}-${monthStr.padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${yearStr}-${monthStr.padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  // Calculate previous month string
  const prevDate = new Date(year, month - 2, 1);
  const prevYearStr = String(prevDate.getFullYear());
  const prevMonthStr = String(prevDate.getMonth() + 1).padStart(2, "0");
  const prevStartDate = `${prevYearStr}-${prevMonthStr}-01`;
  const prevLastDay = new Date(prevDate.getFullYear(), prevDate.getMonth() + 1, 0).getDate();
  const prevEndDate = `${prevYearStr}-${prevMonthStr}-${String(prevLastDay).padStart(2, "0")}`;

  return {
    startDate,
    endDate,
    prevMonthStr: `${prevYearStr}-${prevMonthStr}`,
    prevStartDate,
    prevEndDate,
  };
}

export async function GET(request) {
  try {
    const { context: tenantContext, errorResponse } = await requireTenantAuth(request, {
      allowedRoles: ADMIN_ROLES,
    });
    if (errorResponse) return errorResponse;

    const supabase = getAdminSupabase();
    const { searchParams } = new URL(request.url);
    const schoolId = tenantContext.schoolId;
    const programme = (searchParams.get("programme") || "all").toLowerCase(); // 'all' | 'scholarship' | 'standard'

    // Determine current/requested month (defaults to current YYYY-MM)
    const now = new Date();
    const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const rawMonth = searchParams.get("month") || defaultMonth;
    const isAllTime = rawMonth.toLowerCase() === "all";
    const selectedMonth = isAllTime ? "all" : rawMonth;

    // Fees are inherently monthly; when all-time is viewed, fees anchor to the current month
    const effectiveFeeMonth = isAllTime ? defaultMonth : selectedMonth;
    const { startDate, endDate, prevStartDate, prevEndDate } = getMonthBoundaries(effectiveFeeMonth);

    // 1. Fetch institution details
    const { data: institution } = await supabase
      .from("institutions")
      .select("id, name, institution_code, city, district, state, logo_url")
      .eq("id", schoolId)
      .maybeSingle();

    // 2. Fetch all players for this school
    const { data: players, error: playersErr } = await supabase
      .from("players")
      .select("id, name, primary_sport, status, tags, photo_url, grade_class, jersey_number, created_at")
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false });

    if (playersErr) {
      console.error("Dashboard API players error:", playersErr);
      return NextResponse.json({ error: playersErr.message }, { status: 500 });
    }

    const allPlayers = players || [];

    // Filter players by programme
    const programmePlayers = allPlayers.filter((p) => matchProgramme(p.tags, programme));
    const activeProgrammePlayers = programmePlayers.filter((p) => p.status === "active");

    // 3. Fetch all sessions for this school
    const { data: sessions, error: sessionsErr } = await supabase
      .from("sessions")
      .select("id, session_date, session_type, coach_id, notes, created_at")
      .eq("school_id", schoolId)
      .order("session_date", { ascending: false });

    if (sessionsErr) {
      console.error("Dashboard API sessions error:", sessionsErr);
      return NextResponse.json({ error: sessionsErr.message }, { status: 500 });
    }

    const allSessions = sessions || [];

    // 4. Fetch attendance records for all sessions to determine sports and attendance rates
    const allSessionIds = allSessions.map((s) => s.id);
    let allAttendance = [];
    if (allSessionIds.length > 0) {
      // Supabase caps responses at 1000 rows by default, so page through all records
      const PAGE = 1000;
      for (let from = 0; ; from += PAGE) {
        const { data: attData, error: attErr } = await supabase
          .from("session_attendance")
          .select("id, session_id, player_id, present, created_at")
          .in("session_id", allSessionIds)
          .order("id", { ascending: true })
          .range(from, from + PAGE - 1);

        if (attErr || !attData) break;
        allAttendance = allAttendance.concat(attData);
        if (attData.length < PAGE) break;
      }
    }

    // Build quick lookup map: player_id -> player
    const playerMap = new Map();
    allPlayers.forEach((p) => playerMap.set(p.id, p));

    // Enrich attendance with player info
    const attendanceWithPlayer = allAttendance.map((a) => {
      const p = playerMap.get(a.player_id);
      return {
        ...a,
        player: p || null,
        sport: normalizeSport(p?.primary_sport),
        matchesProgramme: p ? matchProgramme(p.tags, programme) : true,
      };
    });

    // 5. Categorize each session by sport & programme participation
    const sessionDetailMap = new Map();
    allSessions.forEach((sess) => {
      const sessAtt = attendanceWithPlayer.filter((a) => a.session_id === sess.id);
      const participatingSports = [
        ...new Set(sessAtt.map((a) => a.sport).filter(Boolean)),
      ];

      let inferredSport = participatingSports[0];
      if (!inferredSport) {
        const note = (sess.notes || "").toLowerCase();
        if (note.includes("football") || note.includes("soccer")) inferredSport = "football";
        else if (note.includes("kho")) inferredSport = "khokho";
        else if (note.includes("swim")) inferredSport = "swimming";
        else inferredSport = "football";
      }

      const hasScholarshipAttendees = sessAtt.some((a) =>
        matchProgramme(a.player?.tags, "scholarship")
      );
      const hasStandardAttendees = sessAtt.some((a) =>
        matchProgramme(a.player?.tags, "standard")
      );

      const noteText = (sess.notes || "").toLowerCase();
      const typeText = (sess.session_type || "").toLowerCase();

      const isScholarshipSession =
        hasScholarshipAttendees ||
        noteText.includes("scholarship") ||
        typeText.includes("scholarship");

      const isStandardSession =
        hasStandardAttendees ||
        noteText.includes("standard") ||
        typeText === "training" ||
        typeText === "standard" ||
        typeText === "friendly";

      let sessionMatchesProgramme = true;
      if (programme === "scholarship") {
        sessionMatchesProgramme = isScholarshipSession;
      } else if (programme === "standard") {
        sessionMatchesProgramme = isStandardSession;
      }

      sessionDetailMap.set(sess.id, {
        ...sess,
        sport: inferredSport,
        isScholarship: isScholarshipSession,
        isStandard: isStandardSession,
        matchesProgramme: sessionMatchesProgramme,
      });
    });

    // 6. Selected Month or All-time Sessions & Attendance
    const selectedMonthSessions = allSessions.filter((s) => {
      const detail = sessionDetailMap.get(s.id);
      const matchesDate = isAllTime || (s.session_date >= startDate && s.session_date <= endDate);
      return (
        matchesDate &&
        (programme === "all" || detail?.matchesProgramme)
      );
    });

    const selectedMonthSessionIds = new Set(selectedMonthSessions.map((s) => s.id));

    // Filter attendance records in selected month and matching programme
    const selectedMonthAttendance = attendanceWithPlayer.filter((a) => {
      if (!selectedMonthSessionIds.has(a.session_id)) return false;
      if (programme === "all") return true;
      return a.matchesProgramme;
    });

    const thisMonthTotalRecords = selectedMonthAttendance.length;
    const thisMonthPresentRecords = selectedMonthAttendance.filter((a) => a.present).length;
    const thisMonthAttendanceRate =
      thisMonthTotalRecords > 0
        ? Math.round((thisMonthPresentRecords / thisMonthTotalRecords) * 100)
        : 0;

    // Previous month attendance rate for delta
    const prevMonthSessions = allSessions.filter((s) => {
      const detail = sessionDetailMap.get(s.id);
      return (
        s.session_date >= prevStartDate &&
        s.session_date <= prevEndDate &&
        (programme === "all" || detail?.matchesProgramme)
      );
    });
    const prevMonthSessionIds = new Set(prevMonthSessions.map((s) => s.id));
    const prevMonthAttendance = attendanceWithPlayer.filter((a) => {
      if (!prevMonthSessionIds.has(a.session_id)) return false;
      if (programme === "all") return true;
      return a.matchesProgramme;
    });
    const prevMonthTotal = prevMonthAttendance.length;
    const prevMonthPresent = prevMonthAttendance.filter((a) => a.present).length;
    const prevMonthAttendanceRate =
      prevMonthTotal > 0 ? Math.round((prevMonthPresent / prevMonthTotal) * 100) : 0;

    const attendanceRateChange =
      !isAllTime && prevMonthTotal > 0 ? thisMonthAttendanceRate - prevMonthAttendanceRate : null;

    // 7. Active students counts per sport
    const activeSportCounts = {
      football: 0,
      khokho: 0,
      swimming: 0,
    };
    activeProgrammePlayers.forEach((p) => {
      const sp = normalizeSport(p.primary_sport);
      if (activeSportCounts[sp] !== undefined) {
        activeSportCounts[sp]++;
      }
    });

    const totalActiveStudents = activeProgrammePlayers.length;

    // 8. Sessions held per sport against target 12
    const sessionsHeldBySport = {
      football: 0,
      khokho: 0,
      swimming: 0,
    };
    selectedMonthSessions.forEach((s) => {
      const detail = sessionDetailMap.get(s.id);
      const sp = detail?.sport;
      if (sp && sessionsHeldBySport[sp] !== undefined) {
        sessionsHeldBySport[sp]++;
      }
    });

    const totalSessionsHeldThisMonth = selectedMonthSessions.length;

    // Average students per session: total present records ÷ sessions held
    const avgStudentsPerSession =
      totalSessionsHeldThisMonth > 0
        ? parseFloat((thisMonthPresentRecords / totalSessionsHeldThisMonth).toFixed(1))
        : 0;

    // 9. Lowest attendance: top 10 active students with lowest attendance %
    // Student attendance % = their present records ÷ sessions held in their sport that month
    // Exclude students whose sport had zero sessions that month
    const lowestAttendanceCandidates = activeProgrammePlayers
      .map((player) => {
        const pSport = normalizeSport(player.primary_sport);
        const held = sessionsHeldBySport[pSport] || 0;
        if (held === 0) return null; // Exclude students whose sport had 0 sessions

        // Find how many of this month's sessions in this sport the player was present for
        const playerPresentCount = selectedMonthAttendance.filter(
          (a) => a.player_id === player.id && a.present
        ).length;

        const pct = Math.round((playerPresentCount / held) * 100);

        return {
          id: player.id,
          name: player.name,
          jersey_number: player.jersey_number,
          grade_class: player.grade_class,
          sport: pSport,
          attended: playerPresentCount,
          held,
          percentage: pct,
        };
      })
      .filter(Boolean);

    lowestAttendanceCandidates.sort((a, b) => a.percentage - b.percentage);
    const lowestAttendance = lowestAttendanceCandidates.slice(0, 10);

    // 10. Latest Joining Section Data
    const currentTime = now.getTime();
    const sevenDaysAgo = new Date(currentTime - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(currentTime - 30 * 24 * 60 * 60 * 1000);

    // New this week: last 7 days from now
    const newThisWeekPlayers = programmePlayers.filter(
      (p) => p.created_at && new Date(p.created_at) >= sevenDaysAgo
    );

    // New this month: created_at in selected month
    const newThisMonthPlayers = programmePlayers.filter(
      (p) => p.created_at && p.created_at >= startDate && p.created_at <= endDate
    );

    // New in previous month for delta
    const newPrevMonthPlayers = programmePlayers.filter(
      (p) => p.created_at && p.created_at >= prevStartDate && p.created_at <= prevEndDate
    );
    const newThisMonthChange = newThisMonthPlayers.length - newPrevMonthPlayers.length;

    // Cumulative line chart: cumulative enrolled over time by month
    // Group all programme players by their created_at month
    const monthlyEnrolmentMap = {};
    programmePlayers.forEach((p) => {
      if (p.created_at) {
        const m = p.created_at.slice(0, 7);
        monthlyEnrolmentMap[m] = (monthlyEnrolmentMap[m] || 0) + 1;
      }
    });

    // Ensure months sorted chronologically
    const sortedMonths = Object.keys(monthlyEnrolmentMap).sort();
    if (sortedMonths.length === 0) {
      sortedMonths.push(selectedMonth);
      monthlyEnrolmentMap[selectedMonth] = 0;
    }

    let runningTotal = 0;
    const cumulativeEnrolment = sortedMonths.map((m) => {
      runningTotal += monthlyEnrolmentMap[m];
      const [y, mo] = m.split("-");
      const monthDate = new Date(parseInt(y, 10), parseInt(mo, 10) - 1, 1);
      const label = monthDate.toLocaleDateString("en-US", { month: "short", year: "numeric" });
      return {
        month: m,
        label,
        count: monthlyEnrolmentMap[m],
        cumulative: runningTotal,
      };
    });

    // New students who haven't attended a session yet:
    // Active players created in last 30 days with zero session_attendance rows ever
    const allAttendedPlayerIds = new Set(allAttendance.map((a) => a.player_id));
    const unAttendedStudents = activeProgrammePlayers
      .filter((p) => {
        if (!p.created_at) return false;
        const isRecent = new Date(p.created_at) >= thirtyDaysAgo;
        const hasNoAttendance = !allAttendedPlayerIds.has(p.id);
        return isRecent && hasNoAttendance;
      })
      .map((p) => ({
        id: p.id,
        name: p.name,
        sport: normalizeSport(p.primary_sport),
        grade_class: p.grade_class,
        created_at: p.created_at,
      }));

    // 11. Coaches Section Data
    const { data: coaches, error: coachErr } = await supabase
      .from("coaches")
      .select("id, name, email, sport, created_at, photo_url")
      .eq("school_id", schoolId)
      .order("created_at", { ascending: true });

    if (coachErr) {
      console.error("Dashboard API coaches error:", coachErr);
    }

    const coachList = coaches || [];

    // 12. Fee Tracking & Monthly Collections Data (Live — aligned with /api/admin/fees/student-fees)
    // Fees are calculated for effectiveFeeMonth (current month if all-time is active)
    const billingPeriod = `${effectiveFeeMonth}-01`;

    const [monthChargesRes, allReceivedPaymentsRes, structuresRes] = await Promise.all([
      supabase
        .from("student_fee_charges")
        .select("id, player_id, amount, sport, billing_period, status")
        .eq("school_id", schoolId)
        .eq("billing_period", billingPeriod)
        .eq("status", "active"),
      supabase
        .from("student_fee_payments")
        .select("id, player_id, amount, received_on, notes, status")
        .eq("school_id", schoolId)
        .eq("status", "received"),
      supabase
        .from("fee_structures")
        .select("sport, default_amount, billing_type, is_active")
        .eq("school_id", schoolId)
        .eq("billing_type", "monthly")
        .eq("is_active", true),
    ]);

    const monthCharges = monthChargesRes.data || [];
    const allReceivedPayments = allReceivedPaymentsRes.data || [];
    const feeStructures = structuresRes.data || [];

    // Fetch allocations for this month's charges so payments match /admin/fees exactly
    const chargeIds = monthCharges.map((c) => c.id);
    let monthAllocations = [];
    if (chargeIds.length > 0) {
      const { data: allocData } = await supabase
        .from("student_fee_payment_allocations")
        .select("id, payment_id, charge_id, amount")
        .in("charge_id", chargeIds);
      monthAllocations = allocData || [];
    }

    const receivedPaymentMap = new Map();
    allReceivedPayments.forEach((p) => receivedPaymentMap.set(p.id, p));

    // Attribute payments to this billing period using allocations first, then billing_period in notes
    const seenPaymentByPlayer = new Map();
    const studentMonthPaidMap = {};
    const monthPayments = [];
    const seenGlobalPaymentIds = new Set();

    const addPlayerPayment = (playerId, paymentId, amount, paymentObj) => {
      if (!seenPaymentByPlayer.has(playerId)) {
        seenPaymentByPlayer.set(playerId, new Set());
      }
      const pSet = seenPaymentByPlayer.get(playerId);
      if (pSet.has(paymentId)) return;
      pSet.add(paymentId);
      studentMonthPaidMap[playerId] = (studentMonthPaidMap[playerId] || 0) + (Number(amount) || 0);
      if (!seenGlobalPaymentIds.has(paymentId)) {
        seenGlobalPaymentIds.add(paymentId);
        monthPayments.push({
          ...(paymentObj || {}),
          id: paymentId,
          player_id: playerId,
          amount: Number(amount) || 0,
        });
      }
    };

    const chargeById = new Map();
    monthCharges.forEach((c) => chargeById.set(c.id, c));

    monthAllocations.forEach((a) => {
      const p = receivedPaymentMap.get(a.payment_id);
      const c = chargeById.get(a.charge_id);
      if (p && c) {
        addPlayerPayment(c.player_id, p.id, Number(a.amount) || Number(p.amount), p);
      }
    });

    allReceivedPayments.forEach((p) => {
      const notesStr = String(p.notes || "");
      const matchesBillingPeriod = notesStr.includes(billingPeriod);
      const hasExplicitOtherPeriod = notesStr.includes("billing_period") && !matchesBillingPeriod;
      const matchesDateFallback =
        !hasExplicitOtherPeriod &&
        p.received_on &&
        p.received_on >= startDate &&
        p.received_on <= endDate;

      if (matchesBillingPeriod || (chargeIds.length === 0 && matchesDateFallback)) {
        addPlayerPayment(p.player_id, p.id, Number(p.amount) || 0, p);
      }
    });

    const structureRates = {};
    (feeStructures || []).forEach((st) => {
      structureRates[normalizeSport(st.sport)] = Number(st.default_amount);
    });

    const standardStudents = activeProgrammePlayers.filter((p) => {
      const tags = Array.isArray(p.tags) ? p.tags.map((t) => String(t).toLowerCase()) : [];
      return !tags.some((t) => t.includes("scholarship"));
    });

    const studentMonthChargeMap = {};
    monthCharges.forEach((c) => {
      studentMonthChargeMap[c.player_id] = (studentMonthChargeMap[c.player_id] || 0) + (Number(c.amount) || 0);
    });

    let studentsUnpaidCount = 0;
    standardStudents.forEach((sp) => {
      const charged = studentMonthChargeMap[sp.id] || 0;
      const paid = studentMonthPaidMap[sp.id] || 0;
      if (charged > 0 && paid < charged) {
        studentsUnpaidCount++;
      }
    });

    // Calculate Fees by Sport (Football, Kho Kho, Swimming)
    const sportFees = {
      football: {
        sport: "football",
        label: "Football Academy",
        icon: "⚽",
        color: "emerald",
        standardFee: structureRates.football || 2500,
        projectedRevenue: 0,
        toCollect: 0,
        collected: 0,
        stillToCollect: 0,
        payingStudents: 0,
        paidStudents: 0,
        realizedPercentage: 0,
      },
      khokho: {
        sport: "khokho",
        label: "Kho Kho Training",
        icon: "🏃",
        color: "amber",
        standardFee: structureRates.khokho || 2000,
        projectedRevenue: 0,
        toCollect: 0,
        collected: 0,
        stillToCollect: 0,
        payingStudents: 0,
        paidStudents: 0,
        realizedPercentage: 0,
      },
      swimming: {
        sport: "swimming",
        label: "Swimming Conditioning",
        icon: "🏊",
        color: "cyan",
        standardFee: structureRates.swimming || 3000,
        projectedRevenue: 0,
        toCollect: 0,
        collected: 0,
        stillToCollect: 0,
        payingStudents: 0,
        paidStudents: 0,
        realizedPercentage: 0,
      },
    };

    const playerSportMap = new Map();
    allPlayers.forEach((p) => {
      playerSportMap.set(p.id, normalizeSport(p.primary_sport));
    });

    // Aggregate charges by sport
    monthCharges.forEach((c) => {
      const sp = normalizeSport(c.sport) || playerSportMap.get(c.player_id) || "football";
      if (sportFees[sp]) {
        sportFees[sp].toCollect += Number(c.amount) || 0;
      }
    });

    // Aggregate payments by student's sport
    monthPayments.forEach((p) => {
      const sp = playerSportMap.get(p.player_id) || "football";
      if (sportFees[sp]) {
        sportFees[sp].collected += Number(p.amount) || 0;
      }
    });

    // Count paying standard students, paid students, and per-student pending/excess per sport
    let totalPerStudentPending = 0;
    let totalPerStudentExcess = 0;

    standardStudents.forEach((p) => {
      const sp = playerSportMap.get(p.id) || "football";
      const charged = studentMonthChargeMap[p.id] || 0;
      const paid = studentMonthPaidMap[p.id] || 0;
      const studentPending = charged > 0 ? Math.max(0, charged - paid) : 0;
      const studentExcess = charged > 0 ? Math.max(0, paid - charged) : 0;

      totalPerStudentPending += studentPending;
      totalPerStudentExcess += studentExcess;

      if (sportFees[sp]) {
        sportFees[sp].payingStudents++;
        if (paid > 0) {
          sportFees[sp].paidStudents++;
        }
        sportFees[sp].stillToCollect += studentPending;
      }
    });

    // Compute projections and realization per sport (without letting overpayments cancel other students' pending dues)
    Object.values(sportFees).forEach((sf) => {
      sf.projectedRevenue = sf.payingStudents * sf.standardFee;
      sf.realizedPercentage =
        sf.toCollect > 0
          ? Math.min(100, Math.round((sf.collected / sf.toCollect) * 100))
          : sf.collected > 0
          ? 100
          : 0;
    });

    const toCollect = Object.values(sportFees).reduce((sum, sf) => sum + sf.toCollect, 0);
    const collected = monthPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const stillToCollect = totalPerStudentPending;
    const advanceCredit = totalPerStudentExcess;

    const realizedPercentage = toCollect > 0
      ? Math.min(100, Math.round((collected / toCollect) * 100))
      : (collected > 0 ? 100 : 0);

    // Count sessions conducted by each coach this month (from sessions.coach_id)
    const coachSessionCounts = {};
    selectedMonthSessions.forEach((s) => {
      if (s.coach_id) {
        coachSessionCounts[s.coach_id] = (coachSessionCounts[s.coach_id] || 0) + 1;
      }
    });

    // Sport is read strictly from coaches.sport in PostgreSQL (no dummy name fallbacks)
    const coachesData = coachList.map((coach) => ({
      id: coach.id,
      name: coach.name,
      email: coach.email,
      photo_url: coach.photo_url || null,
      sport: coach.sport || "Football",
      sportSample: false,
      sessionsConducted: coachSessionCounts[coach.id] || 0,
    }));

    // Assemble unified JSON payload
    return NextResponse.json({
      meta: {
        schoolId,
        institution: institution || {
          id: schoolId,
          name: "Little India Public School",
          institution_code: "LIPS-90",
          city: "Mongam",
          district: "Malappuram",
          state: "Keralam",
        },
        selectedMonth,
        isAllTime,
        effectiveFeeMonth,
        programme,
      },

      // Header & Overview Strip Cards (4 cards)
      overview: {
        // Card 1: Overall attendance this month
        overallAttendance: {
          rate: thisMonthAttendanceRate,
          presentRecords: thisMonthPresentRecords,
          totalRecords: thisMonthTotalRecords,
          changeVsLastMonth: attendanceRateChange,
          sample: false,
        },
        // Card 2: Active students
        activeStudents: {
          total: totalActiveStudents,
          football: activeSportCounts.football,
          khokho: activeSportCounts.khokho,
          swimming: activeSportCounts.swimming,
          sample: false,
        },
        // Card 3: Sessions held this month (Football has 2 batches: 12 Scholarship + 12 Standard = 24)
        sessionsHeld: {
          total: totalSessionsHeldThisMonth,
          target: programme === "all" ? 48 : 36,
          bySport: sessionsHeldBySport,
          sample: false,
        },
        // Card 4: Still to collect this month (Live Fees)
        stillToCollect: {
          collected: collected,
          pending: stillToCollect,
          stillToCollect: stillToCollect,
          amount: stillToCollect,
          formatted: `₹${stillToCollect.toLocaleString("en-IN")}`,
          sample: false,
        },
      },

      // Section 1: Students
      sectionStudents: {
        total: totalActiveStudents,
        sports: [
          {
            sport: "football",
            label: "Football",
            icon: "⚽",
            count: activeSportCounts.football,
            percentage:
              totalActiveStudents > 0
                ? Math.round((activeSportCounts.football / totalActiveStudents) * 100)
                : 0,
          },
          {
            sport: "khokho",
            label: "Kho Kho",
            icon: "🏃",
            count: activeSportCounts.khokho,
            percentage:
              totalActiveStudents > 0
                ? Math.round((activeSportCounts.khokho / totalActiveStudents) * 100)
                : 0,
          },
          {
            sport: "swimming",
            label: "Swimming",
            icon: "🏊",
            count: activeSportCounts.swimming,
            percentage:
              totalActiveStudents > 0
                ? Math.round((activeSportCounts.swimming / totalActiveStudents) * 100)
                : 0,
          },
        ],
        sample: false,
      },

      // Section 2: Attendance (Football = 24/mo across Scholarship + Standard batches; Kho Kho & Swimming = 12/mo full squad)
      sectionAttendance: {
        targetPerSport: 12,
        sessionsPerSport: {
          football: {
            held: sessionsHeldBySport.football,
            target: programme === "all" ? 24 : 12,
            percentage: Math.min(
              100,
              Math.round(
                (sessionsHeldBySport.football / (programme === "all" ? 24 : 12)) * 100
              )
            ),
          },
          khokho: {
            held: sessionsHeldBySport.khokho,
            target: 12,
            percentage: Math.min(100, Math.round((sessionsHeldBySport.khokho / 12) * 100)),
          },
          swimming: {
            held: sessionsHeldBySport.swimming,
            target: 12,
            percentage: Math.min(100, Math.round((sessionsHeldBySport.swimming / 12) * 100)),
          },
        },
        avgStudentsPerSession,
        lowestAttendance, // 10 active students with lowest attendance %
        sample: false,
      },

      // Section 3: Fees (Live Data)
      sectionFees: {
        toCollect,
        collected,
        stillToCollect,
        advanceCredit,
        studentsUnpaid: studentsUnpaidCount,
        standardStudentsCount: standardStudents.length,
        realizedPercentage,
        chargesCount: monthCharges.length,
        paymentsCount: monthPayments.length,
        hasDemandConfigured: monthCharges.length > 0,
        bySport: Object.values(sportFees),
        sample: false,
      },

      // Section 4: Latest joining
      sectionJoining: {
        newThisWeek: {
          count: newThisWeekPlayers.length,
          names: newThisWeekPlayers.slice(0, 10).map((p) => p.name),
        },
        newThisMonth: {
          count: newThisMonthPlayers.length,
          changeVsLastMonth: newThisMonthChange,
        },
        totalEnrolledOverTime: cumulativeEnrolment,
        unAttendedStudents, // Active players created in last 30 days with zero attendance
        sample: false,
      },

      // Section 5: Coaches
      sectionCoaches: {
        coaches: coachesData,
        sample: true, // Sport is dummy
      },
    });
  } catch (err) {
    console.error("Dashboard API uncaught error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to process dashboard metrics" },
      { status: 500 }
    );
  }
}
