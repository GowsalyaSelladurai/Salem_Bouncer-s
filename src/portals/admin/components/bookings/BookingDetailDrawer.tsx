"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BOOKING_STATUS_LABELS, type BookingStatusValue } from "@/lib/booking-constants";
import { formatIstDateTime } from "@/lib/booking-interval";
import { buildQuotationWhatsAppMessage, buildQuotationWhatsAppUrl } from "@/lib/whatsapp-quotation";
import type {
  AdminBookingAssignmentItem,
  AdminBookingAssignmentsData,
  AdminBookingAvailabilityData,
  AdminBookingDetail,
  AdminBookingQuotationSnapshot,
  AdminBookingSummary,
} from "@/types/booking-api";
import type { ApiResponse } from "@/types/enquiry-api";
import { cn } from "@/utils/cn";
import { inr } from "@/utils/format";
import { Avatar, BTN_GOLD, BTN_INK, BTN_OUTLINE, FIELD, Icon, NotifyPill, StatusPill } from "./bookingUi";

const ALLOWED_TRANSITIONS: Record<BookingStatusValue, readonly BookingStatusValue[]> = {
  PENDING: ["UNDER_REVIEW", "QUOTATION_SHARED", "CONFIRMED", "CANCELLED"],
  UNDER_REVIEW: ["QUOTATION_SHARED", "CONFIRMED", "CANCELLED"],
  QUOTATION_SHARED: ["UNDER_REVIEW", "CONFIRMED", "CANCELLED"],
  CONFIRMED: ["STAFF_ASSIGNED", "COMPLETED", "CANCELLED"],
  STAFF_ASSIGNED: ["CONFIRMED", "COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

/** Happy-path order shown in the progress stepper. */
const FLOW: BookingStatusValue[] = [
  "PENDING",
  "UNDER_REVIEW",
  "QUOTATION_SHARED",
  "CONFIRMED",
  "STAFF_ASSIGNED",
  "COMPLETED",
];

function Block({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#D6D6D6] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-[#111111]">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Detail({
  label,
  icon,
  wide,
  children,
}: {
  label: string;
  icon?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn("rounded-xl border border-[#D6D6D6] p-3", wide && "col-span-2")}>
      <span className="mb-1 flex items-center gap-1.5 text-xs text-[#292929]">
        {icon && (
          <span className="text-[#B8860B]">
            <Icon n={icon} size={13} />
          </span>
        )}
        {label}
      </span>
      <div className="break-words text-sm font-semibold text-[#111111]">{children}</div>
    </div>
  );
}

interface Props {
  summary: AdminBookingSummary | null;
  initialIntent?: "view" | "assign";
  onClose: () => void;
  /** Called after any change that can affect the list (status, quotation, assignment, notification). */
  onChanged: (notice?: string) => void;
}

export default function BookingDetailDrawer({ summary, initialIntent = "view", onClose, onChanged }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const assignmentsSectionRef = useRef<HTMLDivElement>(null);
  // Keep the latest onClose without re-running the focus/scroll-lock effect when the parent re-renders.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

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

  const [actionBusy, setActionBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const syncDetailForms = (row: AdminBookingDetail) => {
    const allowed = ALLOWED_TRANSITIONS[row.status];
    setNextStatus(allowed[0] ?? row.status);
    setStatusNote("");

    const snap = row.quotationSnapshot;
    const defaultMode: "EXISTING_PACKAGE" | "CUSTOM" =
      row.bookingModel === "PACKAGE" ? (snap?.mode === "CUSTOM" ? "CUSTOM" : "EXISTING_PACKAGE") : "CUSTOM";
    setQuoteMode(defaultMode);
    setSelectedPackageId(snap?.packageId ?? row.packageSelections[0]?.packageId ?? "");
    setQuoteAmount(
      row.quotedAmountInr
        ? String(row.quotedAmountInr)
        : snap?.quotedAmountInr
          ? String(snap.quotedAmountInr)
          : row.packageSelections[0]?.unitPriceInrSnapshot
            ? String(row.packageSelections[0].unitPriceInrSnapshot)
            : "",
    );
    setQuoteServiceDetails(snap?.serviceDetails ?? row.services.map((s) => s.serviceNameSnapshot).join(", "));
    setQuoteStaffDetails(
      snap?.staffDetails ??
        (row.staffSelections.length > 0
          ? row.staffSelections
              .map(
                (s) =>
                  `${s.staffNameSnapshot}${s.consultancyPriceSnapshot ? ` (${inr(s.consultancyPriceSnapshot)})` : ""}`,
              )
              .join(", ")
          : `${row.staffCount} staff required`),
    );
    setQuoteStaffCount(String(snap?.includedStaffCount ?? row.staffCount));
    setQuoteDuration(snap?.durationLabel ?? row.durationLabel);
    setQuoteNotes(row.quotationNotes ?? snap?.conditions ?? "");
  };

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

  const loadAssignments = useCallback(async (bookingId: string, signal?: AbortSignal) => {
    setAssignmentsLoading(true);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(bookingId)}/assignments`, {
        cache: "no-store",
        signal,
      });
      const json = (await res.json()) as ApiResponse<AdminBookingAssignmentsData>;
      if (res.ok && json.success) setAssignmentsData(json.data);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    } finally {
      if (!signal?.aborted) setAssignmentsLoading(false);
    }
  }, []);

  const handleCheckAvailability = useCallback(async (bookingId: string, signal?: AbortSignal) => {
    setAvailabilityLoading(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(bookingId)}/availability`, {
        cache: "no-store",
        signal,
      });
      const json = (await res.json()) as ApiResponse<AdminBookingAvailabilityData>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to check availability.");
      }
      setAvailabilityData(json.data);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setActionFeedback({ kind: "error", text: err instanceof Error ? err.message : "Failed to check availability." });
    } finally {
      if (!signal?.aborted) setAvailabilityLoading(false);
    }
  }, []);

  // Load a booking whenever a different one is opened.
  const summaryId = summary?.id ?? null;
  const summaryStatus = summary?.status;
  useEffect(() => {
    if (!summaryId) return;
    const controller = new AbortController();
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
    if (summaryStatus !== "CANCELLED") {
      void loadAssignments(summaryId, controller.signal);
      if (initialIntent === "assign" && summaryStatus !== "COMPLETED") {
        void handleCheckAvailability(summaryId, controller.signal);
      }
    }

    (async () => {
      try {
        const res = await fetch(`/api/admin/bookings/${encodeURIComponent(summaryId)}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const json = (await res.json()) as ApiResponse<AdminBookingDetail>;
        if (!res.ok || !json.success) {
          throw new Error(!json.success ? json.error.message : "Failed to load booking details.");
        }
        if (controller.signal.aborted) return;
        setDetail(json.data);
        syncDetailForms(json.data);
        if (initialIntent === "assign" && json.data.status !== "CANCELLED" && json.data.status !== "COMPLETED") {
          requestAnimationFrame(() => {
            assignmentsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          });
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (!controller.signal.aborted) {
          setDetailError(err instanceof Error ? err.message : "Failed to load booking details.");
        }
      } finally {
        if (!controller.signal.aborted) setDetailLoading(false);
      }
    })();

    return () => {
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summaryId]);

  // Escape to close, focus the close button, lock page scroll while open.
  useEffect(() => {
    if (!summaryId) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [summaryId]);

  if (!summary) return null;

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
      syncDetailForms(json.data);
      const text = `Booking status updated to ${BOOKING_STATUS_LABELS[json.data.status]}.`;
      setActionFeedback({ kind: "ok", text });
      onChanged(`${json.data.referenceNumber}: ${text}`);
    } catch (err) {
      setActionFeedback({ kind: "error", text: err instanceof Error ? err.message : "Failed to update status." });
    } finally {
      setActionBusy(false);
    }
  };

  const selectedBookedPackage =
    detail?.packageSelections.find((p) => p.packageId === selectedPackageId) ??
    detail?.packageSelections[0] ??
    null;

  const buildDraftSnapshot = (): AdminBookingQuotationSnapshot | null => {
    if (!detail) return null;
    const parsedAmount = Number(quoteAmount);
    const effectiveAmount =
      Number.isFinite(parsedAmount) && parsedAmount > 0
        ? parsedAmount
        : (detail.quotedAmountInr ?? selectedBookedPackage?.unitPriceInrSnapshot ?? 0);
    if (!effectiveAmount || effectiveAmount <= 0) return detail.quotationSnapshot;

    if (detail.bookingModel === "PACKAGE" && quoteMode === "EXISTING_PACKAGE" && selectedBookedPackage) {
      const includedCount = selectedBookedPackage.includedStaffCount ?? detail.staffCount;
      return {
        mode: "EXISTING_PACKAGE",
        packageId: selectedBookedPackage.packageId,
        packageCode: selectedBookedPackage.packageCode ?? undefined,
        packageName: selectedBookedPackage.packageNameSnapshot,
        serviceDetails:
          selectedBookedPackage.includedServices?.join(", ") ||
          detail.services.map((s) => s.serviceNameSnapshot).join(", "),
        staffDetails: `${includedCount} included staff`,
        includedStaffCount: includedCount,
        durationLabel: selectedBookedPackage.durationLabel ?? detail.durationLabel,
        quotedAmountInr: effectiveAmount,
        conditions: quoteNotes.trim() || selectedBookedPackage.conditions || undefined,
      };
    }

    return {
      mode: "CUSTOM",
      serviceDetails:
        quoteServiceDetails.trim() || detail.services.map((s) => s.serviceNameSnapshot).join(", ") || "As requested",
      staffDetails: quoteStaffDetails.trim() || `${detail.staffCount} staff required`,
      includedStaffCount: Number(quoteStaffCount) > 0 ? Number(quoteStaffCount) : detail.staffCount,
      durationLabel: quoteDuration.trim() || detail.durationLabel,
      quotedAmountInr: effectiveAmount,
      conditions: quoteNotes.trim() || undefined,
    };
  };

  const handleSelectPackage = (pkg: AdminBookingDetail["packageSelections"][number]) => {
    setSelectedPackageId(pkg.packageId ?? "");
    setQuoteAmount(String(pkg.unitPriceInrSnapshot * pkg.quantity));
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
      syncDetailForms(json.data);
      setActionFeedback({ kind: "ok", text: "Quotation saved. Booking status was not changed." });
      onChanged(`${json.data.referenceNumber}: quotation saved.`);
    } catch (err) {
      setActionFeedback({ kind: "error", text: err instanceof Error ? err.message : "Failed to save quotation." });
    } finally {
      setActionBusy(false);
    }
  };

  /** Resolves the amount, snapshot and notes to share, or reports why sharing is not possible yet. */
  const prepareShare = () => {
    if (!detail) return null;
    const draftSnapshot = buildDraftSnapshot();
    const parsedAmount = Number(quoteAmount);
    const effectiveAmount =
      Number.isFinite(parsedAmount) && parsedAmount > 0
        ? parsedAmount
        : (draftSnapshot?.quotedAmountInr ?? detail.quotedAmountInr);
    if (!effectiveAmount || effectiveAmount <= 0) {
      setActionFeedback({
        kind: "error",
        text: "Enter a quotation amount or select a package before sharing the quotation.",
      });
      return null;
    }
    return {
      quotedAmountInr: effectiveAmount,
      quotationNotes: quoteNotes.trim() || draftSnapshot?.conditions || detail.quotationNotes,
      quotationSnapshot: draftSnapshot,
    };
  };

  const handleShareWhatsApp = () => {
    if (!detail) return;
    const overrides = prepareShare();
    if (!overrides) return;
    try {
      const url = buildQuotationWhatsAppUrl(detail, overrides);
      window.open(url, "_blank", "noopener,noreferrer");
      setActionFeedback({
        kind: "ok",
        text: 'WhatsApp opened for manual review. After sending, click "Mark as Quotation Shared".',
      });
    } catch (err) {
      setActionFeedback({ kind: "error", text: err instanceof Error ? err.message : "Unable to open WhatsApp." });
    }
  };

  const handleShareEmail = () => {
    if (!detail) return;
    const overrides = prepareShare();
    if (!overrides) return;
    try {
      const body = buildQuotationWhatsAppMessage(detail, overrides);
      const subject = `Quotation for booking ${detail.referenceNumber} – Salem Bouncers`;
      window.location.href = `mailto:${detail.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      setActionFeedback({
        kind: "ok",
        text: 'Your email app opened with the quotation. After sending, click "Mark as Quotation Shared".',
      });
    } catch (err) {
      setActionFeedback({ kind: "error", text: err instanceof Error ? err.message : "Unable to open email." });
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
        body: JSON.stringify({ status: "QUOTATION_SHARED", note: "Quotation shared with customer via WhatsApp." }),
      });
      const json = (await res.json()) as ApiResponse<AdminBookingDetail>;
      if (!res.ok || !json.success) {
        throw new Error(!json.success ? json.error.message : "Failed to mark quotation as shared.");
      }
      setDetail(json.data);
      syncDetailForms(json.data);
      setActionFeedback({ kind: "ok", text: "Booking marked as Quotation Shared." });
      onChanged(`${json.data.referenceNumber}: marked as Quotation Shared.`);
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
      setActionFeedback({
        kind: json.data.notificationStatus === "SENT" ? "ok" : "error",
        text:
          json.data.notificationStatus === "SENT"
            ? "Business notification email sent."
            : `Notification status: ${json.data.notificationStatus}${json.data.notificationLastError ? ` (${json.data.notificationLastError})` : ""}`,
      });
      onChanged();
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
      const refreshedRes = await fetch(`/api/admin/bookings/${encodeURIComponent(detail.id)}`, {
        cache: "no-store",
      });
      const refreshedJson = (await refreshedRes.json()) as ApiResponse<AdminBookingDetail>;
      if (refreshedRes.ok && refreshedJson.success) {
        setDetail(refreshedJson.data);
        syncDetailForms(refreshedJson.data);
      } else if (json.data.status !== detail.status) {
        setDetail({ ...detail, status: json.data.status });
        syncDetailForms({ ...detail, status: json.data.status });
      }
      onChanged(`${detail.referenceNumber}: staff assigned.`);
    } catch (err) {
      setActionFeedback({ kind: "error", text: err instanceof Error ? err.message : "Failed to assign staff." });
    } finally {
      setActionBusy(false);
    }
  };

  const startReplace = (assignment: AdminBookingAssignmentItem) => {
    setReplacingItem(assignment);
    setReplacementStaffId("");
    setReplacementReason("");
    if (detail && !availabilityData) void handleCheckAvailability(detail.id);
  };

  const handleConfirmReplace = async () => {
    if (!detail || !replacingItem || !replacementStaffId) return;
    setActionBusy(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(detail.id)}/assignments/replace`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentId: replacingItem.id,
          replacementStaffId,
          reason: replacementReason.trim() || undefined,
        }),
      });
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
      setActionFeedback({ kind: "error", text: err instanceof Error ? err.message : "Failed to replace staff." });
    } finally {
      setActionBusy(false);
    }
  };

  const allowedNext = detail ? ALLOWED_TRANSITIONS[detail.status] : [];
  const isCancelled = detail?.status === "CANCELLED";
  const canShare = Boolean(detail && !isCancelled && (Number(quoteAmount) > 0 || (detail.quotedAmountInr ?? 0) > 0));
  const isFinal = detail?.status === "CANCELLED" || detail?.status === "COMPLETED";
  const flowIndex = detail ? FLOW.indexOf(detail.status) : -1;
  /* Package bookings with included staff are staffed by that roster, so it sets the required headcount. */
  const requiredStaffCount = detail
    ? detail.bookingModel === "PACKAGE" && (detail.packageIncludedStaff?.length ?? 0) > 0
      ? (detail.packageIncludedStaff?.length ?? 0)
      : detail.staffCount
    : 0;
  const activeAssignedCount = assignmentsData?.activeAssignments.length ?? 0;
  const selectedStaffCount = detail
    ? detail.bookingModel === "CONSULTANCY"
      ? detail.staffSelections.length
      : (detail.packageIncludedStaff?.length ?? 0)
    : 0;
  const effectiveStaffedCount = activeAssignedCount > 0 ? activeAssignedCount : selectedStaffCount;
  const missingAssignmentsCount = Math.max(0, requiredStaffCount - effectiveStaffedCount);
  const isPreApproval =
    detail?.status === "PENDING" || detail?.status === "UNDER_REVIEW" || detail?.status === "QUOTATION_SHARED";

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111111]/70"
      role="dialog"
      aria-modal="true"
      aria-label={`Booking ${summary.referenceNumber}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-xl flex-col bg-[#FAF9F6] shadow-2xl">
        {/* Header */}
        <div className="relative shrink-0 bg-[#111111] p-5 text-[#FAF9F6]">
          <span className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#B8860B] to-[#E6B325]" aria-hidden="true" />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-[#D6D6D6]">Booking</p>
              <h2 className="break-all font-display text-2xl tracking-wide text-[#E6B325] sm:text-3xl">
                {summary.referenceNumber}
              </h2>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-lg p-2 text-[#D6D6D6] transition hover:bg-[#292929] hover:text-[#E6B325] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B325]"
            >
              <Icon n="close" size={18} />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <Avatar name={summary.fullName} />
            <div className="min-w-0">
              <p className="truncate font-semibold">{summary.fullName}</p>
              <p className="truncate text-sm text-[#D6D6D6]">
                {summary.eventType} · {summary.bookingModel === "CONSULTANCY" ? "Consultancy" : "Package"}
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {detailLoading && <p className="py-8 text-center text-sm text-[#292929]">Loading booking details…</p>}
          {detailError && (
            <div role="alert" className="rounded-xl bg-red-100 p-3 text-sm font-medium text-red-800">
              {detailError}
            </div>
          )}

          {detail && !detailLoading && (
            <>
              {actionFeedback && (
                <p
                  role="status"
                  className={cn(
                    "rounded-xl p-3 text-xs font-semibold",
                    actionFeedback.kind === "ok"
                      ? "border border-[#B8860B] bg-[#111111] text-[#FAF9F6]"
                      : "bg-red-100 text-red-800",
                  )}
                >
                  {actionFeedback.text}
                </p>
              )}

              {isCancelled && (
                <div
                  role="status"
                  className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-900"
                >
                  This booking has been cancelled. Staff assignment and quotation workflows are disabled.
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Detail label="Customer" icon="user">
                  {detail.fullName}
                </Detail>
                <div className="rounded-xl border border-[#D6D6D6] p-3">
                  <span className="mb-1.5 block text-xs text-[#292929]">Current status</span>
                  <StatusPill status={detail.status} />
                </div>
                <Detail label="Mobile">
                  <a href={`tel:${detail.normalizedPhone}`} className="text-[#B8860B] underline">
                    {detail.normalizedPhone}
                  </a>
                </Detail>
                <Detail label="Email">
                  <a href={`mailto:${detail.email}`} className="text-[#B8860B] underline">
                    {detail.email}
                  </a>
                </Detail>
                <Detail label="Model" icon="tag">
                  {detail.bookingModel === "CONSULTANCY" ? "Consultancy" : "Package"}
                </Detail>
                <Detail label="Event">{`${detail.eventType} (${detail.staffCount} staff)`}</Detail>
                <Detail label="Date & time" icon="cal" wide>
                  {`${detail.eventDate}${detail.endDate ? ` to ${detail.endDate}` : ""} · ${detail.startTime} (${detail.durationLabel})`}
                </Detail>
                <Detail label="Venue" wide>
                  {detail.venue}
                </Detail>
                <Detail label="Services" wide>
                  {detail.services.map((s) => s.serviceNameSnapshot).join(", ") || "—"}
                </Detail>
                {detail.bookingModel === "CONSULTANCY" ? (
                  <Detail label="Selected staff" wide>
                    {detail.staffSelections.length > 0 ? (
                      <ul className="space-y-1">
                        {detail.staffSelections.map((s) => (
                          <li key={s.id} className="flex flex-wrap items-center gap-1.5">
                            <span>
                              {s.staffNameSnapshot}
                              {s.staffCode ? ` (${s.staffCode})` : ""}
                              {s.consultancyPriceSnapshot ? ` · ${inr(s.consultancyPriceSnapshot)}` : ""}
                            </span>
                            {(s.isStaffMissing || s.isStaffActive === false) && (
                              <span className="rounded-full bg-[#D6D6D6] px-2 py-0.5 text-[10px] font-semibold text-[#292929]">
                                Unavailable
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      "None selected (admin to assign)"
                    )}
                  </Detail>
                ) : (
                  <Detail label="Selected package" wide>
                    {detail.packageSelections.length > 0 ? (
                      <>
                        {detail.packageSelections
                          .map((p) => `${p.packageNameSnapshot} × ${p.quantity} (${inr(p.unitPriceInrSnapshot)})`)
                          .join(", ")}
                        {!isCancelled && (detail.packageIncludedStaff?.length ?? 0) > 0 && (
                          <span className="mt-1 block text-xs text-[#292929]">
                            Included staff:{" "}
                            {(detail.packageIncludedStaff ?? []).map((st) => `${st.displayName} (${st.code})`).join(", ")}
                          </span>
                        )}
                      </>
                    ) : (
                      "No package selected"
                    )}
                  </Detail>
                )}
                {detail.notes && (
                  <Detail label="Customer notes" wide>
                    {detail.notes}
                  </Detail>
                )}
              </div>

              {/* Progress */}
              <Block title="Progress">
                {detail.status === "CANCELLED" ? (
                  <p className="rounded-xl bg-[#D6D6D6] p-3 text-sm text-[#292929]">This booking was cancelled.</p>
                ) : (
                  <ol>
                    {FLOW.map((s, i) => {
                      const done = i < flowIndex;
                      const now = i === flowIndex;
                      return (
                        <li key={s} className="flex items-center gap-3">
                          <div className="flex flex-col items-center">
                            <span
                              className={cn(
                                "grid h-6 w-6 place-items-center rounded-full border-2 text-[10px] font-bold",
                                done
                                  ? "border-[#111111] bg-[#111111] text-[#E6B325]"
                                  : now
                                    ? "border-[#B8860B] bg-[#E6B325] text-[#111111]"
                                    : "border-[#D6D6D6] bg-[#FAF9F6] text-[#292929]",
                              )}
                            >
                              {done ? <Icon n="check" size={11} /> : i + 1}
                            </span>
                            {i < FLOW.length - 1 && (
                              <span className={cn("h-4 w-0.5", done ? "bg-[#111111]" : "bg-[#D6D6D6]")} />
                            )}
                          </div>
                          <span
                            className={cn(
                              "-mt-4 text-sm",
                              now ? "font-bold text-[#111111]" : done ? "text-[#111111]" : "text-[#292929]",
                            )}
                          >
                            {BOOKING_STATUS_LABELS[s]}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </Block>

              {/* Status transitions */}
              <Block title="Update status">
                {allowedNext.length > 0 ? (
                  <div className="space-y-2">
                    <select
                      aria-label="Next status"
                      className={cn(FIELD, "cursor-pointer")}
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
                      className={FIELD}
                      placeholder="Optional transition note"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      disabled={actionBusy}
                    />
                    <button type="button" className={BTN_GOLD} disabled={actionBusy} onClick={handleStatusUpdate}>
                      Update status
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#292929]">This booking is in a terminal status.</p>
                )}
              </Block>

              {/* Quotation */}
              {!isCancelled && (
              <Block
                title="Quotation"
                action={
                  detail.bookingModel === "PACKAGE" ? (
                    <div className="flex rounded-lg border border-[#D6D6D6] p-0.5 text-xs">
                      {(
                        [
                          ["EXISTING_PACKAGE", "Selected Package"],
                          ["CUSTOM", "Custom Quotation"],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          disabled={actionBusy}
                          onClick={() => setQuoteMode(mode)}
                          className={cn(
                            "rounded-md px-2.5 py-1 font-semibold",
                            quoteMode === mode ? "bg-[#111111] text-[#E6B325]" : "text-[#292929] hover:bg-[#D6D6D6]",
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  ) : undefined
                }
              >
                <div className="space-y-2.5">
                  {detail.bookingModel === "PACKAGE" && quoteMode === "EXISTING_PACKAGE" ? (
                    <>
                      {detail.packageSelections.length > 0 ? (
                        <div className="space-y-2">
                          {detail.packageSelections.map((pkg) => {
                            const isSelected = (pkg.packageId ?? "") === selectedPackageId;
                            return (
                              <button
                                key={pkg.id}
                                type="button"
                                disabled={actionBusy}
                                onClick={() => handleSelectPackage(pkg)}
                                className={cn(
                                  "w-full rounded-xl border p-2.5 text-left text-xs transition",
                                  isSelected
                                    ? "border-[#B8860B] bg-[#E6B325]/20"
                                    : "border-[#D6D6D6] hover:border-[#B8860B]",
                                )}
                              >
                                <div className="flex items-center justify-between gap-2 font-semibold text-[#111111]">
                                  <span>
                                    {pkg.packageNameSnapshot}
                                    {pkg.packageCode ? <span className="text-[#292929]"> ({pkg.packageCode})</span> : null}
                                    {pkg.quantity > 1 ? ` × ${pkg.quantity}` : ""}
                                  </span>
                                  <span>{inr(pkg.unitPriceInrSnapshot * pkg.quantity)}</span>
                                </div>
                                <p className="mt-1 text-[#292929]">
                                  {pkg.includedStaffCount ?? detail.staffCount} staff · {pkg.durationLabel ?? detail.durationLabel}
                                  {pkg.includedServices && pkg.includedServices.length > 0
                                    ? ` · ${pkg.includedServices.join(", ")}`
                                    : ""}
                                </p>
                                {pkg.conditions && <p className="mt-0.5 text-[#292929]/80">Conditions: {pkg.conditions}</p>}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-[#292929]">No package selected. Switch to Custom Quotation to enter a quote.</p>
                      )}
                      <input
                        type="number"
                        min={1}
                        className={FIELD}
                        placeholder="Booking-specific quotation amount (INR)"
                        value={quoteAmount}
                        onChange={(e) => setQuoteAmount(e.target.value)}
                        disabled={actionBusy}
                      />
                      <textarea
                        rows={2}
                        className={FIELD}
                        placeholder="Booking-specific quotation notes or conditions (does not edit catalogue)"
                        value={quoteNotes}
                        onChange={(e) => setQuoteNotes(e.target.value)}
                        disabled={actionBusy}
                      />
                    </>
                  ) : (
                    <>
                      {detail.bookingModel === "PACKAGE" && (
                        <p className="rounded-lg bg-[#D6D6D6]/50 p-2 text-xs text-[#292929]">
                          Custom quotations apply only to this booking and are never added to the public package catalogue.
                        </p>
                      )}
                      <input
                        type="text"
                        className={FIELD}
                        placeholder="Service details"
                        value={quoteServiceDetails}
                        onChange={(e) => setQuoteServiceDetails(e.target.value)}
                        disabled={actionBusy}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          className={FIELD}
                          placeholder="Staff details"
                          value={quoteStaffDetails}
                          onChange={(e) => setQuoteStaffDetails(e.target.value)}
                          disabled={actionBusy}
                        />
                        <input
                          type="number"
                          min={1}
                          className={FIELD}
                          placeholder="Staff count"
                          value={quoteStaffCount}
                          onChange={(e) => setQuoteStaffCount(e.target.value)}
                          disabled={actionBusy}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          className={FIELD}
                          placeholder="Duration (e.g. 8 hours)"
                          value={quoteDuration}
                          onChange={(e) => setQuoteDuration(e.target.value)}
                          disabled={actionBusy}
                        />
                        <input
                          type="number"
                          min={1}
                          className={FIELD}
                          placeholder="Quoted amount (INR)"
                          value={quoteAmount}
                          onChange={(e) => setQuoteAmount(e.target.value)}
                          disabled={actionBusy}
                        />
                      </div>
                      <textarea
                        rows={2}
                        className={FIELD}
                        placeholder="Quotation notes & conditions"
                        value={quoteNotes}
                        onChange={(e) => setQuoteNotes(e.target.value)}
                        disabled={actionBusy}
                      />
                    </>
                  )}

                  {(() => {
                    const summarySnap = buildDraftSnapshot() ?? detail.quotationSnapshot;
                    if (!summarySnap) return null;
                    return (
                      <div className="rounded-xl border border-[#B8860B] bg-[#111111] p-3 text-xs text-[#D6D6D6]">
                        <p className="font-semibold text-[#E6B325]">
                          Quotation Summary ({summarySnap.mode === "EXISTING_PACKAGE" ? "Existing Package" : "Custom"})
                        </p>
                        {summarySnap.packageName && <p className="mt-0.5">Package: {summarySnap.packageName}</p>}
                        <p>Services: {summarySnap.serviceDetails}</p>
                        <p>
                          Staff: {summarySnap.staffDetails} · Duration: {summarySnap.durationLabel}
                        </p>
                        <p className="font-semibold text-[#FAF9F6]">Amount: {inr(summarySnap.quotedAmountInr)}</p>
                        {summarySnap.conditions && <p>Conditions: {summarySnap.conditions}</p>}
                      </div>
                    );
                  })()}

                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={BTN_OUTLINE} disabled={actionBusy} onClick={handleQuotationSave}>
                      Save quotation
                    </button>
                    {allowedNext.includes("QUOTATION_SHARED") && (
                      <button type="button" className={BTN_GOLD} disabled={actionBusy} onClick={handleMarkQuotationShared}>
                        Mark as Quotation Shared
                      </button>
                    )}
                  </div>
                </div>
              </Block>
              )}

              {/* Availability & Staff Assignments */}
              {!isCancelled && (
              <div ref={assignmentsSectionRef}>
              <Block
                title="Availability & Staff Assignments"
                action={
                  <button
                    type="button"
                    className={BTN_INK}
                    disabled={availabilityLoading || actionBusy}
                    onClick={() => void handleCheckAvailability(detail.id)}
                  >
                    {availabilityLoading ? "Checking…" : "Check Staff Availability"}
                  </button>
                }
              >
                <div className="space-y-2 text-xs">
                  {isPreApproval && (
                    <span className="inline-block rounded-full border border-[#B8860B] bg-[#E6B325]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#111111]">
                      Awaiting booking approval
                    </span>
                  )}
                  {activeAssignedCount === 0 &&
                    (detail.bookingModel === "CONSULTANCY"
                      ? detail.staffSelections.length > 0
                      : (detail.packageIncludedStaff?.length ?? 0) > 0) && (
                      <div className="rounded-xl border border-[#B8860B] bg-[#E6B325]/15 p-2.5">
                        <p className="font-semibold text-[#111111]">
                          {detail.bookingModel === "CONSULTANCY"
                            ? "Customer-Selected Staff (Not Yet Finalized)"
                            : "Package-Included Staff (Not Yet Finalized)"}
                        </p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#292929]">
                          {detail.bookingModel === "CONSULTANCY"
                            ? detail.staffSelections.map((sel) => (
                                <li key={sel.id}>
                                  {sel.staffNameSnapshot}
                                  {sel.staffCode ? ` (${sel.staffCode})` : ""}
                                  {sel.consultancyPriceSnapshot ? ` (${inr(sel.consultancyPriceSnapshot)})` : ""}
                                  {(sel.isStaffMissing || sel.isStaffActive === false) ? " — Unavailable" : ""}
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
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-[#292929]">
                      Assigned Staff ({activeAssignedCount} / {requiredStaffCount} required)
                    </p>
                    {assignmentsData && activeAssignedCount === 0 && selectedStaffCount > 0 && (
                      <span className="rounded-full border border-[#B8860B] bg-[#E6B325]/20 px-2 py-0.5 text-[11px] font-semibold text-[#111111]">
                        {selectedStaffCount} selected (pending confirmation)
                      </span>
                    )}
                    {assignmentsData && missingAssignmentsCount > 0 && (
                      <span className="rounded-full bg-[#E6B325] px-2 py-0.5 text-[11px] font-semibold text-[#111111]">
                        {missingAssignmentsCount} unassigned
                      </span>
                    )}
                    {assignmentsData && activeAssignedCount >= requiredStaffCount && requiredStaffCount > 0 && (
                      <span className="rounded-full bg-[#111111] px-2 py-0.5 text-[11px] font-semibold text-[#E6B325]">
                        Fully staffed
                      </span>
                    )}
                  </div>
                  {assignmentsLoading && !assignmentsData ? (
                    <p className="text-[#292929]">Loading assignments…</p>
                  ) : (assignmentsData?.activeAssignments.length ?? 0) === 0 ? (
                    <p className="text-[#292929]">No staff assigned yet.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {assignmentsData?.activeAssignments.map((a) => (
                        <div
                          key={a.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D6D6D6] p-2"
                        >
                          <div className="flex items-center gap-2">
                            {a.staffPhotoUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={a.staffPhotoUrl} alt={a.staffName} className="h-8 w-8 rounded-full object-cover" />
                            ) : (
                              <Avatar name={a.staffName} />
                            )}
                            <div>
                              <p className="font-semibold text-[#111111]">
                                {a.staffName} ({a.staffCode})
                              </p>
                              <p className="text-[11px] text-[#292929]">
                                {a.staffSpecialization} · Assigned {formatIstDateTime(new Date(a.assignedAt))}
                              </p>
                            </div>
                          </div>
                          {!isFinal && (
                            <button type="button" className={BTN_INK} disabled={actionBusy} onClick={() => startReplace(a)}>
                              Replace Staff
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {replacingItem && (
                    <div className="space-y-2 rounded-xl border border-[#B8860B] bg-[#E6B325]/15 p-3">
                      <p className="font-semibold text-[#111111]">
                        Replace {replacingItem.staffName} ({replacingItem.staffCode})
                      </p>
                      <select
                        aria-label="Replacement staff"
                        className={FIELD}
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
                        className={FIELD}
                        placeholder="Optional replacement reason"
                        value={replacementReason}
                        onChange={(e) => setReplacementReason(e.target.value)}
                        disabled={actionBusy}
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className={BTN_GOLD}
                          disabled={actionBusy || !replacementStaffId}
                          onClick={() => void handleConfirmReplace()}
                        >
                          Confirm Replacement
                        </button>
                        <button type="button" className={BTN_OUTLINE} disabled={actionBusy} onClick={() => setReplacingItem(null)}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {availabilityData && (
                    <div className="space-y-2 rounded-xl border border-[#D6D6D6] p-3">
                      <div className="text-[11px] text-[#292929]">
                        <p className="font-semibold text-[#111111]">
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
                                "flex items-start gap-2 rounded-lg border p-2",
                                st.isAvailable
                                  ? "cursor-pointer border-[#D6D6D6] bg-[#FAF9F6] hover:border-[#B8860B]"
                                  : "border-[#D6D6D6] bg-[#D6D6D6]/30 opacity-70",
                              )}
                            >
                              <input
                                type="checkbox"
                                disabled={!st.isAvailable || actionBusy}
                                checked={checked}
                                onChange={() =>
                                  setSelectedAssignIds((prev) =>
                                    prev.includes(st.id) ? prev.filter((id) => id !== st.id) : [...prev, st.id],
                                  )
                                }
                                className="mt-0.5 accent-[#B8860B]"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                  <span className="font-semibold text-[#111111]">
                                    {st.displayName} ({st.code})
                                    {st.isRequestedByCustomer && (
                                      <span className="ml-1.5 rounded bg-[#E6B325] px-1.5 py-0.5 text-[10px] text-[#111111]">
                                        Requested
                                      </span>
                                    )}
                                  </span>
                                  <span
                                    className={cn(
                                      "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                      st.isAvailable ? "bg-[#111111] text-[#E6B325]" : "bg-red-100 text-red-800",
                                    )}
                                  >
                                    {st.isAvailable ? "Available" : "Unavailable"}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#292929]">
                                  {st.specialization} · {st.services.map((sv) => sv.name).join(", ") || st.serviceCategory}
                                </p>
                                {st.unavailableReasons.length > 0 && (
                                  <p className="mt-0.5 text-[11px] text-red-700">{st.unavailableReasons.join(" ")}</p>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      </div>

                      {!isFinal && (
                        <div className="space-y-2 pt-1">
                          <input
                            type="text"
                            className={FIELD}
                            placeholder="Optional assignment notes"
                            value={assignNotes}
                            onChange={(e) => setAssignNotes(e.target.value)}
                            disabled={actionBusy}
                          />
                          {detail.status === "CONFIRMED" && (
                            <label className="flex items-center gap-2 text-xs text-[#292929]">
                              <input
                                type="checkbox"
                                checked={markStaffAssigned}
                                onChange={(e) => setMarkStaffAssigned(e.target.checked)}
                                disabled={actionBusy}
                                className="accent-[#B8860B]"
                              />
                              Move booking status from Confirmed to Staff Assigned
                            </label>
                          )}
                          <button
                            type="button"
                            className={BTN_GOLD}
                            disabled={actionBusy || selectedAssignIds.length === 0}
                            onClick={() => void handleAssignStaff()}
                          >
                            Assign Selected Staff ({selectedAssignIds.length})
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {(assignmentsData?.historyAssignments.length ?? 0) > 0 && (
                    <div className="pt-1">
                      <p className="font-semibold text-[#292929]">Assignment History</p>
                      <ul className="mt-1 space-y-1">
                        {assignmentsData?.historyAssignments.map((h) => (
                          <li key={h.id} className="rounded-lg bg-[#D6D6D6]/30 p-2 text-[11px] text-[#292929]">
                            <span className="font-semibold text-[#111111]">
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
              </Block>
              </div>
              )}

              {/* Notification */}
              <Block title="Business Notification" action={<NotifyPill status={detail.notificationStatus} />}>
                <p className="text-xs text-[#292929]">
                  Attempts: {detail.notificationAttempts}
                  {detail.notificationLastError ? ` · Last error: ${detail.notificationLastError}` : ""}
                </p>
                <button
                  type="button"
                  className={cn(BTN_OUTLINE, "mt-2")}
                  disabled={actionBusy || detail.notificationStatus === "PROCESSING" || detail.notificationStatus === "SENT"}
                  onClick={handleResendNotification}
                >
                  Resend notification
                </button>
              </Block>

              {/* Status history */}
              <Block title="Status & Audit History">
                <ul className="space-y-1.5 text-xs">
                  {detail.statusHistory.map((h) => (
                    <li key={h.id} className="rounded-lg bg-[#D6D6D6]/30 p-2">
                      <div className="flex items-center justify-between gap-2 font-semibold text-[#111111]">
                        <span>
                          {h.fromStatus ? `${BOOKING_STATUS_LABELS[h.fromStatus]} → ` : ""}
                          {BOOKING_STATUS_LABELS[h.toStatus]}
                        </span>
                        <span className="text-[#292929]">{new Date(h.createdAt).toLocaleString("en-IN")}</span>
                      </div>
                      {h.note && <p className="mt-0.5 text-[#292929]">{h.note}</p>}
                      <p className="text-[11px] text-[#292929]/70">By: {h.changedBy}</p>
                    </li>
                  ))}
                </ul>
              </Block>
            </>
          )}
        </div>

        {/* Sticky share footer */}
        {detail && !detailLoading && !isCancelled && (
          <div className="flex shrink-0 flex-col gap-2 border-t border-[#D6D6D6] bg-[#FAF9F6] p-4 sm:flex-row">
            <button type="button" className={cn(BTN_GOLD, "flex-1")} disabled={actionBusy || !canShare} onClick={handleShareWhatsApp}>
              <Icon n="chat" />
              Share via WhatsApp
            </button>
            <button type="button" className={cn(BTN_OUTLINE, "flex-1")} disabled={actionBusy || !canShare} onClick={handleShareEmail}>
              <Icon n="mail" />
              Share via email
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
