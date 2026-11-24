"use client";

import React from "react";
import { useInstitution } from "@/context/InstitutionContext";

// Official high-resolution fallback signature (PNG data URL)
const DEFAULT_SIGNATURE_SRC =
  "data:image/png;base64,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";

const DEFAULT_LOGO_URL =
  "https://hoynvvrpvlvzuhumxbpx.supabase.co/storage/v1/object/public/institution-logos/logo-1792492487551-littleindia.jpg";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

/**
 * Sanitizes strings for safe filename usage.
 * Replaces spaces, slashes and invalid characters with underscores,
 * collapses repeated underscores, and trims leading/trailing underscores.
 */
export function sanitizeFilenamePart(val) {
  if (!val) return "";
  return String(val)
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * Resolves the billing month and year from the payment record or student data,
 * strictly prioritizing the billing period over the collection/transaction date.
 */
export function resolveBillingMonthYear({ payment, student, receiptNumber }) {
  // 1. Check explicit billing_month (e.g. "November 2026" or "November")
  const rawMonthStr =
    payment?.billing_month ||
    payment?.billingMonth ||
    student?.billing_month ||
    student?.billingMonth;

  if (typeof rawMonthStr === "string" && rawMonthStr.trim()) {
    const trimmed = rawMonthStr.trim();
    // Check if it's "Month Year" like "November 2026"
    const match = trimmed.match(/^([A-Za-z]+)\s+(\d{4})$/);
    if (match) {
      return {
        month: match[1],
        year: match[2],
        hasExplicit: true,
      };
    }

    // Check if it's an ISO string like "2026-11" or "2026-11-01"
    const isoMatch = trimmed.match(/^(\d{4})-(0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?$/);
    if (isoMatch) {
      const year = isoMatch[1];
      const monthIdx = parseInt(isoMatch[2], 10) - 1;
      return {
        month: MONTH_NAMES[monthIdx],
        year,
        hasExplicit: true,
      };
    }

    // Try Date parsing
    const d = new Date(trimmed);
    if (!Number.isNaN(d.getTime())) {
      return {
        month: d.toLocaleDateString("en-IN", { month: "long" }),
        year: String(d.getFullYear()),
        hasExplicit: true,
      };
    }
  }

  // 2. Check billing_period (e.g. "2026-11-01" or "2026-11")
  const rawPeriodStr =
    payment?.billing_period ||
    payment?.billingPeriod ||
    payment?.period ||
    student?.billing_period ||
    student?.billingPeriod;

  if (typeof rawPeriodStr === "string" && rawPeriodStr.trim()) {
    const trimmed = rawPeriodStr.trim();
    const isoMatch = trimmed.match(/^(\d{4})-(0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?$/);
    if (isoMatch) {
      const year = isoMatch[1];
      const monthIdx = parseInt(isoMatch[2], 10) - 1;
      return {
        month: MONTH_NAMES[monthIdx],
        year,
        hasExplicit: true,
      };
    }

    const d = new Date(trimmed);
    if (!Number.isNaN(d.getTime())) {
      return {
        month: d.toLocaleDateString("en-IN", { month: "long" }),
        year: String(d.getFullYear()),
        hasExplicit: true,
      };
    }
  }

  // 3. Check receipt_number (e.g. LIPS-RCP-202611-0001 or RCP-202611-01)
  if (receiptNumber) {
    const rcMatch = String(receiptNumber).match(/(?:LIPS-RCP-|RCP-)?(20\d{2})(0[1-9]|1[0-2])/);
    if (rcMatch) {
      const year = rcMatch[1];
      const monthIdx = parseInt(rcMatch[2], 10) - 1;
      return {
        month: MONTH_NAMES[monthIdx],
        year,
        hasExplicit: true,
      };
    }
  }

  // 4. Fallback to payment collection date / received_on if available
  const fallbackDateVal =
    payment?.paymentDate ||
    payment?.received_on ||
    payment?.payment_date ||
    student?.paymentDate;

  if (fallbackDateVal) {
    const d = new Date(fallbackDateVal);
    if (!Number.isNaN(d.getTime())) {
      return {
        month: d.toLocaleDateString("en-IN", { month: "long" }),
        year: String(d.getFullYear()),
        hasExplicit: false,
      };
    }
  }

  // 5. Ultimate fallback: current month and year
  const now = new Date();
  return {
    month: now.toLocaleDateString("en-IN", { month: "long" }),
    year: String(now.getFullYear()),
    hasExplicit: false,
  };
}

/**
 * Generates the official PDF receipt filename according to standard convention:
 * Standard STP format: StudentName_Month_Year_STP_Receipt.pdf
 * Admission-only format: StudentName_Admission_STP_Receipt.pdf
 */
export function generateReceiptPdfFilename({
  student = {},
  receiptNumber = "",
  admissionFee = 0,
  payment = {},
  receiptType,
}) {
  const rawName =
    student?.studentName ||
    student?.name ||
    student?.student_name ||
    payment?.studentName ||
    payment?.student?.name ||
    "Student";

  const studentName = sanitizeFilenamePart(rawName) || "Student";

  const admissionAmount = Number(payment?.admissionFee ?? admissionFee ?? 0);
  const monthlyAmount = Number(payment?.monthlyFee ?? payment?.charge_amount ?? 0);

  const billingInfo = resolveBillingMonthYear({ payment, student, receiptNumber });

  const isAdmissionOnly =
    admissionAmount > 0 &&
    monthlyAmount <= 0 &&
    !billingInfo.hasExplicit;

  if (isAdmissionOnly) {
    return `${studentName}_Admission_STP_Receipt.pdf`;
  }

  const month = sanitizeFilenamePart(billingInfo.month) || "Month";
  const year = sanitizeFilenamePart(billingInfo.year) || "Year";

  return `${studentName}_${month}_${year}_STP_Receipt.pdf`;
}

/**
 * Dedicated isolated iframe print function.
 * Ensures ONLY the clean A4 receipt is printed, completely bypassing
 * modals, headers, backdrops, and dashboard interfaces.
 * Sets the dynamic filename via the iframe document's title so browsers
 * default to it when saving as PDF.
 */
export function printReceipt(elementId = "lips-official-receipt-print", options = {}) {
  if (typeof window === "undefined") return;

  const receiptEl =
    document.getElementById(elementId) ||
    document.querySelector(".receipt-page");

  if (!receiptEl) {
    window.print();
    return;
  }

  // Resolve dynamic PDF filename / title
  const customTitle = typeof options === "string" ? options : options?.title;
  let pdfFilename =
    (typeof customTitle === "string" && customTitle.trim()) ||
    receiptEl.getAttribute("data-pdf-title") ||
    receiptEl.getAttribute("data-pdf-filename") ||
    receiptEl.getAttribute("data-filename") ||
    receiptEl.getAttribute("data-title") ||
    "Fee_Payment_Receipt.pdf";

  if (!pdfFilename.toLowerCase().endsWith(".pdf")) {
    pdfFilename = `${pdfFilename}.pdf`;
  }

  // Remove existing print frame if present
  const oldFrame = document.getElementById("lips-receipt-print-iframe");
  if (oldFrame) {
    try {
      oldFrame.remove();
    } catch {}
  }

  const iframe = document.createElement("iframe");
  iframe.id = "lips-receipt-print-iframe";
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "none";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentWindow?.document;
  if (!iframeDoc) {
    window.print();
    return;
  }

  const clone = receiptEl.cloneNode(true);
  clone.id = "print-receipt-clone";
  clone.style.margin = "0 auto";
  clone.style.boxShadow = "none";
  clone.style.border = "none";

  iframeDoc.open();
  iframeDoc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${pdfFilename}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600;700;900&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 0 !important;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      width: 210mm !important;
      height: 297mm !important;
      overflow: hidden !important;
      font-family: 'Roboto', 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .receipt-page {
      width: 210mm !important;
      height: 297mm !important;
      max-height: 297mm !important;
      margin: 0 auto !important;
      padding: 12mm 14mm 12mm !important;
      box-sizing: border-box !important;
      background: #ffffff !important;
      box-shadow: none !important;
      border: none !important;
      overflow: hidden !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: flex-start !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
      page-break-after: avoid !important;
      break-after: avoid !important;
    }
  </style>
</head>
<body>
  ${clone.outerHTML}
</body>
</html>`);
  iframeDoc.close();

  try {
    iframeDoc.title = pdfFilename;
  } catch {}

  const originalDocTitle = typeof document !== "undefined" ? document.title : "";
  if (typeof document !== "undefined" && pdfFilename) {
    try {
      document.title = pdfFilename;
    } catch {}
  }

  const imgs = Array.from(iframeDoc.getElementsByTagName("img"));
  const imgPromises = imgs.map((img) => {
    if (img.complete) return Promise.resolve();
    return new Promise((resolve) => {
      img.onload = resolve;
      img.onerror = resolve;
      setTimeout(resolve, 500);
    });
  });

  Promise.all(imgPromises).then(() => {
    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch {
        window.print();
      } finally {
        setTimeout(() => {
          if (originalDocTitle && typeof document !== "undefined") {
            try {
              document.title = originalDocTitle;
            } catch {}
          }
        }, 1200);
      }
    }, 150);
  });
}

export default function ReceiptTemplate({
  student = {},
  receiptNumber = "--",
  admissionFee = 0,
  payment,
  receiptType,
  logoUrl,
  signatureUrl,
}) {
  const { institution } = useInstitution();
  const activeInstitutionName = institution?.name || "Institution Sports Academy";
  const activeInstitutionCode = institution?.institution_code || "";
  /* -------------------------------------------------
     DATA RESOLUTION
  ------------------------------------------------- */

  const activeReceiptType =
    receiptType ||
    payment?.receiptType ||
    (payment?.programme?.toLowerCase().includes("scholarship") ||
    student?.programme?.toLowerCase().includes("scholarship") ||
    student?.program?.toLowerCase().includes("scholarship")
      ? "Scholarship"
      : "Standard Training Program");

  const statusRaw = (
    payment?.paymentStatus ||
    payment?.resulting_status ||
    payment?.status ||
    "Paid"
  ).toLowerCase();

  const isPaid = statusRaw === "paid";
  const isPartial = statusRaw === "partial" || statusRaw === "partially_paid";

  const studentName =
    student?.studentName?.trim() || student?.name?.trim() || "--";

  const className =
    payment?.studentClass?.trim() ||
    student?.className?.trim() ||
    student?.grade_class?.trim() ||
    student?.class?.trim() ||
    "--";

  const division =
    payment?.division?.trim() ||
    student?.division?.trim() ||
    "";

  const classDivision = division
    ? `${className}${className.includes("-") ? "" : "-"}${division.toUpperCase()}`
    : className;

  const programme =
    payment?.programme?.trim() ||
    student?.programme?.trim() ||
    student?.program?.trim() ||
    "--";

  const sport =
    payment?.sport?.trim() ||
    student?.sport?.trim() ||
    student?.primary_sport?.trim() ||
    student?.sport_label?.trim() ||
    "--";

  /* -------------------------------------------------
     DATE FORMATTER
  ------------------------------------------------- */

  const formatDate = (value) => {
    if (!value) return "--";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const paymentDate = formatDate(
    payment?.paymentDate ||
      payment?.received_on ||
      payment?.payment_date ||
      student?.paymentDate ||
      new Date()
  );

  /* -------------------------------------------------
     CURRENCY FORMATTER
  ------------------------------------------------- */

  const formatCurrency = (value) => {
    const amount = Number(value ?? 0);

    if (Number.isNaN(amount)) {
      return "0.00";
    }

    return amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  /* -------------------------------------------------
     PAYMENT VALUES
  ------------------------------------------------- */

  const admissionAmount = Number(
    payment?.admissionFee ?? admissionFee ?? 0
  );

  const monthlyAmount = Number(
    payment?.monthlyFee ?? payment?.charge_amount ?? 0
  );

  const amountPaid = Number(
    payment?.amountPaid ??
      payment?.amount_received ??
      payment?.amount ??
      (admissionAmount + monthlyAmount)
  );

  const balanceDue = Number(
    payment?.balanceDue ?? payment?.outstanding ?? 0
  );

  /* -------------------------------------------------
     BILLING MONTH & DYNAMIC FILENAME RESOLUTION
  ------------------------------------------------- */

  const billingInfo = resolveBillingMonthYear({
    payment,
    student,
    receiptNumber,
  });

  const getMonthName = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleDateString("en-IN", {
      month: "long",
    });
  };

  const paymentMonth =
    billingInfo.month ||
    getMonthName(
      payment?.billing_period ||
        payment?.paymentDate ||
        payment?.received_on ||
        payment?.payment_date ||
        student?.paymentDate
    );

  const pdfFilename = generateReceiptPdfFilename({
    student,
    receiptNumber,
    admissionFee,
    payment,
    receiptType: activeReceiptType,
  });

  /* -------------------------------------------------
     DESCRIPTION
  ------------------------------------------------- */

  const admissionDescription =
    activeReceiptType === "Scholarship"
      ? "Admission Fee – Scholarship Programme"
      : "Admission Fee – Special Training Programme";

  /* -------------------------------------------------
     PALETTE
  ------------------------------------------------- */

  const colors = {
    darkGreen: "#176B4D",
    green: "#198754",
    lightGreen: "#EEF8F2",
    borderGreen: "#D5E7DC",
    navy: "#193653",
    text: "#222222",
    muted: "#555555",
  };

  const fontStack =
    "'Roboto', 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

  // Safe logo and signature sources
  const resolvedLogoUrl = logoUrl || institution?.logo_url || null;
  const resolvedSignatureUrl = signatureUrl || "/signature.png";

  return (
    <div
      id="lips-official-receipt-print"
      className="receipt-page"
      data-pdf-title={pdfFilename}
      data-pdf-filename={pdfFilename}
      data-filename={pdfFilename}
      style={{
        width: "210mm",
        height: "297mm",
        maxHeight: "297mm",
        background: "#ffffff",
        color: colors.text,
        fontFamily: fontStack,
        boxSizing: "border-box",
        padding: "12mm 14mm 12mm",
        margin: "0 auto",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-start",
        overflow: "hidden",
      }}
    >
      {/* =================================================
          1. HEADER: LOGO + INSTITUTION TITLE
      ================================================= */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingBottom: "5.5mm",
          borderBottom: `1px solid ${colors.borderGreen}`,
          marginBottom: "6.5mm",
        }}
      >
        {/* LOGO OR INSTITUTION NAME BADGE */}
        <div
          style={{
            width: "36%",
            display: "flex",
            alignItems: "center",
          }}
        >
          {resolvedLogoUrl ? (
            <img
              src={resolvedLogoUrl}
              alt={activeInstitutionName}
              style={{
                width: "65mm",
                maxHeight: "25mm",
                objectFit: "contain",
                display: "block",
              }}
            />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
              <div
                style={{
                  color: colors.navy,
                  fontSize: "15px",
                  fontWeight: 800,
                  lineHeight: 1.25,
                }}
              >
                {activeInstitutionName}
              </div>
              {activeInstitutionCode ? (
                <div
                  style={{
                    color: colors.darkGreen,
                    fontSize: "10px",
                    fontWeight: 700,
                    letterSpacing: "1px",
                  }}
                >
                  CODE: {activeInstitutionCode}
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* TITLE & MOTTO */}
        <div
          style={{
            width: "60%",
            textAlign: "center",
          }}
        >
          <div
            style={{
              color: colors.darkGreen,
              fontSize: "21px",
              fontWeight: 800,
              lineHeight: 1.2,
              letterSpacing: "0.4px",
            }}
          >
            SPECIAL TRAINING
            <br />
            PROGRAMME
          </div>

          <div
            style={{
              marginTop: "5px",
              color: colors.navy,
              fontSize: "10px",
              fontWeight: 700,
              letterSpacing: "1.4px",
            }}
          >
            SPORTS • DISCIPLINE • EXCELLENCE
          </div>
        </div>
      </div>

      {/* =================================================
          2. TITLE BAND
      ================================================= */}
      <div
        style={{
          background: colors.lightGreen,
          borderRadius: "4px",
          padding: "5mm 6.5mm",
          textAlign: "center",
          marginBottom: "6.5mm",
          border: `1px solid ${colors.borderGreen}`,
        }}
      >
        <div
          style={{
            color: colors.navy,
            fontSize: "18px",
            fontWeight: 800,
            marginBottom: "2mm",
            letterSpacing: "0.5px",
          }}
        >
          FEE PAYMENT RECEIPT
        </div>

        <div
          style={{
            fontSize: "11px",
            lineHeight: 1.45,
            color: "#444444",
          }}
        >
          This is to acknowledge the receipt of fee payment for the{" "}
          {activeInstitutionName} Special Training Programme.
        </div>
      </div>

      {/* =================================================
          3. STUDENT DETAILS + PAYMENT STATUS
      ================================================= */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.18fr 0.82fr",
          gap: "9mm",
          marginBottom: "6.5mm",
          alignItems: "stretch",
        }}
      >
        {/* LEFT DETAILS */}
        <div style={{ paddingTop: "1mm" }}>
          <ReceiptDetail label="Receipt No:" value={receiptNumber} />

          <ReceiptDetail label="Payment Date:" value={paymentDate} />

          <ReceiptDetail label="Student Name:" value={studentName} />

          <ReceiptDetail label="Class / Division:" value={classDivision} />

          <ReceiptDetail
            label="Programme Type:"
            value={
              programme !== "--"
                ? programme
                : activeReceiptType === "Scholarship"
                ? "Scholarship Programme"
                : "Special Training Programme"
            }
          />

          <ReceiptDetail label="Sport:" value={sport} />
        </div>

        {/* PAID STATUS BOX */}
        <div
          style={{
            background: colors.lightGreen,
            borderRadius: "6px",
            border: `1px solid ${colors.borderGreen}`,
            minHeight: "40mm",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            padding: "5mm 5mm",
          }}
        >
          <div
            style={{
              color: isPartial ? "#B7791F" : colors.green,
              fontSize: "28px",
              lineHeight: 1,
              fontWeight: 800,
              marginBottom: "2mm",
            }}
          >
            {isPartial ? "!" : "✓"}
          </div>

          <div
            style={{
              color: isPartial ? "#9A6700" : colors.darkGreen,
              fontSize: "22px",
              fontWeight: 800,
              letterSpacing: "1px",
              marginBottom: "2mm",
            }}
          >
            {isPartial ? "PARTIAL" : isPaid ? "PAID" : "UNPAID"}
          </div>

          <div
            style={{
              color: "#555555",
              fontSize: "11px",
              lineHeight: 1.4,
              fontWeight: 500,
            }}
          >
            {isPartial ? (
              <>Partial payment received.</>
            ) : isPaid ? (
              <>Fees received and confirmed.</>
            ) : (
              <>Payment pending.</>
            )}
          </div>
        </div>
      </div>

      {/* =================================================
          4. FEE TABLE
      ================================================= */}
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: "12px",
          lineHeight: 1.4,
        }}
      >
        <thead>
          <tr>
            <th
              style={{
                background: colors.green,
                color: "#ffffff",
                border: `1px solid ${colors.borderGreen}`,
                padding: "3.8mm 3.5mm",
                textAlign: "left",
                fontWeight: 700,
                fontSize: "12px",
              }}
            >
              Description
            </th>

            <th
              style={{
                background: colors.green,
                color: "#ffffff",
                border: `1px solid ${colors.borderGreen}`,
                padding: "3.8mm 3.5mm",
                textAlign: "right",
                fontWeight: 700,
                fontSize: "12px",
                width: "32%",
              }}
            >
              Amount (₹)
            </th>
          </tr>
        </thead>

        <tbody>
          {/* ADMISSION FEE ROW */}
          {admissionAmount > 0 && (
            <tr>
              <td
                style={{
                  border: "1px solid #DCE4E8",
                  padding: "3.6mm 3.5mm",
                  color: "#222222",
                  fontSize: "12px",
                }}
              >
                {admissionDescription}
              </td>

              <td
                style={{
                  border: "1px solid #DCE4E8",
                  padding: "3.6mm 3.5mm",
                  textAlign: "right",
                  fontWeight: 600,
                  fontSize: "12px",
                }}
              >
                {formatCurrency(admissionAmount)}
              </td>
            </tr>
          )}

          {/* MONTHLY FEE ROW */}
          {monthlyAmount > 0 && (
            <tr>
              <td
                style={{
                  border: "1px solid #DCE4E8",
                  padding: "3.6mm 3.5mm",
                  color: "#222222",
                  fontSize: "12px",
                }}
              >
                Monthly Training Fees
                {paymentMonth ? ` – ${paymentMonth}` : ""}
              </td>

              <td
                style={{
                  border: "1px solid #DCE4E8",
                  padding: "3.6mm 3.5mm",
                  textAlign: "right",
                  fontWeight: 600,
                  fontSize: "12px",
                }}
              >
                {formatCurrency(monthlyAmount)}
              </td>
            </tr>
          )}

          {/* FALLBACK ROW */}
          {admissionAmount <= 0 && monthlyAmount <= 0 && (
            <tr>
              <td
                style={{
                  border: "1px solid #DCE4E8",
                  padding: "3.6mm 3.5mm",
                  color: "#222222",
                  fontSize: "12px",
                }}
              >
                Training Fees Received
              </td>

              <td
                style={{
                  border: "1px solid #DCE4E8",
                  padding: "3.6mm 3.5mm",
                  textAlign: "right",
                  fontWeight: 600,
                  fontSize: "12px",
                }}
              >
                {formatCurrency(amountPaid)}
              </td>
            </tr>
          )}

          {/* TOTAL ROW */}
          <tr>
            <td
              style={{
                background: colors.lightGreen,
                border: `1px solid ${colors.borderGreen}`,
                padding: "4.2mm 3.5mm",
                fontWeight: 800,
                color: "#111111",
                fontSize: "12.5px",
              }}
            >
              TOTAL AMOUNT PAID
            </td>

            <td
              style={{
                background: colors.lightGreen,
                border: `1px solid ${colors.borderGreen}`,
                padding: "4.2mm 3.5mm",
                textAlign: "right",
                fontWeight: 800,
                color: "#111111",
                fontSize: "13px",
              }}
            >
              ₹ {formatCurrency(amountPaid)}/-
            </td>
          </tr>
        </tbody>
      </table>

      {/* =================================================
          PARTIAL BALANCE DUE BANNER
      ================================================= */}
      {isPartial && balanceDue > 0 && (
        <div
          style={{
            marginTop: "3.5mm",
            padding: "3mm 4mm",
            background: "#FFF8E7",
            border: "1px solid #E8D59A",
            borderRadius: "4px",
            fontSize: "11.5px",
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <strong style={{ color: "#9A6700" }}>Remaining Balance Due</strong>

          <strong style={{ color: "#9A6700" }}>
            ₹ {formatCurrency(balanceDue)}/-
          </strong>
        </div>
      )}

      {/* =================================================
          5. BOTTOM FOOTER (Kept relatively close to fee table)
      ================================================= */}
      <div
        style={{
          marginTop: "11mm",
          paddingTop: "2mm",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "14mm",
            fontSize: "11.5px",
            alignItems: "end",
          }}
        >
          {/* LEFT: PRINCIPAL SIGNATURE */}
          <div>
            {(signatureUrl || activeInstitutionCode === "LIPS-37") && (
              <div style={{ marginBottom: "2.5mm", minHeight: "15mm" }}>
                <img
                  src={resolvedSignatureUrl}
                  alt="Principal Signature"
                  onError={(e) => {
                    if (e.currentTarget.src !== DEFAULT_SIGNATURE_SRC) {
                      e.currentTarget.src = DEFAULT_SIGNATURE_SRC;
                    }
                  }}
                  style={{
                    height: "15mm",
                    maxWidth: "48mm",
                    objectFit: "contain",
                    display: "block",
                  }}
                />
              </div>
            )}

            <div
              style={{
                width: "50mm",
                borderTop: "1.2px solid #222222",
                marginBottom: "2.5mm",
              }}
            />

            <div
              style={{
                fontWeight: 700,
                color: "#111111",
                marginBottom: "1.5mm",
                fontSize: "11.5px",
              }}
            >
              Authorised Signatory
            </div>

            <div
              style={{
                color: "#444444",
                fontSize: "11px",
              }}
            >
              Principal ({activeInstitutionName})
            </div>
          </div>

          {/* RIGHT: DATE & ADDRESS */}
          <div
            style={{
              textAlign: "right",
            }}
          >
            <div
              style={{
                borderTop: "1.2px solid #222222",
                width: "55mm",
                marginLeft: "auto",
                marginBottom: "2.5mm",
              }}
            />

            <div
              style={{
                fontWeight: 700,
                color: "#111111",
                marginBottom: "1.5mm",
                fontSize: "11.5px",
              }}
            >
              Issued: {paymentDate}
            </div>

            <div
              style={{
                color: "#444444",
                fontSize: "11px",
                lineHeight: 1.45,
              }}
            >
              {[institution?.address_line, institution?.city, institution?.district, institution?.state]
                .filter(Boolean)
                .join(", ") || "Official Campus"}
            </div>
          </div>
        </div>

        {/* SUB-FOOTER LINE */}
        <div
          style={{
            marginTop: "6mm",
            paddingTop: "2.5mm",
            borderTop: "1px dashed #CBD5E1",
            display: "flex",
            justifyContent: "space-between",
            fontSize: "9.5px",
            color: "#777777",
          }}
        >
          <span>
            {activeInstitutionName} · Official Computer Generated Fee Receipt
          </span>
          <span>Page 1 of 1</span>
        </div>
      </div>

      {/* =================================================
          PRINT MEDIA CSS
      ================================================= */}
      <style jsx global>{`
        @page {
          size: A4 portrait;
          margin: 0mm !important;
        }

        @media print {
          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            width: 210mm !important;
            height: 297mm !important;
            max-height: 297mm !important;
            overflow: hidden !important;
            font-family: 'Roboto', 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* Hide all application chrome, dashboard layout, and modal chrome */
          aside,
          header,
          nav,
          main,
          button,
          .no-print {
            display: none !important;
          }

          body * {
            visibility: hidden;
          }

          /* Show strictly .receipt-page and its descendants */
          .receipt-page,
          .receipt-page * {
            visibility: visible !important;
          }

          .receipt-page {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 210mm !important;
            height: 297mm !important;
            max-height: 297mm !important;
            margin: 0 !important;
            padding: 12mm 14mm 12mm !important;
            box-sizing: border-box !important;
            background: #ffffff !important;
            box-shadow: none !important;
            border: none !important;
            overflow: hidden !important;
            z-index: 99999999 !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      `}</style>
    </div>
  );
}

/* =====================================================
   DETAIL ROW SUBGRID COMPONENT
===================================================== */

function ReceiptDetail({ label, value }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "35mm 1fr",
        alignItems: "baseline",
        gap: "2mm",
        marginBottom: "3.2mm",
        fontSize: "12px",
        lineHeight: 1.4,
      }}
    >
      <span
        style={{
          color: "#555555",
          fontSize: "11.5px",
          whiteSpace: "nowrap",
          fontWeight: 400,
        }}
      >
        {label}
      </span>

      <strong
        style={{
          color: "#193653",
          fontWeight: 700,
          fontSize: "12px",
          wordBreak: "break-word",
          overflowWrap: "break-word",
        }}
      >
        {value}
      </strong>
    </div>
  );
}
