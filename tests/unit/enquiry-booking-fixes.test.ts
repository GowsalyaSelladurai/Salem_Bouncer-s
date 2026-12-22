import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  assertAllowedOrigin: vi.fn(),
  loadAdminNamesMap: vi.fn(),
  formatAdminDisplayName: vi.fn(),
  enquiryFindUnique: vi.fn(),
  enquiryUpdateMany: vi.fn(),
  bookingFindUnique: vi.fn(),
  bookingFindMany: vi.fn(),
  bookingCount: vi.fn(),
  bookingGroupBy: vi.fn(),
  bookingUpdate: vi.fn(),
  staffFindMany: vi.fn(),
  prismaTransaction: vi.fn(),
}));

vi.mock("@/server/auth/admin-guard", () => ({
  requireAdmin: mocks.requireAdmin,
  loadAdminNamesMap: mocks.loadAdminNamesMap,
  formatAdminDisplayName: mocks.formatAdminDisplayName,
}));

vi.mock("@/server/lib/request-guards", () => ({
  assertAllowedOrigin: mocks.assertAllowedOrigin,
}));

vi.mock("@/server/db/prisma", () => ({
  prisma: {
    $transaction: mocks.prismaTransaction,
    enquiry: {
      findUnique: mocks.enquiryFindUnique,
      updateMany: mocks.enquiryUpdateMany,
    },
    booking: {
      findUnique: mocks.bookingFindUnique,
      findMany: mocks.bookingFindMany,
      count: mocks.bookingCount,
      groupBy: mocks.bookingGroupBy,
      update: mocks.bookingUpdate,
    },
    staffProfile: {
      findMany: mocks.staffFindMany,
    },
  },
}));

import { PATCH as patchEnquiryRoute } from "@/app/api/admin/enquiries/[id]/route";
import { enquiryRepository } from "@/server/modules/enquiries/enquiry.repository";
import { bookingAdminService } from "@/server/modules/bookings/booking.admin.service";
import { assignmentRepository } from "@/server/modules/assignments/assignment.repository";

const log = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(), child: vi.fn() };
const ENQUIRY_ID = "8f14e45f-ceea-467f-a8f7-123456789abc";
const BOOKING_ID = "550e8400-e29b-41d4-a716-446655440000";

function makeBaseBookingRow(overrides: Record<string, unknown> = {}) {
  return {
    id: BOOKING_ID,
    referenceNumber: "SB-BKG-001001",
    bookingModel: "CONSULTANCY",
    status: "PENDING",
    statusUpdatedAt: new Date("2026-12-20T10:00:00.000Z"),
    submittedAt: new Date("2026-12-20T09:00:00.000Z"),
    fullName: "Arjun Kumar",
    countryIso: "IN",
    countryCallingCode: "+91",
    mobileNumber: "9876543210",
    normalizedPhone: "+919876543210",
    email: "arjun@example.com",
    eventType: "Corporate Gala",
    eventDate: new Date("2026-12-28T00:00:00.000Z"),
    endDate: null,
    startTime: "18:00",
    durationLabel: "6 hours",
    venue: "Salem Trade Centre",
    staffCount: 2,
    notes: null,
    quotedAmountInr: 15000,
    quotationNotes: "Standard terms",
    quotationSnapshot: {
      mode: "CUSTOM",
      serviceDetails: "VIP Protection",
      staffDetails: "2 staff",
      durationLabel: "6 hours",
      quotedAmountInr: 15000,
    },
    notificationStatus: "SENT",
    notificationAttempts: 1,
    notificationLastAttemptAt: new Date("2026-12-20T09:01:00.000Z"),
    notificationNextAttemptAt: null,
    notificationSentAt: new Date("2026-12-20T09:01:05.000Z"),
    notificationLastError: null,
    services: [{ id: "svc-1", serviceNameSnapshot: "VIP Protection" }],
    staffSelections: [],
    packageSelections: [],
    statusHistory: [
      {
        id: "hist-1",
        fromStatus: null,
        toStatus: "PENDING",
        note: "Submitted",
        changedBy: "customer",
        createdAt: new Date("2026-12-20T09:00:00.000Z"),
      },
    ],
    ...overrides,
  };
}

describe("Enquiry & Booking Fixes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({ adminId: "admin-1" });
    mocks.assertAllowedOrigin.mockReturnValue(undefined);
    mocks.loadAdminNamesMap.mockResolvedValue(new Map());
    mocks.formatAdminDisplayName.mockImplementation((id: string) => id);
    mocks.prismaTransaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        enquiry: {
          findUnique: mocks.enquiryFindUnique,
          updateMany: mocks.enquiryUpdateMany,
        },
      }),
    );
  });

  describe("1. Enquiry – permanent CLOSED status", () => {
    it("rejects changing a CLOSED enquiry via repository and API with 409", async () => {
      mocks.enquiryFindUnique.mockResolvedValue({ id: ENQUIRY_ID, status: "CLOSED" });

      await expect(enquiryRepository.updateStatusForAdmin(ENQUIRY_ID, "NEW")).rejects.toMatchObject({
        status: 409,
        code: "CONFLICT",
      });
      expect(mocks.enquiryUpdateMany).not.toHaveBeenCalled();

      const res = await patchEnquiryRoute(
        new NextRequest(`http://localhost/api/admin/enquiries/${ENQUIRY_ID}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ status: "RESOLVED" }),
        }),
        { params: Promise.resolve({ id: ENQUIRY_ID }) },
      );
      expect(res.status).toBe(409);
      const body = await res.json();
      expect(body.success).toBe(false);
    });

    it("allows transitioning a non-CLOSED enquiry to CLOSED", async () => {
      const updatedRow = {
        id: ENQUIRY_ID,
        referenceNumber: "SB-ENQ-001001",
        fullName: "Arun Kumar",
        normalizedPhone: "+919876543210",
        email: "arun@example.com",
        status: "CLOSED",
        submittedAt: new Date("2026-12-11T10:00:00Z"),
        statusUpdatedAt: new Date("2026-12-12T10:00:00Z"),
        countryIso: "IN",
        countryCallingCode: "+91",
        mobileNumber: "9876543210",
        message: "Need bouncers",
        consentGiven: true,
        consentGivenAt: new Date("2026-12-11T10:00:00Z"),
        consentVersion: "2026-12-v1",
        notificationStatus: "SENT",
      };
      mocks.enquiryFindUnique
        .mockResolvedValueOnce({ id: ENQUIRY_ID, status: "RESOLVED" })
        .mockResolvedValueOnce(updatedRow);
      mocks.enquiryUpdateMany.mockResolvedValueOnce({ count: 1 });

      const result = await enquiryRepository.updateStatusForAdmin(ENQUIRY_ID, "CLOSED");
      expect(result?.status).toBe("CLOSED");
      expect(mocks.enquiryUpdateMany).toHaveBeenCalledWith({
        where: { id: ENQUIRY_ID, status: { not: "CLOSED" } },
        data: expect.objectContaining({ status: "CLOSED" }),
      });
    });
  });

  describe("2. Booking – selected package only", () => {
    it("returns only the customer-selected package details and preserves pricing", async () => {
      mocks.bookingFindUnique.mockResolvedValueOnce(
        makeBaseBookingRow({
          bookingModel: "PACKAGE",
          quotedAmountInr: 18000,
          packageSelections: [
            {
              id: "ps-1",
              packageId: "pkg-gold",
              packageNameSnapshot: "Gold Security Package",
              quantity: 1,
              unitPriceInrSnapshot: 18000,
              package: {
                id: "pkg-gold",
                code: "GOLD",
                includedStaffCount: 4,
                durationLabel: "6 hours",
                conditions: "Uniform included",
                includedServices: [{ service: { name: "VIP Protection" } }],
                includedStaff: [],
              },
            },
          ],
        }),
      );

      const detail = await bookingAdminService.getBooking(BOOKING_ID, log as never);
      expect(detail.packageSelections).toEqual([
        {
          id: "ps-1",
          packageId: "pkg-gold",
          packageCode: "GOLD",
          packageNameSnapshot: "Gold Security Package",
          quantity: 1,
          unitPriceInrSnapshot: 18000,
          includedStaffCount: 4,
          durationLabel: "6 hours",
          conditions: "Uniform included",
          includedServices: ["VIP Protection"],
        },
      ]);
    });

    it("returns an empty packageSelections list when no package was selected", async () => {
      mocks.bookingFindUnique.mockResolvedValueOnce(
        makeBaseBookingRow({ bookingModel: "PACKAGE", packageSelections: [] }),
      );

      const detail = await bookingAdminService.getBooking(BOOKING_ID, log as never);
      expect(detail.packageSelections).toEqual([]);
    });
  });

  describe("3. Booking – selected staff fetching & unavailable handling", () => {
    it("fetches matching staff records for multiple selected staff and handles inactive/missing records", async () => {
      mocks.bookingFindUnique.mockResolvedValueOnce(
        makeBaseBookingRow({
          bookingModel: "CONSULTANCY",
          staffSelections: [
            {
              id: "ss-1",
              staffProfileId: "staff-1",
              staffNameSnapshot: "Vikram Singh",
              consultancyPriceSnapshot: 3500,
              staffProfile: {
                id: "staff-1",
                code: "SB-001",
                displayName: "Vikram Singh",
                serviceCategory: "VIP",
                isActive: true,
              },
            },
            {
              id: "ss-2",
              staffProfileId: "staff-2",
              staffNameSnapshot: "Former Bouncer",
              consultancyPriceSnapshot: 3000,
              staffProfile: {
                id: "staff-2",
                code: "SB-002",
                displayName: "Former Bouncer",
                serviceCategory: "Event",
                isActive: false,
              },
            },
            {
              id: "ss-3",
              staffProfileId: "staff-3",
              staffNameSnapshot: "Deleted Staff",
              consultancyPriceSnapshot: null,
              staffProfile: null,
            },
          ],
        }),
      );

      const detail = await bookingAdminService.getBooking(BOOKING_ID, log as never);
      expect(detail.staffSelections).toEqual([
        {
          id: "ss-1",
          staffProfileId: "staff-1",
          staffNameSnapshot: "Vikram Singh",
          consultancyPriceSnapshot: 3500,
          staffCode: "SB-001",
          serviceCategory: "VIP",
          isStaffActive: true,
          isStaffMissing: false,
        },
        {
          id: "ss-2",
          staffProfileId: "staff-2",
          staffNameSnapshot: "Former Bouncer",
          consultancyPriceSnapshot: 3000,
          staffCode: "SB-002",
          serviceCategory: "Event",
          isStaffActive: false,
          isStaffMissing: false,
        },
        {
          id: "ss-3",
          staffProfileId: "staff-3",
          staffNameSnapshot: "Deleted Staff",
          consultancyPriceSnapshot: null,
          staffCode: null,
          serviceCategory: null,
          isStaffActive: false,
          isStaffMissing: true,
        },
      ]);
    });
  });

  describe("4. Cancelled bookings – hide assignment and quotation info", () => {
    it("suppresses active quotation and packageIncludedStaff in admin booking detail while preserving history", async () => {
      mocks.bookingFindUnique.mockResolvedValueOnce(
        makeBaseBookingRow({
          status: "CANCELLED",
          quotedAmountInr: 15000,
          quotationNotes: "Should be hidden",
          quotationSnapshot: {
            mode: "CUSTOM",
            serviceDetails: "VIP",
            staffDetails: "2 staff",
            durationLabel: "6 hours",
            quotedAmountInr: 15000,
          },
        }),
      );

      const detail = await bookingAdminService.getBooking(BOOKING_ID, log as never);
      expect(detail.status).toBe("CANCELLED");
      expect(detail.quotedAmountInr).toBeNull();
      expect(detail.quotationNotes).toBeNull();
      expect(detail.quotationSnapshot).toBeNull();
      expect(detail.packageIncludedStaff).toEqual([]);
      expect(detail.statusHistory).toHaveLength(1);
    });

    it("rejects staff availability checks for CANCELLED bookings", async () => {
      mocks.bookingFindUnique.mockResolvedValueOnce({
        id: BOOKING_ID,
        referenceNumber: "SB-BKG-001001",
        status: "CANCELLED",
        eventDate: new Date("2026-12-28T00:00:00.000Z"),
        endDate: null,
        startTime: "18:00",
        durationLabel: "6 hours",
        staffCount: 2,
        services: [],
        staffSelections: [],
        assignments: [],
      });

      await expect(assignmentRepository.checkBookingAvailability(BOOKING_ID)).rejects.toMatchObject({
        status: 422,
        code: "VALIDATION_ERROR",
      });
    });

    it("returns empty assignment lists for CANCELLED bookings without deleting records", async () => {
      mocks.bookingFindUnique.mockResolvedValueOnce({
        id: BOOKING_ID,
        referenceNumber: "SB-BKG-001001",
        status: "CANCELLED",
        staffCount: 2,
        assignments: [
          {
            id: "assign-1",
            bookingId: BOOKING_ID,
            staffProfileId: "staff-1",
            status: "ACTIVE",
          },
        ],
      });

      const result = await assignmentRepository.listBookingAssignments(BOOKING_ID);
      expect(result).toEqual({
        bookingId: BOOKING_ID,
        referenceNumber: "SB-BKG-001001",
        status: "CANCELLED",
        staffCount: 2,
        activeAssignments: [],
        historyAssignments: [],
      });
    });
  });

  describe("6. Admin Bookings – separate bookings from the same customer", () => {
    it("keeps two bookings from the same customer separate with independent details and quotation visibility", async () => {
      const bookingA = {
        ...makeBaseBookingRow({
          id: "550e8400-e29b-41d4-a716-446655440011",
          referenceNumber: "SB-BKG-001011",
          bookingModel: "PACKAGE",
          status: "CANCELLED",
          quotedAmountInr: 18000,
          services: [{ serviceNameSnapshot: "Event Security" }],
          packageSelections: [{ packageNameSnapshot: "Gold Package", quantity: 1 }],
          staffSelections: [],
        }),
      };
      const bookingB = {
        ...makeBaseBookingRow({
          id: "550e8400-e29b-41d4-a716-446655440012",
          referenceNumber: "SB-BKG-001012",
          bookingModel: "CONSULTANCY",
          status: "QUOTATION_SHARED",
          quotedAmountInr: 12000,
          services: [{ serviceNameSnapshot: "VIP Protection" }],
          packageSelections: [],
          staffSelections: [
            {
              staffNameSnapshot: "Vikram Singh",
              staffProfile: { displayName: "Vikram Singh" },
            },
          ],
        }),
      };

      mocks.prismaTransaction.mockResolvedValueOnce([
        [bookingA, bookingB],
        2,
        2,
        0,
        0,
        [
          { status: "CANCELLED", _count: { _all: 1 } },
          { status: "QUOTATION_SHARED", _count: { _all: 1 } },
        ],
      ]);

      const list = await bookingAdminService.listBookings(
        { page: 1, pageSize: 20 },
        log as never,
      );

      expect(list.items).toHaveLength(2);
      expect(list.items[0].id).toBe("550e8400-e29b-41d4-a716-446655440011");
      expect(list.items[0].status).toBe("CANCELLED");
      expect(list.items[0].quotedAmountInr).toBeNull();
      expect(list.items[0].selectedPackageSummary).toEqual(["Gold Package"]);

      expect(list.items[1].id).toBe("550e8400-e29b-41d4-a716-446655440012");
      expect(list.items[1].status).toBe("QUOTATION_SHARED");
      expect(list.items[1].quotedAmountInr).toBe(12000);
      expect(list.items[1].selectedStaffSummary).toEqual(["Vikram Singh"]);
    });

    it("updates status of one booking by its unique ID without affecting another booking of the same customer", async () => {
      const bookingAId = "550e8400-e29b-41d4-a716-446655440011";
      const bookingBId = "550e8400-e29b-41d4-a716-446655440012";

      mocks.prismaTransaction.mockImplementationOnce(async (cb: (tx: unknown) => Promise<unknown>) =>
        cb({
          booking: {
            findUnique: mocks.bookingFindUnique,
            update: mocks.bookingUpdate,
          },
        }),
      );

      mocks.bookingFindUnique.mockResolvedValueOnce({
        id: bookingBId,
        status: "QUOTATION_SHARED",
        bookingModel: "CONSULTANCY",
        eventDate: new Date("2026-12-28T00:00:00.000Z"),
        endDate: null,
        startTime: "18:00",
        durationLabel: "6 hours",
        staffSelections: [],
        packageSelections: [],
        assignments: [],
      });
      mocks.bookingUpdate.mockResolvedValueOnce(
        makeBaseBookingRow({
          id: bookingBId,
          referenceNumber: "SB-BKG-001012",
          status: "CANCELLED",
        }),
      );

      const updated = await bookingAdminService.updateBookingStatus(
        bookingBId,
        "CANCELLED",
        "Customer cancelled second event",
        { adminId: "admin-1" } as never,
        log as never,
      );

      expect(updated.id).toBe(bookingBId);
      expect(updated.status).toBe("CANCELLED");
      expect(mocks.bookingFindUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: bookingBId } }),
      );
      expect(mocks.bookingUpdate).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: bookingBId } }),
      );
      expect(mocks.bookingUpdate).not.toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: bookingAId } }),
      );
    });
  });
});
