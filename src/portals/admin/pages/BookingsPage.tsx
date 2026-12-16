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
  AdminBookingQuotationSnapshot,
  AdminBookingSummary,
  BookingCatalogData,
} from "@/types/booking-api";
import type { ApiResponse } from "@/types/enquiry-api";
import { cn } from "@/utils/cn";
import { inr } from "@/utils/format";
import { buildQuotationWhatsAppUrl } from "@/lib/whatsapp-quotation";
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
  const [quoteMode, setQuoteMode] = useState<"EXISTING_PACKAGE" | "CUSTOM">("CUSTOM");
  const [selectedPackageId, setSelectedPackageId] = useState("");
  const [quoteAmount, setQuoteAmount] = useState("");
  const [quoteServiceDetails, setQuoteServiceDetails] = useState("");
  const [quoteStaffDetails, setQuoteStaffDetails] = useState("");
  const [quoteStaffCount, setQuoteStaffCount] = useState("");
  const [quoteDuration, setQuoteDuration] = useState("");
  const [quoteNotes, setQuoteNotes] = useState("");

  const [catalogPackages, setCatalogPackages] = useState<BookingCatalogData["packages"] | null>(null);
  const [packagesLoading, setPackagesLoading] = useState(false);
  const [packagesError, setPackagesError] = useState<string | null>(null);

  const [availabilityData, setAvailabilityData] = useState<AdminBookingAvailabilityData | null>(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [assignmentsData, setAssignmentsData] = useState<AdminBookingAssignmentsData | null>(null);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);
  const [selectedAssignIds, setSelectedAssignIds] = useState<string[]>([]);
  const [assignNotes, setAssignNotes] = useState("");
  const [markStaffAssigned, setMarkStaffAssigned] = useState(false);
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

  const loadPackagesIfNeeded = useCallback(async () => {
    if (catalogPackages !== null || packagesLoading) return;
    setPackagesLoading(true);
    setPackagesError(null);
    try {
      const res = await fetch("/api/admin/bookings/packages", { cache: "no-store" });
      const json = (await res.json()) as ApiResponse<{ packages: BookingCatalogData["packages"] }>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to load package catalogue.");
      }
      setCatalogPackages(json.data.packages);
    } catch (err) {
      setPackagesError(err instanceof Error ? err.message : "Failed to load package catalogue.");
    } finally {
      setPackagesLoading(false);
    }
  }, [catalogPackages, packagesLoading]);

  const syncDetailForms = (row: AdminBookingDetail) => {
    const allowed = ALLOWED_TRANSITIONS[row.status];
    setNextStatus(allowed[0] ?? row.status);
    setStatusNote("");

    const snap = row.quotationSnapshot;
    const defaultMode: "EXISTING_PACKAGE" | "CUSTOM" =
      row.bookingModel === "PACKAGE"
        ? snap?.mode === "CUSTOM"
          ? "CUSTOM"
          : "EXISTING_PACKAGE"
        : "CUSTOM";
    setQuoteMode(defaultMode);
    setSelectedPackageId(snap?.packageId ?? "");
    setQuoteAmount(
      row.quotedAmountInr
        ? String(row.quotedAmountInr)
        : snap?.quotedAmountInr
          ? String(snap.quotedAmountInr)
          : "",
    );
    setQuoteServiceDetails(
      snap?.serviceDetails ?? row.services.map((s) => s.serviceNameSnapshot).join(", "),
    );
    setQuoteStaffDetails(
      snap?.staffDetails ??
        (row.staffSelections.length > 0
          ? row.staffSelections
              .map(
                (s) =>
                  `${s.staffNameSnapshot}${
                    s.consultancyPriceSnapshot ? ` (${inr(s.consultancyPriceSnapshot)})` : ""
                  }`,
              )
              .join(", ")
          : `${row.staffCount} staff required`),
    );
    setQuoteStaffCount(String(snap?.includedStaffCount ?? row.staffCount));
    setQuoteDuration(snap?.durationLabel ?? row.durationLabel);
    setQuoteNotes(row.quotationNotes ?? snap?.conditions ?? "");
  };

  const loadAssignments = useCallback(async (bookingId: string) => {
    setAssignmentsLoading(true);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(bookingId)}/assignments`, {
        cache: "no-store",
      });
      const json = (await res.json()) as ApiResponse<AdminBookingAssignmentsData>;
      if (res.ok && json.success) {
        setAssignmentsData(json.data);
      }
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
    setSelectedAssignIds([]);
    setAssignNotes("");
    setMarkStaffAssigned(false);
    setReplacingItem(null);
    setReplacementStaffId("");
    setReplacementReason("");
    setDetailLoading(true);
    if (item.bookingModel === "PACKAGE") {
      void loadPackagesIfNeeded();
    }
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

  const handleStatusUpdate = async () => {
    if (!detail) return;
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
      setDetail(json.data);
      setSelectedSummary(json.data);
      syncDetailForms(json.data);
      setActionFeedback({ kind: "ok", text: `Booking status updated to ${BOOKING_STATUS_LABELS[json.data.status]}.` });
      void loadList();
    } catch (err) {
      setActionFeedback({ kind: "error", text: err instanceof Error ? err.message : "Failed to update status." });
    } finally {
      setActionBusy(false);
    }
  };

  const selectedCatalogPackage =
    catalogPackages?.find((p) => p.id === selectedPackageId) ?? null;

  const buildDraftSnapshot = (): AdminBookingQuotationSnapshot | null => {
    if (!detail) return null;
    const parsedAmount = Number(quoteAmount);
    const effectiveAmount =
      Number.isFinite(parsedAmount) && parsedAmount > 0
        ? parsedAmount
        : detail.quotedAmountInr ?? selectedCatalogPackage?.priceInr ?? 0;
    if (!effectiveAmount || effectiveAmount <= 0) return detail.quotationSnapshot;

    if (detail.bookingModel === "PACKAGE" && quoteMode === "EXISTING_PACKAGE" && selectedCatalogPackage) {
      return {
        mode: "EXISTING_PACKAGE",
        packageId: selectedCatalogPackage.id,
        packageCode: selectedCatalogPackage.code,
        packageName: selectedCatalogPackage.name,
        serviceDetails:
          selectedCatalogPackage.includedServices.map((s) => s.name).join(", ") ||
          detail.services.map((s) => s.serviceNameSnapshot).join(", "),
        staffDetails: `${selectedCatalogPackage.includedStaffCount} included staff`,
        includedStaffCount: selectedCatalogPackage.includedStaffCount,
        durationLabel: selectedCatalogPackage.durationLabel,
        quotedAmountInr: effectiveAmount,
        conditions: quoteNotes.trim() || selectedCatalogPackage.conditions || undefined,
      };
    }

    return {
      mode: "CUSTOM",
      serviceDetails:
        quoteServiceDetails.trim() ||
        detail.services.map((s) => s.serviceNameSnapshot).join(", ") ||
        "As requested",
      staffDetails: quoteStaffDetails.trim() || `${detail.staffCount} staff required`,
      includedStaffCount: Number(quoteStaffCount) > 0 ? Number(quoteStaffCount) : detail.staffCount,
      durationLabel: quoteDuration.trim() || detail.durationLabel,
      quotedAmountInr: effectiveAmount,
      conditions: quoteNotes.trim() || undefined,
    };
  };

  const handleSelectPackage = (pkg: BookingCatalogData["packages"][number]) => {
    setSelectedPackageId(pkg.id);
    setQuoteAmount(String(pkg.priceInr));
    setQuoteNotes(pkg.conditions ?? "");
  };

  const handleQuotationSave = async () => {
    if (!detail) return;
    setActionBusy(true);
    setActionFeedback(null);
    try {
      let payload: Record<string, unknown>;
      if (detail.bookingModel === "PACKAGE" && quoteMode === "EXISTING_PACKAGE") {
        if (!selectedPackageId) {
          throw new Error("Select an active package or switch to Custom Quotation.");
        }
        payload = {
          mode: "EXISTING_PACKAGE",
          packageId: selectedPackageId,
          ...(Number(quoteAmount) > 0 ? { quotedAmountInr: Number(quoteAmount) } : {}),
          quotationNotes: quoteNotes.trim() || undefined,
        };
      } else {
        payload = {
          mode: "CUSTOM",
          quotedAmountInr: Number(quoteAmount),
          serviceDetails: quoteServiceDetails.trim() || undefined,
          staffDetails: quoteStaffDetails.trim() || undefined,
          ...(Number(quoteStaffCount) > 0 ? { includedStaffCount: Number(quoteStaffCount) } : {}),
          durationLabel: quoteDuration.trim() || undefined,
          quotationNotes: quoteNotes.trim() || undefined,
        };
      }

      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(detail.id)}/quotation`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as ApiResponse<AdminBookingDetail>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to save quotation.");
      }
      setDetail(json.data);
      setSelectedSummary(json.data);
      syncDetailForms(json.data);
      setActionFeedback({
        kind: "ok",
        text: "Quotation saved. Booking status was not changed.",
      });
      void loadList();
    } catch (err) {
      setActionFeedback({ kind: "error", text: err instanceof Error ? err.message : "Failed to save quotation." });
    } finally {
      setActionBusy(false);
    }
  };

  const handleShareWhatsApp = () => {
    if (!detail) return;
    const draftSnapshot = buildDraftSnapshot();
    const parsedAmount = Number(quoteAmount);
    const effectiveAmount =
      Number.isFinite(parsedAmount) && parsedAmount > 0
        ? parsedAmount
        : draftSnapshot?.quotedAmountInr ?? detail.quotedAmountInr;
    if (!effectiveAmount || effectiveAmount <= 0) {
      setActionFeedback({
        kind: "error",
        text: "Enter a quotation amount or select a package before sharing on WhatsApp.",
      });
      return;
    }

    try {
      const url = buildQuotationWhatsAppUrl(detail, {
        quotedAmountInr: effectiveAmount,
        quotationNotes: quoteNotes.trim() || draftSnapshot?.conditions || detail.quotationNotes,
        quotationSnapshot: draftSnapshot,
      });
      window.open(url, "_blank", "noopener,noreferrer");
      setActionFeedback({
        kind: "ok",
        text: "WhatsApp opened for manual review. After sending, click \"Mark as Quotation Shared\".",
      });
    } catch (err) {
      setActionFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Unable to open WhatsApp.",
      });
    }
  };

  const handleMarkQuotationShared = async () => {
    if (!detail) return;
    setActionBusy(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(detail.id)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "QUOTATION_SHARED",
          note: "Quotation shared with customer via WhatsApp.",
        }),
      });
      const json = (await res.json()) as ApiResponse<AdminBookingDetail>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to mark quotation as shared.");
      }
      setDetail(json.data);
      setSelectedSummary(json.data);
      syncDetailForms(json.data);
      setActionFeedback({ kind: "ok", text: "Booking marked as Quotation Shared." });
      void loadList();
    } catch (err) {
      setActionFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to mark quotation as shared.",
      });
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

  const handleAssignStaff = async () => {
    if (!detail || selectedAssignIds.length === 0) return;
    setActionBusy(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(detail.id)}/assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          staffIds: selectedAssignIds,
          notes: assignNotes.trim() || undefined,
          markStaffAssigned: detail.status === "CONFIRMED" ? markStaffAssigned : false,
        }),
      });
      const json = (await res.json()) as ApiResponse<AdminBookingAssignmentsData>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to assign staff.");
      }
      setAssignmentsData(json.data);
      setSelectedAssignIds([]);
      setAssignNotes("");
      setMarkStaffAssigned(false);
      setActionFeedback({ kind: "ok", text: "Staff assigned successfully." });
      void handleCheckAvailability(detail.id);
      if (json.data.status !== detail.status) {
        setDetail({ ...detail, status: json.data.status });
        void loadList();
      }
    } catch (err) {
      setActionFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Failed to assign staff.",
      });
    } finally {
      setActionBusy(false);
    }
  };

  const startReplace = (assignment: AdminBookingAssignmentItem) => {
    setReplacingItem(assignment);
    setReplacementStaffId("");
    setReplacementReason("");
    if (detail && !availabilityData) {
      void handleCheckAvailability(detail.id);
    }
  };

  const handleConfirmReplace = async () => {
    if (!detail || !replacingItem || !replacementStaffId) return;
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
      setActionFeedback({ kind: "ok", text: "Assigned staff replaced and history preserved." });
      void handleCheckAvailability(detail.id);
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

            {/* Quotation */}
            <div className="border-t pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold">Quotation</h4>
                {detail.bookingModel === "PACKAGE" && (
                  <div className="flex rounded-lg border border-stone-200 p-0.5 text-xs">
                    <button
                      type="button"
                      className={cn(
                        "rounded-md px-2.5 py-1 font-medium",
                        quoteMode === "EXISTING_PACKAGE"
                          ? "bg-brand text-neutral-900"
                          : "text-stone-600 hover:bg-stone-100",
                      )}
                      onClick={() => setQuoteMode("EXISTING_PACKAGE")}
                      disabled={actionBusy}
                    >
                      Existing Package
                    </button>
                    <button
                      type="button"
                      className={cn(
                        "rounded-md px-2.5 py-1 font-medium",
                        quoteMode === "CUSTOM"
                          ? "bg-brand text-neutral-900"
                          : "text-stone-600 hover:bg-stone-100",
                      )}
                      onClick={() => setQuoteMode("CUSTOM")}
                      disabled={actionBusy}
                    >
                      Custom Quotation
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-2 space-y-2.5">
                {detail.bookingModel === "PACKAGE" && quoteMode === "EXISTING_PACKAGE" ? (
                  <>
                    {packagesLoading && (
                      <p className="text-xs text-stone-500">Loading active packages…</p>
                    )}
                    {packagesError && (
                      <p className="rounded bg-red-50 p-2 text-xs text-red-700">{packagesError}</p>
                    )}
                    {catalogPackages && catalogPackages.length > 0 && (
                      <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                        {catalogPackages.map((pkg) => {
                          const isSelected = pkg.id === selectedPackageId;
                          return (
                            <button
                              key={pkg.id}
                              type="button"
                              disabled={actionBusy}
                              onClick={() => handleSelectPackage(pkg)}
                              className={cn(
                                "w-full rounded-lg border p-2.5 text-left text-xs transition",
                                isSelected
                                  ? "border-brand bg-amber-50/70"
                                  : "border-stone-200 hover:border-stone-300",
                              )}
                            >
                              <div className="flex items-center justify-between gap-2 font-semibold text-neutral-900">
                                <span>
                                  {pkg.name} <span className="text-stone-500">({pkg.code})</span>
                                </span>
                                <span>{inr(pkg.priceInr)}</span>
                              </div>
                              <p className="mt-1 text-stone-600">
                                {pkg.includedStaffCount} staff · {pkg.durationLabel}
                                {pkg.includedServices.length > 0
                                  ? ` · ${pkg.includedServices.map((s) => s.name).join(", ")}`
                                  : ""}
                              </p>
                              {pkg.conditions && (
                                <p className="mt-0.5 text-stone-500">Conditions: {pkg.conditions}</p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {catalogPackages && catalogPackages.length === 0 && (
                      <p className="text-xs text-stone-500">
                        No active packages in catalogue. Switch to Custom Quotation.
                      </p>
                    )}
                    <input
                      type="number"
                      min={1}
                      className="input"
                      placeholder="Booking-specific quotation amount (INR)"
                      value={quoteAmount}
                      onChange={(e) => setQuoteAmount(e.target.value)}
                      disabled={actionBusy}
                    />
                    <textarea
                      rows={2}
                      className="input !h-auto py-2"
                      placeholder="Booking-specific quotation notes or conditions (does not edit catalogue)"
                      value={quoteNotes}
                      onChange={(e) => setQuoteNotes(e.target.value)}
                      disabled={actionBusy}
                    />
                  </>
                ) : (
                  <>
                    {detail.bookingModel === "PACKAGE" && (
                      <p className="rounded bg-stone-50 p-2 text-xs text-stone-600">
                        Custom quotations apply only to this booking and are never added to the public package catalogue.
                      </p>
                    )}
                    <input
                      type="text"
                      className="input"
                      placeholder="Service details"
                      value={quoteServiceDetails}
                      onChange={(e) => setQuoteServiceDetails(e.target.value)}
                      disabled={actionBusy}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        className="input"
                        placeholder="Staff details"
                        value={quoteStaffDetails}
                        onChange={(e) => setQuoteStaffDetails(e.target.value)}
                        disabled={actionBusy}
                      />
                      <input
                        type="number"
                        min={1}
                        className="input"
                        placeholder="Staff count"
                        value={quoteStaffCount}
                        onChange={(e) => setQuoteStaffCount(e.target.value)}
                        disabled={actionBusy}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        className="input"
                        placeholder="Duration (e.g. 8 hours)"
                        value={quoteDuration}
                        onChange={(e) => setQuoteDuration(e.target.value)}
                        disabled={actionBusy}
                      />
                      <input
                        type="number"
                        min={1}
                        className="input"
                        placeholder="Quoted amount (INR)"
                        value={quoteAmount}
                        onChange={(e) => setQuoteAmount(e.target.value)}
                        disabled={actionBusy}
                      />
                    </div>
                    <textarea
                      rows={2}
                      className="input !h-auto py-2"
                      placeholder="Quotation notes & conditions"
                      value={quoteNotes}
                      onChange={(e) => setQuoteNotes(e.target.value)}
                      disabled={actionBusy}
                    />
                  </>
                )}

                {(() => {
                  const summary = buildDraftSnapshot() ?? detail.quotationSnapshot;
                  if (!summary) return null;
                  return (
                    <div className="rounded-lg border border-stone-200 bg-stone-50 p-2.5 text-xs">
                      <p className="font-semibold text-neutral-900">
                        Quotation Summary ({summary.mode === "EXISTING_PACKAGE" ? "Existing Package" : "Custom"})
                      </p>
                      {summary.packageName && (
                        <p className="mt-0.5 text-stone-700">Package: {summary.packageName}</p>
                      )}
                      <p className="text-stone-700">Services: {summary.serviceDetails}</p>
                      <p className="text-stone-700">
                        Staff: {summary.staffDetails} · Duration: {summary.durationLabel}
                      </p>
                      <p className="font-semibold text-neutral-900">
                        Amount: {inr(summary.quotedAmountInr)}
                      </p>
                      {summary.conditions && (
                        <p className="text-stone-600">Conditions: {summary.conditions}</p>
                      )}
                    </div>
                  );
                })()}

                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-o btn-sm" disabled={actionBusy} onClick={handleQuotationSave}>
                    Save quotation
                  </button>
                  <button
                    type="button"
                    className="btn-o btn-sm"
                    disabled={actionBusy || !(Number(quoteAmount) > 0 || (detail.quotedAmountInr ?? 0) > 0)}
                    onClick={handleShareWhatsApp}
                  >
                    Share Quotation
                  </button>
                  {allowedNext.includes("QUOTATION_SHARED") && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      disabled={actionBusy}
                      onClick={handleMarkQuotationShared}
                    >
                      Mark as Quotation Shared
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Availability & Staff Assignments */}
            <div className="border-t pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold">Availability &amp; Staff Assignments</h4>
                <button
                  type="button"
                  className="btn-o btn-sm"
                  disabled={availabilityLoading || actionBusy}
                  onClick={() => void handleCheckAvailability(detail.id)}
                >
                  {availabilityLoading ? "Checking…" : "Check Staff Availability"}
                </button>
              </div>

              {/* Active assignments */}
              <div className="mt-2 space-y-2 text-xs">
                <p className="font-semibold text-stone-700">
                  Assigned Staff ({assignmentsData?.activeAssignments.length ?? 0} / {detail.staffCount} required)
                </p>
                {assignmentsLoading && !assignmentsData ? (
                  <p className="text-stone-500">Loading assignments…</p>
                ) : (assignmentsData?.activeAssignments.length ?? 0) === 0 ? (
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
                            Replace Staff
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
                      Replace {replacingItem.staffName} ({replacingItem.staffCode})
                    </p>
                    <select
                      className="input"
                      value={replacementStaffId}
                      onChange={(e) => setReplacementStaffId(e.target.value)}
                      disabled={actionBusy || availabilityLoading}
                    >
                      <option value="">Select available replacement staff…</option>
                      {(availabilityData?.staff ?? [])
                        .filter((s) => s.isAvailable && s.id !== replacingItem.staffProfileId)
                        .map((s) => (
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

                {/* Availability Check Results & Assign Form */}
                {availabilityData && (
                  <div className="mt-2 rounded-lg border border-stone-200 p-2.5 space-y-2">
                    <div className="text-[11px] text-stone-600">
                      <p className="font-semibold text-neutral-900">
                        Event Interval (IST): {availabilityData.eventDate} {availabilityData.startTime} →{" "}
                        {availabilityData.endTimeDisplay}
                        {availabilityData.isMultiDay ? " (Multi-day)" : ""}
                      </p>
                      <p>
                        Required services: {availabilityData.requiredServices.join(", ") || "—"} · Staff needed:{" "}
                        {availabilityData.staffCount}
                      </p>
                    </div>

                    <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                      {availabilityData.staff.map((st) => {
                        const checked = selectedAssignIds.includes(st.id);
                        return (
                          <label
                            key={st.id}
                            className={cn(
                              "flex items-start gap-2 rounded border p-2",
                              st.isAvailable
                                ? "cursor-pointer border-stone-200 bg-white hover:border-brand"
                                : "border-stone-200 bg-stone-50 opacity-70",
                            )}
                          >
                            <input
                              type="checkbox"
                              disabled={!st.isAvailable || actionBusy}
                              checked={checked}
                              onChange={() =>
                                setSelectedAssignIds((prev) =>
                                  prev.includes(st.id)
                                    ? prev.filter((id) => id !== st.id)
                                    : [...prev, st.id],
                                )
                              }
                              className="mt-0.5"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <span className="font-semibold text-neutral-900">
                                  {st.displayName} ({st.code})
                                  {st.isRequestedByCustomer && (
                                    <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                                      Requested
                                    </span>
                                  )}
                                </span>
                                <span
                                  className={cn(
                                    "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                    st.isAvailable
                                      ? "bg-green-100 text-green-800"
                                      : "bg-red-100 text-red-700",
                                  )}
                                >
                                  {st.isAvailable ? "Available" : "Unavailable"}
                                </span>
                              </div>
                              <p className="text-[11px] text-stone-500">
                                {st.specialization} ·{" "}
                                {st.services.map((sv) => sv.name).join(", ") || st.serviceCategory}
                              </p>
                              {st.unavailableReasons.length > 0 && (
                                <p className="mt-0.5 text-[11px] text-red-700">
                                  {st.unavailableReasons.join(" ")}
                                </p>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    {detail.status !== "CANCELLED" && detail.status !== "COMPLETED" && (
                      <div className="space-y-2 pt-1">
                        <input
                          type="text"
                          className="input"
                          placeholder="Optional assignment notes"
                          value={assignNotes}
                          onChange={(e) => setAssignNotes(e.target.value)}
                          disabled={actionBusy}
                        />
                        {detail.status === "CONFIRMED" && (
                          <label className="flex items-center gap-2 text-xs">
                            <input
                              type="checkbox"
                              checked={markStaffAssigned}
                              onChange={(e) => setMarkStaffAssigned(e.target.checked)}
                              disabled={actionBusy}
                            />
                            Move booking status from Confirmed to Staff Assigned
                          </label>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={actionBusy || selectedAssignIds.length === 0}
                          onClick={() => void handleAssignStaff()}
                        >
                          Assign Selected Staff ({selectedAssignIds.length})
                        </button>
                      </div>
                    )}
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
