"use client";

import { useCallback, useEffect, useState } from "react";
import Modal from "@/components/shared/Modal";
import {
  BOOKING_MODELS,
  BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
  type BookingStatusValue,
} from "@/lib/booking-constants";
import { formatIstDateTime } from "@/lib/booking-interval";
import type {
  AdminBookingAssignmentItem,
  AdminBookingAssignmentsData,
  AdminBookingAvailabilityData,
  AdminBookingDetail,
  AdminBookingListData,
  AdminBookingSummary,
} from "@/types/booking-api";
import type { ApiResponse } from "@/types/enquiry-api";
import { cn } from "@/utils/cn";
import { inr } from "@/utils/format";
import StatusBadge from "../components/StatusBadge";

const PAGE_SIZE = 20;

const ALLOWED_TRANSITIONS: Record<BookingStatusValue, readonly BookingStatusValue[]> = {
  PENDING: ["UNDER_REVIEW", "QUOTATION_SHARED", "CONFIRMED", "CANCELLED"],
  UNDER_REVIEW: ["QUOTATION_SHARED", "CONFIRMED", "CANCELLED"],
  QUOTATION_SHARED: ["UNDER_REVIEW", "CONFIRMED", "CANCELLED"],
  CONFIRMED: ["STAFF_ASSIGNED", "COMPLETED", "CANCELLED"],
  STAFF_ASSIGNED: ["CONFIRMED", "COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

function Field({ label, value, wide }: { label: string; value: React.ReactNode; wide?: boolean }) {
  return (
    <div className={cn("rounded-lg bg-stone-50 p-2.5", wide && "col-span-2")}>
      <span className="block text-xs text-stone-500">{label}</span>
      <div className="mt-0.5 break-words font-medium text-neutral-900">{value}</div>
    </div>
  );
}

export default function BookingsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modelFilter, setModelFilter] = useState("ALL");
  const [notificationFilter, setNotificationFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<AdminBookingListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedSummary, setSelectedSummary] = useState<AdminBookingSummary | null>(null);
  const [detail, setDetail] = useState<AdminBookingDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [nextStatus, setNextStatus] = useState<BookingStatusValue>("UNDER_REVIEW");
  const [statusNote, setStatusNote] = useState("");

  const [availabilityData, setAvailabilityData] = useState<AdminBookingAvailabilityData | null>(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [assignmentsData, setAssignmentsData] = useState<AdminBookingAssignmentsData | null>(null);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);
  const [assigningOpen, setAssigningOpen] = useState(false);
  const [assignStaffId, setAssignStaffId] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [replacingItem, setReplacingItem] = useState<AdminBookingAssignmentItem | null>(null);
  const [replacementStaffId, setReplacementStaffId] = useState("");
  const [replacementReason, setReplacementReason] = useState("");

  const [actionBusy, setActionBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadList = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (debouncedSearch) params.set("q", debouncedSearch);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (modelFilter !== "ALL") params.set("bookingModel", modelFilter);
      if (notificationFilter !== "ALL") params.set("notificationStatus", notificationFilter);

      try {
        const res = await fetch(`/api/admin/bookings?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const json = (await res.json()) as ApiResponse<AdminBookingListData>;
        if (!res.ok || !json.success) {
          throw new Error(!json.success ? json.error.message : "Failed to load bookings.");
        }
        setData(json.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load bookings.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [page, debouncedSearch, statusFilter, modelFilter, notificationFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadList(controller.signal);
    return () => controller.abort();
  }, [loadList]);

  const syncDetailForms = (row: AdminBookingDetail) => {
    const allowed = ALLOWED_TRANSITIONS[row.status];
    setNextStatus(allowed[0] ?? row.status);
    setStatusNote("");
  };

  const loadAssignments = useCallback(async (bookingId: string): Promise<boolean> => {
    setAssignmentsLoading(true);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(bookingId)}/assignments`, {
        cache: "no-store",
      });
      const json = (await res.json()) as ApiResponse<AdminBookingAssignmentsData>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to load assigned staff.");
      }
      setAssignmentsData(json.data);
      return true;
    } catch (err) {
      setActionFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to load assigned staff.",
      });
      return false;
    } finally {
      setAssignmentsLoading(false);
    }
  }, []);

  const handleCheckAvailability = useCallback(async (bookingId: string) => {
    setAvailabilityLoading(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(bookingId)}/availability`, {
        cache: "no-store",
      });
      const json = (await res.json()) as ApiResponse<AdminBookingAvailabilityData>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to check availability.");
      }
      setAvailabilityData(json.data);
    } catch (err) {
      setActionFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to check availability.",
      });
    } finally {
      setAvailabilityLoading(false);
    }
  }, []);

  const openDetail = async (item: AdminBookingSummary) => {
    setSelectedSummary(item);
    setDetail(null);
    setDetailError(null);
    setActionFeedback(null);
    setAvailabilityData(null);
    setAssignmentsData(null);
    setAssigningOpen(false);
    setAssignStaffId("");
    setAssignNotes("");
    setReplacingItem(null);
    setReplacementStaffId("");
    setReplacementReason("");
    setDetailLoading(true);
    void loadAssignments(item.id);

    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(item.id)}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as ApiResponse<AdminBookingDetail>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to load booking details.");
      }
      setDetail(json.data);
      syncDetailForms(json.data);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Failed to load booking details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshDetail = useCallback(async (bookingId: string): Promise<AdminBookingDetail | null> => {
    try {
      const detailRes = await fetch(`/api/admin/bookings/${encodeURIComponent(bookingId)}`, {
        cache: "no-store",
      });
      const detailJson = (await detailRes.json()) as ApiResponse<AdminBookingDetail>;
      if (detailRes.ok && detailJson.success) {
        setDetail(detailJson.data);
        setSelectedSummary(detailJson.data);
        syncDetailForms(detailJson.data);
        return detailJson.data;
      }
    } catch {
      // Ignore follow-up detail refresh failures when primary mutation already succeeded.
    }
    return null;
  }, []);

  const handleStatusUpdate = async () => {
    if (!detail || actionBusy) return;
    setActionBusy(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(detail.id)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, note: statusNote.trim() || undefined }),
      });
      const json = (await res.json()) as ApiResponse<AdminBookingDetail>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to update status.");
      }

      const refreshed = await refreshDetail(json.data.id);
      const latestDetail = refreshed ?? json.data;
      if (!refreshed) {
        setDetail(latestDetail);
        setSelectedSummary(latestDetail);
        syncDetailForms(latestDetail);
      }

      const [assignmentsLoaded] = await Promise.all([loadAssignments(latestDetail.id), loadList()]);
      if (assignmentsLoaded) {
        setActionFeedback({
          kind: "ok",
          text: `Booking status updated to ${BOOKING_STATUS_LABELS[latestDetail.status]}.`,
        });
      }
    } catch (err) {
      setActionFeedback({ kind: "error", text: err instanceof Error ? err.message : "Failed to update status." });
    } finally {
      setActionBusy(false);
    }
  };

  const handleResendNotification = async () => {
    if (!detail) return;
    setActionBusy(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(detail.id)}/resend-notification`, {
        method: "POST",
      });
      const json = (await res.json()) as ApiResponse<AdminBookingDetail>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to resend notification.");
      }
      setDetail(json.data);
      setSelectedSummary(json.data);
      setActionFeedback({
        kind: json.data.notificationStatus === "SENT" ? "ok" : "error",
        text:
          json.data.notificationStatus === "SENT"
            ? "Business notification email sent."
            : `Notification status: ${json.data.notificationStatus}${json.data.notificationLastError ? ` (${json.data.notificationLastError})` : ""}`,
      });
      void loadList();
    } catch (err) {
      setActionFeedback({ kind: "error", text: err instanceof Error ? err.message : "Failed to resend notification." });
    } finally {
      setActionBusy(false);
    }
  };

  const startAssign = () => {
    setAssigningOpen(true);
    setAssignStaffId("");
    setAssignNotes("");
    setReplacingItem(null);
    setReplacementStaffId("");
    setReplacementReason("");
    if (detail) {
      void handleCheckAvailability(detail.id);
    }
  };

  const handleConfirmAssign = async () => {
    if (!detail || !assignStaffId || actionBusy) return;
    setActionBusy(true);
    setActionFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/bookings/${encodeURIComponent(detail.id)}/assignments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            staffIds: [assignStaffId],
            notes: assignNotes.trim() || undefined,
            markStaffAssigned: false,
          }),
        },
      );
      const json = (await res.json()) as ApiResponse<AdminBookingAssignmentsData>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to assign bouncer.");
      }
      setAssignmentsData(json.data);
      setAssigningOpen(false);
      setAssignStaffId("");
      setAssignNotes("");
      await Promise.all([
        refreshDetail(detail.id),
        loadAssignments(detail.id),
        loadList(),
        handleCheckAvailability(detail.id),
      ]);
      setActionFeedback({ kind: "ok", text: "Bouncer assigned successfully." });
    } catch (err) {
      setActionFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to assign bouncer.",
      });
    } finally {
      setActionBusy(false);
    }
  };

  const startReplace = (assignment: AdminBookingAssignmentItem) => {
    setAssigningOpen(false);
    setAssignStaffId("");
    setAssignNotes("");
    setReplacingItem(assignment);
    setReplacementStaffId("");
    setReplacementReason("");
    if (detail) {
      void handleCheckAvailability(detail.id);
    }
  };

  const handleConfirmReplace = async () => {
    if (!detail || !replacingItem || !replacementStaffId || actionBusy) return;
    setActionBusy(true);
    setActionFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/bookings/${encodeURIComponent(detail.id)}/assignments/replace`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assignmentId: replacingItem.id,
            replacementStaffId,
            reason: replacementReason.trim() || undefined,
          }),
        },
      );
      const json = (await res.json()) as ApiResponse<AdminBookingAssignmentsData>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to replace staff.");
      }
      setAssignmentsData(json.data);
      setReplacingItem(null);
      setReplacementStaffId("");
      setReplacementReason("");
      await Promise.all([
        refreshDetail(detail.id),
        loadAssignments(detail.id),
        loadList(),
        handleCheckAvailability(detail.id),
      ]);
      setActionFeedback({ kind: "ok", text: "Assigned bouncer replaced and history preserved." });
    } catch (err) {
      setActionFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to replace staff.",
      });
    } finally {
      setActionBusy(false);
    }
  };

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("ALL");
    setModelFilter("ALL");
    setNotificationFilter("ALL");
    setPage(1);
  };

  const items = data?.items ?? [];
  const counts = data?.counts ?? { total: 0, pending: 0, notificationAttention: 0 };
  const pagination = data?.pagination ?? { page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 1 };
  const hasFilters =
    Boolean(debouncedSearch) || statusFilter !== "ALL" || modelFilter !== "ALL" || notificationFilter !== "ALL";
  const allowedNext = detail ? ALLOWED_TRANSITIONS[detail.status] : [];
  const requiredStaffCount = detail
    ? detail.bookingModel === "PACKAGE" && (detail.packageIncludedStaff?.length ?? 0) > 0
      ? detail.packageIncludedStaff!.length
      : detail.staffCount
    : 0;
  const activeAssignedCount = assignmentsData?.activeAssignments.length ?? 0;
  const missingAssignmentsCount = Math.max(0, requiredStaffCount - activeAssignedCount);
  const availableToAssign = (availabilityData?.staff ?? []).filter(
    (s) => s.isAvailable && !s.isAlreadyAssigned,
  );
  const availableReplacements = replacingItem
    ? (availabilityData?.staff ?? []).filter(
        (s) => s.isAvailable && s.id !== replacingItem.staffProfileId,
      )
    : [];

  return (
    <>
      <h1 className="mb-5 text-3xl">Booking Requests</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <div className="card border-l-4 border-stone-400">
          <p className="text-sm text-stone-500">Total bookings</p>
          <p className="font-display text-4xl">{loading && !data ? "—" : counts.total}</p>
        </div>
        <div className="card border-l-4 border-brand">
          <p className="text-sm text-stone-500">Pending</p>
          <p className="font-display text-4xl">{loading && !data ? "—" : counts.pending}</p>
        </div>
        <div className="card border-l-4 border-red-500">
          <p className="text-sm text-stone-500">Notification alerts</p>
          <p className="font-display text-4xl">{loading && !data ? "—" : counts.notificationAttention}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search reference, customer, phone, email or venue"
          aria-label="Search bookings"
          className="input lg:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="input !w-auto"
          >
            <option value="ALL">All statuses</option>
            {BOOKING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {BOOKING_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <select
            value={modelFilter}
            onChange={(e) => {
              setModelFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by booking model"
            className="input !w-auto"
          >
            <option value="ALL">All models</option>
            {BOOKING_MODELS.map((m) => (
              <option key={m} value={m}>
                {m === "CONSULTANCY" ? "Consultancy" : "Package"}
              </option>
            ))}
          </select>
          <select
            value={notificationFilter}
            onChange={(e) => {
              setNotificationFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by notification status"
            className="input !w-auto"
          >
            <option value="ALL">All notifications</option>
            <option value="FAILED">Failed</option>
            <option value="ABANDONED">Abandoned</option>
            <option value="PENDING">Pending</option>
            <option value="SENT">Sent</option>
          </select>
          {hasFilters && (
            <button type="button" className="btn-o btn-sm" onClick={clearFilters}>
              Clear
            </button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="card mt-4 border-l-4 border-red-500 bg-red-50 text-red-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium">{error}</p>
            <button type="button" className="btn-o btn-sm" onClick={() => void loadList()}>
              Retry
            </button>
          </div>
        </div>
      )}

      {loading && !error && <div className="card mt-4 text-center text-sm text-stone-500">Loading bookings…</div>}

      {!loading && !error && items.length === 0 && (
        <div className="card mt-4 text-center text-sm text-stone-500">
          {hasFilters ? "No bookings match your filters." : "No booking requests have been received yet."}
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <div className="card mt-4 hidden overflow-x-auto xl:block">
            <table className="w-full">
              <thead>
                <tr>
                  {["Reference", "Customer", "Model", "Event Date", "Quote", "Status", "Notification", ""].map((h) => (
                    <th key={h} className="th">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((b) => (
                  <tr key={b.id}>
                    <td className="td font-mono text-xs">{b.referenceNumber}</td>
                    <td className="td">
                      <div className="font-medium">{b.fullName}</div>
                      <div className="text-xs text-stone-500">{b.normalizedPhone}</div>
                    </td>
                    <td className="td text-xs">{b.bookingModel === "CONSULTANCY" ? "Consultancy" : "Package"}</td>
                    <td className="td text-xs">{b.eventDate}</td>
                    <td className="td text-xs">{b.quotedAmountInr ? inr(b.quotedAmountInr) : "—"}</td>
                    <td className="td">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="td">
                      <StatusBadge status={b.notificationStatus} />
                    </td>
                    <td className="td text-right">
                      <button type="button" className="btn-o btn-sm" onClick={() => void openDetail(b)}>
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:hidden">
            {items.map((b) => (
              <div key={b.id} className="card">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-semibold">{b.fullName}</h3>
                    <p className="font-mono text-xs text-stone-500">
                      {b.referenceNumber} · {b.eventDate}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <p className="mt-2 text-xs text-stone-600">
                  {b.bookingModel === "CONSULTANCY" ? "Consultancy" : "Package"} · {b.normalizedPhone}
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <StatusBadge status={b.notificationStatus} />
                  <button type="button" className="btn-o btn-sm" onClick={() => void openDetail(b)}>
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-stone-600">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} matching)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-o btn-sm disabled:opacity-40"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn-o btn-sm disabled:opacity-40"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      <Modal
        open={Boolean(selectedSummary)}
        onClose={() => setSelectedSummary(null)}
        title={selectedSummary ? `Booking ${selectedSummary.referenceNumber}` : ""}
      >
        {detailLoading && <p className="text-sm text-stone-500">Loading booking details…</p>}
        {detailError && <div className="rounded bg-red-50 p-3 text-sm text-red-800">{detailError}</div>}

        {detail && !detailLoading && (
          <div className="space-y-4 text-sm">
            {actionFeedback && (
              <p
                role="status"
                className={cn(
                  "rounded p-2 text-xs font-medium",
                  actionFeedback.kind === "ok" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800",
                )}
              >
                {actionFeedback.text}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Field label="Customer" value={detail.fullName} />
              <Field label="Status" value={<StatusBadge status={detail.status} />} />
              <Field
                label="Mobile"
                value={
                  <a href={`tel:${detail.normalizedPhone}`} className="text-brand-dark underline">
                    {detail.normalizedPhone}
                  </a>
                }
              />
              <Field
                label="Email"
                value={
                  <a href={`mailto:${detail.email}`} className="text-brand-dark underline">
                    {detail.email}
                  </a>
                }
              />
              <Field label="Model" value={detail.bookingModel === "CONSULTANCY" ? "Consultancy" : "Package"} />
              <Field label="Event" value={`${detail.eventType} (${detail.staffCount} staff)`} />
              <Field
                label="Date & time"
                value={`${detail.eventDate}${detail.endDate ? ` to ${detail.endDate}` : ""} · ${detail.startTime} (${detail.durationLabel})`}
                wide
              />
              <Field label="Venue" value={detail.venue} wide />
              <Field label="Services" value={detail.services.map((s) => s.serviceNameSnapshot).join(", ")} wide />
              {detail.bookingModel === "CONSULTANCY" ? (
                <Field
                  label="Selected staff"
                  value={
                    detail.staffSelections.length > 0
                      ? detail.staffSelections
                          .map(
                            (s) =>
                              `${s.staffNameSnapshot}${s.consultancyPriceSnapshot ? ` (${inr(s.consultancyPriceSnapshot)})` : ""}`,
                          )
                          .join(", ")
                      : "None selected (admin to assign)"
                  }
                  wide
                />
              ) : (
                <Field
                  label="Selected packages"
                  value={detail.packageSelections
                    .map((p) => `${p.packageNameSnapshot} × ${p.quantity} (${inr(p.unitPriceInrSnapshot)})`)
                    .join(", ")}
                  wide
                />
              )}
              {detail.notes && <Field label="Customer notes" value={detail.notes} wide />}
            </div>

            {/* Status transitions */}
            <div className="border-t pt-3">
              <h4 className="font-bold">Status Transition</h4>
              {actionFeedback && (
                <p
                  role="status"
                  className={cn(
                    "mt-2 rounded p-2 text-xs font-medium",
                    actionFeedback.kind === "ok" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800",
                  )}
                >
                  {actionFeedback.text}
                </p>
              )}
              {allowedNext.length > 0 ? (
                <div className="mt-2 space-y-2">
                  <select
                    className="input"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as BookingStatusValue)}
                    disabled={actionBusy}
                  >
                    {allowedNext.map((s) => (
                      <option key={s} value={s}>
                        {BOOKING_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    className="input"
                    placeholder="Optional transition note"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    disabled={actionBusy}
                  />
                  <button type="button" className="btn btn-sm" disabled={actionBusy} onClick={handleStatusUpdate}>
                    Update status
                  </button>
                </div>
              ) : (
                <p className="mt-1 text-xs text-stone-500">This booking is in a terminal status.</p>
              )}
            </div>

            {/* Assigned Staff & Replacement */}
            <div className="border-t pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-bold">Assigned Staff</h4>
                {(detail.status === "PENDING" ||
                  detail.status === "UNDER_REVIEW" ||
                  detail.status === "QUOTATION_SHARED") && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    Awaiting booking approval
                  </span>
                )}
              </div>

              {/* Pre-approval intended staff (not yet finalized/reserved) */}
              {(assignmentsData?.activeAssignments.length ?? 0) === 0 &&
                (detail.bookingModel === "CONSULTANCY"
                  ? detail.staffSelections.length > 0
                  : (detail.packageIncludedStaff?.length ?? 0) > 0) && (
                  <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/60 p-2.5 text-xs">
                    <p className="font-semibold text-neutral-900">
                      {detail.bookingModel === "CONSULTANCY"
                        ? "Customer-Selected Staff (Not Yet Finalized)"
                        : "Package-Included Staff (Not Yet Finalized)"}
                    </p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-stone-700">
                      {detail.bookingModel === "CONSULTANCY"
                        ? detail.staffSelections.map((s) => (
                            <li key={s.id}>
                              {s.staffNameSnapshot}
                              {s.consultancyPriceSnapshot ? ` (${inr(s.consultancyPriceSnapshot)})` : ""}
                            </li>
                          ))
                        : (detail.packageIncludedStaff ?? []).map((st) => (
                            <li key={st.id}>
                              {st.displayName} ({st.code}) · {st.serviceCategory}
                            </li>
                          ))}
                    </ul>
                  </div>
                )}

              {/* Active assignments */}
              <div className="mt-2 space-y-2 text-xs">
                {actionFeedback && (
                  <p
                    role="status"
                    className={cn(
                      "rounded p-2 text-xs font-medium",
                      actionFeedback.kind === "ok" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800",
                    )}
                  >
                    {actionFeedback.text}
                  </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-stone-700">
                      Assigned Staff ({activeAssignedCount} / {requiredStaffCount} required)
                    </p>
                    {assignmentsData && missingAssignmentsCount > 0 && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        {missingAssignmentsCount} missing
                      </span>
                    )}
                    {assignmentsData && missingAssignmentsCount === 0 && requiredStaffCount > 0 && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                        Fully staffed
                      </span>
                    )}
                  </div>
                  {detail.status !== "CANCELLED" &&
                    detail.status !== "COMPLETED" &&
                    missingAssignmentsCount > 0 && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={actionBusy}
                        onClick={startAssign}
                      >
                        Assign Bouncer
                      </button>
                    )}
                </div>

                {/* Inline Manual Assignment Form */}
                {assigningOpen && (
                  <div className="rounded-lg border border-stone-300 bg-stone-50 p-2.5 space-y-2">
                    <p className="font-semibold text-neutral-900">
                      Assign Available Bouncer ({missingAssignmentsCount} remaining)
                    </p>
                    {availabilityLoading ? (
                      <p className="text-[11px] text-stone-500">Checking available bouncers…</p>
                    ) : availabilityData && availableToAssign.length === 0 ? (
                      <p className="text-[11px] text-amber-800">
                        No eligible available bouncers match this booking&apos;s services and event time.
                      </p>
                    ) : null}
                    <select
                      className="input"
                      value={assignStaffId}
                      onChange={(e) => setAssignStaffId(e.target.value)}
                      disabled={actionBusy || availabilityLoading || availableToAssign.length === 0}
                    >
                      <option value="">Select available bouncer…</option>
                      {availableToAssign.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.displayName} ({s.code}) — {s.specialization}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      className="input"
                      placeholder="Optional assignment note"
                      value={assignNotes}
                      onChange={(e) => setAssignNotes(e.target.value)}
                      disabled={actionBusy}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={actionBusy || !assignStaffId}
                        onClick={() => void handleConfirmAssign()}
                      >
                        Confirm Assignment
                      </button>
                      <button
                        type="button"
                        className="btn-o btn-sm"
                        disabled={actionBusy}
                        onClick={() => setAssigningOpen(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {assignmentsLoading && !assignmentsData ? (
                  <p className="text-stone-500">Loading assignments…</p>
                ) : activeAssignedCount === 0 ? (
                  <p className="text-stone-500">No staff assigned yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {assignmentsData?.activeAssignments.map((a) => (
                      <div
                        key={a.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-stone-50 p-2"
                      >
                        <div className="flex items-center gap-2">
                          {a.staffPhotoUrl ? (
                            <img
                              src={a.staffPhotoUrl}
                              alt={a.staffName}
                              className="h-8 w-8 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-200 text-[11px] font-bold">
                              {a.staffName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-neutral-900">
                              {a.staffName} ({a.staffCode})
                            </p>
                            <p className="text-[11px] text-stone-500">
                              {a.staffSpecialization} · Assigned {formatIstDateTime(new Date(a.assignedAt))}
                            </p>
                          </div>
                        </div>
                        {detail.status !== "CANCELLED" && detail.status !== "COMPLETED" && (
                          <button
                            type="button"
                            className="btn-o btn-sm"
                            disabled={actionBusy}
                            onClick={() => startReplace(a)}
                          >
                            Change Bouncer
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Inline Replacement Form */}
                {replacingItem && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50/70 p-2.5 space-y-2">
                    <p className="font-semibold text-neutral-900">
                      Change {replacingItem.staffName} ({replacingItem.staffCode})
                    </p>
                    {availabilityLoading ? (
                      <p className="text-[11px] text-stone-500">Checking available replacement bouncers…</p>
                    ) : availabilityData && availableReplacements.length === 0 ? (
                      <p className="text-[11px] text-amber-800">
                        No eligible replacement bouncers are available for this booking&apos;s services and event time.
                      </p>
                    ) : null}
                    <select
                      className="input"
                      value={replacementStaffId}
                      onChange={(e) => setReplacementStaffId(e.target.value)}
                      disabled={actionBusy || availabilityLoading || availableReplacements.length === 0}
                    >
                      <option value="">Select available replacement bouncer…</option>
                      {availableReplacements.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.displayName} ({s.code}) — {s.specialization}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      className="input"
                      placeholder="Optional replacement reason"
                      value={replacementReason}
                      onChange={(e) => setReplacementReason(e.target.value)}
                      disabled={actionBusy}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={actionBusy || !replacementStaffId}
                        onClick={() => void handleConfirmReplace()}
                      >
                        Confirm Replacement
                      </button>
                      <button
                        type="button"
                        className="btn-o btn-sm"
                        disabled={actionBusy}
                        onClick={() => setReplacingItem(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Assignment History */}
                {(assignmentsData?.historyAssignments.length ?? 0) > 0 && (
                  <div className="pt-1">
                    <p className="font-semibold text-stone-700">Assignment History</p>
                    <ul className="mt-1 space-y-1">
                      {assignmentsData?.historyAssignments.map((h) => (
                        <li key={h.id} className="rounded bg-stone-50 p-2 text-[11px] text-stone-600">
                          <span className="font-semibold text-neutral-900">
                            {h.staffName} ({h.staffCode})
                          </span>{" "}
                          — {h.status}
                          {h.replacedAt ? ` on ${formatIstDateTime(new Date(h.replacedAt))}` : ""}
                          {h.replacementReason ? ` · Reason: ${h.replacementReason}` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* Notification */}
            <div className="border-t pt-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold">Business Notification</h4>
                  <p className="text-xs text-stone-500">
                    Attempts: {detail.notificationAttempts}
                    {detail.notificationLastError ? ` · Last error: ${detail.notificationLastError}` : ""}
                  </p>
                </div>
                <StatusBadge status={detail.notificationStatus} />
              </div>
              <button
                type="button"
                className="btn-o btn-sm mt-2"
                disabled={actionBusy || detail.notificationStatus === "PROCESSING" || detail.notificationStatus === "SENT"}
                onClick={handleResendNotification}
              >
                Resend notification
              </button>
            </div>

            {/* Status history */}
            <div className="border-t pt-3">
              <h4 className="font-bold">Status &amp; Audit History</h4>
              <ul className="mt-2 space-y-1.5 text-xs">
                {detail.statusHistory.map((h) => (
                  <li key={h.id} className="rounded bg-stone-50 p-2">
                    <div className="flex items-center justify-between gap-2 font-semibold">
                      <span>
                        {h.fromStatus ? `${BOOKING_STATUS_LABELS[h.fromStatus]} → ` : ""}
                        {BOOKING_STATUS_LABELS[h.toStatus]}
                      </span>
                      <span className="text-stone-500">{new Date(h.createdAt).toLocaleString("en-IN")}</span>
                    </div>
                    {h.note && <p className="mt-0.5 text-stone-600">{h.note}</p>}
                    <p className="text-[11px] text-stone-400">By: {h.changedBy}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
