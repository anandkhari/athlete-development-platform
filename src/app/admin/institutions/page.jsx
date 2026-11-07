"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import {
  Building2,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  X,
  Edit2,
  Eye,
  Power,
  RefreshCw,
  Loader2,
  Mail,
  Phone,
  MapPin,
  School,
  Trophy,
  Activity,
  Layers,
  ArrowUpDown,
  Sparkles,
  UploadCloud,
  ImageIcon,
  Trash2
} from "lucide-react";
import {
  fetchInstitutions,
  createInstitution,
  updateInstitution,
  deactivateInstitution,
  reactivateInstitution,
  calculateInstitutionMetrics,
  generateCodeFromName,
  uploadInstitutionLogo,
  INSTITUTION_TYPES,
  INSTITUTION_STATUSES,
} from "@/lib/institutions";
import { cn } from "@/lib/utils";

export default function InstitutionsPage() {
  const [institutions, setInstitutions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create"); // "create" | "edit"
  const [currentInstitution, setCurrentInstitution] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [notification, setNotification] = useState(null); // { type: 'success' | 'error', message: string }

  // Deactivate Confirm Modal
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [isDeactivating, setIsDeactivating] = useState(false);

  // Logo Upload State
  const logoInputRef = useRef(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState("");

  const handleLogoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingLogo(true);
    setLogoUploadError("");

    const { publicUrl, error } = await uploadInstitutionLogo(file);
    if (error) {
      setLogoUploadError(error);
    } else if (publicUrl) {
      setFormData((prev) => ({ ...prev, logo_url: publicUrl }));
    }
    setIsUploadingLogo(false);
  };

  // Form Fields State
  const initialFormState = {
    institution_code: "",
    name: "",
    institution_type: "school",
    contact_email: "",
    contact_phone: "",
    address_line: "",
    city: "",
    district: "",
    state: "",
    postal_code: "",
    country: "India",
    logo_url: "",
    status: "active",
  };
  const [formData, setFormData] = useState(initialFormState);

  // Load Data
  const loadData = async (showLoading = false) => {
    if (showLoading) setIsLoading(true);
    const { data, error } = await fetchInstitutions();
    if (error) {
      setNotification({ type: "error", message: `Failed to load institutions: ${error}` });
    } else {
      setInstitutions(data || []);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    let isMounted = true;
    async function init() {
      const { data, error } = await fetchInstitutions();
      if (!isMounted) return;
      if (error) {
        setNotification({ type: "error", message: `Failed to load institutions: ${error}` });
      } else {
        setInstitutions(data || []);
      }
      setIsLoading(false);
    }
    init();
    return () => {
      isMounted = false;
    };
  }, []);

  // Compute Metrics
  const metrics = useMemo(() => calculateInstitutionMetrics(institutions), [institutions]);

  // Filter & Search Logic
  const filteredInstitutions = useMemo(() => {
    return institutions.filter((inst) => {
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !term ||
        inst.name?.toLowerCase().includes(term) ||
        inst.institution_code?.toLowerCase().includes(term) ||
        inst.city?.toLowerCase().includes(term) ||
        inst.state?.toLowerCase().includes(term);

      const matchesType = typeFilter === "all" || inst.institution_type === typeFilter;
      const matchesStatus = statusFilter === "all" || inst.status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [institutions, searchTerm, typeFilter, statusFilter]);

  // Open Create Modal
  const handleOpenCreate = () => {
    setModalMode("create");
    setCurrentInstitution(null);
    setFormData(initialFormState);
    setFormError("");
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (inst) => {
    setModalMode("edit");
    setCurrentInstitution(inst);
    setFormData({
      institution_code: inst.institution_code || "",
      name: inst.name || "",
      institution_type: inst.institution_type || "school",
      contact_email: inst.contact_email || "",
      contact_phone: inst.contact_phone || "",
      address_line: inst.address_line || "",
      city: inst.city || "",
      district: inst.district || "",
      state: inst.state || "",
      postal_code: inst.postal_code || "",
      country: inst.country || "India",
      logo_url: inst.logo_url || "",
      status: inst.status || "active",
    });
    setFormError("");
    setIsModalOpen(true);
  };

  // Handle Name input change with automatic code generation
  const handleNameChange = (newName) => {
    if (modalMode === "create") {
      const isAutoOrEmpty = !formData.institution_code || formData.isCodeAutoGenerated !== false;
      const autoCode = isAutoOrEmpty ? generateCodeFromName(newName) : formData.institution_code;
      setFormData((prev) => ({
        ...prev,
        name: newName,
        institution_code: autoCode,
        isCodeAutoGenerated: isAutoOrEmpty,
      }));
    } else {
      setFormData((prev) => ({ ...prev, name: newName }));
    }
  };

  // Handle Form Submit
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    // Client Validation
    if (!formData.name.trim()) {
      setFormError("Institution Name is required.");
      return;
    }

    // Auto-generate code if omitted or blank
    const finalCode = formData.institution_code?.trim() || generateCodeFromName(formData.name);
    const submissionPayload = {
      ...formData,
      institution_code: finalCode,
    };
    delete submissionPayload.isCodeAutoGenerated;

    setIsSubmitting(true);

    if (modalMode === "create") {
      const { data, error } = await createInstitution(submissionPayload);
      if (error) {
        setFormError(error);
        setIsSubmitting(false);
        return;
      }
      setNotification({ type: "success", message: `Institution "${data.name}" created successfully!` });
    } else {
      const { data, error } = await updateInstitution(currentInstitution.id, submissionPayload);
      if (error) {
        setFormError(error);
        setIsSubmitting(false);
        return;
      }
      setNotification({ type: "success", message: `Institution "${data.name}" updated successfully!` });
    }

    setIsSubmitting(false);
    setIsModalOpen(false);
    loadData();
  };

  // Handle Status Toggle (Deactivate / Reactivate)
  const handleConfirmToggleStatus = async () => {
    if (!deactivateTarget) return;
    setIsDeactivating(true);

    const isCurrentlyActive = deactivateTarget.status === "active";
    const actionFn = isCurrentlyActive ? deactivateInstitution : reactivateInstitution;

    const { error } = await actionFn(deactivateTarget.id);
    if (error) {
      setNotification({
        type: "error",
        message: `Failed to ${isCurrentlyActive ? "deactivate" : "reactivate"}: ${error}`,
      });
    } else {
      setNotification({
        type: "success",
        message: `Institution "${deactivateTarget.name}" is now ${isCurrentlyActive ? "inactive" : "active"}.`,
      });
      loadData();
    }

    setIsDeactivating(false);
    setDeactivateTarget(null);
  };

  // Helper formatting type labels
  const getTypeBadge = (type) => {
    switch (type) {
      case "school":
        return { label: "School", color: "bg-blue-50 text-blue-700 border-blue-200" };
      case "sports_academy":
        return { label: "Sports Academy", color: "bg-emerald-50 text-emerald-700 border-emerald-200" };
      case "sports_club":
        return { label: "Sports Club", color: "bg-purple-50 text-purple-700 border-purple-200" };
      default:
        return { label: "Other", color: "bg-slate-50 text-slate-700 border-slate-200" };
    }
  };

  return (
    <div className="flex-1 p-4 sm:p-7 lg:p-8 bg-[#f4f7fc] min-h-screen font-sans overflow-y-auto">
      {/* Toast Notification */}
      {notification && (
        <div
          className={cn(
            "fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl border shadow-xl transition-all animate-in fade-in slide-in-from-top-4",
            notification.type === "success"
              ? "bg-slate-900 text-white border-slate-800 shadow-slate-900/20"
              : "bg-rose-900 text-rose-100 border-rose-800 shadow-rose-900/20"
          )}
        >
          {notification.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span className="text-sm font-medium">{notification.message}</span>
          <button
            onClick={() => setNotification(null)}
            className="ml-2 hover:opacity-80 transition-opacity p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 pb-2 border-b border-slate-200/60">
        <div>
          <div className="flex items-center gap-3 mb-1 flex-wrap">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-[#258cf4] flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-950 tracking-tight">
              Settings & Institutions
            </h1>
            <span className="rounded-full bg-blue-50 text-[#258cf4] border border-blue-200/60 px-2.5 py-0.5 text-[11px] font-bold">
              LIPS-37
            </span>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm font-medium">
            Configure, manage, and monitor schools, academies, and athletic organizations
          </p>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <button
            onClick={loadData}
            title="Refresh Institutions"
            className="p-2.5 bg-white border border-slate-200/90 hover:bg-slate-50 text-slate-600 rounded-2xl transition-all shadow-2xs cursor-pointer"
          >
            <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin text-[#258cf4]")} />
          </button>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 bg-[#1b74e4] hover:bg-[#155fc0] text-white px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all shadow-sm shadow-[#1b74e4]/20 active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Institution</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-slate-900">{metrics.total}</span>
            <Building2 className="w-5 h-5 text-slate-400" />
          </div>
          <span className="text-[11px] text-slate-400 mt-1">All organizations</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Active</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-emerald-600">{metrics.active}</span>
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
          </div>
          <span className="text-[11px] text-slate-400 mt-1">Live in system</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Inactive</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-slate-600">{metrics.inactive}</span>
            <Power className="w-4 h-4 text-slate-400" />
          </div>
          <span className="text-[11px] text-slate-400 mt-1">Safely archived</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider">Schools</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-blue-600">{metrics.schools}</span>
            <School className="w-5 h-5 text-blue-400" />
          </div>
          <span className="text-[11px] text-slate-400 mt-1">Academic partners</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-semibold text-purple-700 uppercase tracking-wider">Academies</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-purple-600">{metrics.academies}</span>
            <Trophy className="w-5 h-5 text-purple-400" />
          </div>
          <span className="text-[11px] text-slate-400 mt-1">Sports academies</span>
        </div>
      </div>

      {/* Controls Bar (Search & Filter) */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs mb-6 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, code, or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-800 transition-all placeholder:text-slate-400"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-medium text-slate-500 hidden sm:inline">Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Types</option>
              {INSTITUTION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 hidden sm:inline">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-700 focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-16 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-500 mb-3" />
            <p className="text-sm font-medium">Loading registered institutions...</p>
          </div>
        ) : filteredInstitutions.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
              <Building2 className="w-8 h-8 stroke-[1.5]" />
            </div>
            <h3 className="text-base font-bold text-slate-800">No institutions found</h3>
            <p className="text-xs text-slate-500 max-w-sm mt-1 mb-5">
              {searchTerm || typeFilter !== "all" || statusFilter !== "all"
                ? "Try adjusting your search criteria or filters to find what you are looking for."
                : "No institutions have been registered in Supabase yet. Get started by adding your first one!"}
            </p>
            {searchTerm || typeFilter !== "all" || statusFilter !== "all" ? (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setTypeFilter("all");
                  setStatusFilter("all");
                }}
                className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
              >
                Clear all filters
              </button>
            ) : (
              <button
                onClick={handleOpenCreate}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add First Institution
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-4 px-6">Code</th>
                  <th className="py-4 px-6">Institution</th>
                  <th className="py-4 px-6">Type</th>
                  <th className="py-4 px-6">Location</th>
                  <th className="py-4 px-6">Contact Details</th>
                  <th className="py-4 px-6 text-center">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredInstitutions.map((inst) => {
                  const typeBadge = getTypeBadge(inst.institution_type);
                  const isActive = inst.status === "active";

                  return (
                    <tr
                      key={inst.id}
                      className="hover:bg-slate-50/60 transition-colors group"
                    >
                      {/* Code */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className="font-mono text-xs font-bold px-2.5 py-1 bg-slate-100 text-slate-800 rounded-md border border-slate-200">
                          {inst.institution_code}
                        </span>
                      </td>

                      {/* Name & Logo */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          {inst.logo_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={inst.logo_url}
                              alt={inst.name}
                              className="w-9 h-9 rounded-xl object-cover border border-slate-200"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 text-emerald-700 flex items-center justify-center font-bold text-xs uppercase">
                              {inst.name?.slice(0, 2) || "IN"}
                            </div>
                          )}
                          <div>
                            <Link
                              href={`/admin/institutions/${inst.id}`}
                              className="font-bold text-slate-900 hover:text-emerald-600 transition-colors"
                            >
                              {inst.name}
                            </Link>
                            <p className="text-xs text-slate-400 mt-0.5">
                              Registered: {new Date(inst.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Type Badge */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
                            typeBadge.color
                          )}
                        >
                          {typeBadge.label}
                        </span>
                      </td>

                      {/* Location */}
                      <td className="py-4 px-6 text-slate-600 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-xs">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>
                            {[inst.city, inst.state, inst.country].filter(Boolean).join(", ") || "—"}
                          </span>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="py-4 px-6 text-slate-600 text-xs">
                        <div className="space-y-1">
                          {inst.contact_email && (
                            <div className="flex items-center gap-1.5 text-slate-600">
                              <Mail className="w-3 h-3 text-slate-400" />
                              <span className="truncate max-w-[160px]">{inst.contact_email}</span>
                            </div>
                          )}
                          {inst.contact_phone && (
                            <div className="flex items-center gap-1.5 text-slate-600">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span>{inst.contact_phone}</span>
                            </div>
                          )}
                          {!inst.contact_email && !inst.contact_phone && (
                            <span className="text-slate-400">—</span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6 text-center whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold",
                            isActive
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          )}
                        >
                          <span
                            className={cn(
                              "w-1.5 h-1.5 rounded-full",
                              isActive ? "bg-emerald-500" : "bg-slate-400"
                            )}
                          ></span>
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/institutions/${inst.id}`}
                            title="View Details"
                            className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => handleOpenEdit(inst)}
                            title="Edit Institution"
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeactivateTarget(inst)}
                            title={isActive ? "Deactivate Institution" : "Reactivate Institution"}
                            className={cn(
                              "p-1.5 rounded-lg transition-colors",
                              isActive
                                ? "text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                : "text-slate-400 hover:text-emerald-600 hover:bg-emerald-50"
                            )}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-8 my-8 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-500/10 text-emerald-600 rounded-xl">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {modalMode === "create" ? "Add New Institution" : "Edit Institution"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {modalMode === "create"
                      ? "Register a new school, club, or sports academy in Supabase."
                      : `Update details for ${currentInstitution?.name}.`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              {/* Row 1: Name & Code */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Institution Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. St. Xavier's High School"
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      Code
                      <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Auto
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const newCode = generateCodeFromName(formData.name || "LIPS");
                        setFormData((prev) => ({
                          ...prev,
                          institution_code: newCode,
                          isCodeAutoGenerated: true,
                        }));
                      }}
                      title="Generate new code"
                      className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors"
                    >
                      <Sparkles className="w-3 h-3" />
                      New
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Auto-generated"
                    value={formData.institution_code}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        institution_code: e.target.value.toUpperCase(),
                        isCodeAutoGenerated: false,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                  <span className="text-[10px] text-slate-400">Auto-filled from name</span>
                </div>
              </div>

              {/* Row 2: Type & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Institution Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.institution_type}
                    onChange={(e) => setFormData({ ...formData, institution_type: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-emerald-500"
                  >
                    {INSTITUTION_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Row 3: Contacts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Contact Email</label>
                  <input
                    type="email"
                    placeholder="admin@school.edu"
                    value={formData.contact_email}
                    onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={formData.contact_phone}
                    onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Row 4: Address */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Address Line</label>
                <input
                  type="text"
                  placeholder="Street / Campus Address"
                  value={formData.address_line}
                  onChange={(e) => setFormData({ ...formData, address_line: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              {/* Row 5: City, District, State */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Mumbai"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">District</label>
                  <input
                    type="text"
                    placeholder="e.g. Mumbai City"
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    placeholder="e.g. Maharashtra"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Row 6: Postal Code & Country */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Postal Code</label>
                  <input
                    type="text"
                    placeholder="e.g. 400001"
                    value={formData.postal_code}
                    onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Country</label>
                  <input
                    type="text"
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Row 7: Device Logo Upload */}
              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200">
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Institution Logo / Emblem
                </label>
                
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Preview Avatar */}
                  <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center overflow-hidden shrink-0">
                    {formData.logo_url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={formData.logo_url}
                        alt="Logo preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-slate-300 flex flex-col items-center">
                        <ImageIcon className="w-6 h-6 stroke-[1.5]" />
                        <span className="text-[9px] uppercase font-bold text-slate-400 mt-0.5">No Logo</span>
                      </div>
                    )}
                  </div>

                  {/* Actions & Hidden File Input */}
                  <div className="flex-1 space-y-1.5">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                      onChange={handleLogoFileChange}
                      className="hidden"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isUploadingLogo}
                        onClick={() => logoInputRef.current?.click()}
                        className="flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-xs transition-colors"
                      >
                        {isUploadingLogo ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                        ) : (
                          <UploadCloud className="w-3.5 h-3.5 text-emerald-600" />
                        )}
                        {isUploadingLogo ? "Uploading to Supabase..." : "Upload from Device"}
                      </button>

                      {formData.logo_url && (
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, logo_url: "" }))}
                          className="flex items-center gap-1.5 px-3 py-2 text-rose-600 hover:bg-rose-50 border border-transparent rounded-xl text-xs font-semibold transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400">
                      Supports PNG, JPG, WebP, SVG up to 5MB. Stored securely in Supabase Storage.
                    </p>

                    {logoUploadError && (
                      <p className="text-xs text-rose-600 font-medium">{logoUploadError}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="pt-6 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 text-slate-600 hover:text-slate-800 text-sm font-semibold rounded-xl hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-5 py-2.5 text-sm font-semibold rounded-xl shadow-sm transition-all"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {modalMode === "create" ? "Create Institution" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEACTIVATE CONFIRMATION MODAL */}
      {deactivateTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-7 animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-slate-900">
              {deactivateTarget.status === "active" ? "Deactivate Institution?" : "Reactivate Institution?"}
            </h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              {deactivateTarget.status === "active" ? (
                <>
                  Are you sure you want to deactivate{" "}
                  <span className="font-bold text-slate-800">{deactivateTarget.name}</span>?
                  <br />
                  <br />
                  <span className="text-slate-500">
                    <strong>Note:</strong> This will safely mark the institution as inactive. All historical
                    data, associated student player records, coach profiles, and training logs are{" "}
                    <strong>preserved permanently</strong> and will not be deleted.
                  </span>
                </>
              ) : (
                <>
                  Reactivating will restore{" "}
                  <span className="font-bold text-slate-800">{deactivateTarget.name}</span> to the active
                  directory for scheduling sessions and player assignments.
                </>
              )}
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeactivateTarget(null)}
                className="px-4 py-2.5 text-slate-600 hover:text-slate-800 text-sm font-medium rounded-xl hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmToggleStatus}
                disabled={isDeactivating}
                className={cn(
                  "flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl text-white transition-all shadow-sm",
                  deactivateTarget.status === "active"
                    ? "bg-amber-600 hover:bg-amber-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                )}
              >
                {isDeactivating && <Loader2 className="w-4 h-4 animate-spin" />}
                {deactivateTarget.status === "active" ? "Confirm Deactivation" : "Reactivate Now"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
