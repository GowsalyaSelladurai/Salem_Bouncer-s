"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Modal from "@/components/shared/Modal";
import Tabs from "@/components/shared/Tabs";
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
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadStaff = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/staff", { cache: "no-store", signal });
      const json = (await res.json()) as ApiResponse<AdminStaffListData>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to load staff profiles.");
      }
      setData(json.data);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Failed to load staff profiles.");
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
    setPhotoFile(null);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: AdminStaffItem) => {
    setEditing(item);
    setForm(formFromItem(item));
    setPhotoFile(null);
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
      void loadStaff();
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

      const url = editing ? `/api/admin/staff/${encodeURIComponent(editing.id)}` : "/api/admin/staff";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiResponse<AdminStaffItem>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to save staff profile.");
      }

      if (photoFile) {
        const fd = new FormData();
        fd.append("photo", photoFile);
        const photoRes = await fetch(`/api/admin/staff/${encodeURIComponent(json.data.id)}/photo`, {
          method: "POST",
          body: fd,
        });
        const photoJson = (await photoRes.json()) as ApiResponse<AdminStaffItem>;
        if (!photoRes.ok || !photoJson.success) {
          throw new Error(
            !photoJson.success
              ? `Profile saved, but photo upload failed: ${photoJson.error.message}`
              : "Profile saved, but photo upload failed.",
          );
        }
      }

      setModalOpen(false);
      setFeedback(editing ? "Staff profile updated." : "Staff profile created.");
      void loadStaff();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save staff profile.");
    } finally {
      setSaving(false);
    }
  };

  const counts = data?.counts ?? { total: 0, active: 0, consultancyAvailable: 0 };

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Staff &amp; Packages</h1>
          <p className="text-xs text-stone-500">
            Manage individual Consultancy bouncers and event Packages in PostgreSQL.
          </p>
        </div>
        {activeTab === 0 && (
          <button type="button" className="btn btn-sm" onClick={openCreate}>
            + Add bouncer
          </button>
        )}
      </div>

      <div className="mb-5">
        <Tabs tabs={["Consultancy", "Packages"]} active={activeTab} onChange={setActiveTab} />
      </div>

      {activeTab === 1 ? (
        <PackagesManager />
      ) : (
        <>

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <div className="card border-l-4 border-stone-400">
          <p className="text-sm text-stone-500">Total staff</p>
          <p className="font-display text-4xl">{loading && !data ? "—" : counts.total}</p>
        </div>
        <div className="card border-l-4 border-brand">
          <p className="text-sm text-stone-500">Active</p>
          <p className="font-display text-4xl">{loading && !data ? "—" : counts.active}</p>
        </div>
        <div className="card border-l-4 border-neutral-800">
          <p className="text-sm text-stone-500">Consultancy available</p>
          <p className="font-display text-4xl">{loading && !data ? "—" : counts.consultancyAvailable}</p>
        </div>
      </div>

      {feedback && (
        <p role="status" className="mb-4 rounded-lg bg-green-100 px-3 py-2 text-xs font-medium text-green-800">
          {feedback}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-100 px-3 py-2 text-xs font-medium text-red-800">
          {error}
        </p>
      )}

      <div className="card mb-4 flex flex-wrap items-center gap-3">
        <input
          type="search"
          className="input max-w-xs"
          placeholder="Search name, code, category, location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input max-w-[180px]"
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value as "ALL" | "ACTIVE" | "INACTIVE")}
        >
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active only</option>
          <option value="INACTIVE">Inactive only</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        {loading && !data ? (
          <p className="py-8 text-center text-sm text-stone-500">Loading staff profiles…</p>
        ) : filteredItems.length === 0 ? (
          <p className="py-8 text-center text-sm text-stone-500">No staff profiles match the current filters.</p>
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                {["Staff", "Category & Services", "Physical & Exp", "Public / Private Pay", "Bookings", "Active", ""].map(
                  (h) => (
                    <th key={h} className="th">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((s) => (
                <tr key={s.id} className={cn(!s.isActive && "opacity-60")}>
                  <td className="td">
                    <div className="flex items-center gap-2.5">
                      {s.photoUrl ? (
                        <img
                          src={s.photoUrl}
                          alt={s.displayName}
                          className="h-10 w-10 rounded-full border border-stone-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-200 text-xs font-bold text-stone-700">
                          {s.displayName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-neutral-900">{s.displayName}</p>
                          {s.applicationId && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                              From Hire{s.applicationRef ? ` · ${s.applicationRef}` : ""}
                            </span>
                          )}
                          {isProfileIncomplete(s) && (
                            <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[10px] font-semibold text-stone-700">
                              Incomplete
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-500">
                          {s.code} · {s.location ?? "Location not set"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="td">
                    <p className="font-medium">{s.serviceCategory}</p>
                    <p className="text-xs text-stone-500">
                      {s.services.length > 0 ? s.services.map((sv) => sv.name).join(", ") : s.specialization ?? "Specialization not set"}
                    </p>
                  </td>
                  <td className="td text-xs">
                    <p>
                      {s.heightCm} cm / {s.weightKg !== null ? `${s.weightKg} kg` : "Weight not set"} · {s.gender}
                    </p>
                    <p className="text-stone-500">{s.experienceYears} yrs exp</p>
                  </td>
                  <td className="td text-xs">
                    <p className="font-semibold text-neutral-900">
                      Public: {s.consultancyPriceInr ? inr(s.consultancyPriceInr) : "Not set"}
                    </p>
                    <p className="text-stone-500">
                      Internal: {s.internalSalaryInr !== null ? inr(s.internalSalaryInr) : "—"}
                      {s.commissionPercentOverride !== null ? ` · ${s.commissionPercentOverride}%` : ""}
                    </p>
                  </td>
                  <td className="td text-xs">
                    <p className="font-medium">{s.bookingCount} bookings</p>
                    {s.recentBookingReferences.length > 0 && (
                      <p className="text-stone-500">{s.recentBookingReferences.slice(0, 2).join(", ")}</p>
                    )}
                  </td>
                  <td className="td">
                    <input
                      type="checkbox"
                      checked={s.isActive}
                      aria-label={`Active status for ${s.displayName}`}
                      className="accent-yellow-500"
                      onChange={() => void handleToggleActive(s)}
                    />
                  </td>
                  <td className="td">
                    <button type="button" className="btn-o btn-sm" onClick={() => openEdit(s)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? `Edit ${editing.displayName}` : "Add staff profile"}
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-sm">
          {formError && (
            <p role="alert" className="rounded bg-red-100 p-2 text-xs font-medium text-red-800">
              {formError}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Full / Display Name</label>
              <input
                className="input"
                required
                value={form.displayName}
                onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Staff Code (auto if blank)</label>
              <input
                className="input"
                placeholder="e.g. SB-ARJUN-01"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Primary Service Category</label>
              <input
                className="input"
                required
                value={form.serviceCategory}
                onChange={(e) => setForm((f) => ({ ...f, serviceCategory: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Gender</label>
              <select
                className="input"
                value={form.gender}
                onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value as "Male" | "Female" | "Other" }))}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="label">Height (cm)</label>
              <input
                type="number"
                min={120}
                max={240}
                required
                className="input"
                value={form.heightCm}
                onChange={(e) => setForm((f) => ({ ...f, heightCm: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Weight (kg)</label>
              <input
                type="number"
                min={35}
                max={200}
                required
                className="input"
                value={form.weightKg}
                onChange={(e) => setForm((f) => ({ ...f, weightKg: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Experience (years)</label>
              <input
                type="number"
                min={0}
                max={60}
                required
                className="input"
                value={form.experienceYears}
                onChange={(e) => setForm((f) => ({ ...f, experienceYears: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Location</label>
              <input
                className="input"
                required
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Specialization</label>
              <input
                className="input"
                required
                value={form.specialization}
                onChange={(e) => setForm((f) => ({ ...f, specialization: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Languages</label>
              <input
                className="input"
                required
                value={form.languages}
                onChange={(e) => setForm((f) => ({ ...f, languages: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Public Consultancy Price (INR)</label>
              <input
                type="number"
                min={1}
                className="input"
                placeholder="Optional"
                value={form.consultancyPriceInr}
                onChange={(e) => setForm((f) => ({ ...f, consultancyPriceInr: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Profile Photo (JPEG/PNG/WebP, max 2 MB)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="input pt-1.5 text-xs"
                onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <div>
              <label className="label">Private Internal Salary (INR)</label>
              <input
                type="number"
                min={0}
                className="input"
                placeholder="Admin only"
                value={form.internalSalaryInr}
                onChange={(e) => setForm((f) => ({ ...f, internalSalaryInr: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Private Commission Override (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.01"
                className="input"
                placeholder="Admin only"
                value={form.commissionPercentOverride}
                onChange={(e) => setForm((f) => ({ ...f, commissionPercentOverride: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="label">Public Profile Description</label>
            <textarea
              rows={2}
              className="input !h-auto py-2"
              placeholder="Brief bio or public profile summary"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          {(data?.services ?? []).length > 0 && (
            <div>
              <span className="label">Applicable Services</span>
              <div className="mt-1 grid grid-cols-2 gap-1.5 text-xs">
                {(data?.services ?? []).map((svc) => (
                  <label key={svc.id} className="flex items-center gap-2 rounded border border-stone-200 px-2.5 py-1.5">
                    <input
                      type="checkbox"
                      checked={form.serviceIds.includes(svc.id)}
                      onChange={() => toggleService(svc.id)}
                    />
                    <span>{svc.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-4 pt-1 text-xs">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              />
              Active profile
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isAvailableForConsultancy}
                onChange={(e) => setForm((f) => ({ ...f, isAvailableForConsultancy: e.target.checked }))}
              />
              Available for Consultancy bookings
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-o btn-sm" disabled={saving} onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-sm" disabled={saving}>
              {saving ? "Saving…" : "Save profile"}
            </button>
          </div>
        </form>
      </Modal>
        </>
      )}
    </>
  );
}
