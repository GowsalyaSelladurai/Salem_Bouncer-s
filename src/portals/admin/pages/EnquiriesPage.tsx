"use client";

import { useCallback, useEffect, useState } from "react";
import Modal from "@/components/shared/Modal";
import {
  ENQUIRY_STATUSES,
  ENQUIRY_STATUS_LABELS,
  type EnquiryStatusValue,
} from "@/lib/enquiry-constants";
import type {
  AdminEnquiryDetail,
  AdminEnquiryListData,
  AdminEnquirySummary,
  ApiResponse,
} from "@/types/enquiry-api";
import { cn } from "@/utils/cn";
import StatusBadge from "../components/StatusBadge";

const PAGE_SIZE = 20;

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function Field({ label, value, wide }: { label: string; value: React.ReactNode; wide?: boolean }) {
  return (
    <div className={cn("rounded-lg bg-stone-50 p-2.5", wide && "col-span-2")}>
      <span className="block text-xs text-stone-500">{label}</span>
      <div className="mt-0.5 break-words font-medium text-neutral-900">{value}</div>
    </div>
  );
}

export default function EnquiriesPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<AdminEnquiryListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedSummary, setSelectedSummary] = useState<AdminEnquirySummary | null>(null);
  const [detail, setDetail] = useState<AdminEnquiryDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [nextStatus, setNextStatus] = useState<EnquiryStatusValue>("NEW");
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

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

      try {
        const res = await fetch(`/api/admin/enquiries?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const json = (await res.json()) as ApiResponse<AdminEnquiryListData>;
        if (!res.ok || !json.success) {
          throw new Error(!json.success ? json.error.message : "Failed to load enquiries.");
        }
        setData(json.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load enquiries.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [page, debouncedSearch, statusFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadList(controller.signal);
    return () => controller.abort();
  }, [loadList]);

  const openDetail = async (item: AdminEnquirySummary) => {
    setSelectedSummary(item);
    setDetail(null);
    setDetailError(null);
    setStatusFeedback(null);
    setNextStatus(item.status as EnquiryStatusValue);
    setDetailLoading(true);

    try {
      const res = await fetch(`/api/admin/enquiries/${encodeURIComponent(item.id)}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as ApiResponse<AdminEnquiryDetail>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to load enquiry details.");
      }
      setDetail(json.data);
      setNextStatus(json.data.status as EnquiryStatusValue);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Failed to load enquiry details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!detail) return;
    setSavingStatus(true);
    setStatusFeedback(null);

    try {
      const res = await fetch(`/api/admin/enquiries/${encodeURIComponent(detail.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = (await res.json()) as ApiResponse<AdminEnquiryDetail>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to update status.");
      }
      setDetail(json.data);
      setSelectedSummary(json.data);
      setStatusFeedback({
        kind: "ok",
        text: `Status updated to ${ENQUIRY_STATUS_LABELS[json.data.status as EnquiryStatusValue] ?? json.data.status}.`,
      });
      void loadList();
    } catch (err) {
      setStatusFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to update status.",
      });
    } finally {
      setSavingStatus(false);
    }
  };

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("ALL");
    setPage(1);
  };

  const items = data?.items ?? [];
  const totalCount = data?.counts.total ?? 0;
  const pendingCount = data?.counts.pending ?? 0;
  const pagination = data?.pagination ?? { page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 1 };
  const hasFilters = Boolean(debouncedSearch) || statusFilter !== "ALL";

  return (
    <>
      <h1 className="mb-5 text-3xl">Contact Us Enquiries</h1>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card border-l-4 border-stone-400">
          <p className="text-sm text-stone-500">Total enquiries</p>
          <p className="font-display text-4xl">{loading && !data ? "—" : totalCount}</p>
        </div>
        <div className="card border-l-4 border-brand">
          <p className="text-sm text-stone-500">New / Pending</p>
          <p className="font-display text-4xl">{loading && !data ? "—" : pendingCount}</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search name, mobile, email or reference"
          aria-label="Search enquiries"
          className="input sm:max-w-sm"
        />
        <div className="flex items-center gap-2">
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
            {ENQUIRY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {ENQUIRY_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          {hasFilters && (
            <button type="button" className="btn-o btn-sm" onClick={clearFilters}>
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Error state */}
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

      {/* Loading state */}
      {loading && !error && (
        <div className="card mt-4 text-center text-sm text-stone-500">Loading enquiries…</div>
      )}

      {/* Empty state */}
      {!loading && !error && items.length === 0 && (
        <div className="card mt-4 text-center text-stone-500">
          <p className="text-sm">
            {hasFilters
              ? "No enquiries match your search or status filter."
              : "No Contact Us enquiries have been received yet."}
          </p>
          {hasFilters && (
            <button type="button" className="btn-o btn-sm mt-3" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Desktop table */}
      {!loading && !error && items.length > 0 && (
        <>
          <div className="card mt-4 hidden overflow-x-auto xl:block">
            <table className="w-full">
              <thead>
                <tr>
                  {["Customer", "Reference", "Mobile", "Email", "Submitted", "Status", ""].map((h) => (
                    <th key={h} className="th">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="td font-medium">{item.fullName}</td>
                    <td className="td font-mono text-xs">{item.referenceNumber}</td>
                    <td className="td">{item.normalizedPhone}</td>
                    <td className="td text-stone-600">{item.email ?? "—"}</td>
                    <td className="td text-stone-600">{formatDate(item.submittedAt)}</td>
                    <td className="td">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="td text-right">
                      <button type="button" className="btn-o btn-sm" onClick={() => void openDetail(item)}>
                        View details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile & tablet cards */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:hidden">
            {items.map((item) => (
              <div key={item.id} className="card">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-semibold">{item.fullName}</h3>
                    <p className="font-mono text-xs text-stone-500">
                      {item.referenceNumber} · {formatDate(item.submittedAt)}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
                <p className="mt-2 text-sm text-stone-700">{item.normalizedPhone}</p>
                <p className="mb-3 truncate text-sm text-stone-600">{item.email ?? "No email provided"}</p>
                <button type="button" className="btn-o btn-sm" onClick={() => void openDetail(item)}>
                  View details
                </button>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-stone-600">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} matching)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-o btn-sm disabled:cursor-not-allowed disabled:opacity-40"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn-o btn-sm disabled:cursor-not-allowed disabled:opacity-40"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {/* Detail Modal */}
      <Modal
        open={Boolean(selectedSummary)}
        onClose={() => setSelectedSummary(null)}
        title={selectedSummary ? `Enquiry ${selectedSummary.referenceNumber}` : ""}
      >
        {detailLoading && <p className="text-sm text-stone-500">Loading enquiry details…</p>}

        {detailError && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{detailError}</div>
        )}

        {detail && !detailLoading && (
          <>
            <div className="mb-3 flex items-center justify-between gap-2">
              <StatusBadge status={detail.status} />
              <span className="text-xs text-stone-500">Submitted {formatDateTime(detail.submittedAt)}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm">
              <Field label="Full name" value={detail.fullName} />
              <Field label="Reference" value={<span className="font-mono">{detail.referenceNumber}</span>} />
              <Field
                label="Mobile number"
                value={
                  <a
                    href={`tel:${detail.normalizedPhone}`}
                    className="text-brand-dark underline underline-offset-2"
                  >
                    {detail.normalizedPhone}
                  </a>
                }
              />
              <Field
                label="Email"
                value={
                  detail.email ? (
                    <a
                      href={`mailto:${detail.email}`}
                      className="text-brand-dark underline underline-offset-2"
                    >
                      {detail.email}
                    </a>
                  ) : (
                    "—"
                  )
                }
              />
              <Field
                label="Message"
                value={
                  detail.message ? (
                    <p className="whitespace-pre-wrap font-normal">{detail.message}</p>
                  ) : (
                    <span className="font-normal text-stone-500">No message provided.</span>
                  )
                }
                wide
              />
            </div>

            <div className="mt-4 border-t pt-4">
              <label htmlFor="enquiry-status-select" className="label !mt-0">
                Update status
              </label>
              <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                <select
                  id="enquiry-status-select"
                  className="input"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as EnquiryStatusValue)}
                  disabled={savingStatus}
                >
                  {ENQUIRY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {ENQUIRY_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-sm whitespace-nowrap disabled:opacity-50"
                  disabled={savingStatus || nextStatus === detail.status}
                  onClick={() => void handleStatusUpdate()}
                >
                  {savingStatus ? "Saving…" : "Save status"}
                </button>
              </div>
              {statusFeedback && (
                <p
                  role="status"
                  className={cn(
                    "mt-2 rounded p-2 text-xs font-medium",
                    statusFeedback.kind === "ok"
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800",
                  )}
                >
                  {statusFeedback.text}
                </p>
              )}
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
