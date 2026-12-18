import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/server/lib/errors";

const mocks = vi.hoisted(() => ({
  tx: {
    service: { findMany: vi.fn() },
    staffProfile: { findMany: vi.fn() },
    servicePackage: { findMany: vi.fn() },
    staffUnavailability: { findMany: vi.fn() },
    bookingAssignment: { findMany: vi.fn() },
    $queryRaw: vi.fn(),
    booking: { create: vi.fn() },
  },
  prisma: {
    $transaction: vi.fn(),
  },
}));

vi.mock("@/server/db/prisma", () => ({
  prisma: mocks.prisma,
}));

import { bookingRepository, type NewBookingRecord } from "@/server/modules/bookings/booking.repository";

const SVC_A = "550e8400-e29b-41d4-a716-446655440001";
const SVC_B = "550e8400-e29b-41d4-a716-446655440002";
const STAFF_1 = "550e8400-e29b-41d4-a716-446655440011";
const PKG_1 = "550e8400-e29b-41d4-a716-446655440021";

function baseRecord(overrides: Partial<NewBookingRecord> = {}): NewBookingRecord {
  return {
    bookingModel: "CONSULTANCY",
    fullName: "Arun Kumar",
    countryIso: "IN",
    countryCallingCode: "+91",
    mobileNumber: "9876543210",
    normalizedPhone: "+919876543210",
    email: "arun@example.com",
    eventType: "Wedding",
    eventDate: new Date("2027-01-15T00:00:00.000Z"),
    endDate: null,
    startTime: "18:00",
    durationLabel: "4 hours",
    venue: "Salem Convention Hall",
    staffCount: 1,
    serviceSlugs: ["celebrity-vip-bouncers"],
    selectedStaffIds: [],
    selectedPackages: [],
    notes: null,
    idempotencyKey: "idem-1",
    requestFingerprint: "fp-1",
    ipHash: null,
    userAgent: null,
    ...overrides,
  };
}

describe("bookingRepository.create service-to-staff & package validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.prisma.$transaction.mockImplementation(async (fn: (tx: typeof mocks.tx) => Promise<unknown>) =>
      fn(mocks.tx),
    );
    mocks.tx.staffUnavailability.findMany.mockResolvedValue([]);
    mocks.tx.bookingAssignment.findMany.mockResolvedValue([]);
    mocks.tx.$queryRaw.mockResolvedValue([{ n: "1001" }]);
    mocks.tx.booking.create.mockResolvedValue({
      id: "bkg-1",
      referenceNumber: "SB-BKG-001001",
      bookingModel: "CONSULTANCY",
      status: "PENDING",
      submittedAt: new Date("2026-12-18T10:00:00Z"),
    });
  });

  it("allows Consultancy staff linked to at least one of multiple selected services", async () => {
    mocks.tx.service.findMany.mockResolvedValue([
      { id: SVC_A, slug: "celebrity-vip-bouncers", name: "Celebrity & VIP Bouncers" },
      { id: SVC_B, slug: "wedding-events", name: "Wedding Events" },
    ]);
    mocks.tx.staffProfile.findMany.mockResolvedValue([
      {
        id: STAFF_1,
        displayName: "Demo Officer",
        consultancyPriceInr: 4500,
        services: [{ serviceId: SVC_B }],
      },
    ]);

    const receipt = await bookingRepository.create(
      baseRecord({
        serviceSlugs: ["celebrity-vip-bouncers", "wedding-events"],
        selectedStaffIds: [STAFF_1],
      }),
    );
    expect(receipt.referenceNumber).toBe("SB-BKG-001001");
    expect(mocks.tx.booking.create).toHaveBeenCalledTimes(1);
  });

  it("rejects Consultancy staff not linked to any selected service without creating a booking", async () => {
    mocks.tx.service.findMany.mockResolvedValue([
      { id: SVC_A, slug: "celebrity-vip-bouncers", name: "Celebrity & VIP Bouncers" },
    ]);
    mocks.tx.staffProfile.findMany.mockResolvedValue([
      {
        id: STAFF_1,
        displayName: "Unrelated Officer",
        consultancyPriceInr: 4500,
        services: [], // not linked to SVC_A
      },
    ]);

    await expect(
      bookingRepository.create(baseRecord({ selectedStaffIds: [STAFF_1] })),
    ).rejects.toBeInstanceOf(AppError);
    expect(mocks.tx.booking.create).not.toHaveBeenCalled();
  });

  it("rejects inactive or unavailable Consultancy staff", async () => {
    mocks.tx.service.findMany.mockResolvedValue([
      { id: SVC_A, slug: "celebrity-vip-bouncers", name: "Celebrity & VIP Bouncers" },
    ]);
    mocks.tx.staffProfile.findMany.mockResolvedValue([]);

    await expect(
      bookingRepository.create(baseRecord({ selectedStaffIds: [STAFF_1] })),
    ).rejects.toBeInstanceOf(AppError);
    expect(mocks.tx.booking.create).not.toHaveBeenCalled();
  });

  it("allows Package linked to at least one selected service and rejects unrelated or inactive packages", async () => {
    mocks.tx.service.findMany.mockResolvedValue([
      { id: SVC_A, slug: "celebrity-vip-bouncers", name: "Celebrity & VIP Bouncers" },
      { id: SVC_B, slug: "wedding-events", name: "Wedding Events" },
    ]);
    mocks.tx.servicePackage.findMany.mockResolvedValueOnce([
      {
        id: PKG_1,
        name: "Gold",
        priceInr: 12000,
        includedServices: [{ serviceId: SVC_B }],
      },
    ]);

    const ok = await bookingRepository.create(
      baseRecord({
        bookingModel: "PACKAGE",
        serviceSlugs: ["celebrity-vip-bouncers", "wedding-events"],
        selectedPackages: [{ packageId: PKG_1, quantity: 1 }],
      }),
    );
    expect(ok.referenceNumber).toBe("SB-BKG-001001");

    // Unrelated package
    mocks.tx.servicePackage.findMany.mockResolvedValueOnce([
      {
        id: PKG_1,
        name: "Unrelated Pkg",
        priceInr: 12000,
        includedServices: [],
      },
    ]);
    await expect(
      bookingRepository.create(
        baseRecord({
          bookingModel: "PACKAGE",
          serviceSlugs: ["celebrity-vip-bouncers"],
          selectedPackages: [{ packageId: PKG_1, quantity: 1 }],
        }),
      ),
    ).rejects.toBeInstanceOf(AppError);

    // Inactive package
    mocks.tx.servicePackage.findMany.mockResolvedValueOnce([]);
    await expect(
      bookingRepository.create(
        baseRecord({
          bookingModel: "PACKAGE",
          serviceSlugs: ["celebrity-vip-bouncers"],
          selectedPackages: [{ packageId: PKG_1, quantity: 1 }],
        }),
      ),
    ).rejects.toBeInstanceOf(AppError);

    expect(mocks.tx.booking.create).toHaveBeenCalledTimes(1);
  });
});
