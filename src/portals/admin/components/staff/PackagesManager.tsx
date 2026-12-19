"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import Modal from "@/components/shared/Modal";
import PackageAvatar from "@/components/shared/PackageAvatar";
import { clearBookingCatalogCache } from "@/lib/api/booking-client";
import {
  ADMIN_CACHE_KEYS,
  fetchAdminCached,
  invalidateAdminCache,
  peekAdminCache,
} from "@/lib/api/client";
import type { AdminPackageItem, AdminPackageListData } from "@/types/booking-api";
import type { ApiResponse } from "@/types/enquiry-api";
import { cn } from "@/utils/cn";
import { inr } from "@/utils/format";

interface PackageFormState {
  name: string;
  code: string;
  description: string;
  priceInr: string;
  includedStaffCount: string;
  durationLabel: string;
  conditions: string;
  sortOrder: string;
  isActive: boolean;
  serviceIds: string[];
  staffIds: string[];
}

function emptyPackageForm(): PackageFormState {
  return {
    name: "",
    code: "",
    description: "",
    priceInr: "",
    includedStaffCount: "2",
    durationLabel: "6 hours",
    conditions: "",
    sortOrder: "0",
    isActive: true,
    serviceIds: [],
    staffIds: [],
  };
}

function formFromPackage(pkg: AdminPackageItem): PackageFormState {
  return {
    name: pkg.name,
    code: pkg.code,
    description: pkg.description,
    priceInr: String(pkg.priceInr),
    includedStaffCount: String(pkg.includedStaffCount),
    durationLabel: pkg.durationLabel,
    conditions: pkg.conditions ?? "",
    sortOrder: String(pkg.sortOrder),
    isActive: pkg.isActive,
    serviceIds: pkg.includedServices.map((s) => s.id),
    staffIds: pkg.includedStaff.map((st) => st.id),
  };
}

function suggestPackageCode(name: string): string {
  return name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

/**
 * Filters active staff options to those linked to at least one selected service (OR matching).
 * Returns an empty list when no services are selected.
 */
export function filterEligiblePackageStaff<T extends { serviceIds: string[] }>(
  staffOptions: T[],
  selectedServiceIds: string[],
): T[] {
  if (selectedServiceIds.length === 0) return [];
  const selected = new Set(selectedServiceIds);
  return staffOptions.filter((st) => st.serviceIds.some((id) => selected.has(id)));
}

export default function PackagesManager({
  onDataLoaded,
}: {
  onDataLoaded?: (data: AdminPackageListData) => void;
}) {
  const [data, setData] = useState<AdminPackageListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const hasDataRef = useRef(false);
  hasDataRef.current = Boolean(data);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminPackageItem | null>(null);
  const [form, setForm] = useState<PackageFormState>(() => emptyPackageForm());
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [staffDropdownOpen, setStaffDropdownOpen] = useState(false);
  const [staffSearch, setStaffSearch] = useState("");
  const staffDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!staffDropdownOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (staffDropdownRef.current && !staffDropdownRef.current.contains(event.target as Node)) {
        setStaffDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setStaffDropdownOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [staffDropdownOpen]);

  const previewImageUrl = useMemo(() => (imageFile ? URL.createObjectURL(imageFile) : null), [imageFile]);

  useEffect(() => {
    return () => {
      if (previewImageUrl) URL.revokeObjectURL(previewImageUrl);
    };
  }, [previewImageUrl]);

  const loadPackages = useCallback(
    async (signal?: AbortSignal, forceRefresh = false) => {
      const cached = forceRefresh
        ? null
        : peekAdminCache<AdminPackageListData>(ADMIN_CACHE_KEYS.PACKAGES);
      if (cached) {
        setData(cached.data);
        onDataLoaded?.(cached.data);
        setError(null);
        setLoading(false);
      } else if (!hasDataRef.current) {
        setLoading(true);
        setError(null);
      }

      try {
        const fresh = await fetchAdminCached<AdminPackageListData>(ADMIN_CACHE_KEYS.PACKAGES, {
          signal,
          forceRefresh: true,
        });
        if (signal?.aborted) return;
        setData(fresh);
        onDataLoaded?.(fresh);
        setError(null);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        if (!cached && !hasDataRef.current) {
          setError(err instanceof Error ? err.message : "Failed to load packages.");
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [onDataLoaded],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadPackages(controller.signal);
    return () => controller.abort();
  }, [loadPackages]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyPackageForm());
    setImageFile(null);
    setRemoveImage(false);
    setCodeManuallyEdited(false);
    setStaffSearch("");
    setStaffDropdownOpen(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (pkg: AdminPackageItem) => {
    setEditing(pkg);
    setForm(formFromPackage(pkg));
    setImageFile(null);
    setRemoveImage(false);
    setCodeManuallyEdited(true);
    setStaffSearch("");
    setStaffDropdownOpen(false);
    setFormError(null);
    setModalOpen(true);
  };

  const parsedStaffCount = Number.parseInt(form.includedStaffCount, 10);
  const configuredStaffCount =
    Number.isFinite(parsedStaffCount) && parsedStaffCount >= 1 ? parsedStaffCount : 1;

  const eligibleStaffOptions = useMemo(
    () => filterEligiblePackageStaff(data?.staffOptions ?? [], form.serviceIds),
    [data?.staffOptions, form.serviceIds],
  );

  const filteredStaffOptions = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return eligibleStaffOptions;
    return eligibleStaffOptions.filter(
      (st) =>
        st.displayName.toLowerCase().includes(q) ||
        st.code.toLowerCase().includes(q) ||
        st.serviceCategory.toLowerCase().includes(q),
    );
  }, [eligibleStaffOptions, staffSearch]);

  const selectedStaffDetails = useMemo(() => {
    const byId = new Map((data?.staffOptions ?? []).map((st) => [st.id, st]));
    return form.staffIds
      .map((id) => byId.get(id))
      .filter((st): st is NonNullable<typeof st> => Boolean(st));
  }, [data?.staffOptions, form.staffIds]);

  const toggleId = (field: "serviceIds" | "staffIds", id: string) => {
    if (field === "staffIds") {
      if (!form.staffIds.includes(id) && form.staffIds.length >= configuredStaffCount) {
        setFormError(
          `You can select at most ${configuredStaffCount} bouncer(s) to match Included Staff Count.`,
        );
        return;
      }
      setFormError(null);
      setForm((prev) => ({
        ...prev,
        staffIds: prev.staffIds.includes(id)
          ? prev.staffIds.filter((item) => item !== id)
          : [...prev.staffIds, id],
      }));
      return;
    }

    setFormError(null);
    setForm((prev) => {
      const nextServiceIds = prev.serviceIds.includes(id)
        ? prev.serviceIds.filter((item) => item !== id)
        : [...prev.serviceIds, id];
      const nextEligibleIds = new Set(
        filterEligiblePackageStaff(data?.staffOptions ?? [], nextServiceIds).map((st) => st.id),
      );
      return {
        ...prev,
        serviceIds: nextServiceIds,
        staffIds: prev.staffIds.filter((staffId) => nextEligibleIds.has(staffId)),
      };
    });
  };

  const handleToggleActive = async (pkg: AdminPackageItem) => {
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/packages/${encodeURIComponent(pkg.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !pkg.isActive }),
      });
      const json = (await res.json()) as ApiResponse<AdminPackageItem>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to update package status.");
      }
      setFeedback(`${json.data.name} is now ${json.data.isActive ? "active" : "inactive"}.`);
      invalidateAdminCache(ADMIN_CACHE_KEYS.PACKAGES);
      clearBookingCatalogCache();
      void loadPackages(undefined, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update package status.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFeedback(null);

    if (form.isActive && form.staffIds.length !== configuredStaffCount) {
      setFormError(
        `Select exactly ${configuredStaffCount} bouncer(s) to match Included Staff Count before publishing (currently ${form.staffIds.length} selected).`,
      );
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        code: (form.code.trim() || suggestPackageCode(form.name)).toUpperCase(),
        description: form.description.trim(),
        priceInr: Number(form.priceInr),
        includedStaffCount: Number(form.includedStaffCount),
        durationLabel: form.durationLabel.trim(),
        conditions: form.conditions.trim() || null,
        sortOrder: Number(form.sortOrder) || 0,
        isActive: form.isActive,
        serviceIds: form.serviceIds,
        staffIds: form.staffIds,
      };

      const url = editing
        ? `/api/admin/packages/${encodeURIComponent(editing.id)}`
        : "/api/admin/packages";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiResponse<AdminPackageItem>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to save package.");
      }

      if (imageFile) {
        const fd = new FormData();
        fd.append("photo", imageFile);
        const imgRes = await fetch(`/api/admin/packages/${encodeURIComponent(json.data.id)}/photo`, {
          method: "POST",
          body: fd,
        });
        const imgJson = (await imgRes.json()) as ApiResponse<AdminPackageItem>;
        if (!imgRes.ok || !imgJson.success) {
          throw new Error(
            !imgJson.success
              ? `Package saved, but image upload failed: ${imgJson.error.message}`
              : "Package saved, but image upload failed.",
          );
        }
      } else if (removeImage && editing?.imageUrl) {
        const delRes = await fetch(`/api/admin/packages/${encodeURIComponent(json.data.id)}/photo`, {
          method: "DELETE",
        });
        const delJson = (await delRes.json()) as ApiResponse<AdminPackageItem>;
        if (!delRes.ok || !delJson.success) {
          throw new Error(
            !delJson.success
              ? `Package saved, but removing image failed: ${delJson.error.message}`
              : "Package saved, but removing image failed.",
          );
        }
      }

      setModalOpen(false);
      setFeedback(editing ? "Package updated." : "Package created.");
      invalidateAdminCache(ADMIN_CACHE_KEYS.PACKAGES);
      clearBookingCatalogCache();
      void loadPackages(undefined, true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save package.");
    } finally {
      setSaving(false);
    }
  };

  const items = data?.items ?? [];

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((pkg) => {
      if (statusFilter === "ACTIVE" && !pkg.isActive) return false;
      if (statusFilter === "INACTIVE" && pkg.isActive) return false;
      if (!q) return true;
      return (
        pkg.name.toLowerCase().includes(q) ||
        pkg.code.toLowerCase().includes(q) ||
        pkg.description.toLowerCase().includes(q) ||
        pkg.includedServices.some((s) => s.name.toLowerCase().includes(q)) ||
        pkg.includedStaff.some((st) => st.displayName.toLowerCase().includes(q))
      );
    });
  }, [items, search, statusFilter]);

  const premiumPlansCount = useMemo(
    () =>
      items.filter(
        (pkg) =>
          pkg.includedStaffCount >= 5 ||
          pkg.name.toLowerCase().includes("premium") ||
          pkg.code.toUpperCase().includes("PREMIUM"),
      ).length,
    [items],
  );

  return (
    <div className="space-y-5 rounded-2xl border border-[#E6B325]/30 bg-[#FAF5E9] p-4 shadow-sm sm:p-6">
      {/* Packages Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E6B325]/30 border-l-4 border-l-[#171511] bg-[#FFFDF8] p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-[#77736B]">
            Total packages
          </p>
          <p className="font-heading mt-1 text-3xl font-semibold text-[#111111]">
            {loading && !data ? "—" : (data?.counts.total ?? 0)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E6B325]/30 border-l-4 border-l-[#E6B325] bg-[#FFFDF8] p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-[#77736B]">
            Active packages
          </p>
          <p className="font-heading mt-1 text-3xl font-semibold text-[#111111]">
            {loading && !data ? "—" : (data?.counts.active ?? 0)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E6B325]/30 border-l-4 border-l-[#B8860B] bg-[#FFFDF8] p-4 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-[#77736B]">
            Premium plans
          </p>
          <p className="font-heading mt-1 text-3xl font-semibold text-[#111111]">
            {loading && !data ? "—" : premiumPlansCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#77736B]">5+ staff or Premium tier</p>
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
            placeholder="Search package name, code, service, staff..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Filter packages by status"
            className="input w-full border-[#E6B325]/35 bg-[#FFFDF8] text-[#111111] focus:border-[#B8860B] sm:max-w-[180px]"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "INACTIVE")}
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
          + Add Package
        </button>
      </div>

      {/* Packages List */}
      <div className="rounded-xl border border-[#E6B325]/30 bg-[#FFFDF8] p-4 shadow-sm sm:p-5">
        {loading && !data ? (
          <p className="py-10 text-center text-sm text-[#77736B]">Loading packages…</p>
        ) : items.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#77736B]">No packages configured yet.</p>
        ) : filteredItems.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#77736B]">
            No packages match the current filters.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {filteredItems.map((pkg) => (
              <div
                key={pkg.id}
                className={cn(
                  "flex flex-col justify-between overflow-hidden rounded-xl border border-[#E6B325]/35 bg-[#FFFDF8] shadow-sm transition hover:border-[#B8860B]/60",
                  !pkg.isActive && "opacity-65",
                )}
              >
                <div>
                  {/* Package Card Top Strip */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6B325]/25 bg-[#171511] px-4 py-3.5 text-[#FFFDF8]">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <PackageAvatar name={pkg.name} imageUrl={pkg.imageUrl} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-heading text-base font-semibold text-[#FFFDF8]">
                            {pkg.name}
                          </h3>
                          <span className="rounded border border-[#E6B325]/45 bg-[#111111] px-2 py-0.5 text-[11px] font-medium tracking-wide text-[#E6B325]">
                            {pkg.code}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#E7DFC9]/85">{pkg.description}</p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-heading text-lg font-semibold text-[#E6B325]">
                        {inr(pkg.priceInr)}
                      </p>
                      <p className="text-[11px] text-[#E7DFC9]/75">{pkg.durationLabel}</p>
                    </div>
                  </div>

                  {/* Package Details */}
                  <div className="space-y-2.5 p-4 text-xs">
                    <div className="grid grid-cols-3 gap-2 rounded-lg border border-[#E6B325]/20 bg-[#FAF5E9]/70 p-2.5">
                      <div>
                        <p className="text-[11px] text-[#77736B]">Staff count</p>
                        <p className="font-semibold text-[#111111]">
                          {pkg.includedStaffCount} bouncer{pkg.includedStaffCount === 1 ? "" : "s"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#77736B]">Duration</p>
                        <p className="font-semibold text-[#111111]">{pkg.durationLabel}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#77736B]">Bookings</p>
                        <p className="font-semibold text-[#111111]">{pkg.bookingCount}</p>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-[#171511]">
                      <p>
                        <span className="font-semibold text-[#77736B]">Included services: </span>
                        {pkg.includedServices.map((s) => s.name).join(", ") || "—"}
                      </p>
                      <p>
                        <span className="font-semibold text-[#77736B]">Included staff: </span>
                        {pkg.includedStaff.length > 0
                          ? pkg.includedStaff.map((st) => st.displayName).join(", ")
                          : "Assigned on confirmation"}
                      </p>
                      {pkg.conditions && (
                        <p className="text-[#77736B]">
                          <span className="font-semibold">Conditions: </span>
                          {pkg.conditions}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Package Card Footer Actions */}
                <div className="flex items-center justify-between border-t border-[#E6B325]/20 bg-[#FAF5E9]/50 px-4 py-2.5">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#111111]">
                    <input
                      type="checkbox"
                      checked={pkg.isActive}
                      aria-label={`Active status for ${pkg.name}`}
                      className="h-4 w-4 cursor-pointer accent-[#B8860B]"
                      onChange={() => void handleToggleActive(pkg)}
                    />
                    <span>{pkg.isActive ? "Active" : "Inactive"}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => openEdit(pkg)}
                    className="rounded-lg border border-[#B8860B]/50 bg-[#FFFDF8] px-3 py-1.5 text-xs font-semibold text-[#171511] transition hover:border-[#B8860B] hover:bg-[#FAF5E9]"
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? `Edit Package · ${editing.name}` : "Add New Package"}
        subtitle={
          editing
            ? "Update package pricing, included services, assigned staff, or optional image."
            : "Configure package details, services, and optional display image."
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

          {/* A. Package Information */}
          <section className="rounded-xl border border-[#E6B325]/30 bg-[#FFFDF8] p-4 shadow-sm sm:p-5">
            <div className="mb-3.5 border-b border-[#E6B325]/20 pb-2.5">
              <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#171511]">
                A. Package Information
              </h3>
              <p className="text-xs text-[#77736B]">
                Name, code, pricing, duration, and customer-facing description.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="label">
                  Package Name <span className="text-red-600">*</span>
                </label>
                <input
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  required
                  placeholder="e.g. Gold Event Security"
                  value={form.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setForm((f) => ({
                      ...f,
                      name: nextName,
                      code: !codeManuallyEdited ? suggestPackageCode(nextName) : f.code,
                    }));
                  }}
                />
              </div>
              <div>
                <label className="label">
                  Package Code <span className="text-red-600">*</span>
                </label>
                <input
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  required
                  placeholder="e.g. PKG-EVENT-6H"
                  value={form.code}
                  onChange={(e) => {
                    setCodeManuallyEdited(true);
                    setForm((f) => ({ ...f, code: e.target.value }));
                  }}
                />
              </div>
              <div>
                <label className="label">
                  Price (INR) <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="e.g. 12000"
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  value={form.priceInr}
                  onChange={(e) => setForm((f) => ({ ...f, priceInr: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">
                  Duration <span className="text-red-600">*</span>
                </label>
                <input
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B]"
                  required
                  placeholder="e.g. 6 hours"
                  value={form.durationLabel}
                  onChange={(e) => setForm((f) => ({ ...f, durationLabel: e.target.value }))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">
                  Description <span className="text-red-600">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Summarize what this package includes for customers"
                  className="input !h-auto border-[#E6B325]/35 bg-[#FFFDF8] py-2 focus:border-[#B8860B]"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
            </div>
          </section>

          {/* B. Package Configuration */}
          <section className="rounded-xl border border-[#E6B325]/30 bg-[#FFFDF8] p-4 shadow-sm sm:p-5">
            <div className="mb-3.5 border-b border-[#E6B325]/20 pb-2.5">
              <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#171511]">
                B. Package Configuration
              </h3>
              <p className="text-xs text-[#77736B]">
                Staff count, included services, assigned bouncers, and visibility status.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">
                  Included Staff Count <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  className="input border-[#E6B325]/35 bg-[#FFFDF8] focus:border-[#B8860B] sm:max-w-xs"
                  value={form.includedStaffCount}
                  onChange={(e) => setForm((f) => ({ ...f, includedStaffCount: e.target.value }))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Package Conditions (Optional)</label>
                <textarea
                  rows={2}
                  className="input !h-auto border-[#E6B325]/35 bg-[#FFFDF8] py-2 focus:border-[#B8860B]"
                  placeholder="Advance payment, travel, shift hours, etc."
                  value={form.conditions}
                  onChange={(e) => setForm((f) => ({ ...f, conditions: e.target.value }))}
                />
              </div>
            </div>

            <div className="mt-4">
              <span className="label">
                Included Services <span className="text-red-600">*</span> (select at least 1)
              </span>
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
                      onChange={() => toggleId("serviceIds", svc.id)}
                    />
                    <span className="font-medium text-[#111111]">{svc.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <span className="label">
                Included Active Staff Profiles ({form.staffIds.length} / {configuredStaffCount} selected)
              </span>
              <p className="mt-0.5 text-[11px] text-[#77736B]">
                Select exactly {configuredStaffCount} bouncer(s) before publishing (Active). Inactive drafts can be saved incomplete.
              </p>

              {form.serviceIds.length === 0 ? (
                <p className="mt-2 rounded-lg border border-[#E6B325]/30 bg-[#FAF5E9]/70 px-3 py-2.5 text-xs text-[#77736B]">
                  Select at least one service above to view eligible bouncers.
                </p>
              ) : eligibleStaffOptions.length === 0 ? (
                <p className="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900">
                  No bouncers are available for the selected services.
                </p>
              ) : (
                <div ref={staffDropdownRef} className="relative mt-2">
                  {selectedStaffDetails.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {selectedStaffDetails.map((st) => (
                        <span
                          key={st.id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#E6B325]/50 bg-[#171511] px-2.5 py-1 text-[11px] font-medium text-[#F7E3A1]"
                        >
                          <span>
                            {st.displayName} ({st.code})
                          </span>
                          <button
                            type="button"
                            aria-label={`Remove ${st.displayName}`}
                            onClick={() => toggleId("staffIds", st.id)}
                            className="rounded-full p-0.5 text-[#F7E3A1]/80 hover:bg-white/10 hover:text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    aria-expanded={staffDropdownOpen}
                    onClick={() => setStaffDropdownOpen((open) => !open)}
                    className="flex w-full items-center justify-between rounded-lg border border-[#E6B325]/40 bg-[#FFFDF8] px-3 py-2.5 text-left text-xs font-medium text-[#111111] transition hover:border-[#B8860B]"
                  >
                    <span>
                      {form.staffIds.length > 0
                        ? `${form.staffIds.length} of ${configuredStaffCount} bouncer(s) selected · ${eligibleStaffOptions.length} eligible`
                        : `Search & select bouncers (${eligibleStaffOptions.length} eligible)`}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-[#77736B] transition-transform",
                        staffDropdownOpen && "rotate-180",
                      )}
                    />
                  </button>

                  {staffDropdownOpen && (
                    <div className="mt-1.5 overflow-hidden rounded-xl border border-[#E6B325]/45 bg-[#FFFDF8] shadow-lg">
                      <div className="flex items-center gap-2 border-b border-[#E6B325]/25 bg-[#FAF5E9] px-3 py-2">
                        <Search className="h-3.5 w-3.5 shrink-0 text-[#77736B]" />
                        <input
                          type="search"
                          value={staffSearch}
                          onChange={(e) => setStaffSearch(e.target.value)}
                          placeholder="Search by bouncer name or staff code..."
                          aria-label="Search eligible bouncers"
                          className="w-full bg-transparent text-xs text-[#111111] outline-none placeholder:text-[#77736B]"
                        />
                      </div>
                      <div className="max-h-56 divide-y divide-[#E6B325]/15 overflow-y-auto">
                        {filteredStaffOptions.length === 0 ? (
                          <p className="px-3 py-4 text-center text-xs text-[#77736B]">
                            No eligible bouncers match &ldquo;{staffSearch}&rdquo;.
                          </p>
                        ) : (
                          filteredStaffOptions.map((st) => {
                            const isSelected = form.staffIds.includes(st.id);
                            const atLimit =
                              !isSelected && form.staffIds.length >= configuredStaffCount;
                            return (
                              <button
                                key={st.id}
                                type="button"
                                disabled={atLimit}
                                onClick={() => toggleId("staffIds", st.id)}
                                className={cn(
                                  "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition",
                                  isSelected
                                    ? "bg-[#FAF5E9] font-semibold text-[#111111]"
                                    : "hover:bg-[#FAF5E9]/60 text-[#171511]",
                                  atLimit && "cursor-not-allowed opacity-50",
                                )}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-medium text-[#111111]">
                                    {st.displayName}{" "}
                                    <span className="text-[#77736B]">({st.code})</span>
                                  </p>
                                  <p className="truncate text-[11px] text-[#77736B]">
                                    {st.serviceCategory}
                                  </p>
                                </div>
                                {isSelected && (
                                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#171511] text-[#F7E3A1]">
                                    <Check className="h-3 w-3" />
                                  </span>
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 border-t border-[#E6B325]/20 pt-3.5 text-xs font-medium text-[#171511]">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#B8860B]"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
                Active package (visible to customers)
              </label>
            </div>
          </section>

          {/* C. Package Image */}
          <section className="rounded-xl border border-[#E6B325]/30 bg-[#FFFDF8] p-4 shadow-sm sm:p-5">
            <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-[#E6B325]/20 pb-2.5">
              <div>
                <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#171511]">
                  C. Package Image
                </h3>
                <p className="text-xs text-[#77736B]">
                  JPEG, PNG, or WebP (max 2 MB). Without an image, the circular initial avatar is shown.
                </p>
              </div>
              <span className="rounded-full border border-[#E6B325]/45 bg-[#FAF5E9] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#77736B]">
                Optional
              </span>
            </div>
            <div className="flex items-center gap-4 rounded-xl border border-[#E6B325]/30 bg-[#FAF5E9]/60 p-3.5">
              <PackageAvatar
                name={form.name}
                imageUrl={previewImageUrl ?? (removeImage ? null : editing?.imageUrl)}
                size="lg"
              />
              <div className="min-w-0 flex-1 space-y-2">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Package Image"
                  className="block w-full text-xs text-[#171511] file:mr-2.5 file:cursor-pointer file:rounded-lg file:border file:border-[#B8860B]/60 file:bg-[#FFFDF8] file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-[#171511] hover:file:bg-[#FAF5E9]"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setImageFile(file);
                    if (file) setRemoveImage(false);
                  }}
                />
                <p className="text-[11px] text-[#77736B]">
                  {removeImage
                    ? "Package image will be removed and revert to the initial avatar."
                    : imageFile
                      ? "New package image selected."
                      : editing?.imageUrl
                        ? "Current package image will be kept."
                        : "Leave empty to display the circular first-letter avatar."}
                </p>
                {(imageFile || (!removeImage && editing?.imageUrl)) && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      if (editing?.imageUrl) setRemoveImage(true);
                    }}
                    className="text-[11px] font-semibold text-red-700 underline hover:text-red-900"
                  >
                    Remove package image
                  </button>
                )}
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
                  ? "Update Package"
                  : "Save Package"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
