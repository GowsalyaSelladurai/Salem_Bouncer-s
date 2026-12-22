import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getBookingCustomerGroupKey,
  groupAdminBookingsByCustomer,
  isBookingEligibleForStaffAssignment,
  normalizeBookingCustomerEmail,
  normalizeBookingCustomerPhone,
} from "@/lib/admin-booking-grouping";
import type { AdminBookingSummary } from "@/types/booking-api";

const mocks = vi.hoisted(() => ({
  assignStaffToBooking: vi.fn(),
}));

vi.mock("@/server/modules/assignments/assignment.repository", () => ({
  assignmentRepository: {
    checkBookingAvailability: vi.fn(),
    listBookingAssignments: vi.fn(),
    assignStaffToBooking: mocks.assignStaffToBooking,
    replaceBookingAssignment: vi.fn(),
  },
}));

import { assignmentAdminService } from "@/server/modules/assignments/assignment.admin.service";

const log = { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(), child: vi.fn() };

function makeSummary(overrides: Partial<AdminBookingSummary> = {}): AdminBookingSummary {
  return {
    id: "550e8400-e29b-41d4-a716-446655440001",
    referenceNumber: "SB-BKG-001001",
    bookingModel: "CONSULTANCY",
    status: "PENDING",
    statusUpdatedAt: "2026-12-20T10:00:00.000Z",
    submittedAt: "2026-12-20T09:00:00.000Z",
    fullName: "Arjun Kumar",
    normalizedPhone: "+919876543210",
    email: "arjun@example.com",
    eventType: "Corporate Gala",
    eventDate: "2026-12-28",
    endDate: null,
    startTime: "18:00",
    durationLabel: "6 hours",
    venue: "Salem Trade Centre",
    staffCount: 2,
    quotedAmountInr: null,
    servicesSummary: ["VIP Protection"],
    selectedPackageSummary: [],
    selectedStaffSummary: ["Vikram Singh"],
    notificationStatus: "SENT",
    notificationAttempts: 1,
    ...overrides,
  };
}

describe("Admin Bookings – Assign Staff & Customer Grouping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Assign Staff eligibility", () => {
    it("is visible for all active/non-terminal booking statuses", () => {
      expect(isBookingEligibleForStaffAssignment("PENDING")).toBe(true);
      expect(isBookingEligibleForStaffAssignment("UNDER_REVIEW")).toBe(true);
      expect(isBookingEligibleForStaffAssignment("QUOTATION_SHARED")).toBe(true);
      expect(isBookingEligibleForStaffAssignment("CONFIRMED")).toBe(true);
      expect(isBookingEligibleForStaffAssignment("STAFF_ASSIGNED")).toBe(true);
    });

    it("is hidden for CANCELLED and COMPLETED bookings", () => {
      expect(isBookingEligibleForStaffAssignment("CANCELLED")).toBe(false);
      expect(isBookingEligibleForStaffAssignment("COMPLETED")).toBe(false);
    });

    it("saves staff assignment only against the selected booking ID", async () => {
      const bookingAId = "550e8400-e29b-41d4-a716-446655440011";
      const bookingBId = "550e8400-e29b-41d4-a716-446655440012";
      const staffId = "550e8400-e29b-41d4-a716-446655440099";

      mocks.assignStaffToBooking.mockResolvedValueOnce({
        id: bookingBId,
        referenceNumber: "SB-BKG-001012",
        status: "STAFF_ASSIGNED",
        staffCount: 1,
        assignments: [
          {
            id: "assign-1",
            bookingId: bookingBId,
            staffProfileId: staffId,
            status: "ACTIVE",
            eventStartAt: new Date("2026-12-28T12:30:00.000Z"),
            eventEndAt: new Date("2026-12-28T18:30:00.000Z"),
            assignedBy: "admin-1",
            notes: null,
            assignedAt: new Date("2026-12-21T10:00:00.000Z"),
            replacedByAssignmentId: null,
            replacedAt: null,
            replacementReason: null,
            replacedBy: null,
            staffProfile: {
              code: "SB-001",
              displayName: "Vikram Singh",
              photoUrl: null,
              specialization: "VIP Protection",
            },
          },
        ],
      });

      const result = await assignmentAdminService.assignStaff(
        bookingBId,
        { staffIds: [staffId], markStaffAssigned: true },
        { adminId: "admin-1" } as never,
        log as never,
      );

      expect(result.bookingId).toBe(bookingBId);
      expect(mocks.assignStaffToBooking).toHaveBeenCalledTimes(1);
      expect(mocks.assignStaffToBooking).toHaveBeenCalledWith(
        expect.objectContaining({ bookingId: bookingBId, staffIds: [staffId] }),
      );
      expect(mocks.assignStaffToBooking).not.toHaveBeenCalledWith(
        expect.objectContaining({ bookingId: bookingAId }),
      );
    });
  });

  describe("Customer grouping by normalized phone + email", () => {
    it("normalizes phone and email consistently", () => {
      expect(normalizeBookingCustomerPhone(" +91 98765-43210 ")).toBe("+919876543210");
      expect(normalizeBookingCustomerEmail("  ARJUN@Example.COM ")).toBe("arjun@example.com");
    });

    it("groups bookings when both normalized phone and email match", () => {
      const bookingA = makeSummary({
        id: "booking-a",
        referenceNumber: "SB-BKG-001001",
        status: "CANCELLED",
        normalizedPhone: "+919876543210",
        email: "arjun@example.com",
        quotedAmountInr: null,
      });
      const bookingB = makeSummary({
        id: "booking-b",
        referenceNumber: "SB-BKG-001002",
        status: "QUOTATION_SHARED",
        normalizedPhone: " +91 98765-43210 ",
        email: " ARJUN@EXAMPLE.COM ",
        quotedAmountInr: 15000,
      });

      const groups = groupAdminBookingsByCustomer([bookingA, bookingB]);
      expect(groups).toHaveLength(1);
      expect(groups[0].bookingCount).toBe(2);
      expect(groups[0].bookings).toHaveLength(2);
      expect(groups[0].bookings[0].id).toBe("booking-a");
      expect(groups[0].bookings[0].status).toBe("CANCELLED");
      expect(isBookingEligibleForStaffAssignment(groups[0].bookings[0].status)).toBe(false);
      expect(groups[0].bookings[1].id).toBe("booking-b");
      expect(groups[0].bookings[1].status).toBe("QUOTATION_SHARED");
      expect(groups[0].bookings[1].quotedAmountInr).toBe(15000);
      expect(isBookingEligibleForStaffAssignment(groups[0].bookings[1].status)).toBe(true);
    });

    it("does not group bookings with different phone numbers even if name and email match", () => {
      const b1 = makeSummary({ id: "b1", normalizedPhone: "+919876543210", email: "arjun@example.com" });
      const b2 = makeSummary({ id: "b2", normalizedPhone: "+919876543211", email: "arjun@example.com" });

      const groups = groupAdminBookingsByCustomer([b1, b2]);
      expect(groups).toHaveLength(2);
      expect(groups[0].bookings).toHaveLength(1);
      expect(groups[1].bookings).toHaveLength(1);
    });

    it("does not group bookings with different email addresses even if name and phone match", () => {
      const b1 = makeSummary({ id: "b1", normalizedPhone: "+919876543210", email: "arjun1@example.com" });
      const b2 = makeSummary({ id: "b2", normalizedPhone: "+919876543210", email: "arjun2@example.com" });

      const groups = groupAdminBookingsByCustomer([b1, b2]);
      expect(groups).toHaveLength(2);
      expect(groups[0].bookings).toHaveLength(1);
      expect(groups[1].bookings).toHaveLength(1);
    });

    it("does not accidentally group unrelated bookings with missing phone or email", () => {
      const noPhone1 = makeSummary({ id: "b1", normalizedPhone: "", email: "same@example.com" });
      const noPhone2 = makeSummary({ id: "b2", normalizedPhone: "   ", email: "same@example.com" });
      const noEmail1 = makeSummary({ id: "b3", normalizedPhone: "+919876543210", email: "" });
      const noEmail2 = makeSummary({ id: "b4", normalizedPhone: "+919876543210", email: "  " });

      expect(getBookingCustomerGroupKey(noPhone1)).toBe("single:b1");
      expect(getBookingCustomerGroupKey(noPhone2)).toBe("single:b2");
      expect(getBookingCustomerGroupKey(noEmail1)).toBe("single:b3");
      expect(getBookingCustomerGroupKey(noEmail2)).toBe("single:b4");

      const groups = groupAdminBookingsByCustomer([noPhone1, noPhone2, noEmail1, noEmail2]);
      expect(groups).toHaveLength(4);
    });
  });
});
