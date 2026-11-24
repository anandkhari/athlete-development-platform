"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Building2,
  ArrowLeft,
  MapPin,
  Mail,
  Phone,
  Calendar,
  Users,
  Shield,
  Edit2,
  Power,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  School,
  Trophy,
  ExternalLink,
  UserCheck,
  UploadCloud,
  ImageIcon,
  Trash2
} from "lucide-react";
import {
  fetchInstitutionById,
  updateInstitution,
  deactivateInstitution,
  reactivateInstitution,
  uploadInstitutionLogo,
  INSTITUTION_TYPES,
} from "@/lib/institutions";
import { cn } from "@/lib/utils";

export default function InstitutionDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id;

  const [institution, setInstitution] = useState(null);
  const [players, setPlayers] = useState([]);
  const [coaches, setCoaches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [notification, setNotification] = useState(null);

  // Edit Modal State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [formData, setFormData] = useState({});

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

  useEffect(() => {
    if (!id) return;

    const loadDetails = async () => {
      setIsLoading(true);
      const { data, error } = await fetchInstitutionById(id);

      if (error || !data) {
        setNotification({ type: "error", message: error || "Institution not found" });
        setIsLoading(false);
        return;
      }

      setInstitution(data);
      setFormData(data);

      // Fetch linked players and coaches strictly via authenticated admin API routes
      try {
        const [playersRes, coachesRes] = await Promise.all([
          fetch(`/api/admin/players?school_id=${encodeURIComponent(id)}`, { cache: "no-store" }),
          fetch(`/api/admin/coaches?school_id=${encodeURIComponent(id)}`, { cache: "no-store" }),
        ]);
        if (playersRes.ok) {
          const pJson = await playersRes.json();
          setPlayers(pJson.data || []);
        }
        if (coachesRes.ok) {
          const cJson = await coachesRes.json();
          setCoaches(cJson.data || []);
        }
      } catch (e) {
        console.error("Failed to fetch linked records:", e);
      }

      setIsLoading(false);
    };

    loadDetails();
  }, [id]);

  const handleToggleStatus = async () => {
    if (!institution) return;
    setIsUpdating(true);
    const newStatus = institution.status === "active" ? "inactive" : "active";
    const actionFn = newStatus === "active" ? reactivateInstitution : deactivateInstitution;

    const { data, error } = await actionFn(institution.id);
    if (error) {
      setNotification({ type: "error", message: `Failed to update status: ${error}` });
    } else {
      setInstitution(data);
      setNotification({
        type: "success",
        message: `Institution is now ${newStatus}.`,
      });
    }
    setIsUpdating(false);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setIsUpdating(true);
    const { data, error } = await updateInstitution(institution.id, formData);
    if (error) {
      setNotification({ type: "error", message: error });
    } else {
      setInstitution(data);
      setIsEditOpen(false);
      setNotification({ type: "success", message: "Institution updated successfully!" });
    }
    setIsUpdating(false);
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500 mb-3" />
        <p className="text-sm font-medium text-slate-500">Loading institution details...</p>
      </div>
    );
  }

  if (!institution) {
    return (
      <div className="flex-1 p-8 bg-slate-50 min-h-screen flex flex-col items-center justify-center">
        <div className="p-4 bg-rose-50 text-rose-700 rounded-2xl border border-rose-200 text-center max-w-md">
          <AlertTriangle className="w-8 h-8 mx-auto text-rose-500 mb-2" />
          <h2 className="text-lg font-bold">Institution Not Found</h2>
          <p className="text-xs text-rose-600 mt-1 mb-4">
            The requested institution ID could not be loaded from Supabase.
          </p>
          <Link
            href="/admin/institutions"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-800 px-4 py-2 rounded-xl hover:bg-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Institutions
          </Link>
        </div>
      </div>
    );
  }

  const isActive = institution.status === "active";

  return (
    <div className="flex-1 p-4 sm:p-7 lg:p-8 bg-[#f4f7fc] min-h-screen font-sans overflow-y-auto">
      {/* Toast Notification */}
      {notification && (
        <div
          className={cn(
            "fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl border shadow-lg transition-all",
            notification.type === "success"
              ? "bg-emerald-900 text-emerald-100 border-emerald-700"
              : "bg-rose-900 text-rose-100 border-rose-700"
          )}
        >
          {notification.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span className="text-sm font-medium">{notification.message}</span>
        </div>
      )}

      {/* Back Link */}
      <div className="mb-6">
        <Link
          href="/admin/institutions"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Institutions Directory
        </Link>
      </div>

      {/* Main Profile Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 sm:p-8 mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-5">
            {institution.logo_url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={institution.logo_url}
                alt={institution.name}
                className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-xs"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 text-emerald-700 flex items-center justify-center font-bold text-xl uppercase">
                {institution.name?.slice(0, 2) || "IN"}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  {institution.name}
                </h1>
                <span className="font-mono text-xs font-bold px-2.5 py-0.5 bg-slate-100 text-slate-700 rounded-md border border-slate-200">
                  {institution.institution_code}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold",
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
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {[institution.address_line, institution.city, institution.state, institution.postal_code, institution.country]
                  .filter(Boolean)
                  .join(", ") || "No address provided"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsEditOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-xs"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Edit Details
            </button>
            <button
              onClick={handleToggleStatus}
              disabled={isUpdating}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl text-white transition-all shadow-xs",
                isActive
                  ? "bg-amber-600 hover:bg-amber-700"
                  : "bg-emerald-600 hover:bg-emerald-700"
              )}
            >
              <Power className="w-3.5 h-3.5" />
              {isActive ? "Deactivate" : "Reactivate"}
            </button>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 pt-6 text-xs">
          <div>
            <span className="text-slate-400 uppercase font-semibold">Type</span>
            <p className="text-slate-800 font-bold text-sm mt-1 capitalize">
              {institution.institution_type?.replace("_", " ")}
            </p>
          </div>
          <div>
            <span className="text-slate-400 uppercase font-semibold">Contact Email</span>
            <p className="text-slate-800 font-bold text-sm mt-1 truncate">
              {institution.contact_email || "—"}
            </p>
          </div>
          <div>
            <span className="text-slate-400 uppercase font-semibold">Contact Phone</span>
            <p className="text-slate-800 font-bold text-sm mt-1">
              {institution.contact_phone || "—"}
            </p>
          </div>
          <div>
            <span className="text-slate-400 uppercase font-semibold">Registered Since</span>
            <p className="text-slate-800 font-bold text-sm mt-1">
              {new Date(institution.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      {/* Linked Records Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Linked Players */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">Registered Players</h2>
            </div>
            <span className="text-xs font-bold px-2.5 py-0.5 bg-slate-100 rounded-full text-slate-700">
              {players.length} Total
            </span>
          </div>

          {players.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs">
              No players currently mapped to this institution code.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {players.slice(0, 5).map((player) => (
                <div key={player.id} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-mono font-bold text-xs">
                      #{player.jersey_number || "—"}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{player.name}</p>
                      <span className="text-[11px] text-slate-400 font-medium">{player.position || "Player"}</span>
                    </div>
                  </div>
                  <Link
                    href={`/admin/players/${player.id}`}
                    className="text-xs font-medium text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                  >
                    View <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Linked Coaches */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">Assigned Coaches</h2>
            </div>
            <span className="text-xs font-bold px-2.5 py-0.5 bg-slate-100 rounded-full text-slate-700">
              {coaches.length} Total
            </span>
          </div>

          {coaches.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs">
              No coaching staff currently assigned to this institution.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {coaches.map((coach) => (
                <div key={coach.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{coach.name}</p>
                    <span className="text-[11px] text-slate-400 font-medium">{coach.email}</span>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 font-medium">
                    Coach
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* EDIT MODAL */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-xl bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-8 animate-in fade-in zoom-in-95">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Edit Institution Information</h3>
            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Institution Name</label>
                <input
                  type="text"
                  required
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Type</label>
                  <select
                    value={formData.institution_type || "school"}
                    onChange={(e) => setFormData({ ...formData, institution_type: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  >
                    {INSTITUTION_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={formData.status || "active"}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.contact_email || ""}
                    onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={formData.contact_phone || ""}
                    onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={formData.city || ""}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={formData.state || ""}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Postal Code</label>
                  <input
                    type="text"
                    value={formData.postal_code || ""}
                    onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>

              {/* Logo Upload Component */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <label className="block font-bold text-slate-700 mb-2">
                  Institution Logo / Emblem
                </label>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center overflow-hidden shrink-0">
                    {formData.logo_url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={formData.logo_url}
                        alt="Logo preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-slate-300 flex flex-col items-center">
                        <ImageIcon className="w-5 h-5 stroke-[1.5]" />
                        <span className="text-[8px] uppercase font-bold text-slate-400 mt-0.5">No Logo</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-1">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                      onChange={handleLogoFileChange}
                      className="hidden"
                    />

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isUploadingLogo}
                        onClick={() => logoInputRef.current?.click()}
                        className="flex items-center gap-2 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-xs transition-colors"
                      >
                        {isUploadingLogo ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                        ) : (
                          <UploadCloud className="w-3.5 h-3.5 text-emerald-600" />
                        )}
                        {isUploadingLogo ? "Uploading..." : "Upload from Device"}
                      </button>

                      {formData.logo_url && (
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, logo_url: "" }))}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 border border-transparent rounded-xl text-xs font-semibold transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                          Remove
                        </button>
                      )}
                    </div>

                    <p className="text-[10px] text-slate-400">PNG, JPG, WebP, SVG up to 5MB</p>
                    {logoUploadError && <p className="text-xs text-rose-600">{logoUploadError}</p>}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 text-slate-600 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-semibold text-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
