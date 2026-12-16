import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  InvalidBookingIntervalError,
  intervalsOverlap,
  parseAvailabilityInterval,
  parseBookingEventInterval,
  parseTimeTo24Hour,
} from "@/lib/booking-interval";
import { AppError, forbidden } from "@/server/lib/errors";
import { parseAdminAvailabilityCreate } from "@/server/modules/availability/availability.admin.schema";
import {
  parseAdminAssignStaff,
  parseAdminReplaceStaff,
} from "@/server/modules/assignments/assignment.admin.schema";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  assertAllowedOrigin: vi.fn(),
  listAvailability: vi.fn(),
  createAvailability: vi.fn(),
  updateAvailability: vi.fn(),
  cancelAvailability: vi.fn(),
  checkBookingAvailability: vi.fn(),
  listAssignments: vi.fn(),
  assignStaff: vi.fn(),
  replaceStaff: vi.fn(),
}));

vi.mock("@/server/auth/admin-guard", () => ({
  requireAdmin: mocks.requireAdmin,
}));

vi.mock("@/server/lib/request-guards", () => ({
  assertAllowedOrigin: mocks.assertAllowedOrigin,
}));

vi.mock("@/server/modules/availability/availability.admin.service", () => ({
  availabilityAdminService: {
    listAvailability: mocks.listAvailability,
    createAvailability: mocks.createAvailability,
    updateAvailability: mocks.updateAvailability,
    cancelAvailability: mocks.cancelAvailability,
  },
}));

vi.mock("@/server/modules/assignments/assignment.admin.service", () => ({
  assignmentAdminService: {
    checkBookingAvailability: mocks.checkBookingAvailability,
    listAssignments: mocks.listAssignments,
    assignStaff: mocks.assignStaff,
    replaceStaff: mocks.replaceStaff,
  },
}));

import { GET as availListRoute, POST as availCreateRoute } from "@/app/api/admin/availability/route";
import {
  PATCH as availUpdateRoute,
  DELETE as availDeleteRoute,
} from "@/app/api/admin/availability/[id]/route";
import { GET as bookingAvailRoute } from "@/app/api/admin/bookings/[id]/availability/route";
import {
  GET as assignListRoute,
  POST as assignCreateRoute,
} from "@/app/api/admin/bookings/[id]/assignments/route";
import { POST as assignReplaceRoute } from "@/app/api/admin/bookings/[id]/assignments/replace/route";

const SAMPLE_ID = "550e8400-e29b-41d4-a716-446655440000";
const STAFF_ID = "550e8400-e29b-41d4-a716-446655440001";
const STAFF_ID_2 = "550e8400-e29b-41d4-a716-446655440002";

describe("IST interval & Stage 3 schemas", () => {
  it("parses 12h and 24h times and computes IST booking intervals accurately", () => {
    expect(parseTimeTo24Hour("6:30 PM")).toEqual({ hh: 18, mm: 30 });
    expect(parseTimeTo24Hour("09:15")).toEqual({ hh: 9, mm: 15 });

    const single = parseBookingEventInterval({
      eventDate: new Date("2027-03-10T00:00:00.000Z"),
      endDate: null,
      startTime: "18:00",
      durationLabel: "4 hours",
    });
    expect(single.isMultiDay).toBe(false);
    expect(single.startAt.toISOString()).toBe("2027-03-10T12:30:00.000Z"); // 18:00 IST = 12:30 UTC
    expect(single.endAt.toISOString()).toBe("2027-03-10T16:30:00.000Z");

    const multi = parseBookingEventInterval({
      eventDate: new Date("2027-03-10T00:00:00.000Z"),
      endDate: new Date("2027-03-12T00:00:00.000Z"),
      startTime: "09:00",
      durationLabel: "Multiple days",
    });
    expect(multi.isMultiDay).toBe(true);
    expect(multi.startAt.toISOString()).toBe("2027-03-10T03:30:00.000Z"); // 09:00 IST
    expect(multi.endAt.toISOString()).toBe("2027-03-12T18:30:00.000Z"); // 00:00 IST on 2027-03-13

    const midnightCrossing = parseBookingEventInterval({
      eventDate: new Date("2027-03-10T00:00:00.000Z"),
      endDate: null,
      startTime: "22:00",
      durationLabel: "4 hours",
    });
    expect(midnightCrossing.startAt.toISOString()).toBe("2027-03-10T16:30:00.000Z");
    expect(midnightCrossing.endAt.toISOString()).toBe("2027-03-10T20:30:00.000Z");

    expect(() =>
      parseBookingEventInterval({
        eventDate: new Date("2027-03-10T00:00:00.000Z"),
        endDate: null,
        startTime: "evening",
        durationLabel: "4 hours",
      }),
    ).toThrowError(InvalidBookingIntervalError);

    expect(() =>
      parseBookingEventInterval({
        eventDate: new Date("2027-03-10T00:00:00.000Z"),
        endDate: null,
        startTime: "18:00",
        durationLabel: "Multiple days",
      }),
    ).toThrowError(InvalidBookingIntervalError);
  });

  it("detects overlapping vs touching intervals correctly", () => {
    const a1 = parseAvailabilityInterval({
      date: "2027-03-10",
      isFullDay: false,
      startTime: "09:00",
      endTime: "13:00",
    });
    const touching = parseAvailabilityInterval({
      date: "2027-03-10",
      isFullDay: false,
      startTime: "13:00",
      endTime: "17:00",
    });
    const overlapping = parseAvailabilityInterval({
      date: "2027-03-10",
      isFullDay: false,
      startTime: "12:00",
      endTime: "15:00",
    });

    expect(intervalsOverlap(a1.startAt, a1.endAt, touching.startAt, touching.endAt)).toBe(false);
    expect(intervalsOverlap(a1.startAt, a1.endAt, overlapping.startAt, overlapping.endAt)).toBe(true);
  });

  it("validates availability and rejects invalid date/time ranges", () => {
    const fullDay = parseAdminAvailabilityCreate({
      staffProfileId: STAFF_ID,
      date: "2027-03-15",
      isFullDay: true,
      reason: "Personal commitment",
    });
    expect(fullDay.isFullDay).toBe(true);

    expect(() =>
      parseAdminAvailabilityCreate({
        staffProfileId: STAFF_ID,
        date: "2027-03-15",
        isFullDay: false,
        startTime: "18:00",
        endTime: "14:00",
      }),
    ).toThrowError(AppError);

    expect(() =>
      parseAdminAvailabilityCreate({
        staffProfileId: STAFF_ID,
        date: "2027-03-15",
        endDate: "2027-03-14",
        isFullDay: true,
      }),
    ).toThrowError(AppError);
  });

  it("validates assign and replace staff schemas", () => {
    const assign = parseAdminAssignStaff({
      staffIds: [STAFF_ID, STAFF_ID_2],
      markStaffAssigned: true,
    });
    expect(assign.staffIds).toHaveLength(2);

    const replace = parseAdminReplaceStaff({
      assignmentId: SAMPLE_ID,
      replacementStaffId: STAFF_ID_2,
      reason: "Medical emergency",
    });
    expect(replace.reason).toBe("Medical emergency");
  });
});

describe("Stage 3 admin routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({ adminId: "admin-1" });
    mocks.assertAllowedOrigin.mockReturnValue(undefined);
    mocks.listAvailability.mockResolvedValue({ items: [], staffOptions: [] });
    mocks.createAvailability.mockResolvedValue({ id: SAMPLE_ID });
    mocks.updateAvailability.mockResolvedValue({ id: SAMPLE_ID });
    mocks.cancelAvailability.mockResolvedValue({ id: SAMPLE_ID, isActive: false });
    mocks.checkBookingAvailability.mockResolvedValue({ bookingId: SAMPLE_ID, staff: [] });
    mocks.listAssignments.mockResolvedValue({ bookingId: SAMPLE_ID, activeAssignments: [], historyAssignments: [] });
    mocks.assignStaff.mockResolvedValue({ bookingId: SAMPLE_ID, activeAssignments: [], historyAssignments: [] });
    mocks.replaceStaff.mockResolvedValue({ bookingId: SAMPLE_ID, activeAssignments: [], historyAssignments: [] });
  });

  it("enforces fail-closed real requireAdmin guard on all Stage 3 endpoints", async () => {
    const actualGuard = await vi.importActual<typeof import("@/server/auth/admin-guard")>(
      "@/server/auth/admin-guard",
    );
    mocks.requireAdmin.mockImplementation(actualGuard.requireAdmin);

    expect((await availListRoute(new NextRequest("http://localhost/api/admin/availability"))).status).toBe(401);
    expect(
      (
        await availCreateRoute(
          new NextRequest("http://localhost/api/admin/availability", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({}),
          }),
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await availUpdateRoute(
          new NextRequest(`http://localhost/api/admin/availability/${SAMPLE_ID}`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ isActive: false }),
          }),
          { params: Promise.resolve({ id: SAMPLE_ID }) },
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await availDeleteRoute(
          new NextRequest(`http://localhost/api/admin/availability/${SAMPLE_ID}`, { method: "DELETE" }),
          { params: Promise.resolve({ id: SAMPLE_ID }) },
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await bookingAvailRoute(
          new NextRequest(`http://localhost/api/admin/bookings/${SAMPLE_ID}/availability`),
          { params: Promise.resolve({ id: SAMPLE_ID }) },
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await assignListRoute(
          new NextRequest(`http://localhost/api/admin/bookings/${SAMPLE_ID}/assignments`),
          { params: Promise.resolve({ id: SAMPLE_ID }) },
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await assignCreateRoute(
          new NextRequest(`http://localhost/api/admin/bookings/${SAMPLE_ID}/assignments`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({}),
          }),
          { params: Promise.resolve({ id: SAMPLE_ID }) },
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await assignReplaceRoute(
          new NextRequest(`http://localhost/api/admin/bookings/${SAMPLE_ID}/assignments/replace`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({}),
          }),
          { params: Promise.resolve({ id: SAMPLE_ID }) },
        )
      ).status,
    ).toBe(401);
  });

  it("enforces origin guard (403) and returns 200/201 when authorized", async () => {
    mocks.assertAllowedOrigin.mockImplementationOnce(() => {
      throw forbidden();
    });
    const forbiddenRes = await assignCreateRoute(
      new NextRequest(`http://localhost/api/admin/bookings/${SAMPLE_ID}/assignments`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "https://evil.example" },
        body: JSON.stringify({ staffIds: [STAFF_ID] }),
      }),
      { params: Promise.resolve({ id: SAMPLE_ID }) },
    );
    expect(forbiddenRes.status).toBe(403);

    const okAvail = await bookingAvailRoute(
      new NextRequest(`http://localhost/api/admin/bookings/${SAMPLE_ID}/availability`),
      { params: Promise.resolve({ id: SAMPLE_ID }) },
    );
    expect(okAvail.status).toBe(200);
  });
});

describe("booking & assignment repository workflows", () => {
  const EVENT_DATE = new Date("2027-06-15T00:00:00.000Z");

  function createMockPrisma() {
    const tx = {
      booking: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      staffProfile: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
      },
      staffUnavailability: {
        findFirst: vi.fn().mockResolvedValue(null),
        findMany: vi.fn().mockResolvedValue([]),
      },
      bookingAssignment: {
        findMany: vi.fn().mockResolvedValue([]),
        findFirst: vi.fn().mockResolvedValue(null),
        createMany: vi.fn().mockResolvedValue({ count: 1 }),
        create: vi.fn().mockResolvedValue({ id: "asg-new" }),
        update: vi.fn().mockResolvedValue({ id: "asg-old", status: "REPLACED" }),
        count: vi.fn().mockResolvedValue(1),
      },
      $queryRaw: vi.fn().mockResolvedValue([]),
    };
    const prisma = {
      booking: {
        findUnique: vi.fn(),
      },
      $transaction: vi.fn(async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx)),
    };
    return { prisma, tx };
  }

  it("auto-assigns customer-selected consultancy staff on confirmation", async () => {
    vi.resetModules();
    const { prisma, tx } = createMockPrisma();
    vi.doMock("@/server/db/prisma", () => ({ prisma }));

    tx.booking.findUnique.mockResolvedValue({
      id: SAMPLE_ID,
      status: "PENDING",
      bookingModel: "CONSULTANCY",
      eventDate: EVENT_DATE,
      endDate: null,
      startTime: "18:00",
      durationLabel: "4 hours",
      staffSelections: [{ staffProfileId: STAFF_ID }],
      packageSelections: [],
      assignments: [],
    });
    tx.staffProfile.findMany.mockResolvedValue([
      { id: STAFF_ID, displayName: "Arjun K.", isActive: true },
    ]);
    tx.booking.update.mockResolvedValue({ id: SAMPLE_ID, status: "CONFIRMED" });

    const { bookingRepository } = await import("@/server/modules/bookings/booking.repository");
    const updated = await bookingRepository.updateStatusForAdmin({
      id: SAMPLE_ID,
      toStatus: "CONFIRMED",
      changedBy: "admin-1",
    });

    expect(updated?.status).toBe("CONFIRMED");
    expect(tx.bookingAssignment.createMany).toHaveBeenCalledTimes(1);
    expect(tx.bookingAssignment.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: [
          expect.objectContaining({
            bookingId: SAMPLE_ID,
            staffProfileId: STAFF_ID,
            status: "ACTIVE",
            assignedBy: "admin-1",
          }),
        ],
      }),
    );
  });

  it("auto-assigns package-included staff on confirmation and rejects inactive included staff atomically", async () => {
    vi.resetModules();
    const { prisma, tx } = createMockPrisma();
    vi.doMock("@/server/db/prisma", () => ({ prisma }));

    tx.booking.findUnique.mockResolvedValueOnce({
      id: SAMPLE_ID,
      status: "PENDING",
      bookingModel: "PACKAGE",
      eventDate: EVENT_DATE,
      endDate: null,
      startTime: "18:00",
      durationLabel: "4 hours",
      staffSelections: [],
      packageSelections: [
        {
          package: {
            includedStaff: [{ staffProfileId: STAFF_ID }, { staffProfileId: STAFF_ID_2 }],
          },
        },
      ],
      assignments: [],
    });
    tx.staffProfile.findMany.mockResolvedValueOnce([
      { id: STAFF_ID, displayName: "Arjun K.", isActive: true },
      { id: STAFF_ID_2, displayName: "Vikram S.", isActive: true },
    ]);
    tx.booking.update.mockResolvedValueOnce({ id: SAMPLE_ID, status: "CONFIRMED" });

    const { bookingRepository } = await import("@/server/modules/bookings/booking.repository");
    await bookingRepository.updateStatusForAdmin({
      id: SAMPLE_ID,
      toStatus: "CONFIRMED",
      changedBy: "admin-1",
    });

    expect(tx.bookingAssignment.createMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.arrayContaining([
          expect.objectContaining({ staffProfileId: STAFF_ID, status: "ACTIVE" }),
          expect.objectContaining({ staffProfileId: STAFF_ID_2, status: "ACTIVE" }),
        ]),
      }),
    );

    // Inactive package-included staff must fail confirmation atomically without partial assignments
    vi.clearAllMocks();
    tx.booking.findUnique.mockResolvedValueOnce({
      id: SAMPLE_ID,
      status: "PENDING",
      bookingModel: "PACKAGE",
      eventDate: EVENT_DATE,
      endDate: null,
      startTime: "18:00",
      durationLabel: "4 hours",
      staffSelections: [],
      packageSelections: [
        {
          package: {
            includedStaff: [{ staffProfileId: STAFF_ID }, { staffProfileId: STAFF_ID_2 }],
          },
        },
      ],
      assignments: [],
    });
    tx.staffProfile.findMany.mockResolvedValueOnce([
      { id: STAFF_ID, displayName: "Arjun K.", isActive: true },
      { id: STAFF_ID_2, displayName: "Vikram S.", isActive: false },
    ]);

    await expect(
      bookingRepository.updateStatusForAdmin({
        id: SAMPLE_ID,
        toStatus: "CONFIRMED",
        changedBy: "admin-1",
      }),
    ).rejects.toMatchObject({ status: 422 });
    expect(tx.bookingAssignment.createMany).not.toHaveBeenCalled();
    expect(tx.booking.update).not.toHaveBeenCalled();
  });

  it("computes assignment counts accurately and supports manual assignment & replacement with history", async () => {
    vi.resetModules();
    const { prisma, tx } = createMockPrisma();
    vi.doMock("@/server/db/prisma", () => ({ prisma }));

    const { assignmentRepository } = await import("@/server/modules/assignments/assignment.repository");

    // 1. Package booking required count respects package included staff (2) even if booking.staffCount is 1
    prisma.booking.findUnique.mockResolvedValueOnce({
      id: SAMPLE_ID,
      referenceNumber: "SB-BKG-000100",
      bookingModel: "PACKAGE",
      status: "CONFIRMED",
      staffCount: 1,
      packageSelections: [
        {
          quantity: 1,
          package: {
            includedStaffCount: 2,
            includedStaff: [{ staffProfileId: STAFF_ID }, { staffProfileId: STAFF_ID_2 }],
          },
        },
      ],
      assignments: [],
    });
    const pkgAssignments = await assignmentRepository.listBookingAssignments(SAMPLE_ID);
    expect(pkgAssignments?.staffCount).toBe(2);

    // 2. Manual admin assignment succeeds for active, service-compatible, available bouncer
    tx.booking.findUnique
      .mockResolvedValueOnce({
        id: SAMPLE_ID,
        referenceNumber: "SB-BKG-000100",
        bookingModel: "CONSULTANCY",
        status: "CONFIRMED",
        staffCount: 1,
        eventDate: EVENT_DATE,
        endDate: null,
        startTime: "18:00",
        durationLabel: "4 hours",
        services: [{ serviceId: "svc-1" }],
        packageSelections: [],
      })
      .mockResolvedValueOnce({
        id: SAMPLE_ID,
        referenceNumber: "SB-BKG-000100",
        status: "CONFIRMED",
        staffCount: 1,
        assignments: [
          {
            id: "asg-new",
            bookingId: SAMPLE_ID,
            staffProfileId: STAFF_ID,
            status: "ACTIVE",
            eventStartAt: EVENT_DATE,
            eventEndAt: EVENT_DATE,
            assignedBy: "admin-1",
            notes: null,
            assignedAt: EVENT_DATE,
            replacedByAssignmentId: null,
            replacedAt: null,
            replacementReason: null,
            replacedBy: null,
            staffProfile: { code: "SB-01", displayName: "Arjun K.", photoUrl: null, specialization: "VIP" },
          },
        ],
      });
    tx.staffProfile.findMany.mockResolvedValueOnce([
      { id: STAFF_ID, displayName: "Arjun K.", isActive: true, services: [{ serviceId: "svc-1" }] },
    ]);
    tx.bookingAssignment.findMany
      .mockResolvedValueOnce([]) // existingSameBooking
      .mockResolvedValueOnce([]); // otherAssignments

    const assigned = await assignmentRepository.assignStaffToBooking({
      bookingId: SAMPLE_ID,
      staffIds: [STAFF_ID],
      markStaffAssigned: false,
      adminId: "admin-1",
    });
    expect(tx.bookingAssignment.create).toHaveBeenCalledTimes(1);
    expect(assigned.assignments).toHaveLength(1);

    // 3. Rejects inactive bouncer without creating partial assignments
    vi.clearAllMocks();
    tx.booking.findUnique.mockResolvedValueOnce({
      id: SAMPLE_ID,
      referenceNumber: "SB-BKG-000100",
      bookingModel: "CONSULTANCY",
      status: "CONFIRMED",
      staffCount: 1,
      eventDate: EVENT_DATE,
      endDate: null,
      startTime: "18:00",
      durationLabel: "4 hours",
      services: [{ serviceId: "svc-1" }],
      packageSelections: [],
    });
    tx.staffProfile.findMany.mockResolvedValueOnce([
      { id: STAFF_ID_2, displayName: "Inactive Staff", isActive: false, services: [{ serviceId: "svc-1" }] },
    ]);
    await expect(
      assignmentRepository.assignStaffToBooking({
        bookingId: SAMPLE_ID,
        staffIds: [STAFF_ID_2],
        markStaffAssigned: false,
        adminId: "admin-1",
      }),
    ).rejects.toMatchObject({ status: 422 });
    expect(tx.bookingAssignment.create).not.toHaveBeenCalled();

    // 4. Rejects overlapping assigned bouncer without creating partial assignments
    vi.clearAllMocks();
    tx.booking.findUnique.mockResolvedValueOnce({
      id: SAMPLE_ID,
      referenceNumber: "SB-BKG-000100",
      bookingModel: "CONSULTANCY",
      status: "CONFIRMED",
      staffCount: 1,
      eventDate: EVENT_DATE,
      endDate: null,
      startTime: "18:00",
      durationLabel: "4 hours",
      services: [{ serviceId: "svc-1" }],
      packageSelections: [],
    });
    tx.staffProfile.findMany.mockResolvedValueOnce([
      { id: STAFF_ID_2, displayName: "Vikram S.", isActive: true, services: [{ serviceId: "svc-1" }] },
    ]);
    tx.bookingAssignment.findMany
      .mockResolvedValueOnce([]) // existingSameBooking
      .mockResolvedValueOnce([
        {
          eventStartAt: new Date("2027-06-15T12:30:00.000Z"), // 18:00 IST
          eventEndAt: new Date("2027-06-15T16:30:00.000Z"),   // 22:00 IST
          staffProfile: { displayName: "Vikram S." },
          booking: { referenceNumber: "SB-BKG-000099", eventDate: EVENT_DATE, endDate: null, startTime: "18:00", durationLabel: "4 hours" },
        },
      ]);
    await expect(
      assignmentRepository.assignStaffToBooking({
        bookingId: SAMPLE_ID,
        staffIds: [STAFF_ID_2],
        markStaffAssigned: false,
        adminId: "admin-1",
      }),
    ).rejects.toMatchObject({ status: 422 });
    expect(tx.bookingAssignment.create).not.toHaveBeenCalled();

    // 5. Replace marks old assignment REPLACED and creates new ACTIVE assignment in one transaction
    vi.clearAllMocks();
    tx.booking.findUnique
      .mockResolvedValueOnce({
        id: SAMPLE_ID,
        status: "CONFIRMED",
        eventDate: EVENT_DATE,
        endDate: null,
        startTime: "18:00",
        durationLabel: "4 hours",
        services: [{ serviceId: "svc-1" }],
      })
      .mockResolvedValueOnce({
        id: SAMPLE_ID,
        referenceNumber: "SB-BKG-000100",
        status: "CONFIRMED",
        staffCount: 1,
        assignments: [
          {
            id: "asg-new",
            bookingId: SAMPLE_ID,
            staffProfileId: STAFF_ID_2,
            status: "ACTIVE",
            eventStartAt: EVENT_DATE,
            eventEndAt: EVENT_DATE,
            assignedBy: "admin-1",
            notes: "Replacement: Unavailable",
            assignedAt: EVENT_DATE,
            replacedByAssignmentId: null,
            replacedAt: null,
            replacementReason: null,
            replacedBy: null,
            staffProfile: { code: "SB-02", displayName: "Vikram S.", photoUrl: null, specialization: "VIP" },
          },
          {
            id: "asg-old",
            bookingId: SAMPLE_ID,
            staffProfileId: STAFF_ID,
            status: "REPLACED",
            eventStartAt: EVENT_DATE,
            eventEndAt: EVENT_DATE,
            assignedBy: "admin-1",
            notes: null,
            assignedAt: EVENT_DATE,
            replacedByAssignmentId: "asg-new",
            replacedAt: EVENT_DATE,
            replacementReason: "Unavailable",
            replacedBy: "admin-1",
            staffProfile: { code: "SB-01", displayName: "Arjun K.", photoUrl: null, specialization: "VIP" },
          },
        ],
      });
    tx.bookingAssignment.findFirst
      .mockResolvedValueOnce({ id: "asg-old", staffProfileId: STAFF_ID, status: "ACTIVE" })
      .mockResolvedValueOnce(null); // not already assigned
    tx.staffProfile.findUnique.mockResolvedValueOnce({
      id: STAFF_ID_2,
      displayName: "Vikram S.",
      isActive: true,
      services: [{ serviceId: "svc-1" }],
    });
    tx.bookingAssignment.findMany.mockResolvedValueOnce([]); // otherAssignments

    const replaced = await assignmentRepository.replaceBookingAssignment({
      bookingId: SAMPLE_ID,
      assignmentId: "asg-old",
      replacementStaffId: STAFF_ID_2,
      reason: "Unavailable",
      adminId: "admin-1",
    });

    expect(tx.bookingAssignment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ staffProfileId: STAFF_ID_2, status: "ACTIVE" }),
      }),
    );
    expect(tx.bookingAssignment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "asg-old" },
        data: expect.objectContaining({ status: "REPLACED", replacedByAssignmentId: "asg-new" }),
      }),
    );
    expect(replaced.assignments.some((a) => a.status === "REPLACED")).toBe(true);
    expect(replaced.assignments.some((a) => a.status === "ACTIVE" && a.staffProfileId === STAFF_ID_2)).toBe(true);
  });
});
