"use client";

import {
  generateReceiptPdfFilename,
  resolveBillingMonthYear,
} from "@/components/admin/fees/ReceiptTemplate";

const DEFAULT_SCHOOL_NAME = "Little India Public School";
const DEFAULT_ACADEMY_SUB = "LIPS SPORTS ACADEMY · MALAPPURAM, KERALA";
const DEFAULT_ADDRESS =
  "Arimbra – Mongam Road, Thadaparamba, Mongam, Malappuram, Kerala – 673642";
const DEFAULT_HELPLINE = "Sports Desk: +91 7994 921 304  |  Office: 092077 73835";

function formatINRText(amount) {
  const n = Number(amount || 0);
  return `Rs. ${n.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateNice(raw) {
  if (!raw) {
    return new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatSportNice(raw) {
  const s = String(raw || "Football").trim();
  const lower = s.toLowerCase().replace(/[\s-]/g, "");
  if (lower === "khokho") return "Kho Kho";
  if (lower === "swimming") return "Swimming";
  if (lower === "badminton") return "Badminton";
  if (lower === "football" || lower === "soccer") return "Football";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function numberToIndianWords(num) {
  const n = Math.round(Number(num || 0));
  if (!Number.isFinite(n) || n <= 0) return "Zero Rupees Only";
  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const twoDigit = (v) =>
    v < 20 ? ones[v] : `${tens[Math.floor(v / 10)]}${v % 10 ? " " + ones[v % 10] : ""}`;
  const threeDigit = (v) =>
    v >= 100
      ? `${ones[Math.floor(v / 100)]} Hundred${v % 100 ? " " + twoDigit(v % 100) : ""}`
      : twoDigit(v);

  const parts = [];
  const crores = Math.floor(n / 10000000);
  const lakhs = Math.floor((n % 10000000) / 100000);
  const thousands = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;

  if (crores) parts.push(`${twoDigit(crores)} Crore`);
  if (lakhs) parts.push(`${twoDigit(lakhs)} Lakh`);
  if (thousands) parts.push(`${twoDigit(thousands)} Thousand`);
  if (rest) parts.push(threeDigit(rest));
  return `${parts.join(" ")} Rupees Only`;
}

async function loadImageAsDataUrl(src) {
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function normalizeWaDigits(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  if (digits.length > 10 && digits.startsWith("0")) return `91${digits.slice(-10)}`;
  return digits.length >= 10 ? digits : null;
}

/**
 * Generates a crisp, lightweight A4 vector PDF fee receipt using jsPDF (lazy-loaded).
 * Zero DOM screenshot / Tailwind oklch issues; works identically on iOS, Android, and Desktop.
 */
export async function generateReceiptPdfFile({
  student = {},
  payment = {},
  receiptNumber = "RCP-ON-FILE",
  institution = {},
}) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const pageW = doc.internal.pageSize.getWidth(); // 210mm
  const margin = 15;
  const contentW = pageW - margin * 2; // 180mm

  const schoolName = institution?.name || DEFAULT_SCHOOL_NAME;
  const studentName = student?.studentName || student?.name || "Student";
  const gradeClass = student?.className || student?.grade_class || "—";
  const sportLabel = formatSportNice(student?.sport || payment?.sport || student?.primary_sport);
  const programmeLabel =
    student?.programme || payment?.programme || "Special Training Programme";

  const { month, year } = resolveBillingMonthYear({ payment, student, receiptNumber });
  const billingLabel = month && year ? `${month} ${year}` : "Monthly Fee";

  const amountPaid = Number(payment?.amountPaid ?? payment?.amount ?? 0);
  const monthlyFee = Number(payment?.monthlyFee ?? payment?.charge_amount ?? amountPaid);
  const balanceDue = Math.max(0, Number(payment?.balanceDue ?? Math.max(0, monthlyFee - amountPaid)));
  const statusText =
    payment?.paymentStatus ||
    (balanceDue > 0 && amountPaid > 0 ? "PARTIAL" : "PAID");
  const isPaidFull = String(statusText).toLowerCase() === "paid";
  const payDate = formatDateNice(payment?.paymentDate || payment?.received_on);
  const payMethod = String(payment?.paymentMethod || payment?.payment_method || "Cash / UPI")
    .replace(/_/g, " ")
    .toUpperCase();

  // 1. Top Navy Institutional Banner
  doc.setFillColor(6, 21, 35); // #061523
  doc.rect(0, 0, pageW, 44, "F");

  // Emerald accent strip below header
  doc.setFillColor(5, 178, 146); // #05b292
  doc.rect(0, 44, pageW, 2.5, "F");

  // Logo (white rounded container)
  const logoDataUrl = await loadImageAsDataUrl("/lips-logo.png");
  if (logoDataUrl) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, 8, 24, 24, 3, 3, "F");
    try {
      doc.addImage(logoDataUrl, "PNG", margin + 1.5, 9.5, 21, 21);
    } catch {
      // ignore image decode error
    }
  }

  const textStartX = logoDataUrl ? margin + 30 : margin;
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text(schoolName.toUpperCase(), textStartX, 17);

  doc.setTextColor(110, 231, 183); // emerald-300
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(DEFAULT_ACADEMY_SUB, textStartX, 23);

  doc.setTextColor(203, 213, 225); // slate-300
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(DEFAULT_ADDRESS, textStartX, 29.5);
  doc.text(DEFAULT_HELPLINE, textStartX, 34.5);

  // 2. Title & Status Pill Row
  let y = 58;
  doc.setTextColor(6, 21, 35);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("OFFICIAL FEE RECEIPT", margin, y);

  // Status badge on right
  const badgeText = isPaidFull ? "PAID IN FULL" : "PARTIAL PAYMENT";
  const badgeW = isPaidFull ? 34 : 42;
  doc.setFillColor(isPaidFull ? 209 : 254, isPaidFull ? 250 : 243, isPaidFull ? 229 : 199);
  doc.roundedRect(pageW - margin - badgeW, y - 6.5, badgeW, 8.5, 2, 2, "F");
  doc.setTextColor(isPaidFull ? 4 : 180, isPaidFull ? 120 : 83, isPaidFull ? 87 : 9);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(badgeText, pageW - margin - badgeW / 2, y - 1, { align: "center" });

  // 3. Two-Column Details Boxes (Receipt Info + Student Details)
  y += 8;
  const colGap = 6;
  const colW = (contentW - colGap) / 2;
  const boxH = 38;

  // Left box: Student Information
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, colW, boxH, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("STUDENT DETAILS", margin + 4, y + 6.5);

  const drawKV = (x, rowY, label, value) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(label, x, rowY);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(String(value || "—"), x + 26, rowY, { maxWidth: colW - 32 });
  };

  drawKV(margin + 4, y + 14, "Name:", studentName);
  drawKV(margin + 4, y + 21, "Class / Grade:", gradeClass);
  drawKV(margin + 4, y + 28, "Sport:", sportLabel);
  drawKV(margin + 4, y + 34.5, "Programme:", programmeLabel);

  // Right box: Receipt Metadata
  const rightX = margin + colW + colGap;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(rightX, y, colW, boxH, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("RECEIPT DETAILS", rightX + 4, y + 6.5);

  drawKV(rightX + 4, y + 14, "Receipt No.:", receiptNumber);
  drawKV(rightX + 4, y + 21, "Billing Period:", billingLabel);
  drawKV(rightX + 4, y + 28, "Payment Date:", payDate);
  drawKV(rightX + 4, y + 34.5, "Payment Mode:", payMethod);

  // 4. Fee Breakdown Table
  y += boxH + 10;
  doc.setFillColor(6, 21, 35);
  doc.roundedRect(margin, y, contentW, 10, 2, 2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Particulars", margin + 5, y + 6.5);
  doc.text("Fee Amount", margin + contentW - 42, y + 6.5, { align: "right" });
  doc.text("Amount Paid", margin + contentW - 5, y + 6.5, { align: "right" });

  // Line Item Row
  y += 10;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.rect(margin, y, contentW, 14, "FD");
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(`${sportLabel} Academy Training Fee — ${billingLabel}`, margin + 5, y + 6.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(programmeLabel, margin + 5, y + 11.2);

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(formatINRText(monthlyFee), margin + contentW - 42, y + 8.5, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.text(formatINRText(amountPaid), margin + contentW - 5, y + 8.5, { align: "right" });

  // Summary Totals Box (Right aligned)
  y += 20;
  const sumW = 86;
  const sumX = margin + contentW - sumW;

  doc.setFillColor(240, 253, 244); // emerald-50
  doc.setDrawColor(167, 243, 208); // emerald-200
  doc.roundedRect(sumX, y, sumW, balanceDue > 0 ? 25 : 17, 2.5, 2.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(6, 78, 59);
  doc.text("Total Received:", sumX + 4, y + 7.5);
  doc.setFontSize(12);
  doc.text(formatINRText(amountPaid), sumX + sumW - 4, y + 7.5, { align: "right" });

  if (balanceDue > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(180, 83, 9);
    doc.text("Balance Remaining:", sumX + 4, y + 18);
    doc.text(formatINRText(balanceDue), sumX + sumW - 4, y + 18, { align: "right" });
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(5, 150, 105);
    doc.text("No balance due for this billing period.", sumX + 4, y + 13.5);
  }

  // Amount in Words (Left side beside totals)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("AMOUNT IN WORDS", margin, y + 5);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(numberToIndianWords(amountPaid), margin, y + 11, { maxWidth: contentW - sumW - 8 });

  // 5. Signature & Verification Footer
  const sigY = 235;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, sigY - 8, pageW - margin, sigY - 8);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text("Thank you for being part of LIPS Sports Academy.", margin, sigY);
  doc.text("This is an official computer-generated receipt.", margin, sigY + 5);

  // Right-side Authorized Signatory
  doc.setDrawColor(148, 163, 184);
  doc.line(pageW - margin - 52, sigY + 4, pageW - margin, sigY + 4);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text("Authorized Signatory", pageW - margin - 26, sigY + 9.5, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text("LIPS Sports Academy", pageW - margin - 26, sigY + 13.5, { align: "center" });

  // Bottom bar
  doc.setFillColor(6, 21, 35);
  doc.rect(0, 286, pageW, 11, "F");
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(7.5);
  doc.text(
    "Little India Public School — LIPS Sports Academy  |  https://lipssportsacademy.in",
    pageW / 2,
    292.5,
    { align: "center" }
  );

  const baseName = generateReceiptPdfFilename({ student, payment, receiptNumber });
  const filename = baseName.endsWith(".pdf") ? baseName : `${baseName}.pdf`;
  const blob = doc.output("blob");
  const file = new File([blob], filename, { type: "application/pdf" });

  return { file, blob, filename, billingLabel, amountPaid, studentName, sportLabel };
}

/**
 * Generates and downloads the vector PDF fee receipt directly.
 */
export async function downloadReceiptPdf(params) {
  const { blob, filename } = await generateReceiptPdfFile(params);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { filename };
}

/**
 * 1-Tap Mobile WhatsApp Sharing:
 *  - On Android Chrome / iPhone Safari: uses Web Share API Level 2 with the actual PDF attached.
 *  - On Desktop browsers (no file share support): downloads the PDF + opens parent's WhatsApp chat.
 */
export async function shareReceiptToWhatsApp(params, parentPhone = "") {
  const { file, blob, filename, billingLabel, amountPaid, studentName, sportLabel } =
    await generateReceiptPdfFile(params);

  const caption = [
    `Dear Parent,`,
    `Please find attached the official fee receipt for *${studentName}* (${sportLabel} — ${billingLabel}).`,
    `Amount Received: *₹${Math.round(amountPaid).toLocaleString("en-IN")}*`,
    `Receipt No: *${params.receiptNumber || "RCP-ON-FILE"}*`,
    `— LIPS Sports Academy, Little India Public School`,
  ].join("\n");

  // 1. Mobile Native Share Sheet (attaches actual PDF directly to WhatsApp!)
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title: `Fee Receipt — ${studentName}`,
        text: caption,
      });
      return { mode: "native_share", filename };
    } catch (err) {
      if (err?.name === "AbortError") {
        return { mode: "cancelled", filename };
      }
      // Fall through to download + wa.me if native share fails
    }
  }

  // 2. Desktop / Fallback: Download PDF + Open WhatsApp chat with pre-filled receipt message
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);

  const waDigits = normalizeWaDigits(parentPhone);
  const waUrl = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(caption)}`
    : `https://wa.me/?text=${encodeURIComponent(caption)}`;
  window.open(waUrl, "_blank", "noopener,noreferrer");

  return { mode: "download_and_whatsapp", filename };
}
