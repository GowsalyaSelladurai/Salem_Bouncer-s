"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
} from "@/lib/booking-constants";
import { formatIstDateTime } from "@/lib/booking-interval";
import { ENQUIRY_STATUS_LABELS, type EnquiryStatusValue } from "@/lib/enquiry-constants";
import { StatusPill } from "@/portals/admin/components/bookings/bookingUi";
import type {
  AdminCustomerDetail,
  AdminCustomerListData,
  AdminCustomerSummary,
} from "@/types/booking-api";
import type { ApiResponse } from "@/types/enquiry-api";
import { cn } from "@/utils/cn";
import { inr } from "@/utils/format";

/* Palette: Royal Gold #E6B325 · Deep Gold #B8860B · Pure Black #111111 · Charcoal #292929 · Ash Grey #D6D6D6 · Ivory #FAF9F6 */

const PAGE_SIZE = 20;

type SortValue = "latestActivity:desc" | "latestActivity:asc" | "bookingCount:desc" | "bookingCount:asc";

const SORT_OPTIONS: { value: SortValue; label: string }[] = [
  { value: "latestActivity:desc", label: "Latest activity (newest)" },
  { value: "latestActivity:asc", label: "Latest activity (oldest)" },
  { value: "bookingCount:desc", label: "Most bookings" },
  { value: "bookingCount:asc", label: "Fewest bookings" },
];

/* ───────────────────────── helpers ───────────────────────── */

function fmt(iso: string | null): string {
  return iso ? formatIstDateTime(new Date(iso)) : "—";
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const second = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : (parts[0][1] ?? "");
  return (first + second).toUpperCase();
}

function pageList(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const keep = new Set([1, total, current, current - 1, current + 1]);
  const sorted = [...keep].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
}

/* ───────────────────────── icons ───────────────────────── */

const PATHS = {
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3",
  phone:
    "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
  mail: "M3 6h18v12H3zM3 7l9 7 9-7",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  users: "M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM21 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  pin: "M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  close: "M6 6l12 12M18 6L6 18",
  check: "M5 12l5 5L20 7",
  alert: "M12 3 2 20h20zM12 10v4M12 17h.01",
  refresh: "M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  sort: "M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01",
  rupee: "M6 4h12M6 9h12M9 4c5 0 7 2 7 5s-2 5-7 5l7 6",
  layers: "M12 3 3 8l9 5 9-5zM3 13l9 5 9-5",
  package: "M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4",
  chat: "M4 5h16v11H8l-4 4z",
  trend: "M3 17l6-6 4 4 8-8M15 7h6v6",
  hash: "M5 9h14M5 15h14M10 3 8 21M16 3l-2 18",
  history: "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 8v4l3 2",
  inbox:
    "M22 12h-6l-2 3h-4l-2-3H2M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1z",
} as const;

type IconName = keyof typeof PATHS;

function Icon({ n, size = 16, className }: { n: IconName; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <path d={PATHS[n]} />
    </svg>
  );
}

/* ───────────────────────── tokens & small blocks ───────────────────────── */

const FOCUS = "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B325] focus-visible:ring-offset-1";
const BTN_GOLD = cn(
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#E6B325] px-4 py-2.5 text-sm font-bold text-[#111111] shadow-md shadow-[#B8860B]/30 transition hover:bg-[#B8860B] hover:text-[#FAF9F6] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#E6B325] disabled:hover:text-[#111111]",
  FOCUS,
);
const BTN_OUTLINE = cn(
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#D6D6D6] bg-white px-3.5 py-2 text-sm font-semibold text-[#111111] transition hover:border-[#B8860B] hover:bg-[#FAF9F6] hover:text-[#B8860B] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40",
  FOCUS,
);
const FIELD =
  "w-full rounded-xl border border-[#D6D6D6] bg-[#FAF9F6] py-2.5 text-sm text-[#111111] transition focus:border-[#E6B325] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#E6B325]/20";

function Avatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#E6B325] to-[#B8860B] font-bold text-[#111111] shadow-inner",
        size === "lg" ? "h-14 w-14 text-lg" : "h-10 w-10 text-sm",
      )}
    >
      {initials(name)}
    </span>
  );
}

const ENQUIRY_PILL: Record<string, string> = {
  NEW: "bg-[#E6B325] text-[#111111]",
  IN_PROGRESS: "border border-[#B8860B] bg-[#E6B325]/15 text-[#111111]",
  CONTACTED: "bg-[#292929] text-[#FAF9F6]",
  RESOLVED: "bg-[#111111] text-[#E6B325]",
  CLOSED: "bg-[#D6D6D6] text-[#292929]",
  SPAM: "border border-red-300 bg-red-50 text-red-800",
};

function EnquiryPill({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",
        ENQUIRY_PILL[status] ?? "bg-[#D6D6D6] text-[#292929]",
      )}
    >
      {ENQUIRY_STATUS_LABELS[status as EnquiryStatusValue] ?? status}
    </span>
  );
}

function CountPill({ value, icon, label }: { value: number; icon: IconName; label: string }) {
  return (
    <span
      title={label}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold",
        value > 0 ? "bg-[#111111] text-[#E6B325]" : "bg-[#D6D6D6]/70 text-[#292929]/70",
      )}
    >
      <Icon n={icon} size={12} />
      {value}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "light",
}: {
  label: string;
  value: React.ReactNode;
  hint: string;
  icon: IconName;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-2xl border p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl sm:p-5",
        dark
          ? "border-[#292929] bg-[#292929] text-[#FAF9F6] shadow-[0_18px_36px_-22px_rgba(17,17,17,0.9)]"
          : "border-[#D6D6D6] bg-white text-[#111111] shadow-sm hover:shadow-[#B8860B]/15",
      )}
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#B8860B] via-[#E6B325] to-[#B8860B]" />
      <div className="flex items-start justify-between gap-3">
        <p className={cn("text-xs font-semibold uppercase tracking-wider", dark ? "text-[#D6D6D6]" : "text-[#292929]/70")}>{label}</p>
        <span
          className={cn(
            "grid h-9 w-9 shrink-0 place-items-center rounded-xl transition group-hover:scale-110",
            dark ? "bg-[#111111] text-[#E6B325]" : "bg-[#FAF9F6] text-[#B8860B] ring-1 ring-[#D6D6D6]",
          )}
        >
          <Icon n={icon} size={18} />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl leading-none sm:text-4xl">{value}</p>
      <p className={cn("mt-2 text-xs", dark ? "text-[#D6D6D6]" : "text-[#292929]/70")}>{hint}</p>
    </div>
  );
}

function InfoRow({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 text-xs text-[#292929]">
      <Icon n={icon} size={14} className="mt-0.5 text-[#B8860B]" />
      <div className="min-w-0 flex-1 break-words">{children}</div>
    </div>
  );
}

function SkeletonRows() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#D6D6D6] bg-white shadow-sm" aria-busy="true">
      <span className="sr-only">Loading customer directory…</span>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-[#D6D6D6]/70 p-4 last:border-0">
          <div className="h-10 w-10 animate-pulse rounded-full bg-[#D6D6D6]/70" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-1/3 animate-pulse rounded bg-[#D6D6D6]/70" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-[#D6D6D6]/50" />
          </div>
          <div className="hidden h-6 w-24 animate-pulse rounded-full bg-[#D6D6D6]/70 sm:block" />
        </div>
      ))}
    </div>
  );
}

/* ───────────────────────── page ───────────────────────── */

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
  const [detailTab, setDetailTab] = useState<"bookings" | "enquiries">("bookings");
  const [drawerShown, setDrawerShown] = useState(false);

  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  /* Drawer behaviour */
  const drawerOpen = Boolean(selected);

  const closeDrawer = useCallback(() => {
    setDrawerShown(false);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setSelected(null), 220);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const frame = requestAnimationFrame(() => {
      setDrawerShown(true);
      closeBtnRef.current?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen, closeDrawer]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  const openCustomer = async (item: AdminCustomerSummary) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setSelected(item);
    setDetail(null);
    setDetailError(null);
    setDetailTab("bookings");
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

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("ALL");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const items = useMemo(() => data?.items ?? [], [data]);
  const pagination = data?.pagination ?? { page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 1 };
  const hasFilters = Boolean(debouncedSearch) || statusFilter !== "ALL" || Boolean(fromDate) || Boolean(toDate);
  const initialLoad = loading && !data;

  /* Page-level figures, computed only from the rows returned by the API. */
  const pageBookings = items.reduce((n, c) => n + c.totalBookings, 0);
  const pageEnquiries = items.reduce((n, c) => n + c.totalEnquiries, 0);
  const repeatCustomers = items.filter((c) => c.totalBookings > 1).length;

  const rangeStart = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1;
  const rangeEnd = Math.min(pagination.page * pagination.pageSize, pagination.total);

  return (
    <div className="-m-4 min-h-full bg-[#FAF9F6] p-4 text-[#111111] md:-m-8 md:p-8">
      {/* ── Header ── */}
      <header className="relative mb-6 overflow-hidden rounded-3xl bg-[#111111] text-[#FAF9F6] shadow-[0_24px_50px_-24px_rgba(17,17,17,0.85)]">
        <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full border border-[#E6B325]/20" />
        <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-12 h-52 w-52 rounded-full border border-[#E6B325]/30" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#E6B325]/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 p-5 md:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#E6B325]/40 px-3 py-1 text-xs font-semibold text-[#E6B325]">
              <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#E6B325]" />
              Live from your database
            </p>
            <h1 className="mt-3 text-4xl text-[#FAF9F6] md:text-5xl">
              <span className="text-[#E6B325]">Customers</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#D6D6D6]">
              Aggregated deterministically from bookings and enquiries by normalized phone number.
            </p>
          </div>
          <button type="button" onClick={() => void loadCustomers()} disabled={loading} className={BTN_GOLD}>
            <Icon n="refresh" className={loading ? "animate-spin" : ""} />
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </div>
        <div aria-hidden="true" className="relative h-1 bg-gradient-to-r from-[#B8860B] via-[#E6B325] to-[#B8860B]">
          {loading && <span className="absolute inset-0 animate-pulse bg-[#FAF9F6]/60" />}
        </div>
      </header>

      {/* ── Stat cards ── */}
      <section aria-label="Customer statistics" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
        <StatCard
          tone="dark"
          icon="users"
          label={hasFilters ? "Matching customers" : "Total customers"}
          value={initialLoad ? "—" : pagination.total}
          hint={hasFilters ? "Search / filters applied" : "Unique phone numbers"}
        />
        <StatCard icon="calendar" label="Bookings" value={initialLoad ? "—" : pageBookings} hint="Across customers on this page" />
        <StatCard icon="chat" label="Enquiries" value={initialLoad ? "—" : pageEnquiries} hint="Across customers on this page" />
        <StatCard icon="trend" label="Repeat customers" value={initialLoad ? "—" : repeatCustomers} hint="2+ bookings, on this page" />
      </section>

      {/* ── Messages ── */}
      {error && (
        <div role="alert" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 border-l-4 border-l-red-600 bg-red-50 p-4 text-red-800">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Icon n="alert" size={18} />
            {error}
          </p>
          <button type="button" className={BTN_OUTLINE} onClick={() => void loadCustomers()}>
            <Icon n="refresh" size={14} />
            Retry
          </button>
        </div>
      )}

      {/* ── Toolbar ── */}
      <section aria-label="Search and filters" className="mt-6 rounded-2xl border border-[#D6D6D6] bg-white p-3 shadow-sm sm:p-4">
        <div className="relative">
          <Icon n="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#B8860B]" />
          <input
            type="search"
            className={cn(FIELD, "pl-11 pr-3 placeholder:text-[#292929]/50")}
            placeholder="Search name, phone, or email..."
            aria-label="Search customers"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <div role="group" aria-label="Filter by booking status" className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
          {["ALL", ...BOOKING_STATUSES].map((s) => {
            const active = statusFilter === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setStatusFilter(s);
                  setPage(1);
                }}
                className={cn(
                  "whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition active:scale-95",
                  FOCUS,
                  active
                    ? "border-[#111111] bg-[#111111] text-[#E6B325] shadow-md"
                    : "border-[#D6D6D6] bg-white text-[#292929] hover:border-[#B8860B] hover:text-[#B8860B]",
                )}
              >
                {s === "ALL" ? "All booking statuses" : BOOKING_STATUS_LABELS[s as keyof typeof BOOKING_STATUS_LABELS]}
              </button>
            );
          })}
        </div>

        <div className="mt-3 grid gap-3 border-t border-[#D6D6D6]/70 pt-3 min-[560px]:grid-cols-2 lg:grid-cols-[1fr_1fr_1.3fr_auto]">
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#292929]/70">Activity from</span>
            <input
              type="date"
              className={cn(FIELD, "px-3")}
              aria-label="Activity from"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#292929]/70">Activity to</span>
            <input
              type="date"
              className={cn(FIELD, "px-3")}
              aria-label="Activity to"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label className="relative block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#292929]/70">Sort by</span>
            <Icon n="sort" size={16} className="pointer-events-none absolute bottom-3 left-3 text-[#B8860B]" />
            <select
              className={cn(FIELD, "cursor-pointer appearance-none pl-9 pr-8 font-medium")}
              aria-label="Sort customers"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [by, order] = e.target.value.split(":") as ["latestActivity" | "bookingCount", "asc" | "desc"];
                setSortBy(by);
                setSortOrder(order);
                setPage(1);
              }}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 text-xs text-[#292929]">▾</span>
          </label>
          {hasFilters && (
            <div className="flex items-end">
              <button type="button" className={cn(BTN_OUTLINE, "w-full lg:w-auto")} onClick={clearFilters}>
                <Icon n="close" size={14} />
                Clear
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ── Loading ── */}
      {initialLoad && !error && (
        <div className="mt-5">
          <SkeletonRows />
        </div>
      )}

      {/* ── Empty ── */}
      {!loading && !error && items.length === 0 && (
        <div className="mt-5 rounded-2xl border border-dashed border-[#B8860B]/50 bg-white p-10 text-center shadow-sm">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#111111] text-[#E6B325]">
            <Icon n="inbox" size={26} />
          </span>
          <p className="mt-4 text-base font-semibold">No customers match the current search or filters.</p>
          <p className="mt-1 text-sm text-[#292929]/70">Try a different keyword, status or date range.</p>
          {hasFilters && (
            <button type="button" className={cn(BTN_GOLD, "mt-4")} onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* ── List ── */}
      {items.length > 0 && (
        <div className={cn("mt-5 transition-opacity", loading && "pointer-events-none opacity-60")} aria-busy={loading}>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-2xl border border-[#D6D6D6] bg-white shadow-sm xl:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-[#111111]">
                    {["Customer", "Phone", "Email", "Bookings", "Enquiries", "Latest Booking", "Latest Enquiry", "Latest Status", ""].map((h, i) => (
                      <th key={i} scope="col" className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#E6B325]">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => void openCustomer(c)}
                      className="group cursor-pointer border-b border-[#D6D6D6]/70 transition last:border-0 odd:bg-white even:bg-[#FAF9F6]/60 hover:bg-[#E6B325]/10"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={c.fullName} />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#111111]">{c.fullName}</p>
                            {c.hasSharedEmailConflict && (
                              <span className="mt-0.5 inline-flex items-center gap-1 rounded-md border border-[#B8860B] bg-[#E6B325]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#111111]">
                                <Icon n="alert" size={10} />
                                Shared email (separate phone)
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs">
                        <a
                          href={`tel:${c.normalizedPhone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-medium text-[#B8860B] underline-offset-2 hover:text-[#111111] hover:underline"
                        >
                          {c.normalizedPhone}
                        </a>
                      </td>
                      <td className="max-w-[14rem] truncate px-4 py-3.5 text-xs">
                        {c.email ? (
                          <a
                            href={`mailto:${c.email}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-[#B8860B] underline-offset-2 hover:text-[#111111] hover:underline"
                          >
                            {c.email}
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <CountPill value={c.totalBookings} icon="calendar" label="bookings" />
                      </td>
                      <td className="px-4 py-3.5">
                        <CountPill value={c.totalEnquiries} icon="chat" label="enquiries" />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#292929]/80">{fmt(c.mostRecentBookingAt)}</td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#292929]/80">{fmt(c.mostRecentEnquiryAt)}</td>
                      <td className="px-4 py-3.5 text-xs">{c.latestBookingStatus ? <StatusPill status={c.latestBookingStatus} /> : "—"}</td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          className={BTN_OUTLINE}
                          onClick={(e) => {
                            e.stopPropagation();
                            void openCustomer(c);
                          }}
                        >
                          <Icon n="eye" size={15} />
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & tablet cards */}
          <div className="grid gap-4 min-[640px]:grid-cols-2 xl:hidden">
            {items.map((c) => (
              <article
                key={c.id}
                className="group relative overflow-hidden rounded-2xl border border-[#D6D6D6] bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#B8860B] hover:shadow-lg hover:shadow-[#B8860B]/15"
              >
                <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#E6B325] to-[#B8860B]" />
                <div className="flex items-start justify-between gap-3 pl-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={c.fullName} />
                    <div className="min-w-0">
                      <h3 className="truncate !text-base !normal-case !tracking-normal font-sans font-semibold">{c.fullName}</h3>
                      <a href={`tel:${c.normalizedPhone}`} className="text-xs font-medium text-[#B8860B] hover:underline">
                        {c.normalizedPhone}
                      </a>
                    </div>
                  </div>
                  {c.latestBookingStatus && <StatusPill status={c.latestBookingStatus} />}
                </div>
                <div className="mt-3 space-y-1.5 pl-2">
                  <InfoRow icon="mail">
                    {c.email ? (
                      <a href={`mailto:${c.email}`} className="text-[#B8860B] hover:underline">
                        {c.email}
                      </a>
                    ) : (
                      "No email provided"
                    )}
                  </InfoRow>
                  <InfoRow icon="calendar">Latest booking: {fmt(c.mostRecentBookingAt)}</InfoRow>
                  <InfoRow icon="chat">Latest enquiry: {fmt(c.mostRecentEnquiryAt)}</InfoRow>
                  {c.hasSharedEmailConflict && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#B8860B] bg-[#E6B325]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#111111]">
                      <Icon n="alert" size={10} />
                      Shared email (separate phone)
                    </span>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 pl-2">
                  <div className="flex gap-2">
                    <CountPill value={c.totalBookings} icon="calendar" label="bookings" />
                    <CountPill value={c.totalEnquiries} icon="chat" label="enquiries" />
                  </div>
                  <button type="button" className={BTN_OUTLINE} onClick={() => void openCustomer(c)}>
                    <Icon n="eye" size={15} />
                    Details
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination (shown, as before, only when there is more than one page) */}
          {pagination.totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-5 flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#D6D6D6] bg-white p-3 shadow-sm sm:flex-row sm:px-4">
              <p className="text-sm text-[#292929]">
                Showing <strong className="text-[#111111]">{rangeStart}–{rangeEnd}</strong> of{" "}
                <strong className="text-[#111111]">{pagination.total}</strong> customers · Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  className={BTN_OUTLINE}
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                >
                  <Icon n="left" size={15} />
                  <span className="hidden sm:inline">Previous</span>
                </button>
                {pageList(pagination.page, pagination.totalPages).map((p, i) =>
                  p === "…" ? (
                    <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-[#292929]/60">…</span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      aria-label={`Page ${p}`}
                      aria-current={p === pagination.page ? "page" : undefined}
                      className={cn(
                        "h-9 min-w-9 rounded-lg px-2 text-sm font-semibold transition active:scale-95",
                        FOCUS,
                        p === pagination.page ? "bg-[#111111] text-[#E6B325] shadow-md" : "text-[#292929] hover:bg-[#E6B325]/15 hover:text-[#B8860B]",
                      )}
                    >
                      {p}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  className={BTN_OUTLINE}
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  aria-label="Next page"
                >
                  <span className="hidden sm:inline">Next</span>
                  <Icon n="right" size={15} />
                </button>
              </div>
            </nav>
          )}
        </div>
      )}

      {/* ── Detail drawer ── */}
      {selected && (
        <div
          className={cn(
            "fixed inset-0 z-50 flex items-end justify-end bg-[#111111]/70 backdrop-blur-sm transition-opacity duration-200 sm:items-stretch",
            drawerShown ? "opacity-100" : "opacity-0",
          )}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeDrawer();
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-drawer-title"
            className={cn(
              "flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl bg-[#FAF9F6] shadow-2xl transition-transform duration-300 ease-out sm:max-h-none sm:max-w-xl sm:rounded-none sm:rounded-l-3xl",
              drawerShown ? "translate-y-0 sm:translate-x-0" : "translate-y-full sm:translate-x-full sm:translate-y-0",
            )}
          >
            {/* Header */}
            <div className="relative shrink-0 overflow-hidden bg-[#111111] p-5 text-[#FAF9F6]">
              <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full border border-[#E6B325]/30" />
              <div className="relative flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={selected.fullName} size="lg" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#E6B325]">Customer Details</p>
                    <h2 id="customer-drawer-title" className="truncate !text-2xl text-[#FAF9F6]">
                      {selected.fullName}
                    </h2>
                    <p className="text-xs text-[#D6D6D6]">{selected.normalizedPhone}</p>
                  </div>
                </div>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close"
                  className={cn("rounded-lg p-2 text-[#D6D6D6] transition hover:bg-[#292929] hover:text-[#E6B325]", FOCUS)}
                >
                  <Icon n="close" size={18} />
                </button>
              </div>
              <div className="relative mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-[#292929] bg-[#292929]/70 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D6D6D6]">Bookings</p>
                  <p className="font-display text-2xl text-[#E6B325]">{detail?.totalBookings ?? selected.totalBookings}</p>
                </div>
                <div className="rounded-xl border border-[#292929] bg-[#292929]/70 px-3 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D6D6D6]">Enquiries</p>
                  <p className="font-display text-2xl text-[#E6B325]">{detail?.totalEnquiries ?? selected.totalEnquiries}</p>
                </div>
              </div>
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#B8860B] via-[#E6B325] to-[#B8860B]" />
            </div>

            {/* Body */}
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              {detailLoading && (
                <div className="space-y-3" aria-busy="true">
                  <span className="sr-only">Loading history…</span>
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-20 animate-pulse rounded-2xl bg-[#D6D6D6]/60" />
                  ))}
                </div>
              )}

              {detailError && (
                <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  <Icon n="alert" size={16} className="mt-0.5" />
                  {detailError}
                </div>
              )}

              {detail && !detailLoading && (
                <>
                  {/* Contact */}
                  <div className="rounded-2xl border border-[#D6D6D6] bg-white p-4 shadow-sm">
                    <p className="font-bold text-[#111111]">{detail.fullName}</p>
                    <div className="mt-3 space-y-2">
                      <InfoRow icon="phone">
                        Phone:{" "}
                        <a href={`tel:${detail.normalizedPhone}`} className="font-medium text-[#B8860B] underline underline-offset-2 hover:text-[#111111]">
                          {detail.normalizedPhone}
                        </a>
                      </InfoRow>
                      <InfoRow icon="mail">
                        Email:{" "}
                        {detail.primaryEmail ? (
                          <a href={`mailto:${detail.primaryEmail}`} className="font-medium text-[#B8860B] underline underline-offset-2 hover:text-[#111111]">
                            {detail.primaryEmail}
                          </a>
                        ) : (
                          "Not provided"
                        )}
                      </InfoRow>
                      {detail.alternateEmails.length > 0 && (
                        <InfoRow icon="users">Other emails on this phone: {detail.alternateEmails.join(", ")}</InfoRow>
                      )}
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <a href={`tel:${detail.normalizedPhone}`} className={BTN_GOLD}>
                        <Icon n="phone" size={15} />
                        Call
                      </a>
                      {detail.primaryEmail ? (
                        <a href={`mailto:${detail.primaryEmail}`} className={cn(BTN_OUTLINE, "!bg-[#111111] !text-[#E6B325] hover:!bg-[#292929]")}>
                          <Icon n="mail" size={15} />
                          Email
                        </a>
                      ) : (
                        <span className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-[#D6D6D6] bg-[#D6D6D6]/40 px-4 py-2.5 text-sm font-semibold text-[#292929]/50">
                          <Icon n="mail" size={15} />
                          No email
                        </span>
                      )}
                    </div>
                    <p className="mt-3 flex items-start gap-2 rounded-xl border border-[#B8860B]/40 bg-[#E6B325]/10 p-2.5 text-[11px] text-[#292929]">
                      <Icon n="info" size={14} className="mt-0.5 text-[#B8860B]" />
                      {detail.matchingRuleNote}
                    </p>
                  </div>

                  {/* Tabs */}
                  <div role="tablist" aria-label="Customer history" className="grid grid-cols-2 gap-1 rounded-xl border border-[#D6D6D6] bg-white p-1">
                    {(
                      [
                        ["bookings", `Bookings (${detail.totalBookings})`, "calendar"],
                        ["enquiries", `Enquiries (${detail.totalEnquiries})`, "chat"],
                      ] as const
                    ).map(([key, label, icon]) => (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={detailTab === key}
                        onClick={() => setDetailTab(key)}
                        className={cn(
                          "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition",
                          FOCUS,
                          detailTab === key ? "bg-[#111111] text-[#E6B325] shadow" : "text-[#292929] hover:text-[#B8860B]",
                        )}
                      >
                        <Icon n={icon} size={14} />
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Bookings */}
                  {detailTab === "bookings" && (
                    <div className="space-y-3">
                      {detail.bookings.length === 0 ? (
                        <p className="rounded-2xl border border-dashed border-[#B8860B]/50 bg-white p-6 text-center text-sm text-[#292929]/70">
                          No bookings for this customer.
                        </p>
                      ) : (
                        detail.bookings.map((b) => {
                          const activeAssigned = (detail.assignmentsByBookingId[b.id] ?? []).filter((a) => a.status === "ACTIVE");
                          return (
                            <article key={b.id} className="overflow-hidden rounded-2xl border border-[#D6D6D6] bg-white shadow-sm">
                              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#292929] px-4 py-2.5 text-[#FAF9F6]">
                                <span className="text-sm font-bold">
                                  <span className="font-mono text-[#E6B325]">{b.referenceNumber}</span> · {b.eventType}
                                </span>
                                <StatusPill status={b.status} />
                              </div>
                              <div className="space-y-2 p-4">
                                <InfoRow icon="calendar">
                                  Event: {b.eventDate}
                                  {b.endDate ? ` to ${b.endDate}` : ""} · {b.startTime} ({b.durationLabel})
                                </InfoRow>
                                <InfoRow icon="pin">{b.venue}</InfoRow>
                                <InfoRow icon="layers">
                                  Services: {b.services.map((s) => s.serviceNameSnapshot).join(", ")} · Staff needed: {b.staffCount}
                                </InfoRow>
                                {b.staffSelections.length > 0 && (
                                  <InfoRow icon="shield">
                                    Requested staff:{" "}
                                    {b.staffSelections
                                      .map(
                                        (s) =>
                                          `${s.staffNameSnapshot}${
                                            s.consultancyPriceSnapshot ? ` (${inr(s.consultancyPriceSnapshot)})` : ""
                                          }`,
                                      )
                                      .join(", ")}
                                  </InfoRow>
                                )}
                                {b.packageSelections.length > 0 && (
                                  <InfoRow icon="package">
                                    Requested packages:{" "}
                                    {b.packageSelections
                                      .map((p) => `${p.packageNameSnapshot} × ${p.quantity} (${inr(p.unitPriceInrSnapshot)})`)
                                      .join(", ")}
                                  </InfoRow>
                                )}
                                {b.quotedAmountInr !== null && (
                                  <div className="flex items-start gap-2 rounded-xl border border-[#B8860B] bg-[#E6B325]/15 p-2.5 text-xs font-bold text-[#111111]">
                                    <Icon n="rupee" size={14} className="mt-0.5 text-[#B8860B]" />
                                    <span>
                                      Quotation: {inr(b.quotedAmountInr)}
                                      {b.quotationNotes ? ` · ${b.quotationNotes}` : ""}
                                    </span>
                                  </div>
                                )}
                                {activeAssigned.length > 0 && (
                                  <InfoRow icon="users">
                                    Assigned staff: {activeAssigned.map((a) => `${a.staffName} (${a.staffCode})`).join(", ")}
                                  </InfoRow>
                                )}
                                {b.statusHistory.length > 0 && (
                                  <div className="rounded-xl border border-[#D6D6D6] bg-[#FAF9F6] p-3">
                                    <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#292929]/70">
                                      <Icon n="history" size={12} />
                                      Status history
                                    </p>
                                    <ol className="relative space-y-2 border-l-2 border-[#E6B325]/60 pl-4">
                                      {b.statusHistory.map((h) => (
                                        <li key={h.id} className="relative text-[11px] text-[#292929]">
                                          <span aria-hidden="true" className="absolute -left-[1.4rem] top-1 h-2.5 w-2.5 rounded-full border-2 border-[#FAF9F6] bg-[#B8860B]" />
                                          {h.fromStatus ? `${BOOKING_STATUS_LABELS[h.fromStatus]} → ` : ""}
                                          <strong>{BOOKING_STATUS_LABELS[h.toStatus]}</strong> (
                                          {formatIstDateTime(new Date(h.createdAt))})
                                          {h.note ? ` · ${h.note}` : ""}
                                        </li>
                                      ))}
                                    </ol>
                                  </div>
                                )}
                              </div>
                            </article>
                          );
                        })
                      )}
                    </div>
                  )}

                  {/* Enquiries */}
                  {detailTab === "enquiries" && (
                    <div className="space-y-3">
                      {detail.enquiries.length === 0 ? (
                        <p className="rounded-2xl border border-dashed border-[#B8860B]/50 bg-white p-6 text-center text-sm text-[#292929]/70">
                          No enquiries for this customer.
                        </p>
                      ) : (
                        detail.enquiries.map((e) => (
                          <article key={e.id} className="rounded-2xl border border-[#D6D6D6] bg-white p-4 shadow-sm">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#111111]">
                                <Icon n="hash" size={13} className="text-[#B8860B]" />
                                {e.referenceNumber}
                              </span>
                              <EnquiryPill status={e.status} />
                            </div>
                            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#292929]/70">
                              <Icon n="clock" size={12} />
                              Submitted: {formatIstDateTime(new Date(e.submittedAt))}
                            </p>
                            {e.message && (
                              <p className="mt-3 whitespace-pre-wrap break-words rounded-xl border border-[#D6D6D6] bg-[#FAF9F6] p-3 text-sm text-[#111111]">
                                {e.message}
                              </p>
                            )}
                          </article>
                        ))
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}