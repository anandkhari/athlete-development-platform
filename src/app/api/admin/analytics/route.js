import { NextResponse } from "next/server";
import { requireTenantAuth, getAdminSupabase, ADMIN_ROLES } from "@/lib/server/authContext";

const EXPENSE_CONFIG_NAME = "__LIPS_EXPENSE_CONFIG__";
const TARGET_SESSIONS_PER_MONTH = 12;

const DEFAULT_FEE_RATES = {
  football: 2500,
  khokho: 2000,
  swimming: 1500,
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

function formatMonthLabel(monthKey, short = false) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey || "Unknown";
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("en-US", {
    month: short ? "short" : "long",
    year: "numeric",
  });
}

function getNextMonthKey(monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return "2026-12";
  const [y, m] = monthKey.split("-").map(Number);
  const next = new Date(y, m, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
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

    // 1. Parallel fetch all required live tables
    const [
      institutionRes,
      playersRes,
      coachesRes,
      sessionsRes,
      chargesRes,
      paymentsRes,
      allocationsRes,
      structuresRes,
    ] = await Promise.all([
      supabase
        .from("institutions")
        .select("id, name, institution_code, city, district, state")
        .eq("id", schoolId)
        .maybeSingle(),
      supabase
        .from("players")
        .select("id, name, primary_sport, status, tags, created_at")
        .eq("school_id", schoolId),
      supabase
        .from("coaches")
        .select("id, name, email, sport")
        .eq("school_id", schoolId)
        .order("name", { ascending: true }),
      supabase
        .from("sessions")
        .select("id, session_date, session_type, coach_id, notes, created_at")
        .eq("school_id", schoolId)
        .order("session_date", { ascending: true }),
      supabase
        .from("student_fee_charges")
        .select("id, player_id, sport, billing_period, amount, calculation_details, status")
        .eq("school_id", schoolId)
        .eq("status", "active"),
      supabase
        .from("student_fee_payments")
        .select("id, player_id, amount, received_on, notes, status")
        .eq("school_id", schoolId)
        .eq("status", "received"),
      supabase
        .from("student_fee_payment_allocations")
        .select("id, payment_id, charge_id, amount")
        .eq("school_id", schoolId),
      supabase
        .from("fee_structures")
        .select("*")
        .eq("school_id", schoolId),
    ]);

    const institution = institutionRes.data || {
      id: schoolId,
      name: "Little India Public School",
      institution_code: "LIPS-90",
      city: "Mongam",
      district: "Malappuram",
    };

    const allPlayers = playersRes.data || [];
    const allCoaches = coachesRes.data || [];
    const allSessions = sessionsRes.data || [];
    const allCharges = chargesRes.data || [];
    const allPayments = paymentsRes.data || [];
    const allAllocations = allocationsRes.data || [];
    const allStructures = structuresRes.data || [];

    // 2. Resolve Expense Rates (from saved __LIPS_EXPENSE_CONFIG__ or defaults ₹1,500 / ₹20)
    const expenseConfigRow = allStructures.find((s) => s.name === EXPENSE_CONFIG_NAME);
    let coachSessionFee = 1500;
    let refreshmentPerStudent = 20;

    if (expenseConfigRow) {
      try {
        const parsed = JSON.parse(expenseConfigRow.description || "{}");
        coachSessionFee = Number(parsed.coachSessionFee ?? expenseConfigRow.default_amount ?? 1500);
        refreshmentPerStudent = Number(parsed.refreshmentPerStudent ?? expenseConfigRow.standard_sessions ?? 20);
      } catch {
        coachSessionFee = Number(expenseConfigRow.default_amount ?? 1500);
        refreshmentPerStudent = Number(expenseConfigRow.standard_sessions ?? 20);
      }
    }

    // Resolve Monthly Fee Rates per sport
    const monthlyFeeRates = { ...DEFAULT_FEE_RATES };
    allStructures
      .filter((s) => s.name !== EXPENSE_CONFIG_NAME && s.is_active && s.billing_type === "monthly")
      .forEach((st) => {
        const sp = normalizeSport(st.sport);
        if (sp && monthlyFeeRates[sp] !== undefined) {
          monthlyFeeRates[sp] = Number(st.default_amount) || monthlyFeeRates[sp];
        }
      });

    // 3. Build Player & Coach lookup maps + Active Roster Counts
    const playerMap = new Map();
    const coachMap = new Map();
    allCoaches.forEach((c) => coachMap.set(c.id, c));

    const rosterBySport = {
      football: { total: 0, scholarship: 0, standard: 0 },
      khokho: { total: 0, scholarship: 0, standard: 0 },
      swimming: { total: 0, scholarship: 0, standard: 0 },
    };

    allPlayers.forEach((p) => {
      playerMap.set(p.id, p);
      if (p.status === "active") {
        const sp = normalizeSport(p.primary_sport) || "football";
        if (rosterBySport[sp]) {
          rosterBySport[sp].total += 1;
          if (isScholarshipPlayer(p)) rosterBySport[sp].scholarship += 1;
          else rosterBySport[sp].standard += 1;
        }
      }
    });

    // 4. Fetch Session Attendance for all sessions (paginated to bypass Supabase 1,000-row cap)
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
      if (!attBySession.has(a.session_id)) attBySession.set(a.session_id, []);
      attBySession.get(a.session_id).push(a);
    });

    // 5. Enrich Sessions with Sport, Batch Type, Batch Size, Coach Fee, and Refreshment Cost
    const enrichedSessions = allSessions.map((sess) => {
      const sessAtt = attBySession.get(sess.id) || [];
      let scholarshipCount = 0;
      let standardCount = 0;
      let presentCount = 0;
      const sportsSet = new Set();

      sessAtt.forEach((a) => {
        const pl = playerMap.get(a.player_id);
        if (pl?.primary_sport) sportsSet.add(normalizeSport(pl.primary_sport));
        if (a.present) presentCount += 1;
        if (isScholarshipPlayer(pl)) scholarshipCount += 1;
        else standardCount += 1;
      });

      const noteLower = String(sess.notes || "").toLowerCase();
      let sport = Array.from(sportsSet)[0];
      if (!sport) {
        if (noteLower.includes("kho")) sport = "khokho";
        else if (noteLower.includes("swim")) sport = "swimming";
        else sport = "football";
      }

      // Kho Kho scholarship & standard students train together under the same coach as one Full Squad
      let batchType = "combined";
      if (sport === "khokho") {
        batchType = "combined";
      } else if (scholarshipCount > 0 && standardCount === 0) batchType = "scholarship";
      else if (standardCount > 0 && scholarshipCount === 0) batchType = "standard";
      else if (scholarshipCount === 0 && standardCount === 0) {
        if (noteLower.includes("scholarship")) batchType = "scholarship";
        else if (noteLower.includes("standard")) batchType = "standard";
      }

      let batchStudentCount = sessAtt.length;
      if (sport === "khokho" && rosterBySport.khokho) {
        batchStudentCount = Math.max(sessAtt.length, rosterBySport.khokho.total);
      } else if (batchStudentCount === 0 && rosterBySport[sport]) {
        if (batchType === "scholarship") batchStudentCount = rosterBySport[sport].scholarship;
        else if (batchType === "standard") batchStudentCount = rosterBySport[sport].standard;
        else batchStudentCount = rosterBySport[sport].total;
      }

      const coachFee = coachSessionFee;
      const refreshmentCost = batchStudentCount * refreshmentPerStudent;
      const totalExpense = coachFee + refreshmentCost;
      const month = sess.session_date ? sess.session_date.slice(0, 7) : "Unknown";
      const coachObj = sess.coach_id ? coachMap.get(sess.coach_id) : null;

      return {
        id: sess.id,
        session_date: sess.session_date,
        month,
        sport,
        batchType,
        coach_id: sess.coach_id || null,
        coach_name: coachObj?.name || "Unassigned Coach",
        batchStudentCount,
        presentCount,
        coachFee,
        refreshmentCost,
        totalExpense,
      };
    });

    // Map each payment to its exact billing_period month via allocations first, then notes, then received_on
    const chargeMonthById = new Map();
    allCharges.forEach((c) => {
      if (c.billing_period) {
        chargeMonthById.set(c.id, String(c.billing_period).slice(0, 7));
      }
    });

    const paymentMonthMap = new Map();
    allAllocations.forEach((a) => {
      const m = chargeMonthById.get(a.charge_id);
      if (m && !paymentMonthMap.has(a.payment_id)) {
        paymentMonthMap.set(a.payment_id, m);
      }
    });

    const getPaymentMonth = (p) => {
      if (paymentMonthMap.has(p.id)) return paymentMonthMap.get(p.id);
      if (p.notes && String(p.notes).startsWith("{")) {
        try {
          const parsed = JSON.parse(p.notes);
          if (parsed?.billing_period && /^\d{4}-\d{2}/.test(String(parsed.billing_period))) {
            return String(parsed.billing_period).slice(0, 7);
          }
        } catch {}
      }
      return p.received_on ? String(p.received_on).slice(0, 7) : null;
    };

    const paymentsWithMonth = allPayments.map((p) => ({
      ...p,
      attributedMonth: getPaymentMonth(p),
    }));

    // 6. Aggregate Monthly Data (Sessions + Expenses + Charges + Payments)
    const monthsSet = new Set();
    enrichedSessions.forEach((s) => {
      if (/^\d{4}-\d{2}$/.test(s.month)) monthsSet.add(s.month);
    });
    allCharges.forEach((c) => {
      const m = c.billing_period ? String(c.billing_period).slice(0, 7) : null;
      if (m && /^\d{4}-\d{2}$/.test(m)) monthsSet.add(m);
    });
    paymentsWithMonth.forEach((p) => {
      const m = p.attributedMonth;
      if (m && /^\d{4}-\d{2}$/.test(m)) monthsSet.add(m);
    });

    const sortedMonths = Array.from(monthsSet).sort(); // chronological: 2026-09, 2026-10, 2026-11...
    const latestMonth = sortedMonths[sortedMonths.length - 1] || "2026-11";
    const requestedMonth = searchParams.get("month") || latestMonth;
    const selectedMonth = sortedMonths.includes(requestedMonth) ? requestedMonth : latestMonth;

    // Build per-month P&L summaries (using actual custom charges & per-student pending dues)
    const monthlyRecords = sortedMonths.map((monthKey) => {
      const monthSessions = enrichedSessions.filter((s) => s.month === monthKey);
      const monthCharges = allCharges.filter(
        (c) => c.billing_period && String(c.billing_period).slice(0, 7) === monthKey
      );
      const monthPayments = paymentsWithMonth.filter((p) => p.attributedMonth === monthKey);

      const totalSessions = monthSessions.length;
      const totalCoachFees = monthSessions.reduce((sum, s) => sum + s.coachFee, 0);
      const totalRefreshmentCost = monthSessions.reduce((sum, s) => sum + s.refreshmentCost, 0);
      const totalExpense = totalCoachFees + totalRefreshmentCost;
      const totalBatchSlots = monthSessions.reduce((sum, s) => sum + s.batchStudentCount, 0);

      const revenueDemanded = monthCharges.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
      const revenueCollected = monthPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

      // Per-student pending dues so overpayments never cancel other students' balances
      const chargedByStudent = new Map();
      monthCharges.forEach((c) => {
        chargedByStudent.set(
          c.player_id,
          (chargedByStudent.get(c.player_id) || 0) + (Number(c.amount) || 0)
        );
      });
      const paidByStudent = new Map();
      monthPayments.forEach((p) => {
        paidByStudent.set(
          p.player_id,
          (paidByStudent.get(p.player_id) || 0) + (Number(p.amount) || 0)
        );
      });
      let pendingDues = 0;
      chargedByStudent.forEach((charged, pid) => {
        const paid = paidByStudent.get(pid) || 0;
        pendingDues += Math.max(0, charged - paid);
      });

      const netProfitCollected = revenueCollected - totalExpense;
      const netProfitDemanded = revenueDemanded - totalExpense;

      return {
        month: monthKey,
        label: formatMonthLabel(monthKey, false),
        shortLabel: formatMonthLabel(monthKey, true),
        isForecast: false,
        totalSessions,
        totalBatchSlots,
        totalCoachFees,
        totalRefreshmentCost,
        totalExpense,
        revenueDemanded,
        revenueCollected,
        pendingDues,
        netProfitCollected,
        netProfitDemanded,
      };
    });

    // Build latest custom fee lookup per student from most recent billing month's charges
    const latestMonthCharges = allCharges.filter(
      (c) => c.billing_period && String(c.billing_period).slice(0, 7) === latestMonth
    );
    const customFeeByPlayerId = new Map();
    latestMonthCharges.forEach((c) => {
      if (c.calculation_details?.is_custom) {
        customFeeByPlayerId.set(c.player_id, Number(c.amount) || 0);
      }
    });

    // 7. Build Next-Month Forecast (12 Sessions Per Batch under Current 4-Batch Structure)
    // Football runs 2 separate batches (Scholarship 12 + Standard 12), Kho Kho runs 1 combined (12), Swimming runs 1 combined (12)
    const forecastMonthKey = getNextMonthKey(latestMonth);
    const forecastBySport = {};
    let forecastTotalRevenue = 0;
    let forecastTotalCoachFees = 0;
    let forecastTotalRefreshments = 0;
    let forecastTotalSessions = 0;

    ["football", "khokho", "swimming"].forEach((sp) => {
      const r = rosterBySport[sp];
      const feeRate = monthlyFeeRates[sp];
      // Respect each active standard student's latest custom fee if set, otherwise use sport's standard feeRate
      const activeStandardInSport = allPlayers.filter(
        (p) =>
          p.status === "active" &&
          (normalizeSport(p.primary_sport) || "football") === sp &&
          !isScholarshipPlayer(p)
      );
      const expectedRevenue = activeStandardInSport.reduce((sum, p) => {
        const effectiveFee = customFeeByPlayerId.has(p.id)
          ? customFeeByPlayerId.get(p.id)
          : feeRate;
        return sum + effectiveFee;
      }, 0);

      // Football has 2 separate batches (Scholarship + Standard); Kho Kho & Swimming run 1 combined batch each
      const batchCount = sp === "football" ? 2 : 1;
      const sessionsCount = TARGET_SESSIONS_PER_MONTH * batchCount;
      const coachCost = sessionsCount * coachSessionFee;
      const refreshmentCost = r.total * refreshmentPerStudent * TARGET_SESSIONS_PER_MONTH;
      const totalExp = coachCost + refreshmentCost;
      const netProfit = expectedRevenue - totalExp;

      // Break-even extra paying kids needed if sport is at a loss
      const contributionPerPayingKid = feeRate - TARGET_SESSIONS_PER_MONTH * refreshmentPerStudent;
      const extraPayingKidsNeeded =
        netProfit < 0 && contributionPerPayingKid > 0
          ? Math.ceil(Math.abs(netProfit) / contributionPerPayingKid)
          : 0;

      forecastBySport[sp] = {
        sport: sp,
        batchCount,
        sessions: sessionsCount,
        standardStudents: r.standard,
        scholarshipStudents: r.scholarship,
        totalStudents: r.total,
        monthlyFeeRate: feeRate,
        expectedRevenue,
        coachFees: coachCost,
        refreshmentCost,
        totalExpense: totalExp,
        netProfit,
        extraPayingKidsNeeded,
      };

      forecastTotalRevenue += expectedRevenue;
      forecastTotalCoachFees += coachCost;
      forecastTotalRefreshments += refreshmentCost;
      forecastTotalSessions += sessionsCount;
    });

    const forecastTotalExpense = forecastTotalCoachFees + forecastTotalRefreshments;
    const forecastNetProfit = forecastTotalRevenue - forecastTotalExpense;

    const forecastEntry = {
      month: forecastMonthKey,
      label: `${formatMonthLabel(forecastMonthKey, false)} (12-Sess Forecast)`,
      shortLabel: `${formatMonthLabel(forecastMonthKey, true)} (Est.)`,
      isForecast: true,
      totalSessions: forecastTotalSessions,
      totalBatchSlots:
        (rosterBySport.football.total +
          rosterBySport.khokho.total +
          rosterBySport.swimming.total) *
        TARGET_SESSIONS_PER_MONTH,
      totalCoachFees: forecastTotalCoachFees,
      totalRefreshmentCost: forecastTotalRefreshments,
      totalExpense: forecastTotalExpense,
      revenueDemanded: forecastTotalRevenue,
      revenueCollected: forecastTotalRevenue,
      pendingDues: 0,
      netProfitCollected: forecastNetProfit,
      netProfitDemanded: forecastNetProfit,
    };

    // 8. Selected Month Detailed Breakdown (Sport Profitability + 12-Session Pacing + Coach Breakdown for Statement)
    const selSessions = enrichedSessions.filter((s) => s.month === selectedMonth);
    const selCharges = allCharges.filter(
      (c) => c.billing_period && String(c.billing_period).slice(0, 7) === selectedMonth
    );
    const selPayments = paymentsWithMonth.filter((p) => p.attributedMonth === selectedMonth);

    const actualBySport = {};
    ["football", "khokho", "swimming"].forEach((sp) => {
      const r = rosterBySport[sp];
      const feeRate = monthlyFeeRates[sp];
      const spSessions = selSessions.filter((s) => s.sport === sp);
      const spCharges = selCharges.filter(
        (c) => (normalizeSport(c.sport) || normalizeSport(playerMap.get(c.player_id)?.primary_sport)) === sp
      );
      const spPayments = selPayments.filter(
        (p) => normalizeSport(playerMap.get(p.player_id)?.primary_sport) === sp
      );

      const demanded = spCharges.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
      const collected = spPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const expectedRevenue = demanded > 0 ? demanded : r.standard * feeRate;
      const coachFees = spSessions.reduce((sum, s) => sum + s.coachFee, 0);
      const refreshmentCost = spSessions.reduce((sum, s) => sum + s.refreshmentCost, 0);
      const totalExpense = coachFees + refreshmentCost;
      const netProfitExpected = expectedRevenue - totalExpense;
      const netProfitCollected = collected - totalExpense;

      const contributionPerPayingKid = feeRate - TARGET_SESSIONS_PER_MONTH * refreshmentPerStudent;
      const extraPayingKidsNeeded =
        netProfitExpected < 0 && contributionPerPayingKid > 0
          ? Math.ceil(Math.abs(netProfitExpected) / contributionPerPayingKid)
          : 0;

      actualBySport[sp] = {
        sport: sp,
        sessions: spSessions.length,
        scholarshipSessions: spSessions.filter((s) => s.batchType === "scholarship").length,
        standardSessions: spSessions.filter((s) => s.batchType === "standard").length,
        combinedSessions: spSessions.filter((s) => s.batchType === "combined").length,
        standardStudents: r.standard,
        scholarshipStudents: r.scholarship,
        totalStudents: r.total,
        monthlyFeeRate: feeRate,
        revenueDemanded: demanded,
        revenueCollected: collected,
        expectedRevenue,
        pendingDues: Math.max(0, expectedRevenue - collected),
        coachFees,
        refreshmentCost,
        totalExpense,
        netProfitExpected,
        netProfitCollected,
        extraPayingKidsNeeded,
      };
    });

    // 9. Monthly Target Pacing (12 Sessions / Batch)
    const [selYear, selMo] = selectedMonth.split("-").map(Number);
    const daysInSelectedMonth = new Date(selYear, selMo, 0).getDate();
    const now = new Date();
    const isCurrentMonth =
      now.getFullYear() === selYear && now.getMonth() + 1 === selMo;
    const isPastMonth =
      selYear < now.getFullYear() ||
      (selYear === now.getFullYear() && selMo < now.getMonth() + 1);
    const currentDay = isCurrentMonth ? now.getDate() : isPastMonth ? daysInSelectedMonth : 0;
    const daysRemaining = isCurrentMonth
      ? Math.max(0, daysInSelectedMonth - now.getDate())
      : isPastMonth
      ? 0
      : daysInSelectedMonth;

    const expectedSessionsByToday = Math.round(
      (currentDay / daysInSelectedMonth) * TARGET_SESSIONS_PER_MONTH
    );

    const buildPacingItem = (id, label, sport, batchBadge, coachName, completedSessions) => {
      const pct = Math.min(100, Math.round((completedSessions / TARGET_SESSIONS_PER_MONTH) * 100));
      const remaining = Math.max(0, TARGET_SESSIONS_PER_MONTH - completedSessions);
      let status = "on_track";
      if (completedSessions >= TARGET_SESSIONS_PER_MONTH) status = "completed";
      else if (completedSessions < expectedSessionsByToday - 1) status = "behind";
      return {
        id,
        label,
        sport,
        batchBadge,
        coachName,
        completed: completedSessions,
        target: TARGET_SESSIONS_PER_MONTH,
        remaining,
        percentage: pct,
        status,
      };
    };

    const footballScholCount = selSessions.filter(
      (s) => s.sport === "football" && s.batchType === "scholarship"
    ).length;
    const footballStdCount = selSessions.filter(
      (s) => s.sport === "football" && s.batchType === "standard"
    ).length;
    const khokhoCount = selSessions.filter((s) => s.sport === "khokho").length;
    const swimmingCount = selSessions.filter((s) => s.sport === "swimming").length;

    const pacingBatches = [
      buildPacingItem(
        "football_scholarship",
        "Football — Scholarship Batch",
        "football",
        "Scholarship (19)",
        "Mohammed Anas",
        footballScholCount
      ),
      buildPacingItem(
        "football_standard",
        "Football — Standard Batch",
        "football",
        `Standard (${rosterBySport.football.standard})`,
        "Standard Batch Coach",
        footballStdCount
      ),
      buildPacingItem(
        "khokho_all",
        "Kho Kho — Academy Squad",
        "khokho",
        `All (${rosterBySport.khokho.total})`,
        "Mohammed Khan Makkatt",
        khokhoCount
      ),
      buildPacingItem(
        "swimming_all",
        "Swimming — Conditioning Squad",
        "swimming",
        `All (${rosterBySport.swimming.total})`,
        "Anijith K C",
        swimmingCount
      ),
    ];

    // 10. Coach Payout Breakdown for Selected Month (used in P&L Statement)
    const coachMapMonth = {};
    selSessions.forEach((s) => {
      const key = s.coach_id || "unassigned";
      if (!coachMapMonth[key]) {
        coachMapMonth[key] = {
          coach_id: s.coach_id,
          coach_name: s.coach_name,
          sessions: 0,
          coachFees: 0,
          refreshmentCost: 0,
          totalExpense: 0,
        };
      }
      coachMapMonth[key].sessions += 1;
      coachMapMonth[key].coachFees += s.coachFee;
      coachMapMonth[key].refreshmentCost += s.refreshmentCost;
      coachMapMonth[key].totalExpense += s.totalExpense;
    });

    const coachBreakdown = Object.values(coachMapMonth).sort(
      (a, b) => b.sessions - a.sessions
    );

    const selectedMonthSummary =
      monthlyRecords.find((m) => m.month === selectedMonth) || monthlyRecords[0] || null;

    return NextResponse.json({
      institution,
      selectedMonth,
      selectedMonthLabel: formatMonthLabel(selectedMonth, false),
      availableMonths: sortedMonths.slice().reverse().map((m) => ({
        month: m,
        label: formatMonthLabel(m, false),
        shortLabel: formatMonthLabel(m, true),
      })),
      rates: {
        coachSessionFee,
        refreshmentPerStudent,
        monthlyFeeRates,
      },
      rosterBySport,
      pnlTrend: [...monthlyRecords, forecastEntry],
      selectedMonthSummary,
      profitabilityMatrix: {
        actual: Object.values(actualBySport),
        forecast12: Object.values(forecastBySport),
      },
      pacing: {
        targetSessions: TARGET_SESSIONS_PER_MONTH,
        daysInMonth: daysInSelectedMonth,
        currentDay,
        daysRemaining,
        expectedSessionsByToday,
        batches: pacingBatches,
      },
      coachBreakdown,
    });
  } catch (err) {
    console.error("GET /api/admin/analytics error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to load academy analytics" },
      { status: 500 }
    );
  }
}
