/**
 * Shared Swimming Performance Benchmarks & Old-vs-New Progress Helpers
 *
 * Units:
 *  - Speed: 25m sprint time in seconds (lower is better)
 *  - Stamina: max continuous distance covered in meters (higher is better)
 *  - Breath Hold: underwater / static hold time in seconds (higher is better)
 */

function toNum(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * Parses stopwatch formats into total seconds:
 *  - "00.46.12" or "00:46.12" -> 46.12 sec
 *  - "01.15.40" or "01:15.40" -> 75.40 sec
 *  - "1:05" or "01:05"        -> 65 sec
 *  - "46.12" or 46.12         -> 46.12 sec
 */
export function parseSwimTimeToSeconds(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") return Number.isFinite(raw) && raw >= 0 ? raw : null;

  const str = String(raw).trim();
  if (!str) return null;

  // Format: MM:SS or MM:SS.CC
  if (str.includes(":")) {
    const parts = str.split(":").map((p) => p.trim());
    if (parts.length === 2) {
      const mins = Number(parts[0]);
      const secs = Number(parts[1]);
      if (Number.isFinite(mins) && Number.isFinite(secs) && mins >= 0 && secs >= 0) {
        return Math.round((mins * 60 + secs) * 100) / 100;
      }
      return null;
    }
    if (parts.length === 3) {
      const mins = Number(parts[0]);
      const secs = Number(parts[1]);
      const cs = Number(parts[2]);
      if (
        Number.isFinite(mins) &&
        Number.isFinite(secs) &&
        Number.isFinite(cs) &&
        mins >= 0 &&
        secs >= 0 &&
        cs >= 0 &&
        cs < 100
      ) {
        return Math.round((mins * 60 + secs + cs / 100) * 100) / 100;
      }
      return null;
    }
    return null;
  }

  // Format: MM.SS.CC (e.g. 00.46.12, 01.15.40, or 00.89.12)
  const dotParts = str.split(".");
  if (dotParts.length === 3) {
    const mins = Number(dotParts[0]);
    const secs = Number(dotParts[1]);
    const fracStr = dotParts[2];
    const fracVal = Number(`0.${fracStr}`);
    if (
      Number.isFinite(mins) &&
      Number.isFinite(secs) &&
      Number.isFinite(fracVal) &&
      mins >= 0 &&
      secs >= 0
    ) {
      return Math.round((mins * 60 + secs + fracVal) * 100) / 100;
    }
    return null;
  }

  // Plain seconds: "46.12" or "21.5" or "32"
  const n = Number(str);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

function interpolateBreakpoints(val, points) {
  // points sorted in ascending order of input value: [[x0, score0], [x1, score1], ...]
  if (val <= points[0][0]) return points[0][1];
  if (val >= points[points.length - 1][0]) return points[points.length - 1][1];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if (val >= x0 && val <= x1) {
      const t = (val - x0) / (x1 - x0);
      return Math.round(y0 + t * (y1 - y0));
    }
  }
  return points[0][1];
}

export function swimSpeedSecToCardScore(sec) {
  const v = toNum(sec);
  if (v === null || v <= 0) return null;
  // Lower time = higher score
  return interpolateBreakpoints(v, [
    [16, 99],
    [19, 90],
    [23, 80],
    [28, 70],
    [34, 60],
    [42, 50],
    [55, 35],
  ]);
}

export function swimStaminaMetersToCardScore(meters) {
  const v = toNum(meters);
  if (v === null || v < 0) return null;
  // Higher distance = higher score
  return interpolateBreakpoints(v, [
    [0, 30],
    [25, 40],
    [50, 50],
    [100, 60],
    [150, 70],
    [250, 80],
    [350, 90],
    [500, 99],
  ]);
}

export function swimBreathSecToCardScore(sec) {
  const v = toNum(sec);
  if (v === null || v < 0) return null;
  // Higher hold time = higher score
  return interpolateBreakpoints(v, [
    [0, 30],
    [5, 35],
    [12, 50],
    [18, 60],
    [25, 70],
    [35, 80],
    [45, 90],
    [55, 99],
  ]);
}

export function formatSwimSec(v) {
  const n = toNum(v);
  if (n === null || n < 0) return "—";
  const totalCs = Math.round(n * 100);
  const mins = Math.floor(totalCs / 6000);
  const secs = Math.floor((totalCs % 6000) / 100);
  const cs = totalCs % 100;
  return `${String(mins).padStart(2, "0")}.${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

export function formatSwimMeters(v) {
  const n = toNum(v);
  if (n === null) return "—";
  return `${Math.round(n)}m`;
}

/**
 * Computes OVR (0-99) and formatted Old Record vs New Record rows for a swimmer.
 * Accepts swimRecords:
 *   {
 *     speed: { latest: number|null, previous: number|null },
 *     stamina: { latest: number|null, previous: number|null },
 *     breath_hold: { latest: number|null, previous: number|null },
 *   }
 */
export function buildSwimmingCardSummary(swimRecords) {
  if (!swimRecords || typeof swimRecords !== "object") return null;

  const spdNew = toNum(swimRecords.speed?.latest);
  const spdOld = toNum(swimRecords.speed?.previous);
  const staNew = toNum(swimRecords.stamina?.latest);
  const staOld = toNum(swimRecords.stamina?.previous);
  const brhNew = toNum(swimRecords.breath_hold?.latest);
  const brhOld = toNum(swimRecords.breath_hold?.previous);

  const hasAny = [spdNew, spdOld, staNew, staOld, brhNew, brhOld].some((v) => v !== null);
  if (!hasAny) return null;

  const scores = [
    swimSpeedSecToCardScore(spdNew),
    swimStaminaMetersToCardScore(staNew),
    swimBreathSecToCardScore(brhNew),
  ].filter((v) => v !== null);

  const ovr =
    scores.length > 0
      ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length)
      : null;

  const spdDiff = spdNew !== null && spdOld !== null ? Math.round((spdNew - spdOld) * 10) / 10 : null;
  const staDiff = staNew !== null && staOld !== null ? Math.round(staNew - staOld) : null;
  const brhDiff = brhNew !== null && brhOld !== null ? Math.round((brhNew - brhOld) * 10) / 10 : null;

  return {
    ovr,
    scores: {
      spd: swimSpeedSecToCardScore(spdNew),
      sta: swimStaminaMetersToCardScore(staNew),
      brh: swimBreathSecToCardScore(brhNew),
    },
    rows: [
      {
        key: "speed",
        label: "Speed",
        unitLabel: "25m Time",
        oldValue: spdOld,
        newValue: spdNew,
        oldFormatted: formatSwimSec(spdOld),
        newFormatted: formatSwimSec(spdNew),
        improved: spdDiff !== null && spdDiff < 0,
        deltaLabel:
          spdDiff === null || spdDiff === 0
            ? null
            : `${spdDiff > 0 ? "+" : ""}${Number.isInteger(spdDiff) ? spdDiff : spdDiff.toFixed(1)}s`,
      },
      {
        key: "stamina",
        label: "Stamina",
        unitLabel: "Max Distance",
        oldValue: staOld,
        newValue: staNew,
        oldFormatted: formatSwimMeters(staOld),
        newFormatted: formatSwimMeters(staNew),
        improved: staDiff !== null && staDiff > 0,
        deltaLabel:
          staDiff === null || staDiff === 0
            ? null
            : `${staDiff > 0 ? "+" : ""}${staDiff}m`,
      },
      {
        key: "breath_hold",
        label: "Breath",
        unitLabel: "Breath Hold",
        oldValue: brhOld,
        newValue: brhNew,
        oldFormatted: formatSwimSec(brhOld),
        newFormatted: formatSwimSec(brhNew),
        improved: brhDiff !== null && brhDiff > 0,
        deltaLabel:
          brhDiff === null || brhDiff === 0
            ? null
            : `${brhDiff > 0 ? "+" : ""}${Number.isInteger(brhDiff) ? brhDiff : brhDiff.toFixed(1)}s`,
      },
    ],
  };
}
