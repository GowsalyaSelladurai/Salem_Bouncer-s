
"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchBookingCatalog, peekBookingCatalogCache } from "@/lib/api/booking-client";
import type { PublicServiceItem, PublicStaffItem } from "@/types/booking-api";

import TeamStaffCard from "../components/TeamStaffCard";
import SmokeCursor from "../components/SmokeCursor";

import TeamSpecializations from "@/portals/customer/components/TeamSpecialization";
import TeamStrengthTrust from "@/portals/customer/components/TeamStrengthTrust";
import TeamInAction from "@/portals/customer/components/TeamInAction";
import TeamTestimonials from "@/portals/customer/components/TeamTestimonials";
import TeamFinalCTA from "@/portals/customer/components/TeamFinalCTA";
import TeamsHero from "../components/TeamsHero";


type F = {
  service: string;
  gender: string;
  h: number;
  w: number;
};

const INIT: F = {
  service: "",
  gender: "",
  h: 150,
  w: 40,
};

export default function Team() {
  const [f, setF] = useState<F>(INIT);
  const [services, setServices] = useState<PublicServiceItem[]>([]);
  const [staff, setStaff] = useState<PublicStaffItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const loadCatalog = useCallback((signal?: AbortSignal) => {
    const cached = peekBookingCatalogCache();
    if (cached) {
      setServices(cached.data.services);
      setStaff(cached.data.staff);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);

    return fetchBookingCatalog(signal)
      .then((catalog) => {
        if (signal?.aborted) return;
        setServices(catalog.services);
        setStaff(catalog.staff);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        if (signal?.aborted) return;
        if (!cached) {
          setError(err instanceof Error ? err.message : "Failed to load team profiles.");
        }
      })
      .finally(() => {
        if (!signal?.aborted) {
          setLoading(false);
        }
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadCatalog(controller.signal);
    return () => controller.abort();
  }, [attempt, loadCatalog]);

  const set = <K extends keyof F>(k: K, v: F[K]) => {
    setF((previous) => ({
      ...previous,
      [k]: v,
    }));
  };

  const list = staff.filter(
    (s) =>
      (!f.service || (s.services ?? []).some((svc) => svc.slug === f.service)) &&
      (!f.gender || s.gender.toLowerCase() === f.gender.toLowerCase()) &&
      s.heightCm >= f.h &&
      (s.weightKg === null ? f.w === INIT.w : s.weightKg >= f.w)
  );

  return (
    <div className="team-page min-h-screen w-full">
      {/* 01 - TeamsHero*/}
      <TeamsHero />

      
      {/* 03 — MEET OUR PROFESSIONALS */}
      <section
        id="team-members"
        className="mx-auto w-full max-w-[1600px] scroll-mt-20 px-4 py-12 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">

          {/* LEFT SIDE */}
          <aside className="h-fit lg:sticky lg:top-24">

            <div className="mb-6">
              <span className="text-xs font-bold uppercase tracking-[3px] text-[#B8860B]">
                Meet Our Professionals
              </span>

              <h1 className="mt-2 text-4xl font-black uppercase tracking-wide text-[#111111]">
                Our Team
              </h1>

              <p className="mt-3 text-sm leading-7 text-[#292929]/80">
                Meet our experienced security professionals. Find the right
                team members for your event, personal protection, and security
                needs.
              </p>
            </div>

            {/* FILTER PANEL */}
            <div className="rounded-2xl border border-[#B8860B]/30 bg-[#E5D7BD]/90 p-5 shadow-xl backdrop-blur-xl">

              <h3 className="mb-5 flex items-center gap-2 text-lg font-bold uppercase tracking-wider text-[#111111]">
                <span className="text-[#B8860B]">✦</span>
                Filters
              </h3>

              {/* SERVICE FILTER */}
              <div className="mb-5">
                <label className="mb-2 block text-xs font-bold uppercase text-[#292929]">
                  Service
                </label>

                <select
                  className="w-full rounded-lg border border-[#B8860B]/40 bg-[#F3EBDD] px-3 py-3 text-sm text-[#111111] outline-none focus:border-[#E6B325]"
                  value={f.service}
                  onChange={(e) => set("service", e.target.value)}
                >
                  <option value="">All Services</option>

                  {services.map((s) => (
                    <option key={s.id} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* GENDER FILTER */}
              <div className="mb-5">
                <label className="mb-2 block text-xs font-bold uppercase text-[#292929]">
                  Gender
                </label>

                <select
                  className="w-full rounded-lg border border-[#B8860B]/40 bg-[#F3EBDD] px-3 py-3 text-sm text-[#111111] outline-none focus:border-[#E6B325]"
                  value={f.gender}
                  onChange={(e) => set("gender", e.target.value)}
                >
                  <option value="">Any Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>

              {/* HEIGHT FILTER */}
              <div className="mb-5">
                <div className="mb-2 flex justify-between">
                  <label className="text-xs font-bold uppercase text-[#292929]">
                    Minimum Height
                  </label>

                  <span className="text-sm font-bold text-[#B8860B]">
                    {f.h} cm
                  </span>
                </div>

                <input
                  type="range"
                  min="150"
                  max="190"
                  value={f.h}
                  onChange={(e) => set("h", Number(e.target.value))}
                  className="w-full accent-[#B8860B]"
                />

                <div className="flex justify-between text-xs text-[#292929]/60">
                  <span>150 cm</span>
                  <span>190 cm</span>
                </div>
              </div>

              {/* WEIGHT FILTER */}
              <div className="mb-6">
                <div className="mb-2 flex justify-between">
                  <label className="text-xs font-bold uppercase text-[#292929]">
                    Minimum Weight
                  </label>

                  <span className="text-sm font-bold text-[#B8860B]">
                    {f.w} kg
                  </span>
                </div>

                <input
                  type="range"
                  min="40"
                  max="100"
                  value={f.w}
                  onChange={(e) => set("w", Number(e.target.value))}
                  className="w-full accent-[#B8860B]"
                />

                <div className="flex justify-between text-xs text-[#292929]/60">
                  <span>40 kg</span>
                  <span>100 kg</span>
                </div>
              </div>

              {/* RESET FILTERS */}
              <button
                className="w-full rounded-lg bg-[#E6B325] px-4 py-3 text-xs font-black uppercase tracking-wider text-[#111111] transition hover:bg-[#B8860B]"
                onClick={() => setF(INIT)}
              >
                Reset Filters
              </button>
            </div>
          </aside>

          {/* RIGHT SIDE — STAFF CARDS */}
          <div className="min-w-0">

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[#292929]/80">
                <strong className="text-[#B8860B]">
                  {list.length}
                </strong>{" "}
                profile(s) found
              </p>

              <span className="rounded-full border border-[#B8860B]/40 bg-[#E6B325]/20 px-4 py-2 text-xs font-bold tracking-wider text-[#805B00]">
                SECURITY PROFESSIONALS
              </span>
            </div>

            {/* STAFF CARD AREA */}
            <div className="relative isolate min-h-[500px] overflow-hidden rounded-2xl border border-[#B8860B]/40 bg-gradient-to-br from-[#D5C3A3] via-[#E5D7BD] to-[#F3EBDD] p-3 shadow-lg sm:p-4">

              <SmokeCursor />

              <div className="relative z-4 grid grid-cols-1 gap-3 min-[500px]:grid-cols-2 md:gap-4 lg:grid-cols-3 xl:grid-cols-4 xl:gap-5">
                {list.map((s) => (
                  <TeamStaffCard
                    key={s.id}
                    s={s}
                  />
                ))}
              </div>

              {/* LOADING / ERROR / EMPTY STATE */}
              {loading && !staff.length ? (
                <div className="relative z-10 flex min-h-[350px] flex-col items-center justify-center p-8 text-center">
                  <p className="text-sm font-semibold text-[#292929]/80">
                    Loading team profiles...
                  </p>
                </div>
              ) : error && !staff.length ? (
                <div className="relative z-10 flex min-h-[350px] flex-col items-center justify-center p-8 text-center">
                  <h3 className="text-xl font-bold text-[#111111]">
                    Unable to Load Team
                  </h3>

                  <p className="mt-2 text-sm text-[#292929]/70">
                    {error}
                  </p>

                  <button
                    type="button"
                    className="mt-5 rounded-lg bg-[#E6B325] px-5 py-3 text-xs font-bold uppercase text-[#111111]"
                    onClick={() => setAttempt((prev) => prev + 1)}
                  >
                    Retry
                  </button>
                </div>
              ) : !list.length && (
                <div className="relative z-10 flex min-h-[350px] flex-col items-center justify-center p-8 text-center">
                  <h3 className="text-xl font-bold text-[#111111]">
                    No Profiles Found
                  </h3>

                  <p className="mt-2 text-sm text-[#292929]/70">
                    No matching team members. Try relaxing the filters.
                  </p>

                  <button
                    className="mt-5 rounded-lg bg-[#E6B325] px-5 py-3 text-xs font-bold uppercase text-[#111111]"
                    onClick={() => setF(INIT)}
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 04 — OUR SPECIALIZATIONS */}
      <TeamSpecializations />

      {/* 05 — STRENGTH + TRUST */}
      <TeamStrengthTrust />

      {/* 06 — OUR TEAM IN ACTION */}
      <TeamInAction />

      {/* 07 — CLIENT TESTIMONIALS */}
      <TeamTestimonials />

      {/* 08 — FINAL BOOKING CTA */}
      <TeamFinalCTA />

    </div>
  );
}