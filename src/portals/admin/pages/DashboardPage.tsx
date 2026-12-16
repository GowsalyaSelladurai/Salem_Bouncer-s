"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BOOKING_STATUS_LABELS } from "@/lib/booking-constants";
import { formatIstDateTime } from "@/lib/booking-interval";
import StatusBadge from "@/portals/admin/components/StatusBadge";
import type { AdminDashboardData, DashboardDatePreset } from "@/types/booking-api";
import type { ApiResponse } from "@/types/enquiry-api";
import { cn } from "@/utils/cn";

const PRESETS: { value: DashboardDatePreset; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "month", label: "This month" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom range" },
];

export default function DashboardPage() {
  const [preset, setPreset] = useState<DashboardDatePreset>("30d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(
    async (signal?: AbortSignal) => {
      if (preset === "custom" && (!customFrom || !customTo)) return;
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({ preset });
      if (preset === "custom") {
        params.set("from", customFrom);
        params.set("to", customTo);
      }

      try {
        const res = await fetch(`/api/admin/dashboard?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const json = (await res.json()) as ApiResponse<AdminDashboardData>;
        if (!res.ok || !json.success) {
          throw new Error(!json.success ? json.error.message : "Failed to load dashboard.");
        }
        setData(json.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load dashboard.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [preset, customFrom, customTo],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard]);

  const created = data?.bookingsCreatedInPeriod;
  const scheduled = data?.eventsScheduledInPeriod;
  const enquiries = data?.enquiriesInPeriod;
  const ops = data?.operations;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Dashboard</h1>
          {data?.filter.from && data?.filter.to && (
            <p className="text-xs text-stone-500">
              Showing period: {data.filter.from} to {data.filter.to} (IST)
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPreset(p.value)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                preset === p.value
                  ? "border-brand bg-brand text-neutral-900"
                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {preset === "custom" && (
        <div className="card mb-5 flex flex-wrap items-center gap-3">
          <label className="text-xs font-medium text-stone-600">
            From
            <input
              type="date"
              className="input mt-1"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
            />
          </label>
          <label className="text-xs font-medium text-stone-600">
            To
            <input
              type="date"
              className="input mt-1"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
            />
          </label>
        </div>
      )}

      {error && (
        <p role="alert" className="mb-5 rounded-lg bg-red-100 px-3 py-2 text-xs font-medium text-red-800">
          {error}
        </p>
      )}

      {/* Operational Overview */}
      <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-stone-500">
        Operational Overview (Live)
      </h2>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="card border-l-4 border-brand">
          <p className="text-xs text-stone-500">Active staff</p>
          <p className="font-display text-3xl">{loading && !data ? "—" : ops?.activeStaffCount ?? 0}</p>
        </div>
        <div className="card border-l-4 border-stone-500">
          <p className="text-xs text-stone-500">Active packages</p>
          <p className="font-display text-3xl">{loading && !data ? "—" : ops?.activePackagesCount ?? 0}</p>
        </div>
        <div className="card border-l-4 border-green-600">
          <p className="text-xs text-stone-500">Upcoming confirmed events</p>
          <p className="font-display text-3xl">
            {loading && !data ? "—" : ops?.upcomingConfirmedEvents ?? 0}
          </p>
        </div>
        <div className="card border-l-4 border-amber-500">
          <p className="text-xs text-stone-500">Upcoming needing assignment</p>
          <p className="font-display text-3xl">
            {loading && !data ? "—" : ops?.upcomingEventsNeedingAssignment ?? 0}
          </p>
        </div>
        <div className="card border-l-4 border-neutral-800">
          <p className="text-xs text-stone-500">Active unavailability blocks</p>
          <p className="font-display text-3xl">
            {loading && !data ? "—" : ops?.activeUnavailabilityCount ?? 0}
          </p>
        </div>
      </div>

      {/* Bookings Created vs Events Scheduled */}
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3>Bookings Submitted in Period</h3>
              <p className="text-xs text-stone-500">Filtered by booking submission date</p>
            </div>
            <span className="font-display text-3xl">{loading && !data ? "—" : created?.total ?? 0}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            {(
              [
                ["PENDING", "Pending"],
                ["UNDER_REVIEW", "Under review"],
                ["QUOTATION_SHARED", "Quoted"],
                ["CONFIRMED", "Confirmed"],
                ["STAFF_ASSIGNED", "Assigned"],
                ["COMPLETED", "Completed"],
                ["CANCELLED", "Cancelled"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="rounded bg-stone-50 p-2">
                <span className="block text-stone-500">{label}</span>
                <span className="text-base font-bold text-neutral-900">
                  {loading && !data ? "—" : created?.[key] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3>Events Scheduled in Period</h3>
              <p className="text-xs text-stone-500">Filtered by booking event date</p>
            </div>
            <span className="font-display text-3xl">{loading && !data ? "—" : scheduled?.total ?? 0}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            {(
              [
                ["PENDING", "Pending"],
                ["UNDER_REVIEW", "Under review"],
                ["QUOTATION_SHARED", "Quoted"],
                ["CONFIRMED", "Confirmed"],
                ["STAFF_ASSIGNED", "Assigned"],
                ["COMPLETED", "Completed"],
                ["CANCELLED", "Cancelled"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="rounded bg-stone-50 p-2">
                <span className="block text-stone-500">{label}</span>
                <span className="text-base font-bold text-neutral-900">
                  {loading && !data ? "—" : scheduled?.[key] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Enquiry Overview */}
      <div className="card mb-6">
        <div className="mb-3 flex items-center justify-between">
          <h3>Enquiries Submitted in Period</h3>
          <Link href="/admin/enquiries" className="text-xs font-semibold text-brand-dark underline">
            Manage Enquiries →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded bg-stone-50 p-2.5">
            <p className="text-xs text-stone-500">Total enquiries</p>
            <p className="font-display text-2xl">{loading && !data ? "—" : enquiries?.total ?? 0}</p>
          </div>
          <div className="rounded bg-stone-50 p-2.5">
            <p className="text-xs text-stone-500">New enquiries</p>
            <p className="font-display text-2xl">{loading && !data ? "—" : enquiries?.newCount ?? 0}</p>
          </div>
          <div className="rounded bg-stone-50 p-2.5">
            <p className="text-xs text-stone-500">In progress</p>
            <p className="font-display text-2xl">{loading && !data ? "—" : enquiries?.inProgressCount ?? 0}</p>
          </div>
          <div className="rounded bg-stone-50 p-2.5">
            <p className="text-xs text-stone-500">Contacted</p>
            <p className="font-display text-2xl">{loading && !data ? "—" : enquiries?.contactedCount ?? 0}</p>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <h3>Recent Bookings</h3>
            <Link href="/admin/bookings" className="text-xs font-semibold text-brand-dark underline">
              View all →
            </Link>
          </div>
          {(data?.recentActivity.bookings.length ?? 0) === 0 ? (
            <p className="py-4 text-xs text-stone-500">No bookings recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr>
                    {["Reference", "Customer", "Event Date", "Status"].map((h) => (
                      <th key={h} className="th">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data?.recentActivity.bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="td font-semibold">{b.referenceNumber}</td>
                      <td className="td">{b.fullName}</td>
                      <td className="td">{b.eventDate}</td>
                      <td className="td">
                        <StatusBadge status={b.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <h3>Recent Enquiries</h3>
            <Link href="/admin/enquiries" className="text-xs font-semibold text-brand-dark underline">
              View all →
            </Link>
          </div>
          {(data?.recentActivity.enquiries.length ?? 0) === 0 ? (
            <p className="py-4 text-xs text-stone-500">No enquiries recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr>
                    {["Reference", "Name", "Submitted", "Status"].map((h) => (
                      <th key={h} className="th">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data?.recentActivity.enquiries.map((e) => (
                    <tr key={e.id}>
                      <td className="td font-semibold">{e.referenceNumber}</td>
                      <td className="td">{e.fullName}</td>
                      <td className="td">{formatIstDateTime(new Date(e.submittedAt))}</td>
                      <td className="td">
                        <StatusBadge status={e.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="mb-3">Recent Booking Status Changes</h3>
          {(data?.recentActivity.statusChanges.length ?? 0) === 0 ? (
            <p className="py-4 text-xs text-stone-500">No booking status transitions recorded yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {data?.recentActivity.statusChanges.map((h) => (
                <li key={h.id} className="rounded bg-stone-50 p-2">
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span>
                      {h.referenceNumber}:{" "}
                      {h.fromStatus ? `${BOOKING_STATUS_LABELS[h.fromStatus]} → ` : ""}
                      {BOOKING_STATUS_LABELS[h.toStatus]}
                    </span>
                    <span className="font-normal text-stone-500">
                      {formatIstDateTime(new Date(h.createdAt))}
                    </span>
                  </div>
                  {h.note && <p className="mt-0.5 text-stone-600">{h.note}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h3 className="mb-3">Recent Staff Assignments &amp; Replacements</h3>
          {(data?.recentActivity.assignments.length ?? 0) === 0 ? (
            <p className="py-4 text-xs text-stone-500">No staff assignments recorded yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {data?.recentActivity.assignments.map((a) => (
                <li key={a.id} className="rounded bg-stone-50 p-2">
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span>
                      {a.referenceNumber} · {a.staffName} ({a.staffCode})
                    </span>
                    <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[10px]">{a.status}</span>
                  </div>
                  <p className="mt-0.5 text-stone-500">
                    Assigned: {formatIstDateTime(new Date(a.assignedAt))}
                    {a.replacedAt ? ` · Replaced: ${formatIstDateTime(new Date(a.replacedAt))}` : ""}
                    {a.replacementReason ? ` · ${a.replacementReason}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
