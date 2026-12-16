"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import Modal from "@/components/shared/Modal";
import { useBookingDraft } from "@/context/BookingDraftContext";
import { fetchBookingCatalog } from "@/lib/api/booking-client";
import { readSelectedStaffIds } from "@/lib/booking-selection-storage";
import type { PublicServiceItem, PublicStaffItem } from "@/types/booking-api";
import type { Staff } from "@/types";
import { inr } from "@/utils/format";
import StaffCard from "../components/StaffCard";

type Filters = {
  service: string;
  gender: string;
  minHeight: number;
  minWeight: number;
  minExp: number;
  query: string;
};

const INIT_FILTERS: Filters = {
  service: "",
  gender: "",
  minHeight: 150,
  minWeight: 40,
  minExp: 0,
  query: "",
};

function toCardStaff(item: PublicStaffItem, index: number): Staff {
  return {
    id: index + 1,
    name: item.displayName,
    service: item.serviceCategory,
    gender: item.gender,
    height: item.heightCm,
    weight: item.weightKg,
    exp: item.experienceYears,
    spec: item.specialization,
    lang: item.languages,
    loc: item.location,
    price: item.consultancyPriceInr ?? 0,
    model: "Consultancy",
  };
}

export default function TeamPage() {
  const [filters, setFilters] = useState<Filters>(INIT_FILTERS);
  const [services, setServices] = useState<PublicServiceItem[]>([]);
  const [staffList, setStaffList] = useState<PublicStaffItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const {
    draft,
    hydrated,
    setSelectedStaffIds,
    toggleSelectedStaffId,
  } = useBookingDraft();
  const selectedIds = draft.selectedStaffIds;
  const [viewedItem, setViewedItem] = useState<PublicStaffItem | null>(null);
  const [selectionNotice, setSelectionNotice] = useState<string | null>(null);

  const parsedStaffCount = Number.parseInt(draft.staffCount, 10);
  const requestedStaffCount =
    Number.isFinite(parsedStaffCount) && parsedStaffCount >= 1 ? parsedStaffCount : 1;
  const hasSelectedServices = draft.selectedServices.length > 0;
  const hasValidDateRange =
    draft.duration !== "Multiple days" ||
    Boolean(draft.endDate.trim() && draft.endDate.trim() >= draft.eventDate.trim());
  const hasEventInterval = Boolean(
    draft.eventDate.trim() && draft.startTime.trim() && draft.duration.trim() && hasValidDateRange,
  );
  const canSelectStaff = hasSelectedServices && hasEventInterval && !error && !loading;

  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const loadCatalog = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const catalog = await fetchBookingCatalog(
        signal,
        hasEventInterval
          ? {
              eventDate: draft.eventDate.trim(),
              endDate: draft.duration === "Multiple days" ? draft.endDate.trim() : undefined,
              startTime: draft.startTime.trim(),
              duration: draft.duration.trim(),
            }
          : undefined,
      );
      setServices(catalog.services);
      setStaffList(catalog.staff);
      // Drop any previously stored IDs that are no longer active/available.
      const activeSet = new Set(catalog.staff.map((s) => s.id));
      const storedIds = readSelectedStaffIds();
      const filteredActive = storedIds.filter((id) => activeSet.has(id));
      if (filteredActive.length !== storedIds.length) {
        setSelectedStaffIds(filteredActive);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setStaffList([]);
      setError(err instanceof Error ? err.message : "Could not verify staff availability.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [
    hasEventInterval,
    draft.eventDate,
    draft.endDate,
    draft.startTime,
    draft.duration,
    setSelectedStaffIds,
  ]);

  useEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    void loadCatalog(controller.signal);
    return () => controller.abort();
  }, [hydrated, loadCatalog]);

  const toggleStaff = (id: string) => {
    if (!hasSelectedServices) {
      setSelectionNotice("Please select at least one service on the Book Now page before choosing bouncers.");
      return;
    }
    if (!hasEventInterval) {
      setSelectionNotice("Please enter your event date, start time, and duration on the Book Now page before choosing bouncers.");
      return;
    }
    if (error) {
      setSelectionNotice("Availability could not be verified right now. Please retry before selecting bouncers.");
      return;
    }
    if (!selectedIds.includes(id) && selectedIds.length >= requestedStaffCount) {
      setSelectionNotice(
        `You can select up to ${requestedStaffCount} bouncer${requestedStaffCount === 1 ? "" : "s"} for your requested staff count. Remove one or update your staff count on the booking form.`,
      );
      return;
    }
    setSelectionNotice(null);
    toggleSelectedStaffId(id);
  };

  const handleClearSelection = () => {
    setSelectionNotice(null);
    setSelectedStaffIds([]);
  };

  const eligibleStaff = useMemo(() => {
    if (!hasSelectedServices) return [];
    const selectedSlugs = new Set(draft.selectedServices);
    const selectedNames = new Set(
      services.filter((s) => selectedSlugs.has(s.slug)).map((s) => s.name),
    );
    return staffList.filter((s) => {
      const staffServices = s.services ?? [];
      return staffServices.length > 0
        ? staffServices.some((svc) => selectedSlugs.has(svc.slug))
        : selectedNames.has(s.serviceCategory);
    });
  }, [hasSelectedServices, draft.selectedServices, services, staffList]);

  useEffect(() => {
    if (!hydrated || loading || error) return;
    if (!hasSelectedServices || !hasEventInterval) {
      if (selectedIds.length > 0) setSelectedStaffIds([]);
      return;
    }
    const eligibleSet = new Set(eligibleStaff.map((s) => s.id));
    const valid = selectedIds.filter((id) => eligibleSet.has(id)).slice(0, requestedStaffCount);
    const changed =
      valid.length !== selectedIds.length || valid.some((id, idx) => id !== selectedIds[idx]);
    if (changed) {
      setSelectedStaffIds(valid);
    }
  }, [hydrated, loading, error, hasSelectedServices, hasEventInterval, eligibleStaff, selectedIds, requestedStaffCount, setSelectedStaffIds]);

  const filtered = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const baseList = hasSelectedServices ? eligibleStaff : staffList;
    return baseList.filter((s) => {
      if (filters.service && s.serviceCategory !== filters.service) return false;
      if (filters.gender && s.gender !== filters.gender) return false;
      if (s.heightCm < filters.minHeight) return false;
      if (s.weightKg < filters.minWeight) return false;
      if (s.experienceYears < filters.minExp) return false;
      if (
        q &&
        ![s.displayName, s.specialization, s.languages, s.location, s.serviceCategory].some((v) =>
          v.toLowerCase().includes(q),
        )
      ) {
        return false;
      }
      return true;
    });
  }, [hasSelectedServices, eligibleStaff, staffList, filters]);

  const selectedStaffItems = useMemo(
    () => staffList.filter((s) => selectedIds.includes(s.id)),
    [staffList, selectedIds],
  );

  const bookingHref =
    selectedIds.length > 0
      ? `/customer/booking?staffIds=${encodeURIComponent(selectedIds.join(","))}`
      : "/customer/booking";

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">Our Team</h1>
        {selectedStaffItems.length > 0 && (
          <Link href={bookingHref} className="btn btn-sm">
            Continue to Booking ({selectedStaffItems.length}) →
          </Link>
        )}
      </div>

      {/* Service & date/time prerequisite banner */}
      {hydrated && (!hasSelectedServices || !hasEventInterval) && (
        <div className="card mb-6 border-l-4 border-amber-500 bg-amber-50/70">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-stone-800">
              {!hasSelectedServices
                ? "Select at least one service on the Book Now page before selecting Consultancy bouncers."
                : "Enter your event date, start time, and duration on the Book Now page to filter available bouncers for your time slot."}
            </p>
            <Link href="/customer/booking" className="btn btn-sm">
              Go to Book Now →
            </Link>
          </div>
        </div>
      )}

      {selectionNotice && (
        <div role="status" className="card mb-6 border-l-4 border-red-500 bg-red-50 text-sm text-red-800">
          {selectionNotice}
        </div>
      )}

      {/* Selected staff summary bar */}
      {selectedStaffItems.length > 0 && (
        <div className="card mb-6 border-l-4 border-brand bg-amber-50/60">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-neutral-900">
                {selectedStaffItems.length} of {requestedStaffCount} requested staff member(s) selected for Consultancy booking
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {selectedStaffItems.map((st) => (
                  <span
                    key={st.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand bg-white px-3 py-1 text-xs font-semibold"
                  >
                    {st.displayName}
                    {st.consultancyPriceInr ? ` (${inr(st.consultancyPriceInr)})` : ""}
                    <button
                      type="button"
                      aria-label={`Remove ${st.displayName}`}
                      onClick={() => toggleStaff(st.id)}
                      className="ml-1 font-bold text-stone-500 hover:text-red-600"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-o btn-sm" onClick={handleClearSelection}>
                Clear all
              </button>
              <Link href={bookingHref} className="btn btn-sm">
                Book Selected ({selectedStaffItems.length}) →
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-[250px_1fr]">
        <aside className="card h-fit">
          <h3>Filters</h3>

          <label className="label">Search (specialization, language, city)</label>
          <input
            type="search"
            className="input"
            placeholder="e.g. Tamil, Salem, VIP"
            value={filters.query}
            onChange={(e) => setFilter("query", e.target.value)}
          />

          <label className="label">Service</label>
          <select
            className="input"
            value={filters.service}
            onChange={(e) => setFilter("service", e.target.value)}
          >
            <option value="">All</option>
            {services.map((s) => (
              <option key={s.slug} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>

          <label className="label">Gender</label>
          <select
            className="input"
            value={filters.gender}
            onChange={(e) => setFilter("gender", e.target.value)}
          >
            <option value="">Any</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>

          <label className="label">Min experience: {filters.minExp} yrs</label>
          <input
            type="range"
            min="0"
            max="10"
            value={filters.minExp}
            onChange={(e) => setFilter("minExp", +e.target.value)}
            className="w-full accent-yellow-500"
          />

          <label className="label">Min height: {filters.minHeight} cm</label>
          <input
            type="range"
            min="150"
            max="190"
            value={filters.minHeight}
            onChange={(e) => setFilter("minHeight", +e.target.value)}
            className="w-full accent-yellow-500"
          />

          <label className="label">Min weight: {filters.minWeight} kg</label>
          <input
            type="range"
            min="40"
            max="110"
            value={filters.minWeight}
            onChange={(e) => setFilter("minWeight", +e.target.value)}
            className="w-full accent-yellow-500"
          />

          <button type="button" className="btn btn-sm mt-4" onClick={() => setFilters(INIT_FILTERS)}>
            Reset
          </button>
        </aside>

        <div>
          {loading && <div className="card text-sm text-stone-500">Loading staff profiles…</div>}

          {error && (
            <div role="alert" className="card border-l-4 border-red-500 bg-red-50 text-red-800">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm">{error}</p>
                <button type="button" className="btn-o btn-sm" onClick={() => void loadCatalog()}>
                  Retry
                </button>
              </div>
            </div>
          )}

          {!loading && !error && (
            <>
              <p className="mb-3 text-sm text-stone-500">{filtered.length} profile(s) found</p>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map((item, index) => (
                  <StaffCard
                    key={item.id}
                    s={toCardStaff(item, index)}
                    selected={selectedIds.includes(item.id)}
                    onView={() => setViewedItem(item)}
                    onToggleSelect={() => toggleStaff(item.id)}
                  />
                ))}
              </div>
              {filtered.length === 0 && (
                <div className="card mt-2 text-sm text-stone-500">
                  No staff profiles match your filters. Try relaxing the filters.
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Modal open={Boolean(viewedItem)} onClose={() => setViewedItem(null)} title={viewedItem?.displayName}>
        {viewedItem && (
          <>
            <p className="text-stone-500">{viewedItem.serviceCategory} · Consultancy</p>
            <div className="my-3 grid grid-cols-2 gap-2 text-sm">
              {(
                [
                  ["Gender", viewedItem.gender],
                  ["Height", `${viewedItem.heightCm} cm`],
                  ["Weight", `${viewedItem.weightKg} kg`],
                  ["Experience", `${viewedItem.experienceYears} years`],
                  ["Specialization", viewedItem.specialization],
                  ["Languages", viewedItem.languages],
                  ["Location", viewedItem.location],
                  [
                    "Price",
                    viewedItem.consultancyPriceInr
                      ? `${inr(viewedItem.consultancyPriceInr)} / event`
                      : "Quote on request",
                  ],
                ] as string[][]
              ).map(([k, v]) => (
                <div key={k} className="rounded-lg bg-stone-50 p-2">
                  <span className="block text-xs text-stone-500">{k}</span>
                  {v}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={
                  !canSelectStaff ||
                  (!selectedIds.includes(viewedItem.id) && selectedIds.length >= requestedStaffCount)
                }
                className={selectedIds.includes(viewedItem.id) ? "btn-o btn-sm" : "btn btn-sm"}
                onClick={() => toggleStaff(viewedItem.id)}
              >
                {selectedIds.includes(viewedItem.id) ? "Remove from selection" : "Select for Consultancy"}
              </button>
              <Link
                href={bookingHref}
                onClick={() => {
                  if (
                    canSelectStaff &&
                    !selectedIds.includes(viewedItem.id) &&
                    selectedIds.length < requestedStaffCount
                  ) {
                    toggleStaff(viewedItem.id);
                  }
                }}
                className="btn btn-sm"
              >
                Continue to Booking →
              </Link>
            </div>
          </>
        )}
      </Modal>
    </section>
  );
}
