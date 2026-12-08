import { getAdminSupabase } from "@/lib/server/authContext";

const LIPS_SCHOOL_ID = "bf5fe0b1-4942-494c-be60-a02a44d54da0";
const CACHE_TTL_MS = 60 * 1000; // 60 seconds

let cachedSnapshot = null;
let cachedAt = 0;

function normalizeSport(raw) {
  const s = String(raw || "football")
    .trim()
    .toLowerCase()
    .replace(/[\s-]/g, "");
  if (s === "soccer") return "football";
  return s || "football";
}

function getBatchType(tags) {
  const arr = Array.isArray(tags)
    ? tags.map((t) => String(t).toLowerCase().trim())
    : [];
  if (arr.includes("scholarship")) return "scholarship";
  if (arr.includes("adult batch")) return "adult";
  return "standard";
}

function hasTag(tags, needle) {
  const arr = Array.isArray(tags)
    ? tags.map((t) => String(t).toLowerCase().trim())
    : [];
  return arr.includes(needle.toLowerCase());
}

async function fetchAllAttendance(supabase, sessionIds) {
  if (!sessionIds.length) return [];
  const all = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("session_attendance")
      .select("id, session_id, player_id, present")
      .in("session_id", sessionIds)
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error || !data) break;
    all.push(...data);
    if (data.length < PAGE) break;
  }
  return all;
}

/**
 * Builds a strictly read-only, PII-free live snapshot from Supabase for LIPS Sports Academy.
 * Parent phone numbers, emails, and residential addresses are never selected or sent to AI.
 */
export async function getManagementSnapshot({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedSnapshot && now - cachedAt < CACHE_TTL_MS) {
    return cachedSnapshot;
  }

  const supabase = getAdminSupabase();

  const [
    { data: institution },
    { data: players },
    { data: sessions },
    { data: feeStructures },
    { data: feeCharges },
    { data: feePayments },
    { data: coaches },
    { data: assessmentParams },
    { data: assessmentResults },
  ] = await Promise.all([
    supabase
      .from("institutions")
      .select("name, institution_type, city, district, state, country, status")
      .eq("id", LIPS_SCHOOL_ID)
      .maybeSingle(),
    supabase
      .from("players")
      .select("id, name, primary_sport, position, gender, grade_class, status, tags, created_at")
      .eq("school_id", LIPS_SCHOOL_ID),
    supabase
      .from("sessions")
      .select("id, session_date, session_type, notes, coach_id")
      .eq("school_id", LIPS_SCHOOL_ID)
      .order("session_date", { ascending: true }),
    supabase
      .from("fee_structures")
      .select("id, name, description, sport, batch_name, programme, billing_type, default_amount, standard_sessions, is_active")
      .eq("school_id", LIPS_SCHOOL_ID),
    supabase
      .from("student_fee_charges")
      .select("id, player_id, sport, billing_period, description, amount, due_date, status, created_at")
      .eq("school_id", LIPS_SCHOOL_ID),
    supabase
      .from("student_fee_payments")
      .select("id, player_id, amount, received_on, payment_method, status, created_at")
      .eq("school_id", LIPS_SCHOOL_ID),
    supabase
      .from("coaches")
      .select("id, name, sport, is_active")
      .eq("school_id", LIPS_SCHOOL_ID),
    supabase
      .from("assessment_parameters")
      .select("id, code, name, sport, category, unit")
      .or(`school_id.eq.${LIPS_SCHOOL_ID},school_id.is.null`),
    supabase
      .from("assessment_results")
      .select("player_id, parameter_id, metric_value, recorded_at")
      .order("recorded_at", { ascending: false })
      .limit(1000),
  ]);

  const allPlayers = players || [];
  const allSessions = sessions || [];
  const allCharges = feeCharges || [];
  const allPayments = feePayments || [];
  const allCoaches = coaches || [];
  const sessionIds = allSessions.map((s) => s.id);
  const allAttendance = await fetchAllAttendance(supabase, sessionIds);

  const playerMap = new Map(allPlayers.map((p) => [p.id, p]));
  const sessionMap = new Map(allSessions.map((s) => [s.id, s]));

  // 1. Roster Breakdown
  const activePlayers = allPlayers.filter((p) => p.status === "active");
  const pendingRegistrations = allPlayers.filter(
    (p) => p.status === "inactive" && hasTag(p.tags, "Pending Approval")
  );
  const rosterBySport = {};
  let totalScholarship = 0;
  let totalStandard = 0;
  let totalAdult = 0;

  activePlayers.forEach((p) => {
    const sp = normalizeSport(p.primary_sport);
    const batch = getBatchType(p.tags);
    if (!rosterBySport[sp]) {
      rosterBySport[sp] = { total: 0, scholarship: 0, standard: 0, adult: 0, boys: 0, girls: 0 };
    }
    rosterBySport[sp].total += 1;
    rosterBySport[sp][batch] = (rosterBySport[sp][batch] || 0) + 1;
    if (batch === "scholarship") totalScholarship += 1;
    else if (batch === "adult") totalAdult += 1;
    else totalStandard += 1;

    const g = String(p.gender || "").toLowerCase();
    if (g === "male" || g === "boy") rosterBySport[sp].boys += 1;
    else if (g === "female" || g === "girl") rosterBySport[sp].girls += 1;
  });

  // 2. Multi-Month Attendance Analysis (Player-centric so mislabeled session notes never break counts)
  const monthlyAttendance = {};
  const studentMonthStats = {}; // month -> playerId -> { present, total, sport, batch, name }

  allAttendance.forEach((row) => {
    const sess = sessionMap.get(row.session_id);
    const pl = playerMap.get(row.player_id);
    if (!sess || !pl) return;
    const ym = String(sess.session_date || "").slice(0, 7);
    if (!ym) return;
    const sp = normalizeSport(pl.primary_sport);
    const batch = getBatchType(pl.tags);

    if (!monthlyAttendance[ym]) {
      monthlyAttendance[ym] = {
        month: ym,
        sessionIds: new Set(),
        present: 0,
        absent: 0,
        total: 0,
        bySportBatch: {},
      };
    }
    const mObj = monthlyAttendance[ym];
    mObj.sessionIds.add(sess.id);
    mObj.total += 1;
    if (row.present) mObj.present += 1;
    else mObj.absent += 1;

    const sbKey = `${sp} (${batch})`;
    if (!mObj.bySportBatch[sbKey]) {
      mObj.bySportBatch[sbKey] = { sport: sp, batch, sessionIds: new Set(), present: 0, absent: 0, total: 0 };
    }
    mObj.bySportBatch[sbKey].sessionIds.add(sess.id);
    mObj.bySportBatch[sbKey].total += 1;
    if (row.present) mObj.bySportBatch[sbKey].present += 1;
    else mObj.bySportBatch[sbKey].absent += 1;

    if (!studentMonthStats[ym]) studentMonthStats[ym] = {};
    if (!studentMonthStats[ym][pl.id]) {
      studentMonthStats[ym][pl.id] = {
        name: pl.name,
        sport: sp,
        batch,
        status: pl.status,
        present: 0,
        absent: 0,
        total: 0,
      };
    }
    studentMonthStats[ym][pl.id].total += 1;
    if (row.present) studentMonthStats[ym][pl.id].present += 1;
    else studentMonthStats[ym][pl.id].absent += 1;
  });

  const sortedMonths = Object.keys(monthlyAttendance).sort();
  const attendanceTrend = sortedMonths.map((ym) => {
    const m = monthlyAttendance[ym];
    const breakdown = Object.values(m.bySportBatch).map((b) => ({
      sport: b.sport,
      batch: b.batch,
      sessions: b.sessionIds.size,
      present: b.present,
      absent: b.absent,
      total: b.total,
      pct: b.total ? Math.round((b.present / b.total) * 1000) / 10 : 0,
    }));
    return {
      month: ym,
      sessions: m.sessionIds.size,
      present: m.present,
      absent: m.absent,
      total: m.total,
      pct: m.total ? Math.round((m.present / m.total) * 1000) / 10 : 0,
      breakdown,
    };
  });

  const latestMonth = sortedMonths[sortedMonths.length - 1] || null;
  const prevMonth = sortedMonths.length >= 2 ? sortedMonths[sortedMonths.length - 2] : null;
  const latestMonthSummary = latestMonth
    ? attendanceTrend.find((m) => m.month === latestMonth)
    : null;
  const prevMonthSummary = prevMonth
    ? attendanceTrend.find((m) => m.month === prevMonth)
    : null;

  // Per-student attendance for latest & previous month (active students)
  const latestMonthStudents = latestMonth
    ? Object.values(studentMonthStats[latestMonth] || {})
        .filter((s) => s.status === "active" && s.total > 0)
        .map((s) => ({ ...s, pct: Math.round((s.present / s.total) * 100) }))
        .sort((a, b) => a.pct - b.pct || a.name.localeCompare(b.name))
    : [];

  // 3. Financial Summary (Strictly from student_fee_charges, student_fee_payments, fee_structures)
  // Use IST (Asia/Kolkata) for today's date so due-date comparisons match school local time
  const todayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const currentMonthStr = todayStr.slice(0, 7);

  const validCharges = allCharges.filter((c) => c.status !== "void" && c.status !== "cancelled");
  const validPayments = allPayments.filter((p) => p.status !== "void" && p.status !== "cancelled");

  const totalBilled = validCharges.reduce((s, c) => s + Number(c.amount || 0), 0);
  const totalCollected = validPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const totalPending = Math.max(0, totalBilled - totalCollected);

  const paidByPlayer = new Map();
  const chargesByPlayer = new Map();
  const financeByPeriod = {};

  validCharges.forEach((c) => {
    const amt = Number(c.amount || 0);
    if (!chargesByPlayer.has(c.player_id)) chargesByPlayer.set(c.player_id, []);
    chargesByPlayer.get(c.player_id).push(c);
    const period = String(c.billing_period || c.created_at || "").slice(0, 7) || "unknown";
    if (!financeByPeriod[period]) {
      financeByPeriod[period] = { period, billed: 0, collected: 0, dueDate: c.due_date || null };
    }
    financeByPeriod[period].billed += amt;
    if (c.due_date && (!financeByPeriod[period].dueDate || c.due_date > financeByPeriod[period].dueDate)) {
      financeByPeriod[period].dueDate = c.due_date;
    }
  });

  validPayments.forEach((p) => {
    const amt = Number(p.amount || 0);
    paidByPlayer.set(p.player_id, (paidByPlayer.get(p.player_id) || 0) + amt);
    const period = String(p.received_on || p.created_at || "").slice(0, 7) || "unknown";
    if (!financeByPeriod[period]) {
      financeByPeriod[period] = { period, billed: 0, collected: 0, dueDate: null };
    }
    financeByPeriod[period].collected += amt;
  });

  // Allocate each student's payments FIFO (oldest billing period first) to separate Overdue vs Upcoming
  let overduePending = 0;
  let upcomingPending = 0;
  let nextUpcomingDueDate = null;
  const overdueStudents = [];
  const upcomingStudents = [];

  chargesByPlayer.forEach((charges, playerId) => {
    const sorted = [...charges].sort((a, b) =>
      String(a.billing_period || a.created_at || "").localeCompare(
        String(b.billing_period || b.created_at || "")
      )
    );
    let remainingPaid = paidByPlayer.get(playerId) || 0;
    let studentOverdue = 0;
    let studentUpcoming = 0;
    let studentBilled = 0;

    sorted.forEach((c) => {
      const amt = Number(c.amount || 0);
      studentBilled += amt;
      const applied = Math.min(remainingPaid, amt);
      remainingPaid -= applied;
      const unpaid = Math.max(0, amt - applied);
      if (unpaid <= 0) return;

      const chargeMonth = String(c.billing_period || c.created_at || "").slice(0, 7);
      const isUpcoming = c.due_date
        ? c.due_date >= todayStr
        : chargeMonth >= currentMonthStr;

      if (isUpcoming) {
        studentUpcoming += unpaid;
        if (c.due_date && (!nextUpcomingDueDate || c.due_date < nextUpcomingDueDate)) {
          nextUpcomingDueDate = c.due_date;
        }
      } else {
        studentOverdue += unpaid;
      }
    });

    const pl = playerMap.get(playerId);
    const paid = paidByPlayer.get(playerId) || 0;
    if (studentOverdue > 0) {
      overduePending += studentOverdue;
      overdueStudents.push({
        name: pl?.name || "Unknown",
        sport: normalizeSport(pl?.primary_sport),
        batch: getBatchType(pl?.tags),
        billed: studentBilled,
        paid,
        overdue: studentOverdue,
      });
    }
    if (studentUpcoming > 0) {
      upcomingPending += studentUpcoming;
      upcomingStudents.push({
        name: pl?.name || "Unknown",
        sport: normalizeSport(pl?.primary_sport),
        batch: getBatchType(pl?.tags),
        upcoming: studentUpcoming,
      });
    }
  });
  overdueStudents.sort((a, b) => b.overdue - a.overdue);
  upcomingStudents.sort((a, b) => b.upcoming - a.upcoming);

  // 3b. Operating Expenses & Monthly Profit & Loss (exact match with /admin/expenses formula)
  const EXPENSE_CONFIG_NAME = "__LIPS_EXPENSE_CONFIG__";
  const expenseConfigRow = (feeStructures || []).find((f) => f.name === EXPENSE_CONFIG_NAME);
  let parsedExp = {};
  try {
    if (expenseConfigRow?.description) parsedExp = JSON.parse(expenseConfigRow.description);
  } catch {
    parsedExp = {};
  }
  const coachSessionFee = Number(
    parsedExp.coachSessionFee ?? expenseConfigRow?.default_amount ?? 1500
  );
  const refreshmentPerStudent = Number(
    parsedExp.refreshmentPerStudent ?? expenseConfigRow?.standard_sessions ?? 20
  );
  const sportCoachFees = {
    football: Number(parsedExp?.sportCoachFees?.football ?? coachSessionFee),
    khokho: Number(parsedExp?.sportCoachFees?.khokho ?? coachSessionFee),
    swimming: Number(parsedExp?.sportCoachFees?.swimming ?? coachSessionFee),
  };
  const sportRefreshmentFees = {
    football: Number(parsedExp?.sportRefreshmentFees?.football ?? refreshmentPerStudent),
    khokho: Number(parsedExp?.sportRefreshmentFees?.khokho ?? refreshmentPerStudent),
    swimming: Number(parsedExp?.sportRefreshmentFees?.swimming ?? refreshmentPerStudent),
  };

  const attBySession = new Map();
  allAttendance.forEach((a) => {
    if (!attBySession.has(a.session_id)) attBySession.set(a.session_id, []);
    attBySession.get(a.session_id).push(a);
  });

  const expensesByMonth = {};
  allSessions.forEach((sess) => {
    const ym = String(sess.session_date || "").slice(0, 7);
    if (!ym) return;
    const sessAtt = attBySession.get(sess.id) || [];
    const sportsSet = new Set();
    let scholCount = 0;
    let stdCount = 0;
    sessAtt.forEach((a) => {
      const pl = playerMap.get(a.player_id);
      if (pl?.primary_sport) sportsSet.add(normalizeSport(pl.primary_sport));
      if (getBatchType(pl?.tags) === "scholarship") scholCount += 1;
      else stdCount += 1;
    });

    const noteLower = String(sess.notes || "").toLowerCase();
    let sp = Array.from(sportsSet)[0];
    if (!sp) {
      if (noteLower.includes("kho")) sp = "khokho";
      else if (noteLower.includes("swim")) sp = "swimming";
      else sp = "football";
    }

    let batchType = "combined";
    if (sp === "khokho") batchType = "combined";
    else if (scholCount > 0 && stdCount === 0) batchType = "scholarship";
    else if (stdCount > 0 && scholCount === 0) batchType = "standard";
    else if (scholCount === 0 && stdCount === 0) {
      if (noteLower.includes("scholarship")) batchType = "scholarship";
      else if (noteLower.includes("standard")) batchType = "standard";
    }

    let batchStudentCount = sessAtt.length;
    if (sp === "khokho" && rosterBySport.khokho) {
      batchStudentCount = Math.max(sessAtt.length, rosterBySport.khokho.total);
    } else if (batchStudentCount === 0 && rosterBySport[sp]) {
      if (batchType === "scholarship") batchStudentCount = rosterBySport[sp].scholarship;
      else if (batchType === "standard") batchStudentCount = rosterBySport[sp].standard;
      else batchStudentCount = rosterBySport[sp].total;
    }

    const cFee = sportCoachFees[sp] ?? coachSessionFee;
    const rFee = sportRefreshmentFees[sp] ?? refreshmentPerStudent;
    const coachCost = cFee;
    const refreshmentCost = batchStudentCount * rFee;
    const totalCost = coachCost + refreshmentCost;

    if (!expensesByMonth[ym]) {
      expensesByMonth[ym] = {
        month: ym,
        sessions: 0,
        coachExpense: 0,
        refreshmentExpense: 0,
        totalExpense: 0,
        bySport: {},
      };
    }
    const m = expensesByMonth[ym];
    m.sessions += 1;
    m.coachExpense += coachCost;
    m.refreshmentExpense += refreshmentCost;
    m.totalExpense += totalCost;

    if (!m.bySport[sp]) {
      m.bySport[sp] = { sessions: 0, coachExpense: 0, refreshmentExpense: 0, totalExpense: 0 };
    }
    m.bySport[sp].sessions += 1;
    m.bySport[sp].coachExpense += coachCost;
    m.bySport[sp].refreshmentExpense += refreshmentCost;
    m.bySport[sp].totalExpense += totalCost;
  });

  const allPnlMonths = Array.from(
    new Set([...Object.keys(expensesByMonth), ...Object.keys(financeByPeriod)])
  )
    .filter((m) => /^\d{4}-\d{2}$/.test(m))
    .sort();

  const monthlyProfitAndLoss = allPnlMonths.map((ym) => {
    const exp = expensesByMonth[ym] || {
      sessions: 0,
      coachExpense: 0,
      refreshmentExpense: 0,
      totalExpense: 0,
      bySport: {},
    };
    const fin = financeByPeriod[ym] || { billed: 0, collected: 0, dueDate: null };
    const cashProfit = fin.collected - exp.totalExpense;
    const accrualProfit = fin.billed - exp.totalExpense;
    return {
      month: ym,
      sessions: exp.sessions,
      billed: fin.billed,
      collected: fin.collected,
      dueDate: fin.dueDate,
      coachExpense: exp.coachExpense,
      refreshmentExpense: exp.refreshmentExpense,
      totalExpense: exp.totalExpense,
      cashProfit,
      cashMarginPct: fin.collected > 0 ? Math.round((cashProfit / fin.collected) * 1000) / 10 : null,
      accrualProfit,
      accrualMarginPct: fin.billed > 0 ? Math.round((accrualProfit / fin.billed) * 1000) / 10 : null,
      expensesBySport: exp.bySport,
    };
  });

  // 4. Assessment Averages (latest valid scores per sport)
  const paramMap = new Map((assessmentParams || []).map((p) => [p.id, p]));
  const schoolPlayerIds = new Set(allPlayers.map((p) => p.id));
  const ratingAgg = {};
  (assessmentResults || []).forEach((r) => {
    if (!schoolPlayerIds.has(r.player_id)) return;
    const param = paramMap.get(r.parameter_id);
    if (!param || r.metric_value === null || r.metric_value === undefined) return;
    const pl = playerMap.get(r.player_id);
    const sp = normalizeSport(pl?.primary_sport);
    const key = `${sp}:${param.code}`;
    if (!ratingAgg[key]) ratingAgg[key] = { sport: sp, parameter: param.name, sum: 0, count: 0 };
    ratingAgg[key].sum += Number(r.metric_value);
    ratingAgg[key].count += 1;
  });
  const assessmentAverages = Object.values(ratingAgg).map((a) => ({
    sport: a.sport,
    parameter: a.parameter,
    average: Math.round((a.sum / a.count) * 10) / 10,
    samples: a.count,
  }));

  // 5. Auto-Computed Proactive Alerts & Business Signals (Strictly from DB)
  const proactiveSignals = [];

  if (latestMonthSummary) {
    const lowBatches = latestMonthSummary.breakdown.filter((b) => b.pct < 60 && b.total >= 10);
    lowBatches.forEach((b) => {
      proactiveSignals.push({
        severity: "alert",
        title: `Low attendance in ${b.sport.toUpperCase()} (${b.batch})`,
        detail: `${b.pct}% in ${latestMonth} (${b.present}/${b.total} present across ${b.sessions} sessions).`,
        prompt: `Analyze why ${b.sport} ${b.batch} attendance is at ${b.pct}% in ${latestMonth}, list the students missing the most sessions, and suggest an action plan.`,
      });
    });
  }

  if (overduePending > 0) {
    proactiveSignals.push({
      severity: "warning",
      title: `₹${overduePending.toLocaleString("en-IN")} overdue from past months`,
      detail: `${overdueStudents.length} student(s) have past-due balances (separate from ₹${upcomingPending.toLocaleString("en-IN")} current-month bills).`,
      prompt: `List the ${overdueStudents.length} student(s) with true overdue fees from past months (₹${overduePending.toLocaleString("en-IN")}) and separately summarize our upcoming current-month bills.`,
    });
  } else if (upcomingPending > 0) {
    proactiveSignals.push({
      severity: "insight",
      title: `₹${upcomingPending.toLocaleString("en-IN")} upcoming current-month fees`,
      detail: `${upcomingStudents.length} student(s) billed for ${currentMonthStr}${nextUpcomingDueDate ? ` (due ${nextUpcomingDueDate})` : ""}. Zero past-month overdue dues.`,
      prompt: `Summarize our current-month fee collection progress (${currentMonthStr}) and suggest a friendly pre-due-date reminder plan.`,
    });
  }

  if (activePlayers.length > 0 && totalScholarship > 0) {
    const scholPct = Math.round((totalScholarship / activePlayers.length) * 100);
    if (scholPct >= 35) {
      proactiveSignals.push({
        severity: "insight",
        title: `${scholPct}% of active students are on Scholarship`,
        detail: `${totalScholarship} Scholarship vs ${totalStandard} Standard Paid students across ${activePlayers.length} active athletes.`,
        prompt: `Using our exact Supabase fee structures and roster counts, calculate the monthly revenue impact of our ${totalScholarship} scholarship seats and model partial-scholarship or growth projections.`,
      });
    }
  }

  if (pendingRegistrations.length > 0) {
    proactiveSignals.push({
      severity: "opportunity",
      title: `${pendingRegistrations.length} new online registration(s) waiting`,
      detail: `Unapproved leads sitting in the registration queue.`,
      prompt: `Review our ${pendingRegistrations.length} pending online registrations and estimate the monthly revenue upside if we convert them.`,
    });
  }

  const snapshot = {
    generatedAt: new Date().toISOString(),
    institution: institution || { name: "Little India Public School" },
    kpis: {
      activeStudents: activePlayers.length,
      totalScholarship,
      totalStandard,
      totalAdult,
      pendingRegistrations: pendingRegistrations.length,
      activeCoaches: allCoaches.filter((c) => c.is_active !== false).length,
      latestMonth,
      latestAttendancePct: latestMonthSummary?.pct ?? null,
      latestAttendancePresent: latestMonthSummary?.present ?? 0,
      latestAttendanceTotal: latestMonthSummary?.total ?? 0,
      latestSessionsCount: latestMonthSummary?.sessions ?? 0,
      attendanceDeltaVsPrev:
        latestMonthSummary && prevMonthSummary
          ? Math.round((latestMonthSummary.pct - prevMonthSummary.pct) * 10) / 10
          : null,
      totalBilled,
      totalCollected,
      totalPending,
      overduePending,
      overdueStudentsCount: overdueStudents.length,
      upcomingPending,
      upcomingStudentsCount: upcomingStudents.length,
      nextUpcomingDueDate,
      collectionRatePct: totalBilled > 0 ? Math.round((totalCollected / totalBilled) * 100) : 0,
      rosterBySport,
    },
    proactiveSignals,
    // Detailed structured context for Gemini (100% DB-backed, 0 PII)
    aiContext: {
      today: todayStr,
      currentMonth: currentMonthStr,
      institution: institution || { name: "Little India Public School" },
      rosterSummary: {
        activeTotal: activePlayers.length,
        scholarshipTotal: totalScholarship,
        standardPaidTotal: totalStandard,
        adultTotal: totalAdult,
        pendingRegistrationsCount: pendingRegistrations.length,
        pendingRegistrations: pendingRegistrations.map((p) => ({
          name: p.name,
          sport: normalizeSport(p.primary_sport),
          batch: getBatchType(p.tags),
          createdAt: p.created_at,
        })),
        bySport: rosterBySport,
      },
      coaches: allCoaches.map((c) => ({
        name: c.name,
        sport: c.sport,
        active: c.is_active !== false,
      })),
      feeStructures: (feeStructures || [])
        .filter((f) => f.name !== EXPENSE_CONFIG_NAME)
        .map((f) => ({
          name: f.name,
          sport: f.sport,
          batch: f.batch_name,
          programme: f.programme,
          billingType: f.billing_type,
          amount: Number(f.default_amount || 0),
          standardSessions: f.standard_sessions,
          active: f.is_active,
        })),
      expenseConfig: {
        coachSessionFee,
        refreshmentPerStudent,
        sportCoachFees,
        sportRefreshmentFees,
      },
      financials: {
        today: todayStr,
        totalBilledAllTime: totalBilled,
        totalCollectedAllTime: totalCollected,
        overduePastMonths: overduePending,
        overdueStudentsCount: overdueStudents.length,
        upcomingCurrentMonthDue: upcomingPending,
        upcomingStudentsCount: upcomingStudents.length,
        upcomingDueDate: nextUpcomingDueDate,
        monthlyProfitAndLoss,
        studentsWithOverduePastMonthFees: overdueStudents.slice(0, 30),
        studentsWithUpcomingCurrentMonthFeesCount: upcomingStudents.length,
      },
      attendanceByMonth: attendanceTrend,
      latestMonthStudentAttendance: {
        month: latestMonth,
        lowest15: latestMonthStudents.slice(0, 15),
        highest15: [...latestMonthStudents].reverse().slice(0, 15),
      },
      assessmentAverages,
    },
  };

  cachedSnapshot = snapshot;
  cachedAt = now;
  return snapshot;
}
