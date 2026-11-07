"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  CreditCard,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Receipt,
  Printer,
  ShieldCheck,
  Building2,
  Sparkles,
  Info,
  DollarSign,
  User,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PAYMENT_METHODS,
  formatCurrency,
  formatDisplayDate,
  classifyStudentFeeEligibility,
} from "@/lib/fees";

export default function RecordPaymentDialog({
  isOpen,
  onClose,
  student,
  billingMonth,
  availableStudents = [],
  onPaymentSuccess,
}) {
  const [activeStudent, setActiveStudent] = useState(student || null);

  useEffect(() => {
    if (student) {
      setActiveStudent(student);
    } else if (availableStudents.length > 0) {
      setActiveStudent(availableStudents[0]);
    }
  }, [student, availableStudents]);

  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [receiptData, setReceiptData] = useState(null);

  // Suggested charge amount
  const targetChargeAmount = useMemo(() => {
    if (!activeStudent) return 0;
    if (activeStudent.charge_amount !== undefined && activeStudent.charge_amount !== null) {
      return Number(activeStudent.charge_amount);
    }
    if (activeStudent.standard_rate !== undefined && activeStudent.standard_rate !== null) {
      return Number(activeStudent.standard_rate);
    }
    return 0;
  }, [activeStudent]);

  // Suggested amount to pay (outstanding if partial, or charge amount)
  const defaultSuggestedAmount = useMemo(() => {
    if (!activeStudent) return "";
    if (activeStudent.outstanding !== undefined && activeStudent.outstanding > 0) {
      return String(activeStudent.outstanding);
    }
    if (targetChargeAmount > 0) {
      return String(targetChargeAmount);
    }
    return "";
  }, [activeStudent, targetChargeAmount]);

  useEffect(() => {
    if (isOpen && activeStudent) {
      setAmount(defaultSuggestedAmount);
      setPaymentDate(new Date().toISOString().split("T")[0]);
      setPaymentMethod("upi");
      setReferenceNumber("");
      setNotes("");
      setErrorMessage(null);
      setReceiptData(null);
    }
  }, [isOpen, activeStudent, defaultSuggestedAmount]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const numAmount = Number(amount) || 0;
  const numCharge = targetChargeAmount;
  const resultingOutstanding = Math.max(0, numCharge - numAmount);
  const resultingExcess = Math.max(0, numAmount - numCharge);

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMessage(null);

    if (!activeStudent) {
      setErrorMessage("Please select a student athlete.");
      return;
    }

    if (numAmount <= 0) {
      setErrorMessage("Please enter an actual payment amount greater than ₹0.");
      return;
    }

    if (!paymentDate) {
      setErrorMessage("Payment date is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        school_id: activeStudent.school_id || "bf5fe0b1-4942-494c-be60-a02a44d54da0",
        player_id: activeStudent.id || activeStudent.player_id,
        charge_id: activeStudent.charge_id || null,
        billing_period: billingMonth ? `${billingMonth}-01` : undefined,
        amount: numAmount,
        payment_date: paymentDate,
        payment_method: paymentMethod,
        reference_number: referenceNumber.trim() || null,
        notes: notes.trim() || null,
      };

      const res = await fetch("/api/admin/fees/record-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to record payment.");
      }

      setReceiptData(data.receipt);
      if (onPaymentSuccess) {
        onPaymentSuccess(data);
      }
    } catch (err) {
      console.error("Payment submission error:", err);
      setErrorMessage(err.message || "Failed to record payment. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-xl max-h-[94vh] overflow-y-auto flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ========================================================================= */}
        {/* 1. SUCCESS RECEIPT VIEW                                                   */}
        {/* ========================================================================= */}
        {receiptData ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900">Payment Recorded Successfully</h2>
                  <p className="text-xs text-slate-500 font-medium">Official receipt generated</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Official Printable Receipt Card */}
            <div
              id="lips-official-receipt"
              className="p-6 rounded-2xl border-2 border-slate-200 bg-white relative overflow-hidden font-sans shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-xs tracking-wider">
                    LIPS
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">Little India Public School</h3>
                    <p className="text-[11px] text-slate-500">Athletic Academy · Official Fee Receipt</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-mono text-xs font-bold text-slate-900 block">
                    {receiptData.receipt_number}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {formatDisplayDate(receiptData.payment_date)}
                  </span>
                </div>
              </div>

              {/* Student & Payment Summary Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Student Athlete</span>
                  <p className="font-bold text-slate-900">{receiptData.student?.name}</p>
                  <p className="text-[11px] text-slate-500">{receiptData.student?.student_id} · {receiptData.student?.sport}</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Billing Period</span>
                  <p className="font-bold text-slate-900">{receiptData.billing_month}</p>
                  <p className="text-[11px] text-slate-500 uppercase">{receiptData.payment_method}</p>
                </div>
              </div>

              {/* Financial Breakdown Table */}
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Monthly Charge Amount:</span>
                  <span className="font-mono font-bold text-slate-900">₹{receiptData.charge_amount.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-bold border-t border-slate-200/60 pt-2">
                  <span>Actual Amount Received:</span>
                  <span className="font-mono text-sm text-emerald-700">₹{receiptData.amount_received.toLocaleString("en-IN")}</span>
                </div>
                {receiptData.excess > 0 && (
                  <div className="flex justify-between text-blue-700 font-medium pt-1">
                    <span>Excess Received (Preserved):</span>
                    <span className="font-mono font-bold">₹{receiptData.excess.toLocaleString("en-IN")}</span>
                  </div>
                )}
                {receiptData.outstanding > 0 && (
                  <div className="flex justify-between text-amber-700 font-medium pt-1">
                    <span>Remaining Balance Due:</span>
                    <span className="font-mono font-bold">₹{receiptData.outstanding.toLocaleString("en-IN")}</span>
                  </div>
                )}
              </div>

              {receiptData.notes && (
                <div className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <span className="font-semibold text-slate-700">Notes:</span> {receiptData.notes}
                </div>
              )}
            </div>

            {/* Receipt Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Receipt</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* ========================================================================= */
          /* 2. PAYMENT RECORDING FORM VIEW                                            */
          /* ========================================================================= */
          <div className="p-6 sm:p-7 space-y-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#1b74e4] flex items-center justify-center border border-blue-100">
                  <CreditCard className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900 tracking-tight">Record Fee Payment</h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Log money received against student monthly training fee
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span className="font-medium">{errorMessage}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Student Summary Card */}
              {activeStudent && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 font-black text-sm flex items-center justify-center">
                      {activeStudent.name?.charAt(0) || "S"}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 leading-tight">{activeStudent.name}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {activeStudent.student_id} · {activeStudent.primary_sport || activeStudent.sport_label} · Standard Batch
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Monthly Charge</span>
                    <span className="font-mono text-base font-black text-slate-900">
                      ₹{targetChargeAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              )}

              {/* Amount Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Actual Amount Received (₹) <span className="text-rose-500">*</span>
                  </label>
                  {targetChargeAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => setAmount(String(targetChargeAmount))}
                      className="text-[11px] font-semibold text-[#1b74e4] hover:underline cursor-pointer"
                    >
                      Fill Full Fee (₹{targetChargeAmount.toLocaleString("en-IN")})
                    </button>
                  )}
                </div>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm pointer-events-none">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="50"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter amount received"
                    className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-black text-lg focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4] transition-all"
                  />
                </div>

                {/* Excess Pill */}
                {resultingExcess > 0 && (
                  <p className="mt-2 text-xs text-blue-700 bg-blue-50 border border-blue-200/80 p-2.5 rounded-xl font-medium flex items-center gap-2">
                    <Info className="w-4 h-4 shrink-0 text-blue-600" />
                    <span>
                      Payment exceeds charge by <strong>₹{resultingExcess.toLocaleString("en-IN")}</strong>. The actual amount received will be recorded and preserved.
                    </span>
                  </p>
                )}

                {/* Partial Pill */}
                {numAmount > 0 && resultingOutstanding > 0 && (
                  <p className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200/80 p-2.5 rounded-xl font-medium flex items-center gap-2">
                    <Info className="w-4 h-4 shrink-0 text-amber-600" />
                    <span>
                      Partial payment. <strong>₹{resultingOutstanding.toLocaleString("en-IN")}</strong> will remain outstanding on this month&apos;s charge.
                    </span>
                  </p>
                )}
              </div>

              {/* Payment Date & Method Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                    Payment Date <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="date"
                      required
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4] transition-all cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                    Payment Method <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4] transition-all cursor-pointer"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.icon} {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Reference Number */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Reference / Transaction ID <span className="text-slate-400 font-normal lowercase">(optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. UPI Ref / Cheque No / Bank UTR"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4] transition-all"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Notes / Administrative Remarks <span className="text-slate-400 font-normal lowercase">(optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Paid in cash at academy counter"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4] transition-all"
                />
              </div>

              {/* Form Action Buttons */}
              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || numAmount <= 0}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#1b74e4] hover:bg-[#155fc0] shadow-sm shadow-[#1b74e4]/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Recording...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Record ₹{numAmount.toLocaleString("en-IN")} Payment</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
