"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Modal from "@/components/shared/Modal";
import { clearBookingCatalogCache } from "@/lib/api/booking-client";
import {
  ADMIN_CACHE_KEYS,
  fetchAdminCached,
  invalidateAdminCache,
  peekAdminCache,
} from "@/lib/api/client";
import type { AdminServiceItem, AdminServiceListData } from "@/types/booking-api";
import type { ApiResponse } from "@/types/enquiry-api";
import { cn } from "@/utils/cn";

interface ServiceFormState {
  name: string;
  slug: string;
  icon: string;
  description: string;
  sortOrder: string;
  isActive: boolean;
}

function emptyServiceForm(): ServiceFormState {
  return {
    name: "",
    slug: "",
    icon: "🛡️",
    description: "",
    sortOrder: "0",
    isActive: true,
  };
}

function formFromService(item: AdminServiceItem): ServiceFormState {
  return {
    name: item.name,
    slug: item.slug,
    icon: item.icon,
    description: item.description,
    sortOrder: String(item.sortOrder),
    isActive: item.isActive,
  };
}

function suggestServiceSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export default function ServicesAdminPage() {
  const [data, setData] = useState<AdminServiceListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const hasDataRef = useRef(false);
  hasDataRef.current = Boolean(data);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminServiceItem | null>(null);
  const [form, setForm] = useState<ServiceFormState>(() => emptyServiceForm());
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const loadServices = useCallback(async (signal?: AbortSignal, forceRefresh = false) => {
    const cached = forceRefresh
      ? null
      : peekAdminCache<AdminServiceListData>(ADMIN_CACHE_KEYS.SERVICES);
    if (cached) {
      setData(cached.data);
      setError(null);
      setLoading(false);
    } else if (!hasDataRef.current) {
      setLoading(true);
      setError(null);
    }

    try {
      const fresh = await fetchAdminCached<AdminServiceListData>(ADMIN_CACHE_KEYS.SERVICES, {
        signal,
        forceRefresh: true,
      });
      if (signal?.aborted) return;
      setData(fresh);
      setError(null);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      if (!cached && !hasDataRef.current) {
        setError(err instanceof Error ? err.message : "Failed to load services.");
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadServices(controller.signal);
    return () => controller.abort();
  }, [loadServices]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyServiceForm());
    setSlugManuallyEdited(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: AdminServiceItem) => {
    setEditing(item);
    setForm(formFromService(item));
    setSlugManuallyEdited(true);
    setFormError(null);
    setModalOpen(true);
  };

  const handleToggleActive = async (item: AdminServiceItem) => {
    if (togglingId) return;
    setTogglingId(item.id);
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/services/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const json = (await res.json()) as ApiResponse<AdminServiceItem>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to update service status.");
      }
      setFeedback(`${json.data.name} is now ${json.data.isActive ? "active" : "inactive"}.`);
      invalidateAdminCache(
        ADMIN_CACHE_KEYS.SERVICES,
        ADMIN_CACHE_KEYS.STAFF,
        ADMIN_CACHE_KEYS.PACKAGES,
      );
      clearBookingCatalogCache();
      void loadServices(undefined, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update service status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setFormError(null);
    setFeedback(null);

    try {
      const payload = editing
        ? {
            name: form.name.trim(),
            icon: form.icon.trim(),
            description: form.description.trim(),
            sortOrder: Number(form.sortOrder || 0),
            isActive: form.isActive,
          }
        : {
            name: form.name.trim(),
            slug: form.slug.trim().toLowerCase(),
            icon: form.icon.trim(),
            description: form.description.trim(),
            sortOrder: Number(form.sortOrder || 0),
            isActive: form.isActive,
          };

      const url = editing
        ? `/api/admin/services/${encodeURIComponent(editing.id)}`
        : "/api/admin/services";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiResponse<AdminServiceItem>;
      if (!res.ok || !json.success) {
        const fieldMsg = !json.success && json.error.fieldErrors
          ? Object.values(json.error.fieldErrors)[0]
          : undefined;
        throw new Error(fieldMsg || (!json.success ? json.error.message : "Failed to save service."));
      }

      setModalOpen(false);
      setFeedback(editing ? `Service "${json.data.name}" updated.` : `Service "${json.data.name}" created.`);
      invalidateAdminCache(
        ADMIN_CACHE_KEYS.SERVICES,
        ADMIN_CACHE_KEYS.STAFF,
        ADMIN_CACHE_KEYS.PACKAGES,
      );
      clearBookingCatalogCache();
      void loadServices(undefined, true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save service.");
    } finally {
      setSaving(false);
    }
  };

  const counts = data?.counts ?? { total: 0, active: 0, inactive: 0 };
  const items = data?.items ?? [];

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Service Categories</h1>
          <p className="text-xs text-stone-500">
            Create, edit, and activate or deactivate service categories for bookings, staff, and packages.
          </p>
        </div>
        <button type="button" className="btn btn-sm" onClick={openCreate}>
          + Add service
        </button>
      </div>

      <div className="mb-5 grid grid-cols-3 gap-4 max-w-2xl">
        <div className="card border-l-4 border-stone-400">
          <p className="text-sm text-stone-500">Total</p>
          <p className="font-display text-4xl">{loading && !data ? "—" : counts.total}</p>
        </div>
        <div className="card border-l-4 border-brand">
          <p className="text-sm text-stone-500">Active</p>
          <p className="font-display text-4xl">{loading && !data ? "—" : counts.active}</p>
        </div>
        <div className="card border-l-4 border-neutral-800">
          <p className="text-sm text-stone-500">Inactive</p>
          <p className="font-display text-4xl">{loading && !data ? "—" : counts.inactive}</p>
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

      <div className="card overflow-x-auto">
        {loading && !data ? (
          <p className="py-8 text-center text-sm text-stone-500">Loading services…</p>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-stone-500">No services configured yet.</p>
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                {["Service", "Slug", "Order", "Dependencies", "Active", ""].map((h) => (
                  <th key={h} className="th">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id} className={cn(!s.isActive && "opacity-60")}>
                  <td className="td">
                    <p className="font-semibold text-neutral-900">
                      {s.icon} {s.name}
                    </p>
                    <p className="max-w-md text-xs text-stone-500">{s.description}</p>
                  </td>
                  <td className="td font-mono text-xs text-stone-600">{s.slug}</td>
                  <td className="td text-xs">{s.sortOrder}</td>
                  <td className="td text-xs text-stone-600">
                    {s.staffCount} staff · {s.packageCount} pkg · {s.bookingCount} bookings
                  </td>
                  <td className="td">
                    <input
                      type="checkbox"
                      checked={s.isActive}
                      disabled={togglingId === s.id}
                      aria-label={`Active status for ${s.name}`}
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
        title={editing ? `Edit ${editing.name}` : "Add service category"}
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-sm">
          {formError && (
            <p role="alert" className="rounded bg-red-100 p-2 text-xs font-medium text-red-800">
              {formError}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Service Name</label>
              <input
                className="input"
                required
                minLength={2}
                maxLength={100}
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((f) => ({
                    ...f,
                    name,
                    ...(!editing && !slugManuallyEdited ? { slug: suggestServiceSlug(name) } : {}),
                  }));
                }}
              />
            </div>
            <div>
              <label className="label">
                Slug {editing ? "(immutable)" : "(URL-safe identifier)"}
              </label>
              <input
                className={cn("input font-mono text-xs", editing && "bg-stone-100 text-stone-500")}
                required
                disabled={!!editing}
                readOnly={!!editing}
                placeholder="e.g. celebrity-vip-bouncers"
                value={form.slug}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setForm((f) => ({ ...f, slug: e.target.value }));
                }}
              />
            </div>
            <div>
              <label className="label">Icon (emoji or short symbol)</label>
              <input
                className="input"
                required
                maxLength={16}
                value={form.icon}
                onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Sort Order</label>
              <input
                type="number"
                min={0}
                max={10000}
                required
                className="input"
                value={form.sortOrder}
                onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="label">Description</label>
            <textarea
              rows={2}
              required
              minLength={2}
              maxLength={500}
              className="input !h-auto py-2"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <label className="flex items-center gap-2 pt-1 text-xs">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            />
            Active (visible for bookings and staff/package assignment)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-o btn-sm" disabled={saving} onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-sm" disabled={saving}>
              {saving ? "Saving…" : editing ? "Save changes" : "Create service"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
