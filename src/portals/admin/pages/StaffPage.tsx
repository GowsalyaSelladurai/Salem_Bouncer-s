"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Modal from "@/components/shared/Modal";
import { clearBookingCatalogCache } from "@/lib/api/booking-client";
import {
  ADMIN_CACHE_KEYS,
  fetchAdminCached,
  invalidateAdminCache,
  peekAdminCache,
} from "@/lib/api/client";
import PackagesManager from "@/portals/admin/components/staff/PackagesManager";
import type { AdminStaffItem, AdminStaffListData, PublicServiceItem } from "@/types/booking-api";
import type { ApiResponse } from "@/types/enquiry-api";
import { cn } from "@/utils/cn";
import { inr } from "@/utils/format";

interface StaffFormState {
  displayName: string;
  code: string;
  serviceCategory: string;
  gender: "Male" | "Female" | "Other";
  heightCm: string;
  weightKg: string;
  experienceYears: string;
  specialization: string;
  languages: string;
  location: string;
  description: string;
  consultancyPriceInr: string;
  isAvailableForConsultancy: boolean;
  isActive: boolean;
  internalSalaryInr: string;
  commissionPercentOverride: string;
  serviceIds: string[];
}

function emptyForm(services: PublicServiceItem[]): StaffFormState {
  return {
    displayName: "",
    code: "",
    serviceCategory: services[0]?.name ?? "Event Security",
    gender: "Male",
    heightCm: "180",
    weightKg: "80",
    experienceYears: "3",
    specialization: "",
    languages: "Tamil, English",
    location: "Salem",
    description: "",
    consultancyPriceInr: "",
    isAvailableForConsultancy: true,
    isActive: true,
    internalSalaryInr: "",
    commissionPercentOverride: "",
    serviceIds: [],
  };
}

function isProfileIncomplete(item: AdminStaffItem): boolean {
  return (
    item.weightKg === null ||
    !item.specialization?.trim() ||
    !item.languages?.trim() ||
    !item.location?.trim()
  );
}

function formFromItem(item: AdminStaffItem): StaffFormState {
  const gender = item.gender === "Female" || item.gender === "Other" ? item.gender : "Male";
  return {
    displayName: item.displayName,
    code: item.code,
    serviceCategory: item.serviceCategory,
    gender,
    heightCm: String(item.heightCm),
    weightKg: item.weightKg !== null ? String(item.weightKg) : "",
    experienceYears: String(item.experienceYears),
    specialization: item.specialization ?? "",
    languages: item.languages ?? "",
    location: item.location ?? "",
    description: item.description ?? "",
    consultancyPriceInr: item.consultancyPriceInr !== null ? String(item.consultancyPriceInr) : "",
    isAvailableForConsultancy: item.isAvailableForConsultancy,
    isActive: item.isActive,
    internalSalaryInr: item.internalSalaryInr !== null ? String(item.internalSalaryInr) : "",
    commissionPercentOverride:
      item.commissionPercentOverride !== null ? String(item.commissionPercentOverride) : "",
    serviceIds: item.services.map((s) => s.id),
  };
}

export default function StaffAdminPage() {
  const [activeTab, setActiveTab] = useState(0);
  const [data, setData] = useState<AdminStaffListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminStaffItem | null>(null);
  const [form, setForm] = useState<StaffFormState>(() => emptyForm([]));
  const [photoFile1, setPhotoFile1] = useState<File | null>(null);
  const [photoFile2, setPhotoFile2] = useState<File | null>(null);
  const [removeSecondaryPhoto, setRemoveSecondaryPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const hasDataRef = useRef(false);
  hasDataRef.current = Boolean(data);

  const previewUrl1 = useMemo(() => (photoFile1 ? URL.createObjectURL(photoFile1) : null), [photoFile1]);
  const previewUrl2 = useMemo(() => (photoFile2 ? URL.createObjectURL(photoFile2) : null), [photoFile2]);

  useEffect(() => {
    return () => {
      if (previewUrl1) URL.revokeObjectURL(previewUrl1);
    };
  }, [previewUrl1]);

  useEffect(() => {
    return () => {
      if (previewUrl2) URL.revokeObjectURL(previewUrl2);
    };
  }, [previewUrl2]);

  const loadStaff = useCallback(async (signal?: AbortSignal, forceRefresh = false) => {
    const cached = forceRefresh ? null : peekAdminCache<AdminStaffListData>(ADMIN_CACHE_KEYS.STAFF);
    if (cached) {
      setData(cached.data);
      setError(null);
      setLoading(false);
    } else if (!hasDataRef.current) {
      setLoading(true);
      setError(null);
    }

    try {
      const fresh = await fetchAdminCached<AdminStaffListData>(ADMIN_CACHE_KEYS.STAFF, {
        signal,
        forceRefresh: true,
      });
      if (signal?.aborted) return;
      setData(fresh);
      setError(null);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      if (!cached && !hasDataRef.current) {
        setError(err instanceof Error ? err.message : "Failed to load staff profiles.");
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadStaff(controller.signal);
    return () => controller.abort();
  }, [loadStaff]);

  const filteredItems = useMemo(() => {
    const items = data?.items ?? [];
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (activeFilter === "ACTIVE" && !item.isActive) return false;
      if (activeFilter === "INACTIVE" && item.isActive) return false;
      if (!q) return true;
      return (
        item.displayName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.serviceCategory.toLowerCase().includes(q) ||
        (item.location ?? "").toLowerCase().includes(q) ||
        (item.applicationRef ?? "").toLowerCase().includes(q)
      );
    });
  }, [data, search, activeFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm(data?.services ?? []));
    setPhotoFile1(null);
    setPhotoFile2(null);
    setRemoveSecondaryPhoto(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: AdminStaffItem) => {
    setEditing(item);
    setForm(formFromItem(item));
    setPhotoFile1(null);
    setPhotoFile2(null);
    setRemoveSecondaryPhoto(false);
    setFormError(null);
    setModalOpen(true);
  };

  const toggleService = (serviceId: string) => {
    setForm((prev) => ({
      ...prev,
      serviceIds: prev.serviceIds.includes(serviceId)
        ? prev.serviceIds.filter((id) => id !== serviceId)
        : [...prev.serviceIds, serviceId],
    }));
  };

  const handleToggleActive = async (item: AdminStaffItem) => {
    setFeedback(null);
    setError(null);
    if (!item.isActive && isProfileIncomplete(item)) {
      setError(
        `Complete weight, specialization, languages, and location before activating ${item.displayName}.`,
      );
      openEdit(item);
      return;
    }
    try {
      const res = await fetch(`/api/admin/staff/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const json = (await res.json()) as ApiResponse<AdminStaffItem>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to update staff status.");
      }
      setFeedback(`${json.data.displayName} is now ${json.data.isActive ? "active" : "inactive"}.`);
      invalidateAdminCache(ADMIN_CACHE_KEYS.STAFF, ADMIN_CACHE_KEYS.PACKAGES);
      clearBookingCatalogCache();
      void loadStaff(undefined, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update staff status.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    setFeedback(null);

    try {
      const payload = {
        displayName: form.displayName.trim(),
        ...(form.code.trim() ? { code: form.code.trim() } : {}),
        serviceCategory: form.serviceCategory.trim(),
        gender: form.gender,
        heightCm: Number(form.heightCm),
        weightKg: Number(form.weightKg),
        experienceYears: Number(form.experienceYears),
        specialization: form.specialization.trim(),
        languages: form.languages.trim(),
        location: form.location.trim(),
        description: form.description.trim() || null,
        consultancyPriceInr: form.consultancyPriceInr.trim() ? Number(form.consultancyPriceInr) : null,
        isAvailableForConsultancy: form.isAvailableForConsultancy,
        isActive: form.isActive,
        internalSalaryInr: form.internalSalaryInr.trim() ? Number(form.internalSalaryInr) : null,
        commissionPercentOverride: form.commissionPercentOverride.trim()
          ? Number(form.commissionPercentOverride)
          : null,
        serviceIds: form.serviceIds,
      };

      if (!editing && !photoFile1) {
        throw new Error("Staff Image 1 is required before creating a staff member.");
      }

      if (!editing) {
        const fd = new FormData();
        fd.append("payload", JSON.stringify(payload));
        if (photoFile1) fd.append("photo1", photoFile1);
        if (photoFile2) fd.append("photo2", photoFile2);

        const res = await fetch("/api/admin/staff", {
          method: "POST",
          body: fd,
        });
        const json = (await res.json()) as ApiResponse<AdminStaffItem>;
        if (!res.ok || !json.success) {
          throw new Error(!json.success ? json.error.message : "Failed to save staff profile.");
        }
      } else {
        const res = await fetch(`/api/admin/staff/${encodeURIComponent(editing.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = (await res.json()) as ApiResponse<AdminStaffItem>;
        if (!res.ok || !json.success) {
          throw new Error(!json.success ? json.error.message : "Failed to save staff profile.");
        }

        if (photoFile1) {
          const fd1 = new FormData();
          fd1.append("slot", "1");
          fd1.append("photo", photoFile1);
          const photoRes1 = await fetch(`/api/admin/staff/${encodeURIComponent(json.data.id)}/photo`, {
            method: "POST",
            body: fd1,
          });
          const photoJson1 = (await photoRes1.json()) as ApiResponse<AdminStaffItem>;
          if (!photoRes1.ok || !photoJson1.success) {
            throw new Error(
              !photoJson1.success
                ? `Profile saved, but Staff Image 1 upload failed: ${photoJson1.error.message}`
                : "Profile saved, but Staff Image 1 upload failed.",
            );
          }
        }

        if (photoFile2) {
          const fd2 = new FormData();
          fd2.append("slot", "2");
          fd2.append("photo", photoFile2);
          const photoRes2 = await fetch(`/api/admin/staff/${encodeURIComponent(json.data.id)}/photo`, {
            method: "POST",
            body: fd2,
          });
          const photoJson2 = (await photoRes2.json()) as ApiResponse<AdminStaffItem>;
          if (!photoRes2.ok || !photoJson2.success) {
            throw new Error(
              !photoJson2.success
                ? `Profile saved, but Staff Image 2 upload failed: ${photoJson2.error.message}`
                : "Profile saved, but Staff Image 2 upload failed.",
            );
          }
        } else if (removeSecondaryPhoto && editing.secondaryPhotoUrl) {
          const delRes = await fetch(
            `/api/admin/staff/${encodeURIComponent(json.data.id)}/photo?slot=2`,
            { method: "DELETE" },
          );
          const delJson = (await delRes.json()) as ApiResponse<AdminStaffItem>;
          if (!delRes.ok || !delJson.success) {
            throw new Error(
              !delJson.success
                ? `Profile saved, but removing Staff Image 2 failed: ${delJson.error.message}`
                : "Profile saved, but removing Staff Image 2 failed.",
            );
          }
        }
      }

      setModalOpen(false);
      setFeedback(editing ? "Staff profile updated." : "Staff profile created.");
      invalidateAdminCache(ADMIN_CACHE_KEYS.STAFF, ADMIN_CACHE_KEYS.PACKAGES);
      clearBookingCatalogCache();
      void loadStaff(undefined, true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save staff profile.");
    } finally {
      setSaving(false);
    }
  };

  const counts = data?.counts ?? { total: 0, active: 0, consultancyAvailable: 0 };

  return (
    <div className="space-y-6">
      {/* Shared Compact Luxury Black & Gold Header for Consultancy & Packages (~260px desktop) */}
      <section className="relative flex min-h-[210px] w-full flex-col justify-between overflow-hidden rounded-2xl border border-[#E6B325]/40 bg-[#0B0A08] shadow-[0_14px_34px_rgba(17,17,17,0.14)] sm:h-[260px]">
        {/* Right-side photographic background */}
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[58%] sm:w-[54%] lg:w-[50%]">
          <img
            src="/images/staff-page-bouncer.png"
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover object-[70%_18%]"
          />
          {/* Smooth dark-left & warm gold ambient blend */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0B0A08] via-[#0B0A08]/65 to-transparent"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_75%_35%,rgba(230,179,37,0.18),transparent_65%)]"
          />
        </div>

        {/* Mobile readability scrim so text never clashes with photo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0A08]/95 via-[#0B0A08]/75 to-transparent sm:hidden"
        />

        {/* Flowing champagne-gold & cream wave along the lower boundary */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="staffRefCream" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FAF3E3" />
              <stop offset="55%" stopColor="#FAF5E9" />
              <stop offset="100%" stopColor="#FFFDF8" />
            </linearGradient>
            <linearGradient id="staffRefGoldBand" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#B8860B" />
              <stop offset="22%" stopColor="#E6B325" />
              <stop offset="52%" stopColor="#F5DC93" />
              <stop offset="78%" stopColor="#D4A017" />
              <stop offset="100%" stopColor="#F7E3A1" />
            </linearGradient>
          </defs>

          {/* Cream base beneath the flowing wave */}
          <path
            d="M0,158 C140,202 260,232 390,226 C520,220 605,180 720,185 C845,190 960,226 1090,223 C1140,222 1175,214 1200,208 L1200,260 L0,260 Z"
            fill="url(#staffRefCream)"
          />

          {/* Broad champagne-gold band (wider on left sweep and right rise) */}
          <path
            d="M0,140 C140,189 260,223 390,219 C520,214 605,173 720,177 C845,181 960,214 1090,202 C1140,198 1175,189 1200,182 L1200,212 C1175,218 1140,224 1090,225 C960,228 845,192 720,188 C605,184 520,221 390,227 C260,233 140,204 0,162 Z"
            fill="url(#staffRefGoldBand)"
          />

          {/* Thin crisp champagne-gold highlight line along the upper wave edge */}
          <path
            d="M0,140 C140,189 260,223 390,219 C520,214 605,173 720,177 C845,181 960,214 1090,202 C1140,198 1175,189 1200,182"
            fill="none"
            stroke="#F7E3A1"
            strokeOpacity="0.85"
            strokeWidth="1.5"
          />
        </svg>

        {/* Left Heading (vertically centered in dark area) + Bottom-Left Tabs overlapping the curved lower edge */}
        <div className="relative z-10 flex flex-1 flex-col justify-between px-5 pt-5 pb-3 sm:px-8 sm:pt-7 sm:pb-4">
          <div className="my-auto max-w-[75%] pb-4 sm:max-w-lg sm:pb-6">
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-[#FFFDF8] sm:text-3xl lg:text-[34px]">
              Staff <span className="text-[#E6B325]">&amp; Packages</span>
            </h1>
            <p className="mt-1.5 text-xs text-[#E7DFC9]/85 sm:text-sm">
              Manage individual consultancy bouncers and event packages.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Staff and Packages sections"
            className="inline-flex w-fit flex-wrap items-center gap-2.5"
          >
            {["Consultancy", "Packages"].map((label, idx) => {
              const isActive = activeTab === idx;
              return (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(idx)}
                  className={cn(
                    "rounded-full px-5 py-1.5 text-xs font-semibold tracking-wide transition-all sm:text-sm",
                    isActive
                      ? "border border-[#E6B325] bg-gradient-to-b from-[#2A2419] to-[#111111] text-[#F7E3A1] shadow-[0_6px_16px_rgba(17,17,17,0.3)]"
                      : "border border-[#E6B325]/40 bg-[#FFFDF8] text-[#171511] shadow-sm hover:border-[#B8860B] hover:bg-[#FAF5E9]",
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {activeTab === 1 ? (
        <PackagesManager />
      ) : (
        <div className="space-y-5 rounded-2xl border border-[#E6B325]/30 bg-[#FAF5E9] p-4 shadow-sm sm:p-6">
          {/* Consultancy Statistics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#E6B325]/30 border-l-4 border-l-[#171511] bg-[#FFFDF8] p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wider text-[#77736B]">
                Total staff
              </p>
              <p className="font-heading mt-1 text-3xl font-semibold text-[#111111]">
                {loading && !data ? "—" : counts.total}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6B325]/30 border-l-4 border-l-[#E6B325] bg-[#FFFDF8] p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wider text-[#77736B]">
                Active staff
              </p>
              <p className="font-heading mt-1 text-3xl font-semibold text-[#111111]">
                {loading && !data ? "—" : counts.active}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6B325]/30 border-l-4 border-l-[#B8860B] bg-[#FFFDF8] p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wider text-[#77736B]">
                Consultancy available
              </p>
              <p className="font-heading mt-1 text-3xl font-semibold text-[#111111]">
                {loading && !data ? "—" : counts.consultancyAvailable}
              </p>
            </div>
          </div>

          {feedback && (
            <p
              role="status"
              className="rounded-xl border border-[#B8860B]/40 bg-[#FFFDF8] px-4 py-2.5 text-xs font-medium text-[#171511]"
            >
              {feedback}
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800"
            >
              {error}
            </p>
          )}

          {/* Controls Toolbar */}
          <div className="flex flex-col gap-3 rounded-xl border border-[#E6B325]/25 bg-[#FFFDF8] p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <input
                type="search"
                className="input w-full border-[#E6B325]/35 bg-[#FFFDF8] text-[#111111] placeholder:text-[#77736B] focus:border-[#B8860B] sm:max-w-xs"
                placeholder="Search name, code, category, location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                aria-label="Filter staff by status"
                className="input w-full border-[#E6B325]/35 bg-[#FFFDF8] text-[#111111] focus:border-[#B8860B] sm:max-w-[180px]"
                value={activeFilter}
                onChange={(e) => setActiveFilter(e.target.value as "ALL" | "ACTIVE" | "INACTIVE")}
              >
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active only</option>
                <option value="INACTIVE">Inactive only</option>
              </select>
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[#B8860B] bg-gradient-to-r from-[#E6B325] to-[#D4A017] px-4 py-2.5 text-xs font-semibold text-[#111111] shadow-sm transition hover:brightness-105"
            >
              + Add Bouncer
            </button>
          </div>

          {/* Staff Table (Desktop/Tablet) & Cards (Mobile) */}
          <div className="overflow-hidden rounded-xl border border-[#E6B325]/30 bg-[#FFFDF8] shadow-sm">
            {loading && !data ? (
              <p className="py-10 text-center text-sm text-[#77736B]">Loading staff profiles…</p>
            ) : filteredItems.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#77736B]">
                No staff profiles match the current filters.
              </p>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#E6B325]/30 bg-[#171511] text-[11px] font-semibold uppercase tracking-wider text-[#E6B325]">
                        {[
                          "Staff",
                          "Category & Services",
                          "Physical & Exp",
                          "Public / Private Pay",
                          "Bookings",
                          "Active",
                          "Actions",
                        ].map((h) => (
                          <th key={h} className="px-4 py-3">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6B325]/20">
                      {filteredItems.map((s) => (
                        <tr
                          key={s.id}
                          className={cn(
                            "transition-colors hover:bg-[#FAF5E9]/70",
                            !s.isActive && "opacity-60",
                          )}
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="flex shrink-0 items-center -space-x-2">
                                {s.photoUrl ? (
                                  <img
                                    src={s.photoUrl}
                                    alt={s.displayName}
                                    className="h-10 w-10 rounded-full border border-[#E6B325]/60 object-cover"
                                  />
                                ) : (
                                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E6B325]/40 bg-[#171511] text-xs font-bold text-[#E6B325]">
                                    {s.displayName.slice(0, 2).toUpperCase()}
                                  </div>
                                )}
                                {s.secondaryPhotoUrl && (
                                  <img
                                    src={s.secondaryPhotoUrl}
                                    alt={`${s.displayName} secondary`}
                                    className="h-7 w-7 rounded-full border border-[#FAF5E9] object-cover ring-1 ring-[#E6B325]/50"
                                  />
                                )}
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="font-semibold text-[#111111]">{s.displayName}</p>
                                  {s.applicationId && (
                                    <span className="rounded border border-[#E6B325]/50 bg-[#FAF5E9] px-1.5 py-0.5 text-[10px] font-semibold text-[#8F630A]">
                                      From Hire{s.applicationRef ? ` · ${s.applicationRef}` : ""}
                                    </span>
                                  )}
                                  {isProfileIncomplete(s) && (
                                    <span className="rounded border border-[#77736B]/30 bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#77736B]">
                                      Incomplete
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-[#77736B]">
                                  {s.code} · {s.location ?? "Location not set"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="text-sm font-medium text-[#111111]">{s.serviceCategory}</p>
                            <p className="text-xs text-[#77736B]">
                              {s.services.length > 0
                                ? s.services.map((sv) => sv.name).join(", ")
                                : (s.specialization ?? "Specialization not set")}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#171511]">
                            <p>
                              {s.heightCm} cm /{" "}
                              {s.weightKg !== null ? `${s.weightKg} kg` : "Weight not set"} ·{" "}
                              {s.gender}
                            </p>
                            <p className="text-[#77736B]">{s.experienceYears} yrs exp</p>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <p className="font-semibold text-[#111111]">
                              Public:{" "}
                              {s.consultancyPriceInr ? inr(s.consultancyPriceInr) : "Not set"}
                            </p>
                            <p className="text-[#77736B]">
                              Internal:{" "}
                              {s.internalSalaryInr !== null ? inr(s.internalSalaryInr) : "—"}
                              {s.commissionPercentOverride !== null
                                ? ` · ${s.commissionPercentOverride}%`
                                : ""}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <p className="font-medium text-[#111111]">{s.bookingCount} bookings</p>
                            {s.recentBookingReferences.length > 0 && (
                              <p className="text-[#77736B]">
                                {s.recentBookingReferences.slice(0, 2).join(", ")}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <input
                              type="checkbox"
                              checked={s.isActive}
                              aria-label={`Active status for ${s.displayName}`}
                              className="h-4 w-4 cursor-pointer accent-[#B8860B]"
                              onChange={() => void handleToggleActive(s)}
                            />
                          </td>
                          <td className="px-4 py-3.5">
                            <button
                              type="button"
                              onClick={() => openEdit(s)}
                              className="rounded-lg border border-[#B8860B]/50 bg-[#FFFDF8] px-3 py-1.5 text-xs font-semibold text-[#171511] transition hover:border-[#B8860B] hover:bg-[#FAF5E9]"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card Layout */}
                <div className="divide-y divide-[#E6B325]/25 md:hidden">
                  {filteredItems.map((s) => (
                    <div
                      key={s.id}
                      className={cn("space-y-3 p-4", !s.isActive && "opacity-60")}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex shrink-0 items-center -space-x-2">
                            {s.photoUrl ? (
                              <img
                                src={s.photoUrl}
                                alt={s.displayName}
                                className="h-11 w-11 rounded-full border border-[#E6B325]/60 object-cover"
                              />
                            ) : (
                              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E6B325]/40 bg-[#171511] text-xs font-bold text-[#E6B325]">
                                {s.displayName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            {s.secondaryPhotoUrl && (
                              <img
                                src={s.secondaryPhotoUrl}
                                alt={`${s.displayName} secondary`}
                                className="h-8 w-8 rounded-full border border-[#FAF5E9] object-cover ring-1 ring-[#E6B325]/50"
                              />
                            )}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-semibold text-[#111111]">{s.displayName}</p>
                              {s.applicationId && (
                                <span className="rounded border border-[#E6B325]/50 bg-[#FAF5E9] px-1.5 py-0.5 text-[10px] font-semibold text-[#8F630A]">
                                  From Hire{s.applicationRef ? ` · ${s.applicationRef}` : ""}
                                </span>
                              )}
                              {isProfileIncomplete(s) && (
                                <span className="rounded border border-[#77736B]/30 bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#77736B]">
                                  Incomplete
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#77736B]">
                              {s.code} · {s.location ?? "Location not set"}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="rounded-lg border border-[#B8860B]/50 bg-[#FFFDF8] px-3 py-1.5 text-xs font-semibold text-[#171511] hover:bg-[#FAF5E9]"
                        >
                          Edit
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#FAF5E9]/70 p-2.5 text-xs">
                        <div>
                          <p className="text-[#77736B]">Category &amp; Services</p>
                          <p className="font-medium text-[#111111]">{s.serviceCategory}</p>
                          <p className="text-[#77736B]">
                            {s.services.length > 0
                              ? s.services.map((sv) => sv.name).join(", ")
                              : (s.specialization ?? "Specialization not set")}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#77736B]">Physical &amp; Exp</p>
                          <p className="font-medium text-[#111111]">
                            {s.heightCm} cm /{" "}
                            {s.weightKg !== null ? `${s.weightKg} kg` : "Weight not set"} ·{" "}
                            {s.gender}
                          </p>
                          <p className="text-[#77736B]">{s.experienceYears} yrs exp</p>
                        </div>
                        <div>
                          <p className="text-[#77736B]">Public / Private Pay</p>
                          <p className="font-semibold text-[#111111]">
                            {s.consultancyPriceInr ? inr(s.consultancyPriceInr) : "Not set"}
                          </p>
                          <p className="text-[#77736B]">
                            Int: {s.internalSalaryInr !== null ? inr(s.internalSalaryInr) : "—"}
                            {s.commissionPercentOverride !== null
                              ? ` · ${s.commissionPercentOverride}%`
                              : ""}
                          </p>
                        </div>
                        <div className="flex flex-col justify-between">
                          <div>
                            <p className="text-[#77736B]">Bookings</p>
                            <p className="font-medium text-[#111111]">{s.bookingCount} bookings</p>
                          </div>
                          <label className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#111111]">
                            <input
                              type="checkbox"
                              checked={s.isActive}
                              aria-label={`Active status for ${s.displayName}`}
                              className="h-4 w-4 accent-[#B8860B]"
                              onChange={() => void handleToggleActive(s)}
                            />
                            Active
                          </label>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? `Edit Bouncer · ${editing.displayName}` : "Add New Bouncer"}
        subtitle={
          editing
            ? "Update profile details, service associations, or replace staff photos."
            : "Complete basic details, professional profile, and upload required primary photo."
        }
        size="xl"
        variant="luxury"
      >
        <form onSubmit={handleSubmit} className="space-y-5 text-sm">
          {formError && (
            <p
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 shadow-sm"
            >
              {formError}
            </p>
          )}

          {/* A. Basic Information */}
          <section className="rounded-xl border border-[#E6B325]/30 bg-[#FFFDF8] p-4 shadow-sm sm:p-5">
            <div className="mb-3.5 border-b border-[#E6B325]/20 pb-2.5">
              <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#171511]">
                A. Basic Information
              </h3>
              <p className="text-xs text-[#77736B]">
                Identity, physical metrics, and base location.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="label">
                  Full / Display Name <span className="text-red-600">*</span>
                </label>
                <input
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  required
                  placeholder="e.g. Arjun Kumar"
                  value={form.displayName}
                  onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Staff Code (Optional · auto if blank)</label>
                <input
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  placeholder="e.g. SB-ARJUN-01"
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">
                  Gender <span className="text-red-600">*</span>
                </label>
                <select
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  value={form.gender}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, gender: e.target.value as "Male" | "Female" | "Other" }))
                  }
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="label">
                  Location <span className="text-red-600">*</span>
                </label>
                <input
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  required
                  placeholder="e.g. Salem"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">
                  Height (cm) <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min={120}
                  max={240}
                  required
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  value={form.heightCm}
                  onChange={(e) => setForm((f) => ({ ...f, heightCm: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">
                  Weight (kg) <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min={35}
                  max={200}
                  required
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  value={form.weightKg}
                  onChange={(e) => setForm((f) => ({ ...f, weightKg: e.target.value }))}
                />
              </div>
            </div>
          </section>

          {/* B. Professional Information */}
          <section className="rounded-xl border border-[#E6B325]/30 bg-[#FFFDF8] p-4 shadow-sm sm:p-5">
            <div className="mb-3.5 border-b border-[#E6B325]/20 pb-2.5">
              <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#171511]">
                B. Professional Information
              </h3>
              <p className="text-xs text-[#77736B]">
                Experience, skills, pricing, services, and booking availability.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="label">
                  Primary Service Category <span className="text-red-600">*</span>
                </label>
                <input
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  required
                  placeholder="e.g. Event Security"
                  value={form.serviceCategory}
                  onChange={(e) => setForm((f) => ({ ...f, serviceCategory: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">
                  Experience (years) <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  required
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  value={form.experienceYears}
                  onChange={(e) => setForm((f) => ({ ...f, experienceYears: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">
                  Specialization <span className="text-red-600">*</span>
                </label>
                <input
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  required
                  placeholder="e.g. VIP Escort, Crowd Control"
                  value={form.specialization}
                  onChange={(e) => setForm((f) => ({ ...f, specialization: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">
                  Languages <span className="text-red-600">*</span>
                </label>
                <input
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  required
                  placeholder="e.g. Tamil, English"
                  value={form.languages}
                  onChange={(e) => setForm((f) => ({ ...f, languages: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Public Consultancy Price (INR)</label>
                <input
                  type="number"
                  min={1}
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  placeholder="Optional public quote"
                  value={form.consultancyPriceInr}
                  onChange={(e) => setForm((f) => ({ ...f, consultancyPriceInr: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Private Internal Salary (INR)</label>
                <input
                  type="number"
                  min={0}
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  placeholder="Admin only"
                  value={form.internalSalaryInr}
                  onChange={(e) => setForm((f) => ({ ...f, internalSalaryInr: e.target.value }))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Private Commission Override (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B] sm:max-w-xs"
                  placeholder="Admin only (0–100%)"
                  value={form.commissionPercentOverride}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, commissionPercentOverride: e.target.value }))
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Public Profile Description</label>
                <textarea
                  rows={2}
                  className="input !h-auto border-[#E6B325]/35 bg-[#FFFDF8] py-2 focus:border-[#B8860B]"
                  placeholder="Brief bio or public profile summary shown on customer cards"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
            </div>

            {(data?.services ?? []).length > 0 && (
              <div className="mt-4">
                <span className="label">Applicable Services</span>
                <div className="mt-1.5 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  {(data?.services ?? []).map((svc) => (
                    <label
                      key={svc.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#E6B325]/30 bg-[#FAF5E9]/60 px-3 py-2 transition hover:border-[#B8860B]"
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#B8860B]"
                        checked={form.serviceIds.includes(svc.id)}
                        onChange={() => toggleService(svc.id)}
                      />
                      <span className="font-medium text-[#111111]">{svc.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-5 border-t border-[#E6B325]/20 pt-3.5 text-xs font-medium text-[#171511]">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#B8860B]"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
                Active profile
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#B8860B]"
                  checked={form.isAvailableForConsultancy}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, isAvailableForConsultancy: e.target.checked }))
                  }
                />
                Available for Consultancy bookings
              </label>
            </div>
          </section>

          {/* C. Staff Photos */}
          <section className="rounded-xl border border-[#E6B325]/30 bg-[#FFFDF8] p-4 shadow-sm sm:p-5">
            <div className="mb-3.5 border-b border-[#E6B325]/20 pb-2.5">
              <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#171511]">
                C. Staff Photos
              </h3>
              <p className="text-xs text-[#77736B]">
                JPEG, PNG, or WebP (max 2 MB each). Existing images are preserved unless replaced.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Primary Image 1 */}
              <div className="rounded-xl border border-[#E6B325]/40 bg-[#FAF5E9]/70 p-3.5">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111111]">
                    Staff Image 1 (Primary)
                  </span>
                  <span className="rounded-full bg-[#171511] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#F7E3A1]">
                    {editing ? "Primary" : "Required *"}
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  {previewUrl1 || editing?.photoUrl ? (
                    <img
                      src={previewUrl1 ?? editing?.photoUrl ?? ""}
                      alt="Staff Image 1 preview"
                      className="h-24 w-24 shrink-0 rounded-xl border border-[#E6B325]/60 object-cover shadow-sm"
                    />
                  ) : (
                    <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-dashed border-[#B8860B]/50 bg-[#FFFDF8] text-center text-[11px] font-medium text-[#77736B]">
                      Required
                      <br />
                      Photo
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-2">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      required={!editing}
                      aria-label="Staff Image 1"
                      className="block w-full text-xs text-[#171511] file:mr-2.5 file:cursor-pointer file:rounded-lg file:border file:border-[#B8860B]/60 file:bg-[#FFFDF8] file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-[#171511] hover:file:bg-[#FAF5E9]"
                      onChange={(e) => setPhotoFile1(e.target.files?.[0] ?? null)}
                    />
                    <p className="text-[11px] text-[#77736B]">
                      {photoFile1
                        ? "New primary photo selected for replacement."
                        : editing?.photoUrl
                          ? "Current primary photo will be kept."
                          : "Upload primary bouncer photo."}
                    </p>
                    {photoFile1 && (
                      <button
                        type="button"
                        onClick={() => setPhotoFile1(null)}
                        className="text-[11px] font-semibold text-[#8F630A] underline hover:text-[#111111]"
                      >
                        Cancel replacement
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Optional Image 2 */}
              <div className="rounded-xl border border-[#E6B325]/30 bg-[#FAF5E9]/50 p-3.5">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#111111]">
                    Staff Image 2 (Secondary)
                  </span>
                  <span className="rounded-full border border-[#E6B325]/45 bg-[#FFFDF8] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#77736B]">
                    Optional
                  </span>
                </div>
                <div className="flex items-start gap-3">
                  {previewUrl2 || (!removeSecondaryPhoto && editing?.secondaryPhotoUrl) ? (
                    <img
                      src={previewUrl2 ?? editing?.secondaryPhotoUrl ?? ""}
                      alt="Staff Image 2 preview"
                      className="h-24 w-24 shrink-0 rounded-xl border border-[#E6B325]/60 object-cover shadow-sm"
                    />
                  ) : (
                    <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-dashed border-stone-300 bg-[#FFFDF8] text-center text-[11px] font-medium text-[#77736B]">
                      Optional
                      <br />
                      Photo
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-2">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      aria-label="Staff Image 2"
                      className="block w-full text-xs text-[#171511] file:mr-2.5 file:cursor-pointer file:rounded-lg file:border file:border-[#B8860B]/60 file:bg-[#FFFDF8] file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-[#171511] hover:file:bg-[#FAF5E9]"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        setPhotoFile2(file);
                        if (file) setRemoveSecondaryPhoto(false);
                      }}
                    />
                    <p className="text-[11px] text-[#77736B]">
                      {removeSecondaryPhoto
                        ? "Secondary photo will be removed on save."
                        : photoFile2
                          ? "New secondary photo selected."
                          : editing?.secondaryPhotoUrl
                            ? "Current secondary photo will be kept."
                            : "Add an alternate angle or action shot."}
                    </p>
                    {(photoFile2 || (!removeSecondaryPhoto && editing?.secondaryPhotoUrl)) && (
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoFile2(null);
                          if (editing?.secondaryPhotoUrl) setRemoveSecondaryPhoto(true);
                        }}
                        className="text-[11px] font-semibold text-red-700 underline hover:text-red-900"
                      >
                        Remove optional Image 2
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* D. Final Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E6B325]/25 pt-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#B8860B]/50 bg-[#FFFDF8] px-4 py-2 text-xs font-semibold text-[#171511] transition hover:bg-[#FAF5E9] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg border border-[#E6B325] bg-gradient-to-b from-[#2A2419] to-[#111111] px-5 py-2 text-xs font-semibold text-[#F7E3A1] shadow-sm transition hover:brightness-110 disabled:opacity-60"
            >
              {saving
                ? editing
                  ? "Updating…"
                  : "Saving…"
                : editing
                  ? "Update Staff"
                  : "Save Staff"}
            </button>
          </div>
        </form>
      </Modal>
        </div>
      )}
    </div>
  );
}
