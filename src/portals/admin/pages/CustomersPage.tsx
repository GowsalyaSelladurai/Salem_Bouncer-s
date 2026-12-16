"use client";

import { useCallback, useEffect, useState } from "react";
import Modal from "@/components/shared/Modal";
import {
  BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
} from "@/lib/booking-constants";
import { formatIstDateTime } from "@/lib/booking-interval";
import StatusBadge from "@/portals/admin/components/StatusBadge";
import type {
  AdminCustomerDetail,
  AdminCustomerListData,
  AdminCustomerSummary,
} from "@/types/booking-api";
import type { ApiResponse } from "@/types/enquiry-api";
import { inr } from "@/utils/format";

const PAGE_SIZE = 20;

export default function CustomersPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState<"latestActivity" | "bookingCount">("latestActivity");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<AdminCustomerListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<AdminCustomerSummary | null>(null);
  const [detail, setDetail] = useState<AdminCustomerDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadCustomers = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
        sortBy,
        sortOrder,
      });
      if (debouncedSearch) params.set("q", debouncedSearch);
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);

      try {
        const res = await fetch(`/api/admin/customers?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const json = (await res.json()) as ApiResponse<AdminCustomerListData>;
        if (!res.ok || !json.success) {
          throw new Error(!json.success ? json.error.message : "Failed to load customers.");
        }
        setData(json.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load customers.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [page, debouncedSearch, statusFilter, fromDate, toDate, sortBy, sortOrder],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadCustomers(controller.signal);
    return () => controller.abort();
  }, [loadCustomers]);

  const openCustomer = async (item: AdminCustomerSummary) => {
    setSelected(item);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/customers/${encodeURIComponent(item.id)}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as ApiResponse<AdminCustomerDetail>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to load customer history.");
      }
      setDetail(json.data);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Failed to load customer history.");
    } finally {
      setDetailLoading(false);
    }
  };

  const items = data?.items ?? [];
  const pagination = data?.pagination ?? { page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 1 };

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Customers</h1>
          <p className="text-xs text-stone-500">
            Aggregated deterministically from bookings and enquiries by normalized phone number.
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-100 px-3 py-2 text-xs font-medium text-red-800">
          {error}
        </p>
      )}

      <div className="card mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <input
          type="search"
          className="input lg:col-span-2"
          placeholder="Search name, phone, or email..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <select
          className="input"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="ALL">All booking statuses</option>
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {BOOKING_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <input
          type="date"
          className="input"
          aria-label="Activity from"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(1);
          }}
        />
        <input
          type="date"
          className="input"
          aria-label="Activity to"
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(1);
          }}
        />
        <select
          className="input"
          value={`${sortBy}:${sortOrder}`}
          onChange={(e) => {
            const [by, order] = e.target.value.split(":") as [
              "latestActivity" | "bookingCount",
              "asc" | "desc",
            ];
            setSortBy(by);
            setSortOrder(order);
            setPage(1);
          }}
        >
          <option value="latestActivity:desc">Latest activity (newest)</option>
          <option value="latestActivity:asc">Latest activity (oldest)</option>
          <option value="bookingCount:desc">Most bookings</option>
          <option value="bookingCount:asc">Fewest bookings</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        {loading && !data ? (
          <p className="py-8 text-center text-sm text-stone-500">Loading customer directory…</p>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-stone-500">
            No customers match the current search or filters.
          </p>
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                {[
                  "Customer",
                  "Phone",
                  "Email",
                  "Bookings",
                  "Enquiries",
                  "Latest Booking",
                  "Latest Enquiry",
                  "Latest Status",
                  "",
                ].map((h) => (
                  <th key={h} className="th">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c.id}>
                  <td className="td">
                    <p className="font-semibold text-neutral-900">{c.fullName}</p>
                    {c.hasSharedEmailConflict && (
                      <span className="inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                        Shared email (separate phone)
                      </span>
                    )}
                  </td>
                  <td className="td text-xs">
                    <a href={`tel:${c.normalizedPhone}`} className="text-brand-dark underline">
                      {c.normalizedPhone}
                    </a>
                  </td>
                  <td className="td text-xs">
                    {c.email ? (
                      <a href={`mailto:${c.email}`} className="text-brand-dark underline">
                        {c.email}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="td text-xs font-semibold">{c.totalBookings}</td>
                  <td className="td text-xs font-semibold">{c.totalEnquiries}</td>
                  <td className="td text-xs text-stone-600">
                    {c.mostRecentBookingAt ? formatIstDateTime(new Date(c.mostRecentBookingAt)) : "—"}
                  </td>
                  <td className="td text-xs text-stone-600">
                    {c.mostRecentEnquiryAt ? formatIstDateTime(new Date(c.mostRecentEnquiryAt)) : "—"}
                  </td>
                  <td className="td text-xs">
                    {c.latestBookingStatus ? <StatusBadge status={c.latestBookingStatus} /> : "—"}
                  </td>
                  <td className="td">
                    <button type="button" className="btn-o btn-sm" onClick={() => void openCustomer(c)}>
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-stone-600">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} customers)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-o btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn-o btn-sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.fullName} (${selected.normalizedPhone})` : "Customer Details"}
      >
        {detailLoading && <p className="py-6 text-center text-sm text-stone-500">Loading history…</p>}
        {detailError && (
          <p role="alert" className="rounded bg-red-100 p-2 text-xs font-medium text-red-800">
            {detailError}
          </p>
        )}
        {detail && !detailLoading && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg bg-stone-50 p-3">
              <p className="font-semibold text-neutral-900">{detail.fullName}</p>
              <p className="text-stone-600">
                Phone:{" "}
                <a href={`tel:${detail.normalizedPhone}`} className="text-brand-dark underline">
                  {detail.normalizedPhone}
                </a>{" "}
                · Email:{" "}
                {detail.primaryEmail ? (
                  <a href={`mailto:${detail.primaryEmail}`} className="text-brand-dark underline">
                    {detail.primaryEmail}
                  </a>
                ) : (
                  "Not provided"
                )}
              </p>
              {detail.alternateEmails.length > 0 && (
                <p className="mt-0.5 text-stone-500">
                  Other emails on this phone: {detail.alternateEmails.join(", ")}
                </p>
              )}
              <p className="mt-1 text-[11px] text-stone-500">{detail.matchingRuleNote}</p>
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold">Bookings ({detail.totalBookings})</h4>
              {detail.bookings.length === 0 ? (
                <p className="text-stone-500">No bookings for this customer.</p>
              ) : (
                <div className="space-y-2.5">
                  {detail.bookings.map((b) => {
                    const activeAssigned = (detail.assignmentsByBookingId[b.id] ?? []).filter(
                      (a) => a.status === "ACTIVE",
                    );
                    return (
                      <div key={b.id} className="rounded-lg border border-stone-200 p-3 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-neutral-900">
                            {b.referenceNumber} · {b.eventType}
                          </span>
                          <StatusBadge status={b.status} />
                        </div>
                        <p className="text-stone-600">
                          Event: {b.eventDate}
                          {b.endDate ? ` to ${b.endDate}` : ""} · {b.startTime} ({b.durationLabel}) ·{" "}
                          {b.venue}
                        </p>
                        <p className="text-stone-600">
                          Services: {b.services.map((s) => s.serviceNameSnapshot).join(", ")} · Staff
                          needed: {b.staffCount}
                        </p>
                        {b.staffSelections.length > 0 && (
                          <p className="text-stone-600">
                            Requested staff:{" "}
                            {b.staffSelections
                              .map(
                                (s) =>
                                  `${s.staffNameSnapshot}${
                                    s.consultancyPriceSnapshot
                                      ? ` (${inr(s.consultancyPriceSnapshot)})`
                                      : ""
                                  }`,
                              )
                              .join(", ")}
                          </p>
                        )}
                        {b.packageSelections.length > 0 && (
                          <p className="text-stone-600">
                            Requested packages:{" "}
                            {b.packageSelections
                              .map(
                                (p) =>
                                  `${p.packageNameSnapshot} × ${p.quantity} (${inr(p.unitPriceInrSnapshot)})`,
                              )
                              .join(", ")}
                          </p>
                        )}
                        {b.quotedAmountInr !== null && (
                          <p className="font-semibold text-neutral-900">
                            Quotation: {inr(b.quotedAmountInr)}
                            {b.quotationNotes ? ` · ${b.quotationNotes}` : ""}
                          </p>
                        )}
                        {activeAssigned.length > 0 && (
                          <p className="text-stone-600">
                            Assigned staff:{" "}
                            {activeAssigned.map((a) => `${a.staffName} (${a.staffCode})`).join(", ")}
                          </p>
                        )}
                        {b.statusHistory.length > 0 && (
                          <div className="rounded bg-stone-50 p-2 text-[11px] text-stone-600">
                            {b.statusHistory.map((h) => (
                              <div key={h.id}>
                                {h.fromStatus ? `${BOOKING_STATUS_LABELS[h.fromStatus]} → ` : ""}
                                {BOOKING_STATUS_LABELS[h.toStatus]} (
                                {formatIstDateTime(new Date(h.createdAt))})
                                {h.note ? ` · ${h.note}` : ""}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold">Enquiries ({detail.totalEnquiries})</h4>
              {detail.enquiries.length === 0 ? (
                <p className="text-stone-500">No enquiries for this customer.</p>
              ) : (
                <div className="space-y-2">
                  {detail.enquiries.map((e) => (
                    <div key={e.id} className="rounded-lg border border-stone-200 p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-neutral-900">{e.referenceNumber}</span>
                        <StatusBadge status={e.status} />
                      </div>
                      <p className="text-stone-500">
                        Submitted: {formatIstDateTime(new Date(e.submittedAt))}
                      </p>
                      {e.message && <p className="mt-1 text-stone-700">{e.message}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
