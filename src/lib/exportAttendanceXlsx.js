/**
 * Builds a colour-coded attendance register (.xlsx) in the browser.
 * exceljs is imported lazily so it only loads when the user clicks Export.
 */
export async function exportAttendanceXlsx({ title, fileName, dates, students }) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Attendance", { views: [{ state: "frozen", xSplit: 2, ySplit: 3 }] });

  const fmt = (d) => {
    const dt = new Date(d + "T00:00:00");
    return dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  };
  const header = [
    "#",
    "Student Name",
    ...dates.map((c) => (c.type && c.type !== "training" ? `${fmt(c.date)} (${c.type})` : fmt(c.date))),
    "Present",
    "Absent",
    "Not Marked",
    "Attendance %",
  ];
  const lastCol = header.length;
  const border = { style: "thin", color: { argb: "FFD1D5DB" } };
  const allBorders = { top: border, bottom: border, left: border, right: border };

  ws.mergeCells(1, 1, 1, lastCol);
  const t = ws.getCell(1, 1);
  t.value = title;
  t.font = { bold: true, size: 14, color: { argb: "FFFFFFFF" } };
  t.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF065F46" } };
  t.alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(1).height = 28;

  ws.mergeCells(2, 1, 2, lastCol);
  const legend = ws.getCell(2, 1);
  legend.value = "P = Present (green)    A = Absent (red)    – = Not marked";
  legend.font = { italic: true, size: 10, color: { argb: "FF4B5563" } };
  legend.alignment = { horizontal: "center" };

  const hr = ws.getRow(3);
  hr.values = header;
  hr.height = 30;
  hr.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF10B981" } };
    c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    c.border = allBorders;
  });

  const style = {
    P: { fill: "FFD1FAE5", font: "FF047857" },
    A: { fill: "FFEF4444", font: "FFFFFFFF" },
    "-": { fill: "FFF3F4F6", font: "FF9CA3AF" },
  };

  students.forEach((s, i) => {
    const marks = dates.map((c) => s.marks[c.id] || "-");
    const row = ws.addRow([
      i + 1,
      s.name,
      ...marks.map((m) => (m === "-" ? "–" : m)),
      s.present,
      s.absent,
      s.unmarked,
      s.pct / 100,
    ]);
    row.eachCell((c, col) => {
      c.border = allBorders;
      c.alignment = { horizontal: col === 2 ? "left" : "center", vertical: "middle" };
      if (col >= 3 && col < 3 + dates.length) {
        const st = style[marks[col - 3]];
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: st.fill } };
        c.font = { bold: true, color: { argb: st.font } };
      }
    });
    const absentCell = row.getCell(3 + dates.length + 1);
    if (s.absent > 0) absentCell.font = { bold: true, color: { argb: "FFDC2626" } };
    const pc = row.getCell(lastCol);
    pc.numFmt = "0%";
    pc.font = { bold: true, color: { argb: s.pct >= 80 ? "FF047857" : s.pct >= 60 ? "FFB45309" : "FFDC2626" } };
  });

  // Daily totals row
  const totals = ws.addRow([
    "",
    "Present per day",
    ...dates.map((c) => students.filter((s) => s.marks[c.id] === "P").length),
    "",
    "",
    "",
    "",
  ]);
  totals.eachCell((c) => {
    c.font = { bold: true };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
    c.alignment = { horizontal: "center" };
    c.border = allBorders;
  });

  ws.getColumn(1).width = 5;
  ws.getColumn(2).width = 32;
  for (let c = 3; c < 3 + dates.length; c++) ws.getColumn(c).width = 9;
  [10, 10, 12, 13].forEach((w, i) => (ws.getColumn(3 + dates.length + i).width = w));
  ws.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
