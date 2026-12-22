import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/server/lib/errors";

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  getEnv: vi.fn(),
  notifFindMany: vi.fn(),
  notifCount: vi.fn(),
  notifFindUnique: vi.fn(),
  notifUpdate: vi.fn(),
  notifUpdateMany: vi.fn(),
  notifCreate: vi.fn(),
  enquiryCreate: vi.fn(),
  queryRaw: vi.fn(),
  transaction: vi.fn(),
  serviceFindMany: vi.fn(),
  bookingCreate: vi.fn(),
  staffFindFirst: vi.fn(),
  staffProfileFindFirst: vi.fn(),
  applicationFindFirst: vi.fn(),
  applicationCreate: vi.fn(),
  savePhoto: vi.fn(),
  removeApplicationFolder: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/server/auth/admin-guard", () => ({
  requireAdmin: mocks.requireAdmin,
}));

vi.mock("@/server/config/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/config/env")>();
  return { ...actual, getEnv: mocks.getEnv };
});

vi.mock("@/server/storage/photoStorage", () => ({
  savePhoto: mocks.savePhoto,
  removeApplicationFolder: mocks.removeApplicationFolder,
}));

vi.mock("@/server/db/prisma", () => {
  const tx = {
    $queryRaw: mocks.queryRaw,
    enquiry: { create: mocks.enquiryCreate },
    adminNotification: { create: mocks.notifCreate },
    service: { findMany: mocks.serviceFindMany },
    booking: { create: mocks.bookingCreate },
    staff: { findFirst: mocks.staffFindFirst },
    staffProfile: { findFirst: mocks.staffProfileFindFirst },
    application: { findFirst: mocks.applicationFindFirst, create: mocks.applicationCreate },
  };
  return {
    prisma: {
      ...tx,
      $transaction: mocks.transaction.mockImplementation(async (fn: (t: typeof tx) => unknown) => fn(tx)),
      adminNotification: {
        findMany: mocks.notifFindMany,
        count: mocks.notifCount,
        findUnique: mocks.notifFindUnique,
        update: mocks.notifUpdate,
        updateMany: mocks.notifUpdateMany,
        create: mocks.notifCreate,
      },
    },
  };
});

import { GET, PATCH } from "@/app/api/admin/notifications/route";
import { sanitizeAdminNotificationHref } from "@/server/modules/admin-notifications/admin-notification.repository";
import { enquiryRepository } from "@/server/modules/enquiries/enquiry.repository";
import { bookingRepository } from "@/server/modules/bookings/booking.repository";
import { createApplication } from "@/server/services/applicationService";

const NOTIF_ID = "550e8400-e29b-41d4-a716-446655440010";
const ADMIN_ID = "550e8400-e29b-41d4-a716-446655440001";

describe("Admin Notification Bell API & Event Creation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getEnv.mockReturnValue({
      NODE_ENV: "test",
      ALLOWED_ORIGINS: ["https://admin.salembouncers.com"],
    });
    mocks.requireAdmin.mockResolvedValue({
      adminId: ADMIN_ID,
      email: "admin@salembouncers.com",
      name: "Admin",
      role: "ADMIN",
    });
    mocks.notifFindMany.mockResolvedValue([]);
    mocks.notifCount.mockResolvedValue(0);
    mocks.notifCreate.mockResolvedValue({
      id: NOTIF_ID,
      type: "ENQUIRY_CREATED",
      title: "New enquiry",
      message: "msg",
      href: "/admin/enquiries",
      referenceNumber: "SB-ENQ-001001",
      isRead: false,
      readAt: null,
      createdAt: new Date("2026-12-21T10:00:00.000Z"),
    });
  });

  it("rejects unauthenticated GET /api/admin/notifications with 401", async () => {
    mocks.requireAdmin.mockRejectedValueOnce(new AppError("UNAUTHORIZED", 401, "Authentication required."));
    const res = await GET(new NextRequest("http://localhost/api/admin/notifications"));
    expect(res.status).toBe(401);
  });

  it("rejects unauthenticated PATCH and enforces Origin in production", async () => {
    mocks.requireAdmin.mockRejectedValueOnce(new AppError("UNAUTHORIZED", 401, "Authentication required."));
    const unauthRes = await PATCH(
      new NextRequest("http://localhost/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "markAllRead" }),
      }),
    );
    expect(unauthRes.status).toBe(401);

    mocks.getEnv.mockReturnValue({
      NODE_ENV: "production",
      ALLOWED_ORIGINS: ["https://admin.salembouncers.com"],
    });
    const missingOriginRes = await PATCH(
      new NextRequest("http://localhost/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "markAllRead" }),
      }),
    );
    expect(missingOriginRes.status).toBe(403);

    const badOriginRes = await PATCH(
      new NextRequest("http://localhost/api/admin/notifications", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          origin: "https://evil.example",
        },
        body: JSON.stringify({ action: "markAllRead" }),
      }),
    );
    expect(badOriginRes.status).toBe(403);
  });

  it("lists notifications newest-first with unreadCount and sanitizes href", async () => {
    const t2 = new Date("2026-12-21T11:00:00.000Z");
    const t1 = new Date("2026-12-21T10:00:00.000Z");
    mocks.notifFindMany.mockResolvedValue([
      {
        id: NOTIF_ID,
        type: "BOOKING_CREATED",
        title: "New booking SB-BKG-001001",
        message: "Asha requested Event.",
        href: "/admin/bookings",
        referenceNumber: "SB-BKG-001001",
        isRead: false,
        readAt: null,
        createdAt: t2,
      },
      {
        id: "550e8400-e29b-41d4-a716-446655440011",
        type: "ENQUIRY_CREATED",
        title: "Old enquiry",
        message: "Msg",
        href: "https://evil.example/phish",
        referenceNumber: "SB-ENQ-001000",
        isRead: true,
        readAt: t1,
        createdAt: t1,
      },
    ]);
    mocks.notifCount.mockResolvedValue(1);

    const res = await GET(new NextRequest("http://localhost/api/admin/notifications?limit=15"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.unreadCount).toBe(1);
    expect(body.data.notifications).toHaveLength(2);
    expect(body.data.notifications[0].id).toBe(NOTIF_ID);
    expect(body.data.notifications[1].href).toBe("/admin/dashboard");
    expect(sanitizeAdminNotificationHref("https://evil.example")).toBe("/admin/dashboard");
  });

  it("marks one notification as read, rejects invalid UUID (422), and returns 404 when missing", async () => {
    const invalidRes = await PATCH(
      new NextRequest("http://localhost/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "markRead", id: "not-a-uuid" }),
      }),
    );
    expect(invalidRes.status).toBe(422);

    mocks.notifFindUnique.mockResolvedValueOnce(null);
    const missingRes = await PATCH(
      new NextRequest("http://localhost/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "markRead", id: NOTIF_ID }),
      }),
    );
    expect(missingRes.status).toBe(404);

    mocks.notifFindUnique.mockResolvedValueOnce({
      id: NOTIF_ID,
      type: "BOOKING_CREATED",
      title: "New booking",
      message: "Msg",
      href: "/admin/bookings",
      referenceNumber: "SB-BKG-001001",
      isRead: false,
      readAt: null,
      createdAt: new Date("2026-12-21T10:00:00.000Z"),
    });
    mocks.notifUpdate.mockResolvedValueOnce({
      id: NOTIF_ID,
      type: "BOOKING_CREATED",
      title: "New booking",
      message: "Msg",
      href: "/admin/bookings",
      referenceNumber: "SB-BKG-001001",
      isRead: true,
      readAt: new Date("2026-12-21T10:05:00.000Z"),
      createdAt: new Date("2026-12-21T10:00:00.000Z"),
    });
    mocks.notifCount.mockResolvedValueOnce(0);

    const okRes = await PATCH(
      new NextRequest("http://localhost/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "markRead", id: NOTIF_ID }),
      }),
    );
    expect(okRes.status).toBe(200);
    const body = await okRes.json();
    expect(body.data.notification.isRead).toBe(true);
    expect(body.data.unreadCount).toBe(0);
  });

  it("marks all notifications as read", async () => {
    mocks.notifUpdateMany.mockResolvedValueOnce({ count: 3 });
    const res = await PATCH(
      new NextRequest("http://localhost/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "markAllRead" }),
      }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual({ updatedCount: 3, unreadCount: 0 });
  });

  it("creates an AdminNotification on enquiry creation and skips on failure", async () => {
    mocks.queryRaw.mockResolvedValue([{ n: "1001" }]);
    mocks.enquiryCreate.mockResolvedValueOnce({
      id: "enq-1",
      referenceNumber: "SB-ENQ-001001",
      submittedAt: new Date(),
    });

    await enquiryRepository.create({
      fullName: "Ravi",
      countryIso: "IN",
      countryCallingCode: "+91",
      mobileNumber: "9876543210",
      normalizedPhone: "+919876543210",
      email: "ravi@example.com",
      message: "Need security",
      consentVersion: "v1",
      idempotencyKey: "enq-key-1234567890123456",
      requestFingerprint: "a".repeat(64),
      ipHash: null,
      userAgent: null,
    });

    expect(mocks.notifCreate).toHaveBeenCalledTimes(1);
    expect(mocks.notifCreate.mock.calls[0][0].data).toMatchObject({
      type: "ENQUIRY_CREATED",
      href: "/admin/enquiries",
      referenceNumber: "SB-ENQ-001001",
    });

    vi.clearAllMocks();
    mocks.queryRaw.mockResolvedValue([{ n: "1002" }]);
    mocks.enquiryCreate.mockRejectedValueOnce(new Error("DB error"));
    await expect(
      enquiryRepository.create({
        fullName: "Ravi",
        countryIso: "IN",
        countryCallingCode: "+91",
        mobileNumber: "9876543210",
        normalizedPhone: "+919876543210",
        email: "ravi@example.com",
        message: "Need security",
        consentVersion: "v1",
        idempotencyKey: "enq-key-1234567890123457",
        requestFingerprint: "a".repeat(64),
        ipHash: null,
        userAgent: null,
      }),
    ).rejects.toThrow("DB error");
    expect(mocks.notifCreate).not.toHaveBeenCalled();
  });

  it("creates an AdminNotification on booking creation and skips on failure", async () => {
    mocks.serviceFindMany.mockResolvedValue([{ id: "svc-1", slug: "vip", name: "VIP Security" }]);
    mocks.queryRaw.mockResolvedValue([{ n: "1001" }]);
    mocks.bookingCreate.mockResolvedValueOnce({
      id: "bkg-1",
      referenceNumber: "SB-BKG-001001",
      bookingModel: "CONSULTANCY",
      status: "PENDING",
      submittedAt: new Date(),
    });

    await bookingRepository.create({
      bookingModel: "CONSULTANCY",
      fullName: "Asha",
      countryIso: "IN",
      countryCallingCode: "+91",
      mobileNumber: "9876543210",
      normalizedPhone: "+919876543210",
      email: "asha@example.com",
      eventType: "Wedding",
      eventDate: new Date("2027-01-10T00:00:00.000Z"),
      endDate: null,
      startTime: "18:00",
      durationLabel: "4 hours",
      venue: "Salem",
      staffCount: 1,
      serviceSlugs: ["vip"],
      selectedStaffIds: [],
      selectedPackages: [],
      notes: null,
      idempotencyKey: "bkg-key-1234567890123456",
      requestFingerprint: "b".repeat(64),
      ipHash: null,
      userAgent: null,
    });

    expect(mocks.notifCreate).toHaveBeenCalledTimes(1);
    expect(mocks.notifCreate.mock.calls[0][0].data).toMatchObject({
      type: "BOOKING_CREATED",
      href: "/admin/bookings",
      referenceNumber: "SB-BKG-001001",
    });

    vi.clearAllMocks();
    mocks.serviceFindMany.mockResolvedValue([]);
    await expect(
      bookingRepository.create({
        bookingModel: "CONSULTANCY",
        fullName: "Asha",
        countryIso: "IN",
        countryCallingCode: "+91",
        mobileNumber: "9876543210",
        normalizedPhone: "+919876543210",
        email: "asha@example.com",
        eventType: "Wedding",
        eventDate: new Date("2027-01-10T00:00:00.000Z"),
        endDate: null,
        startTime: "18:00",
        durationLabel: "4 hours",
        venue: "Salem",
        staffCount: 1,
        serviceSlugs: ["missing"],
        selectedStaffIds: [],
        selectedPackages: [],
        notes: null,
        idempotencyKey: "bkg-key-1234567890123457",
        requestFingerprint: "b".repeat(64),
        ipHash: null,
        userAgent: null,
      }),
    ).rejects.toThrow();
    expect(mocks.notifCreate).not.toHaveBeenCalled();
  });

  it("creates an AdminNotification on hire application creation and skips on conflict", async () => {
    const fakePhoto = {
      bytes: Buffer.from([1, 2, 3]),
      mime: "image/png" as const,
      ext: "png" as const,
      size: 1200,
      originalName: "p.png",
    };
    const photos = { FRONT: fakePhoto, RIGHT: fakePhoto, LEFT: fakePhoto, BACK: fakePhoto };
    const input = {
      fullName: "Karthik",
      gender: "Male" as const,
      mobile: "9876543210",
      email: "karthik@example.com",
      age: 26,
      address: "Salem",
      category: "VIP Protection",
      experience: "3–5 years",
      height: 180,
      weight: 75,
      details: "Experienced",
    };

    mocks.savePhoto.mockResolvedValue("applications/id/front.png");
    mocks.queryRaw.mockResolvedValue([{ locked: 1 }]);
    mocks.staffFindFirst.mockResolvedValue(null);
    mocks.staffProfileFindFirst.mockResolvedValue(null);
    mocks.applicationFindFirst.mockResolvedValue(null);
    mocks.applicationCreate.mockResolvedValueOnce({
      id: "app-1",
      applicationNo: 1,
      preferredCategory: "VIP Protection",
      mobileNumber: "9876543210",
      email: "karthik@example.com",
      createdAt: new Date("2026-12-21T10:00:00.000Z"),
    });

    await createApplication(input, photos);
    expect(mocks.notifCreate).toHaveBeenCalledTimes(1);
    expect(mocks.notifCreate.mock.calls[0][0].data).toMatchObject({
      type: "APPLICATION_CREATED",
      href: "/admin/hire",
      referenceNumber: "SB-APP-1001",
    });

    vi.clearAllMocks();
    mocks.queryRaw.mockResolvedValue([{ locked: 1 }]);
    mocks.staffFindFirst.mockResolvedValue({ id: "existing-staff" });
    await expect(createApplication(input, photos)).rejects.toThrow();
    expect(mocks.savePhoto).not.toHaveBeenCalled();
    expect(mocks.notifCreate).not.toHaveBeenCalled();
    expect(mocks.removeApplicationFolder).toHaveBeenCalledTimes(1);

    vi.clearAllMocks();
    mocks.queryRaw.mockResolvedValue([{ locked: 1 }]);
    mocks.staffFindFirst.mockResolvedValue(null);
    mocks.staffProfileFindFirst.mockResolvedValue(null);
    mocks.applicationFindFirst.mockResolvedValue(null);
    mocks.savePhoto.mockResolvedValue("applications/id/front.png");
    mocks.applicationCreate.mockRejectedValueOnce(new Error("DB insert failure"));
    await expect(createApplication(input, photos)).rejects.toThrow("DB insert failure");
    expect(mocks.savePhoto).toHaveBeenCalledTimes(4);
    expect(mocks.removeApplicationFolder).toHaveBeenCalledTimes(1);
    expect(mocks.notifCreate).not.toHaveBeenCalled();
  });
});
