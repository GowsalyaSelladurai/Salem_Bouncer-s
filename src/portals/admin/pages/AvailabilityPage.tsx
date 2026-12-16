"use client";

import { useCallback, useEffect, useState } from "react";
import Modal from "@/components/shared/Modal";
import { formatIstDateTime } from "@/lib/booking-interval";
import type { AdminAvailabilityListData, AdminStaffUnavailabilityItem } from "@/types/booking-api";
import type { ApiResponse } from "@/types/enquiry-api";
import { cn } from "@/utils/cn";

interface AvailabilityFormState {
  staffProfileId: string;
  date: string;
  endDate: string;
  isFullDay: boolean;
  startTime: string;
  endTime: string;
  reason: string;
}

function emptyForm(staffId: string): AvailabilityFormState {
  const today = new Date().toISOString().slice(0, 10);
  return {
    staffProfileId: staffId,
    date: today,
    endDate: "",
    isFullDay: true,
    startTime: "09:00",
    endTime: "18:00",
    reason: "",
  };
}

function formFromItem(item: AdminStaffUnavailabilityItem): AvailabilityFormState {
  return {
    staffProfileId: item.staffProfileId,
    date: item.date,
    endDate: item.endDate ?? "",
    isFullDay: item.isFullDay,
    startTime: item.startTime ?? "09:00",
    endTime: item.endTime ?? "18:00",
    reason: item.reason ?? "",
  };
}

export default function AvailabilityAdminPage() {
  const [data, setData] = useState<AdminAvailabilityListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [staffFilter, setStaffFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [includeCancelled, setIncludeCancelled] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminStaffUnavailabilityItem | null>(null);
  const [form, setForm] = useState<AvailabilityFormState>(() => emptyForm(""));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadAvailability = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (staffFilter !== "ALL") params.set("staffProfileId", staffFilter);
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);
      if (includeCancelled) params.set("includeCancelled", "true");

      try {
        const res = await fetch(`/api/admin/availability?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const json = (await res.json()) as ApiResponse<AdminAvailabilityListData>;
        if (!res.ok || !json.success) {
          throw new Error(!json.success ? json.error.message : "Failed to load availability.");
        }
        setData(json.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load availability.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [staffFilter, fromDate, toDate, includeCancelled],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadAvailability(controller.signal);
    return () => controller.abort();
  }, [loadAvailability]);

  const openCreate = () => {
    const defaultStaff = data?.staffOptions.find((s) => s.isActive)?.id ?? data?.staffOptions[0]?.id ?? "";
    setEditing(null);
    setForm(emptyForm(defaultStaff));
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: AdminStaffUnavailabilityItem) => {
    setEditing(item);
    setForm(formFromItem(item));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    setFeedback(null);

    try {
      const payload = {
        staffProfileId: form.staffProfileId,
        date: form.date,
        endDate: form.endDate.trim() || null,
        isFullDay: form.isFullDay,
        startTime: form.isFullDay ? null : form.startTime,
        endTime: form.isFullDay ? null : form.endTime,
        reason: form.reason.trim() || null,
      };

      const url = editing
        ? `/api/admin/availability/${encodeURIComponent(editing.id)}`
        : "/api/admin/availability";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiResponse<AdminStaffUnavailabilityItem>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to save availability block.");
      }

      setModalOpen(false);
      setFeedback(editing ? "Unavailability block updated." : "Unavailability block created.");
      void loadAvailability();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save availability block.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (item: AdminStaffUnavailabilityItem) => {
    if (!window.confirm(`Cancel unavailability block for ${item.staffName} on ${item.date}?`)) {
      return;
    }
    setFeedback(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/availability/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as ApiResponse<AdminStaffUnavailabilityItem>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to cancel availability block.");
      }
      setFeedback(`Cancelled unavailability block for ${item.staffName}.`);
      void loadAvailability();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to cancel availability block.");
    }
  };

  const items = data?.items ?? [];

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Staff Availability (IST)</h1>
          <p className="text-xs text-stone-500">
            Manage full-day and partial-day staff unavailability blocks in Asia/Kolkata (IST).
          </p>
        </div>
        <button type="button" className="btn btn-sm" onClick={openCreate}>
          + Mark Unavailable
        </button>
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

      <div className="card mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          className="input"
          value={staffFilter}
          onChange={(e) => setStaffFilter(e.target.value)}
        >
          <option value="ALL">All staff members</option>
          {(data?.staffOptions ?? []).map((st) => (
            <option key={st.id} value={st.id}>
              {st.displayName} ({st.code}){!st.isActive ? " [Inactive]" : ""}
            </option>
          ))}
        </select>
        <input
          type="date"
          className="input"
          aria-label="From date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
        />
        <input
          type="date"
          className="input"
          aria-label="To date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
        />
        <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
          <input
            type="checkbox"
            checked={includeCancelled}
            onChange={(e) => setIncludeCancelled(e.target.checked)}
          />
          Show cancelled blocks
        </label>
      </div>

      <div className="card overflow-x-auto">
        {loading && !data ? (
          <p className="py-8 text-center text-sm text-stone-500">Loading availability blocks…</p>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-stone-500">
            No staff unavailability blocks found for the selected filters.
          </p>
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                {["Staff", "Date", "Time Window (IST)", "Type", "Reason / Internal Note", "Status", ""].map(
                  (h) => (
                    <th key={h} className="th">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className={cn(!item.isActive && "opacity-55")}>
                  <td className="td">
                    <p className="font-semibold text-neutral-900">{item.staffName}</p>
                    <p className="text-xs text-stone-500">{item.staffCode}</p>
                  </td>
                  <td className="td text-xs">
                    {item.date}
                    {item.endDate && item.endDate !== item.date ? ` to ${item.endDate}` : ""}
                  </td>
                  <td className="td text-xs">
                    {item.isFullDay
                      ? "00:00 – 23:59 IST"
                      : `${item.startTime ?? "—"} – ${item.endTime ?? "—"} IST`}
                    <span className="block text-[11px] text-stone-500">
                      {formatIstDateTime(new Date(item.startAt))}
                    </span>
                  </td>
                  <td className="td text-xs">
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 font-medium">
                      {item.isFullDay ? "Full day" : "Partial day"}
                    </span>
                  </td>
                  <td className="td text-xs text-stone-600">{item.reason ?? "—"}</td>
                  <td className="td text-xs">
                    {item.isActive ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                        Active
                      </span>
                    ) : (
                      <span className="rounded-full bg-stone-200 px-2 py-0.5 font-semibold text-stone-700">
                        Cancelled
                      </span>
                    )}
                  </td>
                  <td className="td">
                    {item.isActive && (
                      <div className="flex gap-1.5">
                        <button type="button" className="btn-o btn-sm" onClick={() => openEdit(item)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-o btn-sm text-red-700"
                          onClick={() => void handleCancel(item)}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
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
        title={editing ? `Edit unavailability (${editing.staffName})` : "Mark staff unavailable"}
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-sm">
          {formError && (
            <p role="alert" className="rounded bg-red-100 p-2 text-xs font-medium text-red-800">
              {formError}
            </p>
          )}
          <div>
            <label className="label">Staff Member</label>
            <select
              className="input"
              required
              value={form.staffProfileId}
              onChange={(e) => setForm((f) => ({ ...f, staffProfileId: e.target.value }))}
            >
              <option value="">Select staff member…</option>
              {(data?.staffOptions ?? []).map((st) => (
                <option key={st.id} value={st.id}>
                  {st.displayName} ({st.code}){!st.isActive ? " [Inactive]" : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Start Date</label>
              <input
                type="date"
                required
                className="input"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">End Date (optional, multi-day)</label>
              <input
                type="date"
                className="input"
                value={form.endDate}
                onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={form.isFullDay}
              onChange={(e) => setForm((f) => ({ ...f, isFullDay: e.target.checked }))}
            />
            Full-day unavailability (IST)
          </label>

          {!form.isFullDay && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label">Start Time (IST)</label>
                <input
                  type="time"
                  required
                  className="input"
                  value={form.startTime}
                  onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">End Time (IST)</label>
                <input
                  type="time"
                  required
                  className="input"
                  value={form.endTime}
                  onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
                />
              </div>
            </div>
          )}

          <div>
            <label className="label">Reason / Internal Note (optional, admin-only)</label>
            <textarea
              rows={2}
              className="input !h-auto py-2"
              placeholder="e.g. Personal commitment, medical leave, rest day"
              value={form.reason}
              onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-o btn-sm" disabled={saving} onClick={() => setModalOpen(false)}>
              Close
            </button>
            <button type="submit" className="btn btn-sm" disabled={saving}>
              {saving ? "Saving…" : "Save unavailability"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
