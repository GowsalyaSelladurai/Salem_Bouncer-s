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
