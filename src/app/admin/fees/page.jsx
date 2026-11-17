"use client";

import React, { useState, useEffect, useMemo, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Receipt,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Edit2,
  X,
  Loader2,
  Calendar,
  Sparkles,
  RefreshCw,
  Info,
  Clock,
  Layers,
  CreditCard,
  Users,
  ChevronRight,
  TrendingUp,
  ShieldCheck,
  Printer,
  ChevronDown,
  Check,
  Plus,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import RecordPaymentDialog from "@/components/admin/fees/RecordPaymentDialog";
import ReceiptTemplate, { printReceipt } from "@/components/admin/fees/ReceiptTemplate";

function WhatsAppIcon({ className = "w-4 h-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.461 3.484 1.336 5.008L2 22l5.156-1.352a9.927 9.927 0 0 0 4.875 1.289h.004c5.512 0 9.965-4.453 9.965-9.969 0-2.664-1.035-5.168-2.918-7.051A9.907 9.907 0 0 0 12.031 2Zm0 18.289h-.004a8.268 8.268 0 0 1-4.219-1.156l-.301-.18-3.012.789.805-2.938-.199-.312a8.264 8.264 0 0 1-1.273-4.422c0-4.578 3.727-8.305 8.305-8.305 2.219 0 4.305.863 5.871 2.434a8.25 8.25 0 0 1 2.43 5.875c0 4.578-3.727 8.305-8.403 8.215Zm4.555-6.215c-.25-.125-1.477-.73-1.707-.812-.227-.086-.395-.125-.559.125-.168.25-.645.812-.789.98-.145.164-.289.188-.539.062-.25-.125-1.055-.391-2.008-1.242-.742-.66-1.242-1.48-1.387-1.73-.145-.25-.016-.383.109-.508.113-.113.25-.293.375-.438.125-.145.168-.25.25-.418.082-.164.043-.312-.02-.438-.062-.125-.559-1.352-.77-1.852-.203-.484-.41-.418-.559-.426l-.477-.008c-.168 0-.438.062-.668.312-.227.25-.875.855-.875 2.086 0 1.23.895 2.418 1.02 2.586.125.164 1.762 2.691 4.27 3.773.598.258 1.062.41 1.426.527.598.191 1.145.164 1.574.102.48-.07 1.477-.605 1.688-1.188.207-.586.207-1.086.145-1.188-.062-.105-.227-.168-.477-.293Z" />
    </svg>
  );
}

/**
 * Parses and normalizes guardian phone string (handles multiple comma/slash numbers and +91 prefixes)
 */
function parseGuardianPhone(rawPhone) {
  if (!rawPhone || typeof rawPhone !== "string") return null;
  const primarySegment = rawPhone.split(/[,/]/)[0]?.trim() || "";
  const digits = primarySegment.replace(/\D/g, "");
  if (!digits || digits.length < 10) return null;

  // Format 10-digit Indian mobile numbers with +91 / 91
  let last10 = null;
  if (digits.length === 10) {
    last10 = digits;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    last10 = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    last10 = digits.slice(2);
  }

  const telHref = last10 ? `tel:+91${last10}` : `tel:+${digits}`;
  const waDigits = last10 ? `91${last10}` : digits;
  const displayPhone = last10 ? `+91 ${last10.slice(0, 5)} ${last10.slice(5)}` : primarySegment;

  return {
    telHref,
    waDigits,
    displayPhone,
  };
}

/**
 * Builds a personalised WhatsApp fee reminder URL for the student's parent/guardian
 */
function buildWhatsAppUrl(student, monthLabel, waDigits) {
  if (!waDigits) return null;
  const studentName = student.name ? student.name.trim() : "Student";
  const amount = Number(student.outstanding ?? 0).toLocaleString("en-IN");
  const message = `Hello,\n\nThis is the Sports Coordinator from Little India Public School.\n\nThis is a gentle reminder regarding the sports programme fee for ${studentName} for ${monthLabel}, amounting to ₹${amount}.\n\nKindly arrange the payment at your convenience.\n\nThank you for your cooperation.\n\nSports Coordinator\nLittle India Public School`;

  return `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`;
}

const SPORTS = [
  { value: "all", label: "All Sports" },
  { value: "football", label: "Football", icon: "⚽" },
  { value: "khokho", label: "Kho Kho", icon: "🏃" },
  { value: "swimming", label: "Swimming", icon: "🏊" },
];

const PAYMENT_STATUSES = [
  { value: "all", label: "All Statuses" },
  { value: "unpaid", label: "Unpaid" },
  { value: "partially_paid", label: "Partially Paid" },
  { value: "paid", label: "Paid in Full" },
  { value: "excess", label: "Excess Received" },
  { value: "unbilled", label: "Unbilled" },
];

// Helper: current default YYYY-MM
function getDefaultMonth() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

// In-Memory SWR Cache for fee ledger data (instant navigation back from profile)
const feeLedgerCache = new Map();

// Helper for safe JSON response parsing (prevents HTML SyntaxError)
async function parseResponseJson(res, defaultErrorMessage = "Request failed") {
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || json.message || `${defaultErrorMessage} (${res.status})`);
      }
      return json;
    } catch (e) {
      if (!res.ok) throw e;
      throw new Error(`Failed to parse response JSON: ${e.message}`);
    }
  }

  // Non-JSON response (e.g. HTML 500 error, auth redirect)
  const text = await res.text();
  console.warn("Non-JSON API response:", res.status, text.slice(0, 150));
  if (res.status === 401 || res.status === 403) {
    throw new Error("Authentication required. Please refresh or sign in again.");
  }
  if (!res.ok) {
    throw new Error(`${defaultErrorMessage} (HTTP ${res.status})`);
  }
  throw new Error("Server returned an unexpected non-JSON response.");
}

function FeesManagementContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Read initial query values from URL
  const urlMonth = searchParams.get("month");
  const urlSport = searchParams.get("sport");
  const urlStatus = searchParams.get("status");
  const urlQ = searchParams.get("q");

  const initialMonth = urlMonth || getDefaultMonth();
  const initialSport = urlSport && SPORTS.some((s) => s.value === urlSport) ? urlSport : "all";
  const initialStatus = urlStatus && PAYMENT_STATUSES.some((s) => s.value === urlStatus) ? urlStatus : "all";
  const initialQ = urlQ || "";

  // 1. Core State (seeded from SWR cache if previously loaded)
  const [selectedMonth, setSelectedMonth] = useState(initialMonth);
  const [data, setData] = useState(() => feeLedgerCache.get(initialMonth) || null);
  const [standardFees, setStandardFees] = useState({});
  const [isLoading, setIsLoading] = useState(!feeLedgerCache.has(initialMonth));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [notification, setNotification] = useState(null);

  // Filters for Section C
  const [searchQuery, setSearchQuery] = useState(initialQ);
  const [selectedSportFilter, setSelectedSportFilter] = useState(initialSport);
  const [selectedStatusFilter, setSelectedStatusFilter] = useState(initialStatus);

  // Synchronize state changes to URL search params (?month=...&sport=...&status=...&q=...)
  useEffect(() => {
    const currentParams = new URLSearchParams(searchParams ? searchParams.toString() : "");
    let changed = false;

    // Month
    const effectiveDefault = getDefaultMonth();
    if (selectedMonth && selectedMonth !== effectiveDefault) {
      if (currentParams.get("month") !== selectedMonth) {
        currentParams.set("month", selectedMonth);
        changed = true;
      }
    } else if (currentParams.has("month")) {
      currentParams.delete("month");
      changed = true;
    }

    // Sport
    if (selectedSportFilter && selectedSportFilter !== "all") {
      if (currentParams.get("sport") !== selectedSportFilter) {
        currentParams.set("sport", selectedSportFilter);
        changed = true;
      }
    } else if (currentParams.has("sport")) {
      currentParams.delete("sport");
      changed = true;
    }

    // Status
    if (selectedStatusFilter && selectedStatusFilter !== "all") {
      if (currentParams.get("status") !== selectedStatusFilter) {
        currentParams.set("status", selectedStatusFilter);
        changed = true;
      }
    } else if (currentParams.has("status")) {
      currentParams.delete("status");
      changed = true;
    }

    // Search query
    const trimmedQuery = searchQuery.trim();
    if (trimmedQuery) {
      if (currentParams.get("q") !== trimmedQuery) {
        currentParams.set("q", trimmedQuery);
        changed = true;
      }
    } else if (currentParams.has("q")) {
      currentParams.delete("q");
      changed = true;
    }

    if (changed) {
      const qs = currentParams.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }, [selectedMonth, selectedSportFilter, selectedStatusFilter, searchQuery, pathname, router, searchParams]);

  // Synchronize URL search params to local state when navigating Back/Forward
  useEffect(() => {
    const m = searchParams.get("month") || getDefaultMonth();
    const sp = searchParams.get("sport") || "all";
    const st = searchParams.get("status") || "all";
    const q = searchParams.get("q") || "";

    setSelectedMonth((prev) => (prev !== m ? m : prev));
    setSelectedSportFilter((prev) => (prev !== sp ? sp : prev));
    setSelectedStatusFilter((prev) => (prev !== st ? st : prev));
    setSearchQuery((prev) => (prev !== q ? q : prev));
  }, [searchParams]);

  // Modals State
  // Modal 1: Edit Standard Fee (Section A)
  const [editingStandardFee, setEditingStandardFee] = useState(null);
  const [standardFeeAmount, setStandardFeeAmount] = useState("");
  const [isSubmittingStandardFee, setIsSubmittingStandardFee] = useState(false);

  // Modal 2: Generate Monthly Charges (Section B)
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [isGeneratingCharges, setIsGeneratingCharges] = useState(false);

  // Modal 3: Edit Individual Monthly Charge (Section B/C)
  const [editingChargeStudent, setEditingChargeStudent] = useState(null);
  const [customChargeAmount, setCustomChargeAmount] = useState("");
  const [customChargeReason, setCustomChargeReason] = useState("");
  const [isSubmittingCustomCharge, setIsSubmittingCustomCharge] = useState(false);

  // Modal 4: Record Payment Dialog (Section C)
  const [paymentTargetStudent, setPaymentTargetStudent] = useState(null);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);

  // Modal 5: Payment History / Receipt Viewer
  const [historyTargetStudent, setHistoryTargetStudent] = useState(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [viewingReceipt, setViewingReceipt] = useState(null);

  // 2. Data Fetching with SWR (Stale-While-Revalidate) & Safe Error Handling
  const loadFeeData = useCallback(async (isSilent = false, forceReload = false) => {
    const cached = feeLedgerCache.get(selectedMonth);
    if (cached && !forceReload) {
      setData(cached);
      setIsLoading(false);
      setIsRefreshing(true);
    } else if (!isSilent) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const [feesRes, standardRes] = await Promise.all([
        fetch(`/api/admin/fees/student-fees?month=${encodeURIComponent(selectedMonth)}`, {
          cache: "no-store",
        }),
        fetch("/api/admin/fees", { cache: "no-store" }),
      ]);

      const feesJson = await parseResponseJson(feesRes, "Failed to load fee records");
      setData(feesJson);
      feeLedgerCache.set(selectedMonth, feesJson);

      if (standardRes.ok) {
        const stdContentType = standardRes.headers.get("content-type") || "";
        if (stdContentType.includes("application/json")) {
          const sJson = await standardRes.json();
          if (sJson.standard_fees) {
            setStandardFees(sJson.standard_fees);
          }
        }
      }
    } catch (err) {
      console.error("Load fee data error:", err);
      setNotification({ type: "error", message: err.message || "Network error loading fee records." });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [selectedMonth]);

  useEffect(() => {
    loadFeeData();
  }, [loadFeeData]);

  // Navigation Tabs: 'mark-payments' | 'fee-settings'
  const [activeTab, setActiveTab] = useState("mark-payments");

  const handleNavigation = (tabKey) => {
    setActiveTab(tabKey);
    const targetId = tabKey === "mark-payments" ? "student-fee-ledger" : "fee-settings";
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      if (typeof window !== "undefined" && window.history?.pushState) {
        window.history.pushState(null, "", `#${targetId}`);
      }
    }
  };

  // Synchronize active navigation tab with user scroll position
  useEffect(() => {
    const handleScroll = () => {
      const ledgerEl = document.getElementById("student-fee-ledger");
      if (!ledgerEl) return;
      const rect = ledgerEl.getBoundingClientRect();
      if (rect.top <= 240) {
        setActiveTab("mark-payments");
      } else {
        setActiveTab("fee-settings");
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Derived Month Label
  const monthLabel = useMemo(() => {
    const d = new Date(`${selectedMonth}-01`);
    if (isNaN(d.getTime())) return selectedMonth;
    return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }, [selectedMonth]);

  // 3. Actions: Edit Standard Fee (Section A)
  const handleOpenEditStandardFee = (sportKey, currentFee) => {
    setEditingStandardFee({
      sport: sportKey,
      label: sportKey === "khokho" ? "Kho Kho" : sportKey.charAt(0).toUpperCase() + sportKey.slice(1),
      currentFee: currentFee || 0,
    });
    setStandardFeeAmount(currentFee ? String(currentFee) : "");
  };

  const handleSaveStandardFee = async (e) => {
    e.preventDefault();
    if (!editingStandardFee) return;

    const numAmount = Number(standardFeeAmount);
    if (isNaN(numAmount) || numAmount < 0) {
      setNotification({ type: "error", message: "Please enter a valid non-negative fee amount." });
      return;
    }

    setIsSubmittingStandardFee(true);
    try {
      const res = await fetch("/api/admin/fees", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sport: editingStandardFee.sport,
          amount: numAmount,
          programme: "Standard",
        }),
      });

      await parseResponseJson(res, "Failed to update standard fee");

      setNotification({
        type: "success",
        message: `Standard monthly fee for ${editingStandardFee.label} updated to ₹${numAmount.toLocaleString("en-IN")}. Changes will apply to future monthly charge generations.`,
      });
      setEditingStandardFee(null);
      feeLedgerCache.delete(selectedMonth);
      loadFeeData(true, true);
    } catch (err) {
      setNotification({ type: "error", message: err.message || "Failed to update standard fee." });
    } finally {
      setIsSubmittingStandardFee(false);
    }
  };

  // 4. Actions: Manual Generate Monthly Charges (Section B)
  const handleGenerateMonthlyCharges = async () => {
    setIsGeneratingCharges(true);
    try {
      const res = await fetch("/api/admin/fees/student-fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month: selectedMonth,
          due_date: `${selectedMonth}-15`,
        }),
      });

      const json = await parseResponseJson(res, "Failed to generate monthly charges");

      setNotification({
        type: "success",
        message: json.message || `Monthly charges successfully created for ${monthLabel}.`,
      });
      setIsGenerateModalOpen(false);
      feeLedgerCache.delete(selectedMonth);
      loadFeeData(true, true);
    } catch (err) {
      setNotification({ type: "error", message: err.message || "Failed to generate monthly charges." });
    } finally {
      setIsGeneratingCharges(false);
    }
  };

  // 5. Actions: Edit Individual Monthly Charge (Section B/C)
  const handleOpenEditCharge = (student) => {
    setEditingChargeStudent(student);
    setCustomChargeAmount(String(student.charge_amount || student.standard_rate || 0));
    setCustomChargeReason(student.custom_reason || "");
  };

  const handleSaveIndividualCharge = async (e) => {
    e.preventDefault();
    if (!editingChargeStudent) return;

    const numAmount = Number(customChargeAmount);
    if (isNaN(numAmount) || numAmount < 0) {
      setNotification({ type: "error", message: "Please enter a valid non-negative amount." });
      return;
    }

    setIsSubmittingCustomCharge(true);
    try {
      const res = await fetch("/api/admin/fees/student-fees", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          charge_id: editingChargeStudent.charge_id,
          amount: numAmount,
          reason: customChargeReason.trim() || "Individual fee adjustment",
        }),
      });

      await parseResponseJson(res, "Failed to adjust individual fee");

      setNotification({
        type: "success",
        message: `Monthly charge for ${editingChargeStudent.name} set to ₹${numAmount.toLocaleString("en-IN")} for ${monthLabel}.`,
      });
      setEditingChargeStudent(null);
      feeLedgerCache.delete(selectedMonth);
      loadFeeData(true, true);
    } catch (err) {
      setNotification({ type: "error", message: err.message || "Failed to adjust fee." });
    } finally {
      setIsSubmittingCustomCharge(false);
    }
  };

  // 6. Actions: Payment Recording
  const handleOpenRecordPayment = (student) => {
    setPaymentTargetStudent(student);
    setIsPaymentDialogOpen(true);
  };

  const handlePaymentSuccess = (result) => {
    setNotification({
      type: "success",
      message: result?.message || "Payment recorded successfully.",
    });
    feeLedgerCache.delete(selectedMonth);
    loadFeeData(true, true);
  };

  // 7. Actions: History & Receipt Viewer
  const handleOpenHistory = (student) => {
    setHistoryTargetStudent(student);
    setIsHistoryModalOpen(true);
  };

  // Filtered Students for Section C
  const filteredStudents = useMemo(() => {
    if (!data?.students) return [];
    let list = data.students;

    if (selectedSportFilter && selectedSportFilter !== "all") {
      list = list.filter((s) => s.sport_key === selectedSportFilter);
    }

    if (selectedStatusFilter && selectedStatusFilter !== "all") {
      list = list.filter((s) => s.payment_status === selectedStatusFilter);
    }

    if (searchQuery && searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.student_id.toLowerCase().includes(q) ||
          s.grade_class.toLowerCase().includes(q) ||
          (s.guardian_name && s.guardian_name.toLowerCase().includes(q)) ||
          (s.guardian_phone && s.guardian_phone.toLowerCase().includes(q))
      );
    }

    return list;
  }, [data?.students, selectedSportFilter, selectedStatusFilter, searchQuery]);

  // Dynamic counts for the currently active filters in Section C
  const filteredStats = useMemo(() => {
    const total = filteredStudents.length;
    let leftForPayment = 0;
    let unpaidCount = 0;
    let partialCount = 0;
    let paidCount = 0;
    let unbilledCount = 0;
    let filteredOutstanding = 0;
    let filteredCollected = 0;

    filteredStudents.forEach((s) => {
      filteredOutstanding += Number(s.outstanding || 0);
      filteredCollected += Number(s.total_paid || 0);

      if (s.payment_status === "unpaid") {
        unpaidCount += 1;
        leftForPayment += 1;
      } else if (s.payment_status === "partially_paid") {
        partialCount += 1;
        leftForPayment += 1;
      } else if (s.payment_status === "paid" || s.payment_status === "excess") {
        paidCount += 1;
      } else if (s.payment_status === "unbilled") {
        unbilledCount += 1;
      }
    });

    return {
      total,
      leftForPayment,
      unpaidCount,
      partialCount,
      paidCount,
      unbilledCount,
      filteredOutstanding,
      filteredCollected,
    };
  }, [filteredStudents]);

  const projection = data?.projection || {
    by_sport: [],
    total_projected_revenue: 0,
    total_eligible_students: 0,
    missing_fee_configs: [],
  };

  const summary = data?.summary || {
    total_billed: 0,
    total_collected: 0,
    total_outstanding: 0,
    total_excess: 0,
    billed_count: 0,
    unbilled_count: 0,
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 pb-16">
      {/* 1. TOP APPLICATION HEADER */}
      <div className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#1b74e4] uppercase tracking-wider bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                  Financial Operations
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-xs font-semibold text-slate-500">LIPS Sports Tracker</span>
              </div>
              <h1 className="text-2xl font-black text-slate-950 tracking-tight mt-0.5">
                Fee Management
              </h1>
            </div>

            {/* Header Controls: Month Picker & Sync */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-1.5 shadow-2xs">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-xs font-bold text-slate-700">Billing Month:</span>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="bg-transparent text-xs font-black text-slate-900 focus:outline-none cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={() => loadFeeData(true, true)}
                disabled={isRefreshing || isLoading}
                className="p-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
                title="Refresh fee data"
              >
                <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin text-[#1b74e4]")} />
              </button>
            </div>
          </div>

          {/* Horizontal Navigation Links (Matching Student Profile tabs styling) */}
          <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto scrollbar-none pt-2 -mb-px px-1">
            <button
              type="button"
              onClick={() => handleNavigation("mark-payments")}
              className={cn(
                "pb-3 px-2 text-sm font-bold transition-all border-b-2 cursor-pointer whitespace-nowrap",
                activeTab === "mark-payments"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              )}
            >
              Mark Payments
            </button>
            <button
              type="button"
              onClick={() => handleNavigation("fee-settings")}
              className={cn(
                "pb-3 px-2 text-sm font-bold transition-all border-b-2 cursor-pointer whitespace-nowrap",
                activeTab === "fee-settings"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              )}
            >
              Fee Settings
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Notification Toast */}
        {notification && (
          <div
            className={cn(
              "p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-medium animate-in fade-in duration-200",
              notification.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            )}
          >
            <div className="flex items-center gap-2.5">
              {notification.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{notification.message}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION A: FEE SETTINGS (Single Place to Configure Standard Monthly Fees)  */}
        {/* ========================================================================= */}
        <div id="fee-settings" className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-4 scroll-mt-32">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-blue-50 text-[#1b74e4] flex items-center justify-center font-black text-xs">
                  A
                </span>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">Fee Settings</h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure standard monthly fees by sport. Changes apply only to future monthly charge generations.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Standard Programme · 100% Scholarship athletes excluded</span>
            </div>
          </div>

          {/* Standard Fees Cards / Table */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {[
              { sport: "football", label: "Football", icon: "⚽", defaultRate: 2500 },
              { sport: "khokho", label: "Kho Kho", icon: "🏃", defaultRate: 2000 },
              { sport: "swimming", label: "Swimming", icon: "🏊", defaultRate: 3000 },
            ].map((s) => {
              const currentConfig = standardFees[s.sport];
              const feeAmount = currentConfig?.monthly_fee ?? s.defaultRate;
              const isConfigured = currentConfig?.is_configured ?? true;

              return (
                <div
                  key={s.sport}
                  className="p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl p-2 rounded-xl bg-white shadow-2xs border border-slate-200/70">
                      {s.icon}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{s.label}</h3>
                      <p className="text-[11px] text-slate-500 font-medium">Standard Programme</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="font-mono text-base font-black text-slate-900 block">
                        ₹{feeAmount.toLocaleString("en-IN")}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                        / month
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenEditStandardFee(s.sport, feeAmount)}
                      className="p-2 text-slate-400 hover:text-[#1b74e4] hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                      title={`Edit ${s.label} Standard Fee`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* SECTION B: MONTHLY FEES AND PROJECTION                                    */}
        {/* ========================================================================= */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-blue-50 text-[#1b74e4] flex items-center justify-center font-black text-xs">
                  B
                </span>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Monthly Fees & Projection for {monthLabel}
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Informational revenue projection (Active Standard Students × Standard Monthly Fee) and manual charge generation.
              </p>
            </div>

            {/* Action: Manual Generation Button */}
            <div className="flex items-center gap-3">
              {summary.billed_count > 0 ? (
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 px-3.5 py-2 rounded-2xl border border-emerald-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Charges Generated for {summary.billed_count} Students</span>
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => setIsGenerateModalOpen(true)}
                disabled={isLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#1b74e4] hover:bg-[#155fc0] text-white font-bold text-xs shadow-sm shadow-[#1b74e4]/20 transition-all cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>Generate Monthly Fees</span>
              </button>
            </div>
          </div>

          {/* Missing Fee Config Warning */}
          {projection.missing_fee_configs && projection.missing_fee_configs.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>
                Missing standard fee configuration for: <strong>{projection.missing_fee_configs.join(", ")}</strong>. Please configure in Fee Settings above before generating charges for these sports.
              </span>
            </div>
          )}

          {/* Projection Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200/90">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Sport Discipline</th>
                  <th className="py-3 px-4 text-center">Active Standard Students</th>
                  <th className="py-3 px-4 text-right">Standard Monthly Fee</th>
                  <th className="py-3 px-4 text-right">Projected Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {projection.by_sport.map((row) => (
                  <tr key={row.sport} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 flex items-center gap-2.5">
                      <span className="text-base">
                        {row.sport === "football" ? "⚽" : row.sport === "khokho" ? "🏃" : "🏊"}
                      </span>
                      <span className="font-bold text-slate-900">{row.sport_label}</span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 font-bold text-slate-800">
                        {row.active_students}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {row.has_fee_config ? (
                        `₹${row.standard_fee?.toLocaleString("en-IN")}`
                      ) : (
                        <span className="text-rose-500 font-bold">Not configured</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      ₹{row.projected_revenue.toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50/80 font-bold text-slate-900 border-t-2 border-slate-200">
                <tr>
                  <td className="py-3 px-4 uppercase tracking-wider text-[11px]">Total Projection</td>
                  <td className="py-3 px-4 text-center text-sm font-black">
                    {projection.total_eligible_students}
                  </td>
                  <td className="py-3 px-4 text-right text-slate-400 font-normal">—</td>
                  <td className="py-3 px-4 text-right font-mono text-base font-black text-[#1b74e4]">
                    ₹{projection.total_projected_revenue.toLocaleString("en-IN")}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* SECTION C: STUDENT MONTHLY FEES & PAYMENTS                                */}
        {/* ========================================================================= */}
        <div id="student-fee-ledger" className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-5 scroll-mt-32">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-blue-50 text-[#1b74e4] flex items-center justify-center font-black text-xs">
                  C
                </span>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Student Fee Ledger & Collections
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage individual student monthly charges, custom adjustments, and record actual money received.
              </p>
            </div>

            {/* Financial Summary Pills */}
            <div className="flex items-center flex-wrap gap-2 text-xs">
              <div className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200">
                <span className="text-rose-600 block text-[10px] uppercase font-bold">Left for Payment</span>
                <span className="font-mono font-black text-rose-800">
                  {filteredStats.leftForPayment} {filteredStats.leftForPayment === 1 ? "Student" : "Students"}
                </span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Demanded</span>
                <span className="font-mono font-bold text-slate-900">₹{summary.total_billed.toLocaleString("en-IN")}</span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-emerald-600 block text-[10px] uppercase font-bold">Collected</span>
                <span className="font-mono font-bold text-emerald-800">₹{summary.total_collected.toLocaleString("en-IN")}</span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200">
                <span className="text-amber-600 block text-[10px] uppercase font-bold">Outstanding</span>
                <span className="font-mono font-bold text-amber-800">₹{summary.total_outstanding.toLocaleString("en-IN")}</span>
              </div>
              {summary.total_excess > 0 && (
                <div className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200">
                  <span className="text-blue-600 block text-[10px] uppercase font-bold">Excess</span>
                  <span className="font-mono font-bold text-blue-800">₹{summary.total_excess.toLocaleString("en-IN")}</span>
                </div>
              )}
            </div>
          </div>

          {/* Filter Bar */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search athlete, ID, guardian, or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4] transition-all"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={selectedSportFilter}
                  onChange={(e) => setSelectedSportFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
                >
                  {SPORTS.map((sp) => (
                    <option key={sp.value} value={sp.value}>
                      {sp.label}
                    </option>
                  ))}
                </select>

                <select
                  value={selectedStatusFilter}
                  onChange={(e) => setSelectedStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
                >
                  {PAYMENT_STATUSES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Live Filtered Student Payment Breakdown Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50/90 border border-slate-200/80 px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-100/90 text-rose-800 font-bold border border-rose-200">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span>
                    {filteredStats.leftForPayment} {filteredStats.leftForPayment === 1 ? "student" : "students"} left for payment
                  </span>
                  {filteredStats.filteredOutstanding > 0 && (
                    <span className="font-mono text-[11px] text-rose-700">
                      (₹{filteredStats.filteredOutstanding.toLocaleString("en-IN")} due)
                    </span>
                  )}
                </span>

                {filteredStats.unpaidCount > 0 && (
                  <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-600 text-[11px] font-semibold">
                    Unpaid: <strong className="text-rose-600">{filteredStats.unpaidCount}</strong>
                  </span>
                )}

                {filteredStats.partialCount > 0 && (
                  <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-600 text-[11px] font-semibold">
                    Partially Paid: <strong className="text-amber-600">{filteredStats.partialCount}</strong>
                  </span>
                )}

                <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-600 text-[11px] font-semibold">
                  Paid: <strong className="text-emerald-600">{filteredStats.paidCount}</strong>
                </span>

                {filteredStats.unbilledCount > 0 && (
                  <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-500 text-[11px] font-semibold">
                    Unbilled: <strong>{filteredStats.unbilledCount}</strong>
                  </span>
                )}
              </div>

              <div className="text-[11px] font-semibold text-slate-500">
                Showing <strong className="text-slate-800">{filteredStats.total}</strong> of{" "}
                <strong className="text-slate-800">{data?.students?.length || 0}</strong> students
              </div>
            </div>
          </div>

          {/* Mobile Student Cards (visible on mobile screens only) */}
          <div className="md:hidden space-y-3">
            {isLoading ? (
              <div className="py-12 text-center text-slate-400 rounded-2xl border border-slate-200/90 bg-slate-50/40">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#1b74e4]" />
                <span className="text-xs">Loading student fee records for {monthLabel}...</span>
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs rounded-2xl border border-slate-200/90 bg-slate-50/40">
                No student fee records found matching filters.
              </div>
            ) : (
              filteredStudents.map((student) => {
                const phoneInfo = parseGuardianPhone(student.guardian_phone);
                const whatsappUrl = phoneInfo
                  ? buildWhatsAppUrl(student, monthLabel, phoneInfo.waDigits)
                  : null;

                return (
                  <div
                    key={student.id}
                    className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3"
                  >
                    {/* Header: Avatar, Name, ID, Class & Status Badge */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                          {student.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/players/${student.id}`}
                            className="font-bold text-sm text-slate-900 hover:text-[#1b74e4] transition-colors block truncate"
                          >
                            {student.name}
                          </Link>
                          <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500 mt-0.5">
                            <span className="font-mono font-semibold text-slate-600">{student.student_id}</span>
                            <span>·</span>
                            <span>Class {student.grade_class}</span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {student.payment_status === "paid" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <Check className="w-3 h-3 stroke-[3]" />
                            <span>Paid in Full</span>
                          </span>
                        )}
                        {student.payment_status === "partially_paid" && (
                          <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            Partially Paid
                          </span>
                        )}
                        {student.payment_status === "unpaid" && (
                          <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                            Unpaid
                          </span>
                        )}
                        {student.payment_status === "excess" && (
                          <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                            +₹{student.excess.toLocaleString("en-IN")} Excess
                          </span>
                        )}
                        {student.payment_status === "unbilled" && (
                          <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                            Unbilled
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Profile Details: Guardian & Sport/Programme */}
                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50/80 border border-slate-100 p-2.5 text-xs">
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">
                          Parent / Guardian
                        </span>
                        <span className="font-semibold text-slate-800 truncate block mt-0.5">
                          {student.guardian_name || "Not on file"}
                        </span>
                        <span className="text-[11px] text-slate-500 block truncate">
                          {phoneInfo ? phoneInfo.displayPhone : "No valid phone"}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">
                          Sport & Programme
                        </span>
                        <span className="font-bold text-slate-800 block truncate mt-0.5">
                          {student.sport_label}
                        </span>
                        <span className="text-[10px] text-slate-500 font-medium uppercase block">
                          Standard Batch
                        </span>
                      </div>
                    </div>

                    {/* Financial Breakdown: Monthly Fee, Received, Outstanding Balance */}
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Monthly Fee
                        </span>
                        {student.is_charged ? (
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className="font-mono text-sm font-black text-slate-900">
                              ₹{student.charge_amount.toLocaleString("en-IN")}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenEditCharge(student)}
                              className="p-0.5 text-slate-400 hover:text-[#1b74e4] rounded transition-colors cursor-pointer"
                              title="Edit individual student charge"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic block mt-0.5">
                            Unbilled
                          </span>
                        )}
                      </div>

                      <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-2.5">
                        <span className="text-[10px] uppercase font-bold text-emerald-700 block">
                          Received
                        </span>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="font-mono text-sm font-bold text-emerald-800">
                            ₹{student.total_paid.toLocaleString("en-IN")}
                          </span>
                          {student.payments?.length > 0 && (
                            <button
                              type="button"
                              onClick={() => handleOpenHistory(student)}
                              className="text-[10px] text-[#1b74e4] hover:underline font-semibold"
                              title="View payment receipts"
                            >
                              ({student.payments.length})
                            </button>
                          )}
                        </div>
                      </div>

                      <div
                        className={cn(
                          "rounded-xl border p-2.5",
                          student.outstanding > 0
                            ? "border-rose-200 bg-rose-50/80"
                            : "border-slate-200/80 bg-slate-50/60"
                        )}
                      >
                        <span
                          className={cn(
                            "text-[10px] uppercase font-bold block",
                            student.outstanding > 0 ? "text-rose-700" : "text-slate-400"
                          )}
                        >
                          Outstanding
                        </span>
                        <span
                          className={cn(
                            "font-mono text-sm font-black block mt-0.5",
                            student.outstanding > 0 ? "text-rose-700" : "text-slate-700"
                          )}
                        >
                          ₹{student.outstanding.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    {/* Prominent Contact Actions next to each other + Payment Action */}
                    <div className="space-y-2 pt-0.5">
                      <div className="grid grid-cols-2 gap-2">
                        {phoneInfo ? (
                          <a
                            href={phoneInfo.telHref}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 text-[#1b74e4] border border-blue-200/90 hover:bg-[#1b74e4] hover:text-white font-bold text-xs transition-all shadow-2xs"
                          >
                            <Phone className="w-3.5 h-3.5 shrink-0" />
                            <span>Call Parent</span>
                          </a>
                        ) : (
                          <span
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 font-semibold text-xs cursor-not-allowed"
                            title="No valid parent phone number on file"
                          >
                            <Phone className="w-3.5 h-3.5 shrink-0" />
                            <span>Call Unavailable</span>
                          </span>
                        )}

                        {whatsappUrl ? (
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#25D366]/15 text-[#15803d] border border-[#25D366]/40 hover:bg-[#25D366] hover:text-white font-bold text-xs transition-all shadow-2xs"
                          >
                            <WhatsAppIcon className="w-4 h-4 shrink-0" />
                            <span>WhatsApp</span>
                          </a>
                        ) : (
                          <span
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 font-semibold text-xs cursor-not-allowed"
                            title="No valid parent phone number on file"
                          >
                            <WhatsAppIcon className="w-4 h-4 shrink-0" />
                            <span>WhatsApp Unavailable</span>
                          </span>
                        )}
                      </div>

                      {student.is_charged ? (
                        <button
                          type="button"
                          onClick={() => handleOpenRecordPayment(student)}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Record Payment</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIsGenerateModalOpen(true)}
                          className="w-full py-2 rounded-xl border border-blue-200 bg-blue-50/50 text-xs text-[#1b74e4] hover:bg-blue-50 font-bold transition-colors cursor-pointer"
                        >
                          Generate First
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Student Table (preserved on md+ screens) */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200/90">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Student Athlete</th>
                  <th className="py-3 px-4">Sport & Programme</th>
                  <th className="py-3 px-4 text-right">Monthly Charge</th>
                  <th className="py-3 px-4 text-right">Payments Received</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#1b74e4]" />
                      <span>Loading student fee records for {monthLabel}...</span>
                    </td>
                  </tr>
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No student fee records found matching filters.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => {
                    const phoneInfo = parseGuardianPhone(student.guardian_phone);
                    const whatsappUrl = phoneInfo
                      ? buildWhatsAppUrl(student, monthLabel, phoneInfo.waDigits)
                      : null;

                    return (
                      <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                        {/* 1. Student Athlete */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                              {student.name.charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Link
                                  href={`/admin/players/${student.id}`}
                                  className="font-bold text-slate-900 hover:text-[#1b74e4] transition-colors"
                                >
                                  {student.name}
                                </Link>

                                {/* Quick Call & WhatsApp Buttons right after name */}
                                <div className="inline-flex items-center gap-1.5">
                                  {phoneInfo ? (
                                    <a
                                      href={phoneInfo.telHref}
                                      className="w-7 h-7 rounded-lg bg-blue-50 text-[#1b74e4] border border-blue-200/80 hover:bg-[#1b74e4] hover:text-white hover:border-[#1b74e4] hover:scale-105 transition-all shadow-2xs inline-flex items-center justify-center shrink-0"
                                      title={`Call ${student.guardian_name || student.name} (${phoneInfo.displayPhone})`}
                                      aria-label={`Call ${student.guardian_name || student.name}`}
                                    >
                                      <Phone className="w-3.5 h-3.5" />
                                    </a>
                                  ) : (
                                    <span
                                      className="w-7 h-7 rounded-lg bg-slate-100 text-slate-300 border border-slate-200/70 inline-flex items-center justify-center shrink-0 cursor-not-allowed"
                                      title="No guardian phone number on file"
                                    >
                                      <Phone className="w-3.5 h-3.5" />
                                    </span>
                                  )}

                                  {whatsappUrl ? (
                                    <a
                                      href={whatsappUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="w-7 h-7 rounded-lg bg-[#25D366]/10 text-[#16a34a] border border-[#25D366]/30 hover:bg-[#25D366] hover:text-white hover:border-[#25D366] hover:scale-105 transition-all shadow-2xs inline-flex items-center justify-center shrink-0"
                                      title={`WhatsApp ${student.guardian_name || student.name} (${phoneInfo.displayPhone})`}
                                      aria-label={`WhatsApp ${student.guardian_name || student.name}`}
                                    >
                                      <WhatsAppIcon className="w-3.5 h-3.5" />
                                    </a>
                                  ) : (
                                    <span
                                      className="w-7 h-7 rounded-lg bg-slate-100 text-slate-300 border border-slate-200/70 inline-flex items-center justify-center shrink-0 cursor-not-allowed"
                                      title="No guardian phone number on file"
                                    >
                                      <WhatsAppIcon className="w-3.5 h-3.5" />
                                    </span>
                                  )}
                                </div>
                              </div>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {student.student_id} · Gr {student.grade_class}
                                {student.guardian_name ? ` · ${student.guardian_name}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* 2. Sport & Programme */}
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-800 block">{student.sport_label}</span>
                          <span className="text-[10px] text-slate-400 font-medium uppercase">
                            Standard Batch
                          </span>
                        </td>

                        {/* 3. Monthly Charge */}
                        <td className="py-3.5 px-4 text-right">
                          {student.is_charged ? (
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              <span className="font-mono text-sm font-black text-slate-900">
                                ₹{student.charge_amount.toLocaleString("en-IN")}
                              </span>
                              {student.is_custom_fee && (
                                <span
                                  className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded font-bold"
                                  title={student.custom_reason || "Custom fee adjustment"}
                                >
                                  Custom
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleOpenEditCharge(student)}
                                className="p-1 text-slate-400 hover:text-[#1b74e4] rounded hover:bg-slate-100 transition-colors cursor-pointer"
                                title="Edit this individual student charge"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Not generated</span>
                          )}
                        </td>

                        {/* 4. Payments Received */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <span className="font-mono text-sm font-bold text-emerald-700">
                              ₹{student.total_paid.toLocaleString("en-IN")}
                            </span>
                            {student.payments?.length > 0 && (
                              <button
                                type="button"
                                onClick={() => handleOpenHistory(student)}
                                className="text-[10px] text-[#1b74e4] hover:underline font-semibold"
                                title="View payment receipts"
                              >
                                ({student.payments.length})
                              </button>
                            )}
                          </div>
                        </td>

                        {/* 5. Status Badge */}
                        <td className="py-3.5 px-4 text-center">
                          {student.payment_status === "paid" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <Check className="w-3 h-3 stroke-[3]" />
                              <span>Paid in Full</span>
                            </span>
                          )}
                          {student.payment_status === "partially_paid" && (
                            <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                              Due: ₹{student.outstanding.toLocaleString("en-IN")}
                            </span>
                          )}
                          {student.payment_status === "unpaid" && (
                            <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                              Due: ₹{student.outstanding.toLocaleString("en-IN")}
                            </span>
                          )}
                          {student.payment_status === "excess" && (
                            <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                              +₹{student.excess.toLocaleString("en-IN")} Excess
                            </span>
                          )}
                          {student.payment_status === "unbilled" && (
                            <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                              Unbilled
                            </span>
                          )}
                        </td>

                        {/* 6. Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {student.is_charged && (
                              <button
                                type="button"
                                onClick={() => handleOpenRecordPayment(student)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                <span>Record Payment</span>
                              </button>
                            )}

                            {!student.is_charged && (
                              <button
                                type="button"
                                onClick={() => setIsGenerateModalOpen(true)}
                                className="text-xs text-[#1b74e4] hover:underline font-bold"
                              >
                                Generate First
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: EDIT STANDARD FEE (Section A)                                    */}
      {/* ========================================================================= */}
      {editingStandardFee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xl">
                  {editingStandardFee.sport === "football" ? "⚽" : editingStandardFee.sport === "khokho" ? "🏃" : "🏊"}
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Edit {editingStandardFee.label} Standard Fee
                </h3>
              </div>
              <button
                onClick={() => setEditingStandardFee(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              This amount will be used as the standard rate when generating future monthly fee demands for {editingStandardFee.label} Standard Batch athletes. Previously generated charges will not be altered.
            </p>

            <form onSubmit={handleSaveStandardFee} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5 tracking-wider">
                  Standard Monthly Fee (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm pointer-events-none">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    required
                    value={standardFeeAmount}
                    onChange={(e) => setStandardFeeAmount(e.target.value)}
                    className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-black text-lg focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingStandardFee(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingStandardFee}
                  className="px-5 py-2.5 rounded-xl bg-[#1b74e4] hover:bg-[#155fc0] text-white text-xs font-bold transition-all cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
                >
                  {isSubmittingStandardFee ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>Save Standard Fee</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: GENERATE MONTHLY CHARGES CONFIRMATION (Section B)                */}
      {/* ========================================================================= */}
      {isGenerateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 space-y-5 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1b74e4] flex items-center justify-center font-bold">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Generate Monthly Fees for {monthLabel}
                  </h3>
                  <p className="text-xs text-slate-500">Standard batch athlete billing run</p>
                </div>
              </div>
              <button
                onClick={() => setIsGenerateModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div className="flex justify-between font-medium">
                <span>Eligible Standard Athletes:</span>
                <span className="font-bold text-slate-900">{projection.total_eligible_students} athletes</span>
              </div>
              <div className="flex justify-between font-medium">
                <span>100% Scholarship Athletes:</span>
                <span className="text-purple-700 font-bold">Excluded automatically</span>
              </div>
              <div className="flex justify-between font-medium">
                <span>Total Projected Billing:</span>
                <span className="font-mono font-bold text-[#1b74e4]">₹{projection.total_projected_revenue.toLocaleString("en-IN")}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 text-[11px] text-slate-500">
                • Charges are created individually in the database.<br />
                • Duplicate charges for students already billed this month will be skipped safely.<br />
                • You will be able to edit individual student amounts immediately after generation.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsGenerateModalOpen(false)}
                className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleGenerateMonthlyCharges}
                disabled={isGeneratingCharges}
                className="px-5 py-2.5 rounded-xl bg-[#1b74e4] hover:bg-[#155fc0] text-white text-xs font-bold transition-all cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
              >
                {isGeneratingCharges ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Charges...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Monthly Fees</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: EDIT INDIVIDUAL MONTHLY CHARGE (Section B/C)                      */}
      {/* ========================================================================= */}
      {editingChargeStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Edit Individual Monthly Fee</h3>
                  <p className="text-xs text-slate-500">{editingChargeStudent.name} · {monthLabel}</p>
                </div>
              </div>
              <button
                onClick={() => setEditingChargeStudent(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Standard Sport Fee:</span>
                <span className="font-mono font-bold text-slate-700">₹{editingChargeStudent.standard_rate?.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payments Recorded so far:</span>
                <span className="font-mono font-bold text-emerald-700">₹{editingChargeStudent.total_paid?.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <form onSubmit={handleSaveIndividualCharge} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5 tracking-wider">
                  Revised Monthly Fee (₹) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm pointer-events-none">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    required
                    value={customChargeAmount}
                    onChange={(e) => setCustomChargeAmount(e.target.value)}
                    className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-mono font-black text-lg focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5 tracking-wider">
                  Reason for Adjustment <span className="text-slate-400 font-normal lowercase">(optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Late admission - joined mid-month"
                  value={customChargeReason}
                  onChange={(e) => setCustomChargeReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#258cf4]/20 focus:border-[#258cf4]"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-100 text-[11px] text-blue-900 leading-relaxed">
                This adjustment applies only to {editingChargeStudent.name} for {monthLabel}. Other students and standard sport rates will not be modified.
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingChargeStudent(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCustomCharge}
                  className="px-5 py-2.5 rounded-xl bg-[#1b74e4] hover:bg-[#155fc0] text-white text-xs font-bold transition-all cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
                >
                  {isSubmittingCustomCharge ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>Save Adjusted Fee</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: RECORD PAYMENT DIALOG (Standardized Component)                   */}
      {/* ========================================================================= */}
      <RecordPaymentDialog
        isOpen={isPaymentDialogOpen}
        onClose={() => setIsPaymentDialogOpen(false)}
        student={paymentTargetStudent}
        billingMonth={selectedMonth}
        onPaymentSuccess={handlePaymentSuccess}
      />

      {/* ========================================================================= */}
      {/* MODAL 5: PAYMENT TRANSACTIONS / HISTORY VIEWER                            */}
      {/* ========================================================================= */}
      {isHistoryModalOpen && historyTargetStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Payment History</h3>
                  <p className="text-xs text-slate-500">{historyTargetStudent.name} · {monthLabel}</p>
                </div>
              </div>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {historyTargetStudent.payments && historyTargetStudent.payments.length > 0 ? (
                historyTargetStudent.payments.map((p, idx) => (
                  <div
                    key={p.id || idx}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{p.receipt_number || "Receipt On File"}</span>
                        <span className="px-2 py-0.5 rounded uppercase font-bold text-[10px] bg-white border border-slate-200 text-slate-700">
                          {p.payment_method}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Date: {p.received_on} {p.reference_number ? `· Ref: ${p.reference_number}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="font-mono text-sm font-black text-emerald-700 block">
                          ₹{Number(p.amount).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setViewingReceipt({
                            payment: p,
                            student: historyTargetStudent,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs transition-colors cursor-pointer border border-emerald-200"
                        title="View and print official receipt"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print</span>
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-6 text-center text-xs text-slate-400">
                  No payments recorded yet for this month.
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 6: Official Receipt Viewer Modal */}
      {viewingReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setViewingReceipt(null)}
        >
          <div
            className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[94vh] overflow-y-auto flex flex-col p-4 sm:p-6 space-y-4 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="no-print flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-700 flex items-center justify-center">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Official Fee Receipt</h3>
                  <p className="text-xs text-slate-500 font-medium">Standard A4 printable receipt</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printReceipt("lips-official-receipt-print")}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-colors shadow-sm cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewingReceipt(null)}
                  className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto bg-slate-100/80 p-3 sm:p-6 rounded-2xl flex justify-center border border-slate-200/80">
              <div className="shadow-xl bg-white border border-slate-200">
                <ReceiptTemplate
                  student={{
                    studentName: viewingReceipt.student?.name,
                    className: viewingReceipt.student?.grade_class,
                    sport: viewingReceipt.student?.primary_sport || viewingReceipt.student?.sport_label,
                    programme: viewingReceipt.student?.program || "Special Training Programme",
                  }}
                  receiptNumber={viewingReceipt.payment?.receipt_number || "LIPS-RCP-ON-FILE"}
                  admissionFee={0}
                  payment={{
                    paymentStatus: "Paid",
                    paymentDate: viewingReceipt.payment?.received_on || viewingReceipt.payment?.payment_date,
                    monthlyFee: viewingReceipt.student?.charge_amount || viewingReceipt.payment?.amount,
                    amountPaid: viewingReceipt.payment?.amount,
                    balanceDue: 0,
                    sport: viewingReceipt.student?.primary_sport || viewingReceipt.student?.sport_label,
                    programme: "Special Training Programme",
                  }}
                  logoUrl="/lips-logo.png"
                  signatureUrl="/signature.png"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setViewingReceipt(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function FeesManagementPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#1b74e4]" />
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Loading Fee Ledger...</p>
          </div>
        </div>
      }
    >
      <FeesManagementContent />
    </Suspense>
  );
}
