"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Calendar,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Loader2,
  IndianRupee,
  Hash,
  Clock,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash", icon: "💵" },
  { value: "upi", label: "UPI (GPay / PhonePe / Paytm)", icon: "📱" },
  { value: "bank_transfer", label: "Bank Transfer (NEFT/IMPS)", icon: "🏦" },
  { value: "card", label: "Card", icon: "💳" },
  { value: "cheque", label: "Cheque / DD", icon: "📝" },
  { value: "other", label: "Other", icon: "⚡" },
];

export default function SimplePaymentModal({
  isOpen,
  onClose,
  student,
  initialBillingMonth,
  initialAmount,
  onPaymentSuccess,
}) {
  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [billingMonth, setBillingMonth] = useState(
    initialBillingMonth || new Date().toISOString().slice(0, 7)
  );
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [duplicateWarning, setDuplicateWarning] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setAmount(initialAmount ? String(initialAmount) : "");
      setPaymentDate(new Date().toISOString().split("T")[0]);
      setBillingMonth(
        initialBillingMonth
          ? initialBillingMonth.slice(0, 7)
          : new Date().toISOString().slice(0, 7)
      );
      setPaymentMethod("cash");
      setReferenceNumber("");
      setNotes("");
      setErrorMessage("");
      setDuplicateWarning(null);
    }
  }, [isOpen, student, initialBillingMonth, initialAmount]);

  if (!isOpen || !student) return null;

  const currentTotal = Number(student.total_paid || 0);
  const enteredAmount = Number(amount) || 0;
  const projectedTotal = currentTotal + enteredAmount;

  const handleSubmit = async (e, forceDuplicate = false) => {
    if (e && e.preventDefault) e.preventDefault();
    setErrorMessage("");
    if (!forceDuplicate) setDuplicateWarning(null);

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setErrorMessage("Please enter a valid amount greater than ₹0.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/players/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          player_id: student.id,
          school_id: student.school_id,
          amount: numAmount,
          received_on: paymentDate,
          billing_period: billingMonth ? `${billingMonth}-01` : undefined,
          payment_method: paymentMethod,
          reference_number: referenceNumber,
          notes: notes,
          allow_duplicate: forceDuplicate,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409 && data.is_duplicate) {
          setDuplicateWarning({
            message: data.error,
            existingPayment: data.existing_payment,
          });
          setIsSubmitting(false);
          return;
        }
        throw new Error(data.error || "Failed to record payment.");
      }

      if (onPaymentSuccess) {
        onPaymentSuccess({
          payment: data.payment,
          newTotalPaid: data.total_paid,
          studentId: student.id,
        });
      }
      onClose();
    } catch (err) {
      setErrorMessage(err.message || "An error occurred while saving payment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center border border-emerald-500/20">
              <IndianRupee className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                Record Payment
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Log a fee receipt for this student athlete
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

        {/* Student Highlight Banner */}
        <div className="px-6 py-3.5 bg-gradient-to-r from-emerald-50/60 via-teal-50/40 to-slate-50/60 border-b border-slate-100 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white border border-emerald-200 text-emerald-700 flex items-center justify-center font-bold text-xs uppercase shadow-2xs">
              {student.name ? student.name.slice(0, 2) : "ST"}
            </div>
            <div>
              <div className="font-bold text-slate-900">{student.name}</div>
              <div className="text-[11px] text-slate-500">
                {student.grade_class ? `Class ${student.grade_class}` : "No Class"} •{" "}
                <span className="capitalize">{student.primary_sport || "Athlete"}</span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Total Paid So Far
            </div>
            <div className="font-mono font-bold text-sm text-emerald-700">
              ₹{currentTotal.toLocaleString("en-IN")}
            </div>
          </div>
        </div>

        {/* Error Notification */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span className="font-medium">{errorMessage}</span>
          </div>
        )}

        {/* Duplicate Warning Confirmation Dialog */}
        {duplicateWarning && (
          <div className="mx-6 mt-4 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-3 animate-in fade-in duration-150">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <div className="font-bold text-amber-900">
                  Duplicate Payment Warning
                </div>
                <div className="text-amber-800 mt-1 leading-relaxed">
                  {duplicateWarning.message}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1 border-t border-amber-200/60">
              <button
                type="button"
                onClick={() => setDuplicateWarning(null)}
                className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSubmit(null, true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold transition-all shadow-xs cursor-pointer"
              >
                {isSubmitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>Record Additional Payment Anyway</span>
              </button>
            </div>
          </div>
        )}

        {/* Payment Form */}
        <form onSubmit={(e) => handleSubmit(e, false)} className="p-6 space-y-4">
          {/* Billing Month & Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                For Billing Month <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="month"
                  required
                  value={billingMonth}
                  onChange={(e) => {
                    setBillingMonth(e.target.value);
                    setDuplicateWarning(null);
                  }}
                  className="w-full pl-10 pr-3 py-2 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Amount Received (₹) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                  ₹
                </span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  required
                  autoFocus
                  placeholder="e.g. 2500"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setDuplicateWarning(null);
                  }}
                  className="w-full pl-8 pr-4 py-2 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-900 font-bold text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all font-mono"
                />
              </div>
            </div>
          </div>

          {enteredAmount > 0 && (
            <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 inline" />
              New total paid will be:{" "}
              <span className="font-bold font-mono">
                ₹{projectedTotal.toLocaleString("en-IN")}
              </span>
            </p>
          )}

          {/* Date and Payment Method */}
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
                  className="w-full pl-10 pr-3 py-2 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.value} value={method.value}>
                    {method.icon} {method.label}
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
            <div className="relative">
              <Hash className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="e.g. UPI Ref / Cheque No / Transfer ID"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                className="w-full pl-10 pr-3 py-2 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all font-mono"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
              Notes / Remarks <span className="text-slate-400 font-normal lowercase">(optional)</span>
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Term 1 football training fee, sports kit..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50/50 border border-slate-200 rounded-xl text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 transition-all resize-none"
            />
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !amount || Number(amount) <= 0}
              className={cn(
                "inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-xs transition-all cursor-pointer",
                isSubmitting || !amount || Number(amount) <= 0
                  ? "bg-slate-300 cursor-not-allowed"
                  : "bg-emerald-600 hover:bg-emerald-700 hover:shadow-emerald-600/20"
              )}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Recording...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Record Payment</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
