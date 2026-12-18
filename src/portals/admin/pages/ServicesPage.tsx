"use client";

import { useEffect, useState } from "react";
import type { AdminPackageListData, PublicServiceItem } from "@/types/booking-api";
import type { ApiResponse } from "@/types/enquiry-api";

export default function ServicesAdminPage() {
  const [services, setServices] = useState<PublicServiceItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/packages", { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        const json = (await res.json()) as ApiResponse<AdminPackageListData>;
        if (!res.ok || !json.success) {
          throw new Error(!json.success ? json.error.message : "Failed to load service categories.");
        }
        setServices(json.data.services);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load service categories.");
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Service Categories</h1>
          <p className="text-xs text-stone-500">
            Active individual service categories configured for bookings and consultancy.
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-100 px-3 py-2 text-xs font-medium text-red-800">
          {error}
        </p>
      )}

      <div className="card max-w-2xl">
        <h3 className="mb-2">Active Service Categories</h3>
        {!services && !error ? (
          <p className="py-4 text-xs text-stone-500">Loading services…</p>
        ) : !services || services.length === 0 ? (
          <p className="py-4 text-xs text-stone-500">No active services configured.</p>
        ) : (
          services.map((s) => (
            <div key={s.id} className="border-t py-2 text-sm">
              <p className="font-medium">
                {s.icon} {s.name}
              </p>
              <p className="text-xs text-stone-500">{s.description}</p>
            </div>
          ))
        )}
      </div>
    </>
  );
}
