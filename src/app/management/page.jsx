"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
} from "lucide-react";
import { cn } from "@/lib/utils";

const QUICK_CHIPS = [
  { label: "Academy summary", prompt: "Give me a crisp executive summary of our academy right now and top 3 recommendations." },
  { label: "December attendance", prompt: "Summarize December attendance by sport and batch, and flag who needs attention." },
  { label: "Fee status", prompt: "Break down our overdue past-month fees vs current-month upcoming bills." },
];

function renderInline(text) {
  const parts = String(text || "").split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs font-mono"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedMarkdown({ text }) {
  const lines = String(text || "").split(/\r?\n/);
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    if (/^---+$/.test(line)) {
      blocks.push(<hr key={blocks.length} className="my-3 border-slate-200" />);
      i++;
      continue;
    }

    if (line.startsWith("|") && i + 1 < lines.length && lines[i + 1].trim().startsWith("|")) {
      const tableLines = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parseRow = (row) =>
        row
          .replace(/^\||\|$/g, "")
          .split("|")
          .map((c) => c.trim());
      const headers = parseRow(tableLines[0]);
      const dataRows = tableLines
        .slice(1)
        .filter((r) => !/^\|[\s:|-]+\|$/.test(r))
        .map(parseRow);

      blocks.push(
        <div key={blocks.length} className="overflow-x-auto my-3 -mx-1 rounded-xl border border-slate-200">
          <table className="w-full text-xs sm:text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {headers.map((h, hi) => (
                  <th key={hi} className="px-3 py-2 font-semibold text-slate-700 whitespace-nowrap">
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dataRows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-3 py-2 text-slate-700 whitespace-nowrap">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (line.startsWith("#### ")) {
      blocks.push(
        <h5 key={blocks.length} className="text-xs font-bold uppercase tracking-wide text-slate-700 mt-3 mb-1">
          {renderInline(line.slice(5))}
        </h5>
      );
      i++;
      continue;
    }
    if (line.startsWith("### ")) {
      blocks.push(
        <h4 key={blocks.length} className="text-sm font-bold text-slate-900 mt-4 mb-1.5">
          {renderInline(line.slice(4))}
        </h4>
      );
      i++;
      continue;
    }
    if (line.startsWith("## ") || line.startsWith("# ")) {
      blocks.push(
        <h3 key={blocks.length} className="text-base font-bold text-slate-900 mt-4 mb-2">
          {renderInline(line.replace(/^#{1,2}\s+/, ""))}
        </h3>
      );
      i++;
      continue;
    }

    if (/^[-*•]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={blocks.length} className="list-disc pl-5 space-y-1.5 my-2 text-slate-700">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={blocks.length} className="list-decimal pl-5 space-y-1.5 my-2 text-slate-700">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    blocks.push(
      <p key={blocks.length} className="my-1.5 text-slate-700 leading-relaxed">
        {renderInline(line)}
      </p>
    );
    i++;
  }

  return <div className="text-sm sm:text-[15px]">{blocks}</div>;
}

export default function ManagementPortalPage() {
  const [authState, setAuthState] = useState({
    checking: true,
    authenticated: false,
    passcodeConfigured: true,
    geminiConfigured: true,
  });

  // Passcode form
  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState("");
  const [unlocking, setUnlocking] = useState(false);

  // Live data freshness
  const [lastSynced, setLastSynced] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Chat state
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [asking, setAsking] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [chatError, setChatError] = useState("");
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [showScrollDown, setShowScrollDown] = useState(false);

  const scrollContainerRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const abortRef = useRef(null);
  const textareaRef = useRef(null);

  const refreshLiveData = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/management/insights?refresh=1", { cache: "no-store" });
      if (res.status === 401) {
        setAuthState((prev) => ({ ...prev, authenticated: false }));
        return;
      }
      if (res.ok) {
        const json = await res.json();
        setLastSynced(json.generatedAt || new Date().toISOString());
        setAuthState((prev) => ({
          ...prev,
          geminiConfigured: Boolean(json.geminiConfigured),
        }));
      }
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/management/auth", { cache: "no-store" });
        const json = await res.json();
        if (!active) return;
        setAuthState({
          checking: false,
          authenticated: Boolean(json.authenticated),
          passcodeConfigured: Boolean(json.passcodeConfigured),
          geminiConfigured: Boolean(json.geminiConfigured),
        });
      } catch {
        if (active) {
          setAuthState((prev) => ({ ...prev, checking: false }));
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const scrollToBottom = (behavior = "auto") => {
    const el = scrollContainerRef.current;
    if (!el) return;
    isNearBottomRef.current = true;
    setShowScrollDown(false);
    el.scrollTo({ top: el.scrollHeight, behavior });
  };

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 80;
    isNearBottomRef.current = nearBottom;
    setShowScrollDown(!nearBottom && messages.length > 0);
  };

  useEffect(() => {
    if (isNearBottomRef.current) {
      const el = scrollContainerRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }
  }, [messages, asking]);

  const stopGenerating = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  };

  // Auto-resize textarea up to 4 lines on mobile & desktop
  const handleInputChange = (e) => {
    setInput(e.target.value);
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
    }
  };

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!passcode.trim()) return;
    setUnlocking(true);
    setAuthError("");
    try {
      const res = await fetch("/api/management/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || "Incorrect passcode.");
        return;
      }
      setPasscode("");
      setAuthState((prev) => ({ ...prev, authenticated: true }));
    } catch {
      setAuthError("Network error. Please try again.");
    } finally {
      setUnlocking(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/management/auth", { method: "DELETE" });
    setAuthState((prev) => ({ ...prev, authenticated: false }));
    setMessages([]);
    setLastSynced(null);
  };

  const sendQuestion = async (questionText) => {
    const text = String(questionText ?? input).trim();
    if (!text || asking) return;

    const historyForApi = [...messages, { role: "user", content: text }];
    setMessages([...historyForApi, { role: "assistant", content: "", isStreaming: true }]);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    setChatError("");
    setAsking(true);
    setStreaming(true);
    isNearBottomRef.current = true;
    setShowScrollDown(false);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/management/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ messages: historyForApi }),
      });

      if (res.status === 401) {
        setAuthState((prev) => ({ ...prev, authenticated: false }));
        return;
      }

      if (!res.ok || !res.body) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || "Could not get AI response.");
      }

      const generatedAt = res.headers.get("X-Generated-At");
      if (generatedAt) setLastSynced(generatedAt);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) continue;
        accumulated += chunk;
        const snapshotText = accumulated;
        setMessages((prev) => {
          if (prev.length === 0) return prev;
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: "assistant",
            content: snapshotText,
            isStreaming: true,
          };
          return updated;
        });
      }

      setMessages((prev) => {
        if (prev.length === 0) return prev;
        const updated = [...prev];
        const last = updated[updated.length - 1];
        updated[updated.length - 1] = {
          role: "assistant",
          content: last.content || "I could not generate a response. Please try again.",
          isStreaming: false,
        };
        return updated;
      });
    } catch (err) {
      if (err?.name === "AbortError") {
        setMessages((prev) => {
          if (prev.length === 0) return prev;
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last.role === "assistant" && !last.content) {
            return updated.slice(0, -1);
          }
          updated[updated.length - 1] = { ...last, isStreaming: false };
          return updated;
        });
      } else {
        setMessages((prev) => {
          if (prev.length > 0 && prev[prev.length - 1].role === "assistant" && !prev[prev.length - 1].content) {
            return prev.slice(0, -1);
          }
          return prev;
        });
        setChatError(err.message || "Failed to reach AI advisor.");
      }
    } finally {
      abortRef.current = null;
      setAsking(false);
      setStreaming(false);
    }
  };

  const handleCopy = async (content, idx) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // ignore
    }
  };

  if (authState.checking) {
    return (
      <div className="h-[100dvh] bg-[#061523] flex items-center justify-center text-slate-300">
        <Loader2 className="w-6 h-6 animate-spin text-[#05b292]" />
      </div>
    );
  }

  // Passcode Gate
  if (!authState.authenticated) {
    return (
      <div className="min-h-[100dvh] bg-[#061523] flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200/80 p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#061523] flex items-center justify-center p-2 shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/lips-logo.png"
                alt="LIPS Sports Academy"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" /> Management Access
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-[#061523] mt-2">
                LIPS AI Advisor
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Enter your management passcode to chat with live academy data.
              </p>
            </div>
          </div>

          {!authState.passcodeConfigured && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" /> Setup Required
              </div>
              <p>
                Add <code className="font-mono font-bold">MANAGEMENT_PASSCODE</code> and{" "}
                <code className="font-mono font-bold">GEMINI_API_KEY</code> to{" "}
                <code className="font-mono">.env.local</code>.
              </p>
            </div>
          )}

          <form onSubmit={handleUnlock} className="space-y-4">
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPasscode ? "text" : "password"}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Management passcode"
                autoFocus
                className="w-full pl-10 pr-10 py-3.5 rounded-xl border border-slate-300 text-base sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/30 focus:border-[#05b292]"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                aria-label="Toggle passcode visibility"
              >
                {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {authError && (
              <div className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={unlocking || !passcode.trim()}
              className="w-full py-3.5 rounded-xl bg-[#061523] hover:bg-[#0d2740] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {unlocking ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 text-[#05b292]" />
              )}
              Unlock AI Advisor
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to LIPS Sports Academy
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Pure Mobile-First Full-Height Chatbot
  return (
    <div className="h-[100dvh] bg-slate-50 flex flex-col overflow-hidden">
      {/* Compact Sticky Top Bar */}
      <header className="shrink-0 bg-[#061523] text-white border-b border-white/10">
        <div className="max-w-3xl mx-auto px-3.5 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white p-1 shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/lips-logo.png" alt="LIPS" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black tracking-tight truncate flex items-center gap-1.5">
                LIPS AI Advisor
                <span className="w-2 h-2 rounded-full bg-[#05b292] shrink-0" title="Live Supabase data" />
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {lastSynced
                  ? `Synced ${new Date(lastSynced).toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}`
                  : "Live Academy Data"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 0 && (
              <button
                onClick={() => {
                  setMessages([]);
                  setChatError("");
                }}
                title="New chat"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New</span>
              </button>
            )}
            <button
              onClick={refreshLiveData}
              disabled={refreshing}
              title="Refresh live database snapshot"
              className="p-2 rounded-lg bg-white/10 hover:bg-white/15 text-slate-200 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin")} />
            </button>
            <button
              onClick={handleSignOut}
              title="Lock portal"
              className="p-2 rounded-lg bg-white/10 hover:bg-red-500/20 text-slate-200 hover:text-red-200 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Chat Thread */}
      <main
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto relative"
      >
        <div className="max-w-3xl mx-auto px-3.5 sm:px-6 py-5 sm:py-7 space-y-4">
          {!authState.geminiConfigured && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Add <code className="font-mono font-bold">GEMINI_API_KEY</code> to{" "}
                <code className="font-mono">.env.local</code> (and Vercel) to activate AI replies.
              </span>
            </div>
          )}

          {messages.length === 0 ? (
            <div className="min-h-[60dvh] flex flex-col items-center justify-center text-center px-2 space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#061523] to-[#05b292] text-white flex items-center justify-center shadow-lg shadow-emerald-900/10">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 max-w-sm">
                <h1 className="text-lg sm:text-xl font-black text-[#061523]">
                  How can I help today?
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                  Ask anything about attendance, fees, students, or growth projections — backed by
                  live LIPS Sports Academy data.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 max-w-md">
                {QUICK_CHIPS.map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => sendQuestion(chip.prompt)}
                    disabled={asking}
                    className="px-3.5 py-2 rounded-full bg-white border border-slate-200 hover:border-[#05b292] hover:text-[#05b292] text-xs font-semibold text-slate-700 shadow-xs transition-colors disabled:opacity-50"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3",
                    msg.role === "user"
                      ? "bg-[#061523] text-white text-sm sm:text-[15px] rounded-br-md"
                      : "bg-white border border-slate-200/90 shadow-xs text-slate-800 rounded-bl-md"
                  )}
                >
                  {msg.role === "user" ? (
                    <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>
                  ) : msg.isStreaming && !msg.content ? (
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500 py-0.5">
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#05b292] animate-bounce [animation-delay:-0.2s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#05b292] animate-bounce [animation-delay:-0.1s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#05b292] animate-bounce" />
                      </span>
                      Analyzing live data…
                    </div>
                  ) : (
                    <div>
                      <FormattedMarkdown text={msg.content} />
                      {msg.isStreaming ? (
                        <span className="inline-block w-1.5 h-4 bg-[#05b292] animate-pulse align-middle rounded-xs mt-1" />
                      ) : (
                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex justify-end">
                          <button
                            onClick={() => handleCopy(msg.content, idx)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-slate-700"
                          >
                            {copiedIdx === idx ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" /> Copy
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {chatError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {chatError}
            </div>
          )}
        </div>
      </main>

      {/* Mobile-Safe Sticky Bottom Composer */}
      <footer className="relative shrink-0 bg-white border-t border-slate-200/90 pb-[env(safe-area-inset-bottom)]">
        {showScrollDown && (
          <button
            type="button"
            onClick={() => scrollToBottom("smooth")}
            aria-label="Scroll to latest"
            className="absolute -top-12 left-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-white border border-slate-200 shadow-md flex items-center justify-center text-slate-600 hover:text-[#05b292] hover:border-[#05b292] transition-colors"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion();
          }}
          className="max-w-3xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3.5 flex items-end gap-2"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={handleInputChange}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendQuestion();
              }
            }}
            placeholder="Ask about attendance, fees, projections…"
            className="flex-1 resize-none rounded-2xl border border-slate-300 bg-slate-50 focus:bg-white px-4 py-2.5 text-base sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#05b292]/30 focus:border-[#05b292] max-h-[120px]"
          />
          {streaming ? (
            <button
              type="button"
              onClick={stopGenerating}
              aria-label="Stop generating"
              className="h-11 w-11 sm:w-auto sm:px-4 rounded-2xl bg-slate-900 hover:bg-red-600 text-white font-bold text-sm inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span className="hidden sm:inline">Stop</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={asking || !input.trim()}
              aria-label="Send message"
              className="h-11 w-11 sm:w-auto sm:px-4 rounded-2xl bg-[#05b292] hover:bg-[#049b7f] text-white font-bold text-sm inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          )}
        </form>
      </footer>
    </div>
  );
}
