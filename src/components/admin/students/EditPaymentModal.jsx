"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Calendar,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Save,
  Tag,
  FileText,
  RotateCcw,
  History,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

const PAYMENT_METHODS = [
  { value: "upi", label: "UPI (GPay / PhonePe / Paytm)" },
  { value: "cash", label: "Cash" },
  { value: "bank_transfer", label: "Bank Transfer (NEFT/IMPS)" },
  { value: "card", label: "Debit / Credit Card" },
  { value: "cheque", label: "Cheque" },
  { value: "other", label: "Other" },
];

export default function EditPaymentModal({
  isOpen,
  onClose,
  payment,
  studentName,
  onSuccess,
}) {
  const [amount, setAmount] = useState("");
  const [receivedOn, setReceivedOn] = useState("");
  const [billingPeriod, setBillingPeriod] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [editReason, setEditReason] = useState("");
  const [voidReason, setVoidReason] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showAuditHistory, setShowAuditHistory] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (isOpen && payment) {
      setAmount(payment.amount !== undefined ? String(payment.amount) : "");
      const dateStr = payment.received_on || new Date().toISOString().split("T")[0];
      setReceivedOn(dateStr);
      setBillingPeriod(
        payment.billing_period || (dateStr.slice(0, 7) + "-01")
      );
      setPaymentMethod(payment.payment_method || "cash");
      setReferenceNumber(payment.reference_number || "");
      setNotes(payment.plain_notes || (payment.notes && !payment.notes.startsWith("{") ? payment.notes : ""));
      setEditReason("");
      setVoidReason("Accidental duplicate entry");
      setErrorMessage("");
      setSuccessMessage("");
      setShowDeleteConfirm(false);
      setShowAuditHistory(false);
    }
  }, [isOpen, payment]);

  if (!isOpen || !payment) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMessage("Please enter a valid positive payment amount.");
      return;
    }

    if (!receivedOn) {
      setErrorMessage("Please select the payment date.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/players/payments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payment_id: payment.id,
          amount: parsedAmount,
          received_on: receivedOn,
          billing_period: billingPeriod,
          payment_method: paymentMethod,
          reference_number: referenceNumber.trim() || null,
          notes: notes.trim() || null,
          reason: editReason.trim() || "Details corrected by admin",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update payment.");
      }

      setSuccessMessage(data.message || "Payment updated successfully!");
      setTimeout(() => {
        if (onSuccess) onSuccess(data);
        onClose();
      }, 700);
    } catch (err) {
      console.error("Edit payment error:", err);
      setErrorMessage(err.message || "Error updating payment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReversePayment = async () => {
    setErrorMessage("");
    if (!voidReason.trim()) {
      setErrorMessage("Please provide a reason for reversal.");
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch("/api/admin/players/payments/reverse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payment_id: payment.id,
          reason: voidReason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to reverse payment.");
      }

      setSuccessMessage(data.message || "Payment reversed successfully!");
      setTimeout(() => {
        if (onSuccess) onSuccess({ reversed: true, payment_id: payment.id, data });
        onClose();
      }, 700);
    } catch (err) {
      console.error("Reversal error:", err);
      setErrorMessage(err.message || "Error reversing payment.");
    } finally {
      setIsDeleting(false);
    }
  };

  const auditTrail = Array.isArray(payment.audit_trail) ? payment.audit_trail : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">
                Edit Payment Record
              </h3>
              <span className="font-mono text-[10px] font-bold text-slate-600 bg-slate-200/80 px-2 py-0.5 rounded">
                {payment.receipt_number || "Receipt"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Athlete: <strong className="text-slate-700">{studentName || "Student"}</strong>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Delete / Reversal Confirmation Box */}
        {showDeleteConfirm && (
          <div className="p-6 bg-rose-50/80 border-b border-rose-200 shrink-0">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-rose-100 text-rose-700 shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-bold text-rose-900">
                  Undo & Reverse this Payment?
                </h4>
                <p className="text-xs text-rose-700 mt-1 leading-relaxed">
                  Reversing will safely cancel receipt <strong>{payment.receipt_number}</strong> (₹{Number(payment.amount).toLocaleString("en-IN")}) and return this month to Unpaid. Payments for other months will <strong>not</strong> be touched.
                </p>

                <div className="mt-3">
                  <label className="block text-[11px] font-bold text-rose-900 mb-1">
                    Reason for Reversal *
                  </label>
                  <input
                    type="text"
                    value={voidReason}
                    onChange={(e) => setVoidReason(e.target.value)}
                    placeholder="e.g. Accidental duplicate payment / Wrong student"
                    className="w-full px-3 py-1.5 bg-white border border-rose-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-rose-500"
                  />
                </div>

                <div className="flex items-center gap-2.5 mt-3.5">
                  <button
                    type="button"
                    onClick={handleReversePayment}
                    disabled={isDeleting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isDeleting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="w-3.5 h-3.5" />
                    )}
                    <span>Confirm & Reverse</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={isDeleting}
                    className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Amount (₹) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Payment Amount (₹) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <IndianRupee className="w-4 h-4" />
              </div>
              <input
                type="number"
                step="any"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="2500"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Payment Date */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Payment Date <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Calendar className="w-4 h-4" />
                </div>
                <input
                  type="date"
                  value={receivedOn}
                  onChange={(e) => setReceivedOn(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            {/* Target Billing Month */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Target Fee Month
              </label>
              <input
                type="month"
                value={billingPeriod ? billingPeriod.slice(0, 7) : ""}
                onChange={(e) => setBillingPeriod(`${e.target.value}-01`)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Payment Method */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 capitalize"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Reference Number */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                UTR / Reference # (Optional)
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="e.g. UPI-1234567890"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Parent paid at counter"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          {/* Audit History Accordion */}
          {auditTrail.length > 0 && (
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowAuditHistory(!showAuditHistory)}
                className="flex items-center justify-between w-full text-xs font-bold text-slate-600 hover:text-slate-900 py-1"
              >
                <div className="flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-slate-400" />
                  <span>Audit History ({auditTrail.length} event{auditTrail.length > 1 ? "s" : ""})</span>
                </div>
                {showAuditHistory ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showAuditHistory && (
                <div className="mt-2 space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px]">
                  {auditTrail.map((ev, i) => (
                    <div key={i} className="flex items-start justify-between border-b border-slate-200/60 pb-1.5 last:border-0 last:pb-0">
                      <div>
                        <span className={cn(
                          "font-bold uppercase text-[9px] px-1.5 py-0.5 rounded mr-1.5",
                          ev.action === "CREATED" ? "bg-emerald-100 text-emerald-800" :
                          ev.action === "EDITED" ? "bg-blue-100 text-blue-800" : "bg-rose-100 text-rose-800"
                        )}>
                          {ev.action}
                        </span>
                        <span className="text-slate-700 font-medium">by {ev.by || "Admin"}</span>
                        {ev.reason && <p className="text-slate-500 text-[10px] mt-0.5 italic">&quot;{ev.reason}&quot;</p>}
                      </div>
                      <span className="text-slate-400 text-[10px] shrink-0 font-mono">
                        {ev.timestamp ? new Date(ev.timestamp).toLocaleDateString() : "—"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Actions Bar */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:text-rose-700 px-3 py-2 rounded-xl hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reverse Payment</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
