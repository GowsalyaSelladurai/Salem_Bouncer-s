"use client";

import { useCallback, useEffect, useState } from "react";
import Modal from "@/components/shared/Modal";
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

export default function PackagesManager({
  onDataLoaded,
}: {
  onDataLoaded?: (data: AdminPackageListData) => void;
}) {
  const [data, setData] = useState<AdminPackageListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminPackageItem | null>(null);
  const [form, setForm] = useState<PackageFormState>(() => emptyPackageForm());
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadPackages = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/admin/packages", { cache: "no-store", signal });
        const json = (await res.json()) as ApiResponse<AdminPackageListData>;
        if (!res.ok || !json.success) {
          throw new Error(!json.success ? json.error.message : "Failed to load packages.");
        }
        setData(json.data);
        onDataLoaded?.(json.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load packages.");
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
    setCodeManuallyEdited(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (pkg: AdminPackageItem) => {
    setEditing(pkg);
    setForm(formFromPackage(pkg));
    setCodeManuallyEdited(true);
    setFormError(null);
    setModalOpen(true);
  };

  const parsedStaffCount = Number.parseInt(form.includedStaffCount, 10);
  const configuredStaffCount =
    Number.isFinite(parsedStaffCount) && parsedStaffCount >= 1 ? parsedStaffCount : 1;

  const toggleId = (field: "serviceIds" | "staffIds", id: string) => {
    if (field === "staffIds" && !form.staffIds.includes(id) && form.staffIds.length >= configuredStaffCount) {
      setFormError(
        `You can select at most ${configuredStaffCount} bouncer(s) to match Included Staff Count.`,
      );
      return;
    }
    setFormError(null);
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(id)
        ? prev[field].filter((item) => item !== id)
        : [...prev[field], id],
    }));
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
      void loadPackages();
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

      setModalOpen(false);
      setFeedback(editing ? "Package updated." : "Package created.");
      void loadPackages();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save package.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {feedback && (
        <p role="status" className="rounded-lg bg-green-100 px-3 py-2 text-xs font-medium text-green-800">
          {feedback}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-red-100 px-3 py-2 text-xs font-medium text-red-800">
          {error}
        </p>
      )}

      <div className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3>
              Packages ({data?.counts.active ?? 0} active / {data?.counts.total ?? 0} total)
            </h3>
            <p className="text-xs text-stone-500">
              Active packages created here appear in the customer booking form when Package is selected.
            </p>
          </div>
          <button type="button" className="btn btn-sm" onClick={openCreate}>
            + Add package
          </button>
        </div>

        {loading && !data ? (
          <p className="py-6 text-center text-sm text-stone-500">Loading packages…</p>
        ) : (data?.items ?? []).length === 0 ? (
          <p className="py-6 text-center text-sm text-stone-500">No packages configured yet.</p>
        ) : (
          <div className="space-y-3">
            {(data?.items ?? []).map((pkg) => (
              <div
                key={pkg.id}
                className={cn(
                  "rounded-lg border border-stone-200 p-3 text-sm",
                  !pkg.isActive && "opacity-60",
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-neutral-900">
                      {pkg.name}{" "}
                      <span className="text-xs font-normal text-stone-500">({pkg.code})</span>
                    </p>
                    <p className="text-xs text-stone-600">{pkg.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-neutral-900">{inr(pkg.priceInr)}</span>
                    <label className="flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={pkg.isActive}
                        aria-label={`Active status for ${pkg.name}`}
                        className="accent-yellow-500"
                        onChange={() => void handleToggleActive(pkg)}
                      />
                      Active
                    </label>
                    <button type="button" className="btn-o btn-sm" onClick={() => openEdit(pkg)}>
                      Edit
                    </button>
                  </div>
                </div>
                <div className="mt-2 space-y-0.5 text-xs text-stone-600">
                  <p>
                    Staff count: {pkg.includedStaffCount} · Duration: {pkg.durationLabel} · Bookings:{" "}
                    {pkg.bookingCount}
                  </p>
                  <p>Services: {pkg.includedServices.map((s) => s.name).join(", ") || "—"}</p>
                  <p>
                    Included staff:{" "}
                    {pkg.includedStaff.length > 0
                      ? pkg.includedStaff.map((st) => st.displayName).join(", ")
                      : "Assigned on confirmation"}
                  </p>
                  {pkg.conditions && <p className="text-stone-500">Conditions: {pkg.conditions}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : "Create package"}
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-sm">
          {formError && (
            <p role="alert" className="rounded bg-red-100 p-2 text-xs font-medium text-red-800">
              {formError}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Package Name</label>
              <input
                className="input"
                required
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
              <label className="label">Package Code</label>
              <input
                className="input"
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
              <label className="label">Price (INR)</label>
              <input
                type="number"
                min={1}
                required
                className="input"
                value={form.priceInr}
                onChange={(e) => setForm((f) => ({ ...f, priceInr: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Included Staff Count</label>
              <input
                type="number"
                min={1}
                required
                className="input"
                value={form.includedStaffCount}
                onChange={(e) => setForm((f) => ({ ...f, includedStaffCount: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Duration</label>
              <input
                className="input"
                required
                value={form.durationLabel}
                onChange={(e) => setForm((f) => ({ ...f, durationLabel: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Sort Order</label>
              <input
                type="number"
                min={0}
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
              className="input !h-auto py-2"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div>
            <label className="label">Package Conditions</label>
            <textarea
              rows={2}
              className="input !h-auto py-2"
              placeholder="Advance payment, travel, shift hours, etc."
              value={form.conditions}
              onChange={(e) => setForm((f) => ({ ...f, conditions: e.target.value }))}
            />
          </div>

          <div>
            <span className="label">Included Services (select at least 1)</span>
            <div className="mt-1 grid grid-cols-2 gap-1.5 text-xs">
              {(data?.services ?? []).map((svc) => (
                <label key={svc.id} className="flex items-center gap-2 rounded border border-stone-200 px-2.5 py-1.5">
                  <input
                    type="checkbox"
                    checked={form.serviceIds.includes(svc.id)}
                    onChange={() => toggleId("serviceIds", svc.id)}
                  />
                  <span>{svc.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <span className="label">
              Included Active Staff Profiles ({form.staffIds.length} / {configuredStaffCount} selected)
            </span>
            <p className="mt-0.5 text-[11px] text-stone-500">
              Select exactly {configuredStaffCount} bouncer(s) before publishing (Active). Inactive drafts can be saved incomplete.
            </p>
            <div className="mt-1 grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto text-xs">
              {(data?.staffOptions ?? []).map((st) => {
                const isChecked = form.staffIds.includes(st.id);
                const atLimit = !isChecked && form.staffIds.length >= configuredStaffCount;
                return (
                  <label
                    key={st.id}
                    className={cn(
                      "flex items-center gap-2 rounded border border-stone-200 px-2.5 py-1.5",
                      atLimit && "opacity-60",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={atLimit}
                      onChange={() => toggleId("staffIds", st.id)}
                    />
                    <span>
                      {st.displayName} ({st.code})
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            />
            Active package (visible to customers)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-o btn-sm" disabled={saving} onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-sm" disabled={saving}>
              {saving ? "Saving…" : "Save package"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
