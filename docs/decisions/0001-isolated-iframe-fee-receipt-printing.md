# ADR 0001: Isolated Iframe Fee Receipt Printing & Dynamic Filename

- **Status:** Approved
- **Date:** 2026-11-08
- **Context:** LIPS Athlete Fee Receipts (`ReceiptTemplate.jsx`)

## Problem
When administrators triggered "Print Receipt" from the "Payment Recorded Successfully" modal or the fee records table, standard browser `window.print()` printed the application shell, modal overlay, and dashboard buttons, or cropped the receipt layout. Furthermore, the browser's "Save as PDF" dialog defaulted to arbitrary page URLs or generic dashboard titles instead of standard student-specific receipt filenames.

## Decision
1. **Isolated Iframe Print**: Generate an invisible DOM iframe (`lips-receipt-print-iframe`) on demand, clone strictly the `.receipt-page` element into it, inject isolated A4 portrait CSS rules (`@page { size: A4 portrait; margin: 0; }`), and invoke `iframe.contentWindow.print()`.
2. **Dynamic PDF Filename**: Derive the standard receipt filename format:
   - Special Training Programme: `StudentName_Month_Year_STP_Receipt.pdf`
   - Admission-only receipt: `StudentName_Admission_STP_Receipt.pdf`
   Set this filename as the print iframe's `<title>` tag and temporarily sync the parent document title during the print invocation.

## Consequences
- **Positive:** Produces pristine single-page A4 PDF documents with zero application chrome. Browser "Save as PDF" automatically defaults to the standardized filename format with student name, billing month, and STP designation.
- **Negative:** Requires preloading images and fonts inside the iframe prior to calling print. Handled via `Promise.all(imgPromises)`.
