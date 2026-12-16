"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Tabs from "@/components/shared/Tabs";
import { fetchBookingCatalog } from "@/lib/api/booking-client";
import type { BookingCatalogData } from "@/types/booking-api";
import { inr } from "@/utils/format";

export default function Services() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [catalog, setCatalog] = useState<BookingCatalogData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchBookingCatalog(controller.signal)
      .then((data) => {
        setCatalog(data);
        setError(null);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load services and packages.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const services = catalog?.services ?? [];
  const packages = catalog?.packages ?? [];
  const selectedService = services[activeIndex] ?? services[0];

  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="mb-5 text-4xl">Services</h1>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {loading && !catalog ? (
        <div className="card py-8 text-center text-sm text-stone-500">Loading services and packages…</div>
      ) : services.length === 0 ? (
        <div className="card py-8 text-center text-sm text-stone-500">
          No active services are available right now.
        </div>
      ) : (
        <>
          <div className="mb-5">
            <Tabs
              tabs={services.map((x) => `${x.icon} ${x.name}`)}
              active={activeIndex}
              onChange={setActiveIndex}
            />
          </div>
          {selectedService && (
            <div className="card">
              <h2 className="text-2xl">{selectedService.name}</h2>
              <p className="mt-1 text-stone-600">
                {selectedService.description} Choose between two booking models.
              </p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="card">
                  <h3>Consultancy</h3>
                  <p className="mt-1 text-sm text-stone-500">
                    Choose individual bouncers from our active team based on specialization, experience, and pricing.
                  </p>
                </div>
                <div className="card">
                  <h3>Packages</h3>
                  {packages.length === 0 ? (
                    <p className="mt-1 text-sm text-stone-500">No active packages available right now.</p>
                  ) : (
                    <>
                      <p className="mb-2 mt-1 text-sm text-stone-500">
                        Available packages managed by Salem Bouncers:
                      </p>
                      {packages.map((p) => (
                        <div key={p.id} className="flex justify-between gap-2 border-t py-2 text-sm">
                          <span>
                            <b>{p.name}</b>{" "}
                            <span className="text-stone-500">
                              {p.includedStaffCount} staff · {p.durationLabel}
                            </span>
                          </span>
                          <b className="text-brand-dark">{inr(p.priceInr)}</b>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>
              <div className="mt-5 flex gap-3">
                <Link href="/customer/team" className="btn">
                  View staff
                </Link>
                <Link href="/customer/booking" className="btn-o">
                  Book / Enquire
                </Link>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
