"use client";

import React, { useState } from "react";
import {
  X,
  AlertTriangle,
  RotateCcw,
  Loader2,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function ReversePaymentDialog({
  isOpen,
  onClose,
  payment,
  student,
  onSuccess,
}) {
  const [reason, setReason] = useState("");
  const [adminName, setAdminName] = useState("Admin");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  if (!isOpen || !payment) return null;

  const paymentAmount = Number(payment.amount) || 0;
  const currentTotalPaid = Number(student?.total_paid) || paymentAmount;
  const projectedTotalPaid = Math.max(0, currentTotalPaid - paymentAmount);
  const targetMonth = payment.month_label || "Selected Month";

  const handleConfirmReversal = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!reason.trim()) {
      setErrorMessage("Please enter a reason for reversing this payment.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/players/payments/reverse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payment_id: payment.id,
          reason: reason.trim(),
          admin_name: adminName.trim() || "Admin",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to reverse payment.");
      }

      setSuccessMessage(data.message || "Payment reversed successfully.");
      setTimeout(() => {
        if (onSuccess) onSuccess(data);
        onClose();
      }, 700);
    } catch (err) {
      console.error("Reversal error:", err);
      setErrorMessage(err.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-rose-100 bg-rose-50/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Reverse & Undo Payment
              </h3>
              <p className="text-xs text-rose-700 font-medium">
                Reversible correction for {student?.name || "Student"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirmReversal} className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Payment Card Details */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-xs font-bold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                {payment.receipt_number || "Receipt"}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                Paid on {payment.received_on || "—"}
              </span>
            </div>

            <div className="flex items-baseline justify-between pt-1">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Amount to Reverse
                </span>
                <span className="text-2xl font-black text-rose-700 font-mono">
                  ₹{paymentAmount.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Target Month
                </span>
                <span className="text-sm font-bold text-slate-800">
                  {targetMonth}
                </span>
              </div>
            </div>
          </div>

          {/* Impact Preview */}
          <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/70 text-xs space-y-2">
            <div className="flex items-center justify-between font-bold text-slate-800">
              <span className="text-amber-900">Total Paid Adjustment:</span>
              <span className="font-mono inline-flex items-center gap-1.5">
                <span className="text-slate-500 line-through">
                  ₹{currentTotalPaid.toLocaleString("en-IN")}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-emerald-700 font-bold">
                  ₹{projectedTotalPaid.toLocaleString("en-IN")}
                </span>
              </span>
            </div>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              • <strong>Month Isolation:</strong> Only the <strong>{targetMonth}</strong> charge will revert to unpaid.
              <br />
              • Payments for September, November, or other months will <strong>NOT</strong> be affected.
              <br />
              • The receipt will be safely archived as <strong>voided</strong> with an immutable audit log.
            </p>
          </div>

          {/* Reason Input */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Reason for Reversal <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Accidental duplicate payment / Wrong student selected"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              required
            />
          </div>

          {/* Quick presets */}
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {[
              "Accidental duplicate entry",
              "Wrong student marked",
              "Payment refunded to parent",
              "Incorrect amount entered",
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setReason(preset)}
                className="text-[10px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              >
                + {preset}
              </button>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5" />
              )}
              <span>Confirm & Reverse Payment</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
