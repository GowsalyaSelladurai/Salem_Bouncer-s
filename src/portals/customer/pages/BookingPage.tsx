"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Modal from "@/components/shared/Modal";
import {
  BOOKING_DURATION_OPTIONS,
  BOOKING_EVENT_TYPES,
} from "@/lib/booking-constants";
import { useBookingDraft } from "@/context/BookingDraftContext";
import { DEFAULT_COUNTRY_ISO, HONEYPOT_FIELD } from "@/lib/enquiry-constants";
import { generateIdempotencyKey } from "@/lib/api/enquiry-client";
import {
  BookingApiError,
  fetchBookingCatalog,
  submitBooking,
} from "@/lib/api/booking-client";
import {
  DEFAULT_COUNTRY,
  getCountryOptions,
  isPlausibleNumber,
  type CountryOption,
} from "@/lib/phone-countries";
import type {
  BookingCatalogData,
  BookingCreatedData,
  BookingRequestBody,
} from "@/types/booking-api";
import { inr } from "@/utils/format";

const SERIF = 'Georgia, "Times New Roman", serif';

const inputClass =
  "mt-1 h-[39px] w-full rounded-[9px] border border-[#D8D8D8] bg-white px-3.5 text-[13px] text-[#171717] outline-none transition placeholder:text-[#999999] hover:border-[#B8860B] focus:border-[#B8860B] focus:ring-2 focus:ring-[#E6B325]/15";

const labelClass =
  "flex items-center gap-2 text-[13px] font-semibold text-[#171717]";

export default function BookingPage() {
  const formRef = useRef<HTMLFormElement>(null);
  const idempotencyRef = useRef<{ key: string; signature: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const {
    draft,
    hydrated,
    updateDraft,
    toggleService,
    setSelectedStaffIds,
    removeSelectedStaffId,
    togglePackage,
    updatePackageQty,
    resetDraft,
  } = useBookingDraft();

  const [catalog, setCatalog] = useState<BookingCatalogData | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [countries, setCountries] = useState<CountryOption[]>([DEFAULT_COUNTRY]);
  const [honeypot, setHoneypot] = useState("");

  const [preselectedStaffName, setPreselectedStaffName] = useState("");
  const [initialUrlStaffIds, setInitialUrlStaffIds] = useState<string[]>([]);
  const urlReconciledRef = useRef(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [receipt, setReceipt] = useState<BookingCreatedData | null>(null);

  const hasValidDateRange =
    draft.duration !== "Multiple days" ||
    Boolean(draft.endDate.trim() && draft.endDate.trim() >= draft.eventDate.trim());
  const hasEventInterval = Boolean(
    draft.eventDate.trim() && draft.startTime.trim() && draft.duration.trim() && hasValidDateRange,
  );

  useEffect(() => {
    setCountries(getCountryOptions());
    const params = new URLSearchParams(window.location.search);
    setPreselectedStaffName(params.get("staff") || "");
    const rawIds = params.get("staffIds");
    if (rawIds) {
      setInitialUrlStaffIds(
        rawIds
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      );
    }

    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    setCatalogLoading(true);
    fetchBookingCatalog(
      controller.signal,
      hasEventInterval
        ? {
            eventDate: draft.eventDate.trim(),
            endDate: draft.duration === "Multiple days" ? draft.endDate.trim() : undefined,
            startTime: draft.startTime.trim(),
            duration: draft.duration.trim(),
          }
        : undefined,
    )
      .then((data) => {
        setCatalog(data);
        setCatalogError(null);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setCatalog(null);
        setCatalogError(err instanceof Error ? err.message : "Could not verify staff availability.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setCatalogLoading(false);
      });

    return () => controller.abort();
  }, [
    hydrated,
    hasEventInterval,
    draft.eventDate,
    draft.endDate,
    draft.startTime,
    draft.duration,
  ]);

  const parsedStaffCount = Number.parseInt(draft.staffCount, 10);
  const requestedStaffCount =
    Number.isFinite(parsedStaffCount) && parsedStaffCount >= 1 ? parsedStaffCount : 1;
  const hasSelectedServices = draft.selectedServices.length > 0;

  // Reconcile URL staff selections (?staffIds / ?staff) and validate against active catalog without clearing other draft fields.
  useEffect(() => {
    if (!catalog || !hydrated || urlReconciledRef.current) return;
    urlReconciledRef.current = true;

    const activeIds = new Set(catalog.staff.map((s) => s.id));
    const merged = [...new Set([...initialUrlStaffIds, ...draft.selectedStaffIds])]
      .filter((id) => activeIds.has(id))
      .slice(0, requestedStaffCount);

    if (preselectedStaffName && merged.length < requestedStaffCount) {
      const match = catalog.staff.find(
        (s) => s.displayName.toLowerCase() === preselectedStaffName.toLowerCase(),
      );
      if (match && !merged.includes(match.id)) merged.push(match.id);
    }

    const changed =
      merged.length !== draft.selectedStaffIds.length ||
      merged.some((id, idx) => id !== draft.selectedStaffIds[idx]);
    if (changed) {
      setSelectedStaffIds(merged);
    }

    if ((initialUrlStaffIds.length > 0 || Boolean(preselectedStaffName)) && merged.length > 0) {
      updateDraft({ bookingModel: "CONSULTANCY" });
    }
  }, [
    catalog,
    hydrated,
    initialUrlStaffIds,
    preselectedStaffName,
    draft.selectedStaffIds,
    requestedStaffCount,
    setSelectedStaffIds,
    updateDraft,
  ]);

  const eligibleStaffIds = useMemo(() => {
    if (!catalog || draft.selectedServices.length === 0) return new Set<string>();
    const selectedSlugs = new Set(draft.selectedServices);
    const selectedNames = new Set(
      catalog.services.filter((s) => selectedSlugs.has(s.slug)).map((s) => s.name),
    );
    return new Set(
      catalog.staff
        .filter((st) => {
          const staffServices = st.services ?? [];
          return staffServices.length > 0
            ? staffServices.some((svc) => selectedSlugs.has(svc.slug))
            : selectedNames.has(st.serviceCategory);
        })
        .map((st) => st.id),
    );
  }, [catalog, draft.selectedServices]);

  const eligiblePackages = useMemo(() => {
    if (!catalog || draft.selectedServices.length === 0) return [];
    const selectedSlugs = new Set(draft.selectedServices);
    return catalog.packages.filter((pkg) =>
      pkg.includedServices.some((svc) => selectedSlugs.has(svc.slug)),
    );
  }, [catalog, draft.selectedServices]);

  // Revalidate selected staff and packages when services or requested staff count change.
  useEffect(() => {
    if (!catalog || !hydrated) return;

    const nextStaffIds = draft.selectedStaffIds
      .filter((id) => eligibleStaffIds.has(id))
      .slice(0, requestedStaffCount);
    const staffChanged =
      nextStaffIds.length !== draft.selectedStaffIds.length ||
      nextStaffIds.some((id, idx) => id !== draft.selectedStaffIds[idx]);
    if (staffChanged) {
      setSelectedStaffIds(nextStaffIds);
    }

    const eligiblePkgIds = new Set(eligiblePackages.map((p) => p.id));
    const currentPkgEntries = Object.entries(draft.packageQuantities);
    const nextPkgEntries = currentPkgEntries.filter(([pkgId]) => eligiblePkgIds.has(pkgId));
    if (nextPkgEntries.length !== currentPkgEntries.length) {
      updateDraft({ packageQuantities: Object.fromEntries(nextPkgEntries) });
    }
  }, [
    catalog,
    hydrated,
    eligibleStaffIds,
    eligiblePackages,
    requestedStaffCount,
    draft.selectedStaffIds,
    draft.packageQuantities,
    setSelectedStaffIds,
    updateDraft,
  ]);

  const selectedStaffItems = useMemo(() => {
    if (!catalog) return [];
    const byId = new Map(catalog.staff.map((s) => [s.id, s]));
    return draft.selectedStaffIds
      .map((id) => byId.get(id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));
  }, [catalog, draft.selectedStaffIds]);

  const selectedServiceItems = useMemo(() => {
    if (!catalog) return [];
    const selectedSet = new Set(draft.selectedServices);
    return catalog.services.filter((s) => selectedSet.has(s.slug));
  }, [catalog, draft.selectedServices]);

  const selectedPackageItems = useMemo(() => {
    return eligiblePackages
      .filter((pkg) => pkg.id in draft.packageQuantities)
      .map((pkg) => ({ ...pkg, quantity: draft.packageQuantities[pkg.id] ?? 1 }));
  }, [eligiblePackages, draft.packageQuantities]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const phoneInput = draft.mobileNumber.trim();
    if (!isPlausibleNumber(phoneInput, draft.countryIso)) {
      setFieldErrors({ mobileNumber: "Enter a valid mobile number for the selected country." });
      setSubmitError("Please correct the highlighted fields and try again.");
      return;
    }

    const emailInput = draft.email.trim();
    if (!emailInput) {
      setFieldErrors({ email: "Email address is required." });
      setSubmitError("Please correct the highlighted fields and try again.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput)) {
      setFieldErrors({ email: "Enter a valid email address." });
      setSubmitError("Please correct the highlighted fields and try again.");
      return;
    }

    if (draft.selectedServices.length === 0) {
      setFieldErrors({ serviceSlugs: "Select at least one service." });
      setSubmitError("Please select at least one required service.");
      return;
    }

    if (draft.bookingModel === "CONSULTANCY" && draft.selectedStaffIds.length > requestedStaffCount) {
      setFieldErrors({
        selectedStaffIds: `You can select at most ${requestedStaffCount} staff member(s) matching your requested staff count.`,
      });
      setSubmitError("Please adjust your selected staff profiles to match the requested staff count.");
      return;
    }

    const selectedPackages = selectedPackageItems.map((pkg) => ({
      packageId: pkg.id,
      quantity: pkg.quantity,
    }));

    if (draft.bookingModel === "PACKAGE" && selectedPackages.length === 0) {
      setFieldErrors({ selectedPackages: "Select at least one package." });
      setSubmitError("Please select at least one package.");
      return;
    }

    const payload: BookingRequestBody = {
      fullName: draft.fullName.trim(),
      countryIso: draft.countryIso,
      mobileNumber: phoneInput,
      email: emailInput,
      bookingModel: draft.bookingModel,
      eventType: draft.eventType.trim(),
      eventDate: draft.eventDate.trim(),
      endDate:
        draft.duration === "Multiple days" ? draft.endDate.trim() || undefined : undefined,
      startTime: draft.startTime.trim(),
      duration: draft.duration,
      venue: draft.venue.trim(),
      staffCount: Number(draft.staffCount || "1"),
      serviceSlugs: draft.selectedServices,
      selectedStaffIds: draft.bookingModel === "CONSULTANCY" ? draft.selectedStaffIds : [],
      selectedPackages: draft.bookingModel === "PACKAGE" ? selectedPackages : [],
      notes: draft.notes.trim() || undefined,
      [HONEYPOT_FIELD]: honeypot,
    };

    const signature = JSON.stringify(payload);
    if (idempotencyRef.current?.signature !== signature) {
      idempotencyRef.current = { key: generateIdempotencyKey(), signature };
    }

    setSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const created = await submitBooking(payload, idempotencyRef.current.key, controller.signal);
      setReceipt(created);
      resetDraft();
      setHoneypot("");
      idempotencyRef.current = null;
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof BookingApiError) {
        setFieldErrors(error.fieldErrors);
        setSubmitError(
          Object.keys(error.fieldErrors).length > 0
            ? "Please correct the highlighted fields and try again."
            : error.message,
        );
      } else {
        setSubmitError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
      abortRef.current = null;
    }
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <main className="relative isolate min-h-dvh w-full overflow-x-hidden bg-[#171717]">
      {/* FULL SCREEN BACKGROUND IMAGE */}
      <div className="pointer-events-none fixed inset-0 -z-20">
        <Image
          src="/images/bouncer-hero.png"
          alt="Professional bouncer security background"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>

      {/* MAIN TWO-COLUMN LAYOUT */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1800px] grid-cols-1 gap-5 px-4 py-4 sm:px-6 lg:grid-cols-[0.82fr_1.48fr] lg:gap-6 lg:px-8 lg:py-5 xl:gap-7 xl:px-10">
        {/* LEFT HERO PANEL */}
        <section className="relative flex min-h-[540px] flex-col overflow-hidden rounded-[22px] bg-transparent">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/25 to-black/15" />

          <div className="relative z-10 flex flex-1 flex-col p-6 sm:p-8 xl:p-7">
            <div className="flex shrink-0 items-center gap-3">
              <Image
                src="/images/logo.png"
                alt="Bouncer Security Services"
                width={78}
                height={78}
                priority
                className="h-[62px] w-[62px] shrink-0 object-contain xl:h-[76px] xl:w-[76px]"
              />
              <div>
                <h2 className="text-[27px] font-black leading-none tracking-[-1.3px] text-white drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)] xl:text-[31px]">
                  BOUNCER
                </h2>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-[1.8px] text-[#FFD45C] drop-shadow-md xl:text-[12px]">
                  Security Services
                </p>
              </div>
            </div>

            <div className="mt-8 max-w-[500px]">
              <div className="flex items-center gap-3">
                <span className="whitespace-nowrap text-[12px] font-bold uppercase tracking-[2px] text-[#FFD45C] drop-shadow-md">
                  Booking Request
                </span>
                <span className="h-px flex-1 bg-[#F4C447]" />
              </div>

              <h1
                className="mt-4 text-[clamp(2.4rem,3.8vw,4.3rem)] font-bold leading-[0.98] tracking-[-2px] text-white drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)]"
                style={{ fontFamily: SERIF }}
              >
                Your Safety,
                <span className="mt-1 block whitespace-nowrap text-[#FFD45C] drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)]">
                  Our Priority
                </span>
              </h1>

              <p className="mt-4 max-w-[360px] text-[15px] leading-[1.5] text-white drop-shadow-[0_2px_7px_rgba(0,0,0,0.95)]">
                Choose Consultancy (individual bouncers) or a tailored Package for your event.
              </p>
            </div>

            <div className="mt-6 space-y-2.5">
              {[
                "Trained & Verified Staff",
                "Consultancy or Package Models",
                "Trackable Booking Status",
              ].map((item, index) => (
                <div key={item} className="flex items-center gap-3">
                  <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border-2 border-[#F4C447] bg-black/45 text-[15px] font-bold text-[#FFD45C]">
                    {["✓", "◇", "◷"][index]}
                  </div>
                  <span className="text-[13px] font-semibold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                    {item}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-8 pt-4">
              <Link
                href="/customer/track"
                className="inline-flex items-center gap-2 rounded-xl border border-[#F4C447]/70 bg-black/50 px-4 py-2 text-xs font-semibold text-[#FFD45C] transition hover:bg-black/75"
              >
                Already submitted? Track booking →
              </Link>
            </div>
          </div>
        </section>

        {/* RIGHT SINGLE-FORM AREA */}
        <section className="flex min-w-0 flex-col">
          <div className="flex flex-1 flex-col rounded-[22px] border border-[#E6C979]/80 bg-[#FAF8F2]/95 p-5 shadow-[0_10px_35px_rgba(0,0,0,0.22)] backdrop-blur-md sm:p-6 xl:p-7">
            <div className="flex shrink-0 items-center gap-3">
              <div className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-[#111111] text-[#E6B325]">
                <svg
                  width="27"
                  height="27"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="4" y="3" width="16" height="18" rx="2" />
                  <path d="M8 7h8M8 11h8M8 15h5" />
                </svg>
              </div>

              <div className="min-w-0 flex-1">
                <h2
                  className="text-[clamp(1.25rem,2vw,1.85rem)] font-bold leading-tight text-[#111111]"
                  style={{ fontFamily: SERIF }}
                >
                  Book Your <span className="text-[#B8860B]">Bouncer Service</span>
                </h2>
                <p className="mt-1 text-[11px] text-[#777777] sm:text-[12px]">
                  Submit your requirements. Our team will contact you via phone/WhatsApp or email to confirm availability and quotation.
                </p>
              </div>
            </div>

            {submitError && (
              <div role="alert" className="mt-4 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
                {submitError}
              </div>
            )}

            <form ref={formRef} onSubmit={handleSubmit} className="mt-4 flex flex-1 flex-col space-y-5">
              {/* HONEYPOT */}
              <div className="hidden" aria-hidden="true">
                <input
                  type="text"
                  name={HONEYPOT_FIELD}
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {/* CUSTOMER & EVENT DETAILS */}
              <div>
                <h3 className="mb-3 text-[13px] font-bold uppercase tracking-[0.5px] text-[#171717]">
                  <span className="mr-2 text-[#B8860B]">✦</span>
                  Customer &amp; Event Details
                </h3>

                <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className={labelClass}>
                      Full name <span className="text-[#B8860B]">*</span>
                    </label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      required
                      minLength={2}
                      placeholder="Enter your full name"
                      value={draft.fullName}
                      onChange={(e) => updateDraft({ fullName: e.target.value })}
                      className={inputClass}
                    />
                    {fieldErrors.fullName && <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>}
                  </div>

                  <div>
                    <label htmlFor="email" className={labelClass}>
                      Email address <span className="text-[#B8860B]">*</span>
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={draft.email}
                      onChange={(e) => {
                        updateDraft({ email: e.target.value });
                        if (fieldErrors.email) {
                          setFieldErrors(({ email: _removed, ...rest }) => rest);
                        }
                      }}
                      className={inputClass}
                    />
                    {fieldErrors.email && <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>}
                  </div>

                  <div>
                    <label htmlFor="phone" className={labelClass}>
                      Mobile number <span className="text-[#B8860B]">*</span>
                    </label>
                    <div className="mt-1 flex gap-2">
                      <select
                        aria-label="Country calling code"
                        value={draft.countryIso}
                        onChange={(e) => updateDraft({ countryIso: e.target.value })}
                        className="h-[39px] w-[118px] shrink-0 rounded-[9px] border border-[#D8D8D8] bg-white px-2 text-[12px] text-[#171717]"
                      >
                        {countries.map((c) => (
                          <option key={c.iso} value={c.iso}>
                            {c.iso} ({c.dialCode})
                          </option>
                        ))}
                      </select>
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        required
                        placeholder="98765 43210"
                        value={draft.mobileNumber}
                        onChange={(e) => updateDraft({ mobileNumber: e.target.value })}
                        className={`${inputClass} !mt-0`}
                      />
                    </div>
                    {fieldErrors.mobileNumber && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.mobileNumber}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="event_type" className={labelClass}>
                      Event type <span className="text-[#B8860B]">*</span>
                    </label>
                    <select
                      id="event_type"
                      name="event_type"
                      value={draft.eventType}
                      onChange={(e) => updateDraft({ eventType: e.target.value })}
                      required
                      className={inputClass}
                    >
                      {BOOKING_EVENT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="event_date" className={labelClass}>
                      Event date <span className="text-[#B8860B]">*</span>
                    </label>
                    <input
                      id="event_date"
                      name="event_date"
                      type="date"
                      min={todayIso}
                      required
                      value={draft.eventDate}
                      onChange={(e) => updateDraft({ eventDate: e.target.value })}
                      className={inputClass}
                    />
                    {fieldErrors.eventDate && <p className="mt-1 text-xs text-red-600">{fieldErrors.eventDate}</p>}
                  </div>

                  <div>
                    <label htmlFor="start_time" className={labelClass}>
                      Start time <span className="text-[#B8860B]">*</span>
                    </label>
                    <input
                      id="start_time"
                      name="start_time"
                      type="time"
                      required
                      value={draft.startTime}
                      onChange={(e) => updateDraft({ startTime: e.target.value })}
                      className={inputClass}
                    />
                    {fieldErrors.startTime && <p className="mt-1 text-xs text-red-600">{fieldErrors.startTime}</p>}
                  </div>

                  <div>
                    <label htmlFor="duration" className={labelClass}>
                      Duration <span className="text-[#B8860B]">*</span>
                    </label>
                    <select
                      id="duration"
                      name="duration"
                      value={draft.duration}
                      onChange={(e) => updateDraft({ duration: e.target.value })}
                      required
                      className={inputClass}
                    >
                      {BOOKING_DURATION_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  {draft.duration === "Multiple days" && (
                    <div>
                      <label htmlFor="end_date" className={labelClass}>
                        End date <span className="text-[#B8860B]">*</span>
                      </label>
                      <input
                        id="end_date"
                        name="end_date"
                        type="date"
                        min={todayIso}
                        required={draft.duration === "Multiple days"}
                        value={draft.endDate}
                        onChange={(e) => updateDraft({ endDate: e.target.value })}
                        className={inputClass}
                      />
                      {fieldErrors.endDate && <p className="mt-1 text-xs text-red-600">{fieldErrors.endDate}</p>}
                    </div>
                  )}

                  <div>
                    <label htmlFor="staff_count" className={labelClass}>
                      Number of staff required <span className="text-[#B8860B]">*</span>
                    </label>
                    <input
                      id="staff_count"
                      name="staff_count"
                      type="number"
                      min={1}
                      max={500}
                      value={draft.staffCount}
                      onChange={(e) => updateDraft({ staffCount: e.target.value })}
                      required
                      className={inputClass}
                    />
                    {fieldErrors.staffCount && <p className="mt-1 text-xs text-red-600">{fieldErrors.staffCount}</p>}
                  </div>

                  <div className={draft.duration === "Multiple days" ? "sm:col-span-2" : ""}>
                    <label htmlFor="venue" className={labelClass}>
                      Venue / location <span className="text-[#B8860B]">*</span>
                    </label>
                    <input
                      id="venue"
                      name="venue"
                      type="text"
                      required
                      minLength={3}
                      placeholder="Enter venue name & city"
                      value={draft.venue}
                      onChange={(e) => updateDraft({ venue: e.target.value })}
                      className={inputClass}
                    />
                    {fieldErrors.venue && <p className="mt-1 text-xs text-red-600">{fieldErrors.venue}</p>}
                  </div>
                </div>
              </div>

              {/* SERVICES REQUIRED */}
              <div className="border-t border-[#E5DEC9] pt-4">
                {catalogLoading && <p className="mb-2 text-xs text-stone-500">Loading services and packages…</p>}
                {catalogError && (
                  <p className="mb-2 rounded bg-red-50 p-2 text-xs text-red-700">{catalogError}</p>
                )}

                <h3 className="mb-2 text-[13px] font-bold uppercase text-[#171717]">
                  <span className="mr-2 text-[#B8860B]">✦</span>
                  Services required <span className="text-[#B8860B]">*</span>
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {(catalog?.services ?? []).map((service) => {
                    const checked = draft.selectedServices.includes(service.slug);
                    return (
                      <label
                        key={service.id}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-xs transition ${
                          checked
                            ? "border-[#B8860B] bg-[#FFF4D3] font-semibold"
                            : "border-[#DDDDDD] bg-[#FAF9F6] hover:border-[#B8860B]"
                        }`}
                      >
                        <span className="text-base">{service.icon}</span>
                        <span className="flex-1 text-[#292929]">{service.name}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleService(service.slug)}
                          className="h-3.5 w-3.5 accent-[#B8860B]"
                        />
                      </label>
                    );
                  })}
                </div>
                {fieldErrors.serviceSlugs && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.serviceSlugs}</p>
                )}
              </div>

                {/* BOOKING MODEL */}
              <div className="border-t border-[#E5DEC9] pt-4">
                <h3 className="mb-2 text-[13px] font-bold uppercase text-[#171717]">
                  <span className="mr-2 text-[#B8860B]">◆</span>
                  Booking model
                </h3>
                {!hasSelectedServices ? (
                  <p className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-stone-700">
                    Select at least one service above to access Consultancy bouncer selection or Packages.
                  </p>
                ) : (
                  <>
                <div className="flex flex-wrap gap-3">
                  {(
                    [
                      ["CONSULTANCY", "Consultancy (Individual Staff)"],
                      ["PACKAGE", "Package"],
                    ] as const
                  ).map(([value, label]) => (
                    <label
                      key={value}
                      className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                        draft.bookingModel === value
                          ? "border-[#B8860B] bg-[#F5C447] text-[#111111]"
                          : "border-[#D8D8D8] bg-white text-[#292929]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="bookingModel"
                        value={value}
                        checked={draft.bookingModel === value}
                        onChange={() => updateDraft({ bookingModel: value })}
                        className="h-3.5 w-3.5 accent-[#111111]"
                      />
                      {label}
                    </label>
                  ))}
                </div>

                {/* CONSULTANCY SECTION: SELECT VIA TEAM PAGE */}
                {draft.bookingModel === "CONSULTANCY" && (
                  <div className="mt-4 rounded-xl border border-[#E5DEC9] bg-white/85 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-bold uppercase text-[#171717]">
                          Selected staff profiles (optional · up to {requestedStaffCount})
                        </h4>
                        <p className="mt-0.5 text-[11px] text-stone-500">
                          {hasEventInterval
                            ? `Browse and select up to ${requestedStaffCount} available bouncer${requestedStaffCount === 1 ? "" : "s"} for your selected date, time, and service(s) on the Team page, or leave empty to let Salem Bouncers assign suitable staff.`
                            : "Enter your event date, start time, and duration above to check available Consultancy bouncers for your slot."}
                        </p>
                      </div>
                      <Link
                        href="/customer/team"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#111111] px-3.5 py-2 text-xs font-semibold text-[#FFD45C] transition hover:bg-neutral-800"
                      >
                        Select Bouncer
                      </Link>
                    </div>

                    {selectedStaffItems.length > 0 ? (
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {selectedStaffItems.map((st) => (
                          <div
                            key={st.id}
                            className="flex items-start justify-between gap-2 rounded-lg border border-[#B8860B] bg-[#FFF4D3] p-2.5 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[#171717]">{st.displayName}</span>
                                <span className="font-semibold text-[#8F630A]">
                                  {st.consultancyPriceInr ? inr(st.consultancyPriceInr) : "Quote"}
                                </span>
                              </div>
                              <p className="text-[11px] text-stone-700">
                                {st.serviceCategory} · {st.gender} · {st.heightCm} cm / {st.weightKg} kg
                              </p>
                              <p className="text-[11px] text-stone-600">
                                {st.experienceYears} yrs · {st.specialization} · {st.location}
                              </p>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${st.displayName}`}
                              onClick={() => removeSelectedStaffId(st.id)}
                              className="rounded px-1.5 py-0.5 text-xs font-bold text-stone-600 hover:bg-white hover:text-red-600"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : hasEventInterval && !catalogLoading && !catalogError && eligibleStaffIds.size === 0 ? (
                      <p className="mt-2.5 text-xs text-amber-800">
                        No active bouncers are currently available for your selected service(s) and time slot. You can still submit your booking and Salem Bouncers will assign suitable staff.
                      </p>
                    ) : (
                      <p className="mt-2.5 text-xs text-stone-500">
                        No specific staff selected yet. Salem Bouncers will assign suitable staff for your event.
                      </p>
                    )}

                    {fieldErrors.selectedStaffIds && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.selectedStaffIds}</p>
                    )}
                  </div>
                )}

                {/* PACKAGE SECTION */}
                {draft.bookingModel === "PACKAGE" && (
                  <div className="mt-4 rounded-xl border border-[#E5DEC9] bg-white/85 p-3.5">
                    <h4 className="text-xs font-bold uppercase text-[#171717]">
                      Select packages <span className="text-[#B8860B]">*</span>
                    </h4>
                    <div className="mt-2 grid grid-cols-1 gap-2">
                      {eligiblePackages.length === 0 ? (
                        <p className="py-2 text-xs text-stone-500">
                          No active packages match your selected service(s). You can choose Consultancy or select another service above.
                        </p>
                      ) : (
                        eligiblePackages.map((pkg) => {
                        const selected = pkg.id in draft.packageQuantities;
                        const qty = draft.packageQuantities[pkg.id] ?? 1;
                        return (
                          <div
                            key={pkg.id}
                            className={`rounded-lg border p-3 text-xs ${
                              selected ? "border-[#B8860B] bg-[#FFF4D3]" : "border-stone-200 bg-white"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label className="flex cursor-pointer items-center gap-2 font-bold text-[#171717]">
                                <input
                                  type="checkbox"
                                  checked={selected}
                                  onChange={() => togglePackage(pkg.id)}
                                  className="h-3.5 w-3.5 accent-[#B8860B]"
                                />
                                <span>{pkg.name}</span>
                              </label>
                              <span className="font-bold text-[#8F630A]">{inr(pkg.priceInr)}</span>
                            </div>
                            <p className="mt-1 text-stone-600">{pkg.description}</p>
                            <p className="mt-1 text-[11px] text-stone-500">
                              Staff included: {pkg.includedStaffCount} · Duration: {pkg.durationLabel}
                              {pkg.includedServices.length > 0 &&
                                ` · Services: ${pkg.includedServices.map((s) => s.name).join(", ")}`}
                            </p>
                            {pkg.includedStaff && pkg.includedStaff.length > 0 && (
                              <p className="mt-0.5 text-[11px] text-stone-500">
                                Team: {pkg.includedStaff.map((st) => st.displayName).join(", ")}
                              </p>
                            )}
                            {pkg.conditions && (
                              <p className="mt-0.5 text-[11px] text-stone-500">Conditions: {pkg.conditions}</p>
                            )}
                            {selected && (
                              <div className="mt-2 flex items-center gap-2">
                                <label className="text-[11px] font-semibold">
                                  Quantity:
                                  <input
                                    type="number"
                                    min={1}
                                    max={50}
                                    value={qty}
                                    onChange={(e) => updatePackageQty(pkg.id, Number(e.target.value))}
                                    className="ml-2 w-16 rounded border border-[#D8D8D8] bg-white px-2 py-0.5 text-xs"
                                  />
                                </label>
                              </div>
                            )}
                          </div>
                        );
                      })
                      )}
                    </div>
                    {fieldErrors.selectedPackages && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.selectedPackages}</p>
                    )}
                  </div>
                )}
                  </>
                )}
              </div>

              {/* NOTES */}
              <div>
                <label htmlFor="notes" className={labelClass}>
                  Special requirements or notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows={2}
                  placeholder="Additional requirements, dress code, or venue instructions..."
                  value={draft.notes}
                  onChange={(e) => updateDraft({ notes: e.target.value })}
                  className="mt-1 min-h-[58px] w-full resize-y rounded-lg border border-[#D8D8D8] bg-white px-3.5 py-2 text-[12px] text-[#171717] outline-none focus:border-[#B8860B]"
                />
              </div>

              {/* REVIEW SUMMARY */}
              <div className="rounded-xl border border-[#E5DEC9] bg-white/85 p-3 text-xs text-[#292929]">
                <p className="font-bold uppercase tracking-[0.4px] text-[#171717]">
                  Booking Summary
                </p>
                <div className="mt-1.5 grid gap-1 text-[11px] text-stone-700 sm:grid-cols-2">
                  <p>
                    <span className="font-semibold">Customer:</span>{" "}
                    {draft.fullName.trim() || "—"} ({draft.mobileNumber.trim() || "—"})
                  </p>
                  <p>
                    <span className="font-semibold">Event:</span> {draft.eventType} ·{" "}
                    {draft.eventDate || "Date not set"} {draft.startTime ? `at ${draft.startTime}` : ""} ·{" "}
                    {draft.duration}
                  </p>
                  <p>
                    <span className="font-semibold">Services:</span>{" "}
                    {selectedServiceItems.length > 0
                      ? selectedServiceItems.map((s) => s.name).join(", ")
                      : "None selected"}
                  </p>
                  <p>
                    <span className="font-semibold">
                      {draft.bookingModel === "CONSULTANCY" ? "Bouncers:" : "Packages:"}
                    </span>{" "}
                    {draft.bookingModel === "CONSULTANCY"
                      ? selectedStaffItems.length > 0
                        ? selectedStaffItems.map((s) => s.displayName).join(", ")
                        : `Auto-assign (${draft.staffCount || "1"} requested)`
                      : selectedPackageItems.length > 0
                        ? selectedPackageItems.map((p) => `${p.name} × ${p.quantity}`).join(", ")
                        : "None selected"}
                  </p>
                </div>
              </div>

              {/* SINGLE SUBMIT BUTTON */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex h-[47px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F4C447] to-[#D99B0D] px-4 text-[14px] font-bold text-[#111111] shadow-sm transition hover:brightness-105 disabled:opacity-50"
                >
                  {submitting ? "Submitting…" : "Submit Booking →"}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>

      {/* CONFIRMATION MODAL */}
      <Modal
        open={Boolean(receipt)}
        onClose={() => setReceipt(null)}
        title="Booking request received"
      >
        {receipt && (
          <div className="space-y-3 text-sm">
            <p className="text-stone-700">{receipt.message}</p>
            <div className="rounded-lg bg-stone-50 p-3">
              <p className="text-xs text-stone-500">Booking reference</p>
              <p className="font-mono text-lg font-bold text-[#171717]">{receipt.referenceNumber}</p>
              <p className="mt-1 text-xs text-stone-500">Current status: Pending</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/customer/track?ref=${encodeURIComponent(receipt.referenceNumber)}`}
                className="btn btn-sm"
              >
                Track booking
              </Link>
              <button type="button" className="btn-o btn-sm" onClick={() => setReceipt(null)}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </main>
  );
}
