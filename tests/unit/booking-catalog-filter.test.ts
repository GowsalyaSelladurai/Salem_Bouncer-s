import { describe, expect, it, vi } from "vitest";
import {
  filterEligibleConsultancyStaff,
  filterEligiblePackages,
} from "@/lib/booking-catalog-filter";
import { fetchBookingCatalog } from "@/lib/api/booking-client";
import type { PublicPackageItem, PublicStaffItem } from "@/types/booking-api";

const makeStaff = (overrides: Partial<PublicStaffItem> = {}): PublicStaffItem => ({
  id: "550e8400-e29b-41d4-a716-446655440001",
  code: "SB-01",
  displayName: "Officer One",
  photoUrl: null,
  serviceCategory: "Celebrity & VIP Bouncers",
  gender: "Male",
  heightCm: 182,
  weightKg: 82,
  experienceYears: 5,
  specialization: "Close Protection",
  languages: "Tamil, English",
  location: "Salem",
  description: null,
  consultancyPriceInr: 4500,
  services: [{ slug: "celebrity-vip-bouncers", name: "Celebrity & VIP Bouncers" }],
  ...overrides,
});

const makePkg = (overrides: Partial<PublicPackageItem> = {}): PublicPackageItem => ({
  id: "550e8400-e29b-41d4-a716-446655440010",
  code: "PKG-GOLD",
  name: "Gold",
  description: "Event package",
  priceInr: 12000,
  includedStaffCount: 3,
  durationLabel: "6 hours",
  conditions: null,
  includedServices: [{ slug: "wedding-events", name: "Wedding Events" }],
  includedStaff: [],
  ...overrides,
});

describe("booking catalog filtering helpers", () => {
  it("returns no staff or packages when no services are selected", () => {
    expect(filterEligibleConsultancyStaff([makeStaff()], [])).toEqual([]);
    expect(filterEligiblePackages([makePkg()], [])).toEqual([]);
  });

  it("filters consultancy staff strictly by StaffService slugs (no serviceCategory fallback) and supports multi-service", () => {
    const vipStaff = makeStaff({ id: "id-vip" });
    const weddingStaff = makeStaff({
      id: "id-wedding",
      serviceCategory: "Wedding Events",
      services: [{ slug: "wedding-events", name: "Wedding Events" }],
    });
    const unlinkedSameCategory = makeStaff({
      id: "id-unlinked",
      serviceCategory: "Celebrity & VIP Bouncers",
      services: [],
    });

    const single = filterEligibleConsultancyStaff(
      [vipStaff, weddingStaff, unlinkedSameCategory],
      ["celebrity-vip-bouncers"],
    );
    expect(single.map((s) => s.id)).toEqual(["id-vip"]);

    const multi = filterEligibleConsultancyStaff(
      [vipStaff, weddingStaff, unlinkedSameCategory],
      ["celebrity-vip-bouncers", "wedding-events"],
    );
    expect(multi.map((s) => s.id)).toEqual(["id-vip", "id-wedding"]);
  });

  it("filters packages by PackageIncludedService slugs", () => {
    const weddingPkg = makePkg({ id: "pkg-w" });
    const psoPkg = makePkg({
      id: "pkg-p",
      includedServices: [{ slug: "pso", name: "PSO" }],
    });

    expect(
      filterEligiblePackages([weddingPkg, psoPkg], ["wedding-events"]).map((p) => p.id),
    ).toEqual(["pkg-w"]);
    expect(
      filterEligiblePackages([weddingPkg, psoPkg], ["wedding-events", "pso"]).map((p) => p.id),
    ).toEqual(["pkg-w", "pkg-p"]);
  });

  it("forwards event schedule filters in fetchBookingCatalog", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ success: true, data: { services: [], staff: [], packages: [] } }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchSpy);

    try {
      await fetchBookingCatalog(undefined, {
        eventDate: "2027-01-15",
        endDate: "2027-01-16",
        startTime: "18:00",
        duration: "Multiple days",
      });

      const calledUrl = String(fetchSpy.mock.calls[0][0]);
      expect(calledUrl).toContain("eventDate=2027-01-15");
      expect(calledUrl).toContain("endDate=2027-01-16");
      expect(calledUrl).toContain("startTime=18%3A00");
      expect(calledUrl).toContain("duration=Multiple+days");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
