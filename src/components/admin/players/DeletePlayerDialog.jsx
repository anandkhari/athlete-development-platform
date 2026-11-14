"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Loader2, Trash2, UserX, X, ShieldAlert } from "lucide-react";
import { fetchPlayerDeletionImpact, deletePlayer, deactivatePlayer } from "@/lib/players";

/**
 * Two-step yes/no confirmation for deleting a student.
 * Step 1: impact check. If the student has history, only Deactivate is offered.
 * Step 2: final "are you sure" before permanent deletion.
 */
export default function DeletePlayerDialog({ player, isOpen, onClose, onDeleted, onDeactivated }) {
  const [step, setStep] = useState("checking"); // checking | blocked | confirm1 | confirm2
  const [impact, setImpact] = useState(null);
  const [error, setError] = useState("");
  const [isWorking, setIsWorking] = useState(false);

  useEffect(() => {
    if (!isOpen || !player?.id) return;
    let cancelled = false;
    fetchPlayerDeletionImpact(player.id).then(({ data, error: err }) => {
      if (cancelled) return;
      if (err) {
        setError(err);
        setStep("blocked");
        return;
      }
      setImpact(data);
      setStep(data.canDelete ? "confirm1" : "blocked");
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, player?.id]);

  if (!isOpen) return null;

  const close = () => {
    if (!isWorking) onClose();
  };

  const handleDelete = async () => {
    setIsWorking(true);
    setError("");
    const { error: err } = await deletePlayer(player.id);
    setIsWorking(false);
    if (err) {
      setError(err);
      return;
    }
    onDeleted?.();
  };

  const handleDeactivate = async () => {
    setIsWorking(true);
    setError("");
    const { error: err } = await deactivatePlayer(player.id);
    setIsWorking(false);
    if (err) {
      setError(err);
      return;
    }
    onDeactivated?.();
  };

  const isInactive = impact?.status === "inactive" || player?.status === "inactive";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-player-title"
      onClick={close}
    >
      <div
        className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              {step === "confirm2" ? <ShieldAlert className="w-5 h-5" /> : <Trash2 className="w-5 h-5" />}
            </div>
            <h2 id="delete-player-title" className="text-base font-black text-slate-900">
              {step === "blocked" ? "This student can't be deleted" : step === "confirm2" ? "Are you absolutely sure?" : "Delete student?"}
            </h2>
          </div>
          <button
            type="button"
            id="delete-player-close"
            onClick={close}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === "checking" && (
          <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
            Checking linked records…
          </div>
        )}

        {step === "blocked" && (
          <div className="space-y-3 text-sm text-slate-600">
            {error ? (
              <p className="text-rose-600 font-medium">{error}</p>
            ) : (
              <>
                <p>
                  <span className="font-bold text-slate-900">{player.name}</span> has existing records, so deleting
                  would lose history:
                </p>
                <ul className="list-disc pl-5 text-slate-700 font-medium">
                  {impact?.linked?.map((l) => (
                    <li key={l.table}>{l.label}</li>
                  ))}
                </ul>
                <p>
                  {isInactive
                    ? "This profile is already inactive."
                    : "You can deactivate the profile instead. It will be hidden from active lists, and all records are kept."}
                </p>
              </>
            )}
          </div>
        )}

        {step === "confirm1" && (
          <p className="text-sm text-slate-600">
            Do you want to delete <span className="font-bold text-slate-900">{player.name}</span>? This student has no
            fee or training records.
          </p>
        )}

        {step === "confirm2" && (
          <div className="flex gap-2.5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <p>
              <span className="font-bold">{player.name}</span> and their photo will be permanently deleted. This cannot
              be undone.
            </p>
          </div>
        )}

        {error && step !== "blocked" && <p className="mt-3 text-sm text-rose-600 font-medium">{error}</p>}

        <div className="flex justify-end gap-2 mt-6">
          <button
            type="button"
            id="delete-player-cancel"
            onClick={close}
            disabled={isWorking}
            className="px-4 py-2 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            {step === "blocked" ? "Close" : "No, keep"}
          </button>

          {step === "blocked" && !error && !isInactive && (
            <button
              type="button"
              id="delete-player-deactivate"
              onClick={handleDeactivate}
              disabled={isWorking}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-white bg-amber-600 hover:bg-amber-700 cursor-pointer disabled:opacity-50"
            >
              {isWorking ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserX className="w-4 h-4" />}
              Deactivate
            </button>
          )}

          {step === "confirm1" && (
            <button
              type="button"
              id="delete-player-yes"
              onClick={() => setStep("confirm2")}
              className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer"
            >
              Yes, delete
            </button>
          )}

          {step === "confirm2" && (
            <button
              type="button"
              id="delete-player-confirm"
              onClick={handleDelete}
              disabled={isWorking}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-white bg-rose-700 hover:bg-rose-800 cursor-pointer disabled:opacity-50"
            >
              {isWorking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              Yes, delete permanently
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
