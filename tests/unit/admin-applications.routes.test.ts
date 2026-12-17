import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { signSession } from "@/server/auth/session";
import { forbidden } from "@/server/lib/errors";
import { api, ApiRequestError, adminStaffToUiStaff } from "@/lib/api/client";

vi.mock("server-only", () => ({}));

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  assertAllowedOrigin: vi.fn(),
  consumeRateLimit: vi.fn(),
  getClientIp: vi.fn(),
  listApplications: vi.fn(),
  getApplication: vi.fn(),
  getApplicationPhotos: vi.fn(),
  acceptApplication: vi.fn(),
  rejectApplication: vi.fn(),
  createApplication: vi.fn(),
  checkPhotoFile: vi.fn(),
  readPhoto: vi.fn(),
  prismaUserFindUnique: vi.fn(),
  prismaPhotoFindUnique: vi.fn(),
}));

vi.mock("@/server/auth/admin-guard", async () => {
  const actual = await vi.importActual<typeof import("@/server/auth/admin-guard")>(
    "@/server/auth/admin-guard",
  );
  return {
    ...actual,
    requireAdmin: mocks.requireAdmin,
  };
});

vi.mock("@/server/lib/request-guards", () => ({
  assertAllowedOrigin: mocks.assertAllowedOrigin,
}));

vi.mock("@/server/rate-limit/rate-limiter", () => ({
  consumeRateLimit: mocks.consumeRateLimit,
}));

vi.mock("@/server/lib/client-ip", () => ({
  getClientIp: mocks.getClientIp,
}));

vi.mock("@/server/db/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.prismaUserFindUnique },
    applicationPhoto: { findUnique: mocks.prismaPhotoFindUnique },
  },
}));

vi.mock("@/server/services/applicationService", () => ({
  listApplications: mocks.listApplications,
  getApplication: mocks.getApplication,
  getApplicationPhotos: mocks.getApplicationPhotos,
  acceptApplication: mocks.acceptApplication,
  rejectApplication: mocks.rejectApplication,
  createApplication: mocks.createApplication,
}));

vi.mock("@/server/storage/photoStorage", async () => {
  const actual = await vi.importActual<typeof import("@/server/storage/photoStorage")>(
    "@/server/storage/photoStorage",
  );
  return {
    ...actual,
    checkPhotoFile: mocks.checkPhotoFile,
    readPhoto: mocks.readPhoto,
  };
});

import { GET as listAppsRoute } from "@/app/api/admin/applications/route";
import { GET as getAppRoute } from "@/app/api/admin/applications/[id]/route";
import { GET as getAppPhotosRoute } from "@/app/api/admin/applications/[id]/photos/route";
import { POST as acceptAppRoute } from "@/app/api/admin/applications/[id]/accept/route";
import { POST as rejectAppRoute } from "@/app/api/admin/applications/[id]/reject/route";
import { GET as getPhotoRoute } from "@/app/api/admin/photos/[photoId]/route";
import { POST as submitApplicationRoute } from "@/app/api/applications/route";

const APP_ID = "550e8400-e29b-41d4-a716-446655440000";
const ADMIN_ID = "550e8400-e29b-41d4-a716-446655440001";
const PHOTO_ID = "550e8400-e29b-41d4-a716-446655440002";

describe("Hire/Applications routes & client compatibility", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.AUTH_SECRET = "test-auth-secret-at-least-32-chars-long";
    process.env.RATE_LIMIT_HASH_SECRET = "test-rate-limit-secret-at-least-32-chars";
    process.env.DATABASE_URL = "postgresql://u:p@localhost:5432/db";

    mocks.requireAdmin.mockResolvedValue({
      adminId: ADMIN_ID,
      label: "Super Admin",
      role: "ADMIN",
    });
    mocks.assertAllowedOrigin.mockReturnValue(undefined);
    mocks.getClientIp.mockReturnValue("203.0.113.10");
    mocks.consumeRateLimit.mockResolvedValue({
      allowed: true,
      count: 1,
      limit: 10,
      retryAfterSeconds: 900,
    });
    mocks.listApplications.mockResolvedValue([]);
    mocks.getApplication.mockResolvedValue({ id: APP_ID, status: "PENDING" });
    mocks.getApplicationPhotos.mockResolvedValue([]);
    mocks.acceptApplication.mockResolvedValue({
      application: { id: APP_ID, status: "ACCEPTED" },
      staff: { id: "st-1" },
      message: "Accepted",
    });
    mocks.rejectApplication.mockResolvedValue({
      application: { id: APP_ID, status: "REJECTED" },
      message: "Rejected",
    });
    mocks.checkPhotoFile.mockResolvedValue({
      bytes: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
      mime: "image/jpeg",
      ext: "jpg",
      size: 2048,
      originalName: "front.jpg",
    });
    mocks.createApplication.mockResolvedValue({
      id: APP_ID,
      referenceNo: "SB-APP-1001",
      preferredCategory: "Celebrity & VIP Bouncers",
      mobileNumber: "9876543210",
      email: "applicant@example.com",
      createdAt: "2026-12-16T00:00:00.000Z",
    });
  });

  it("enforces fail-closed real requireAdmin guard on all admin application and photo endpoints", async () => {
    const actualGuard = await vi.importActual<typeof import("@/server/auth/admin-guard")>(
      "@/server/auth/admin-guard",
    );
    mocks.requireAdmin.mockImplementation(actualGuard.requireAdmin);

    expect((await listAppsRoute(new NextRequest("http://localhost/api/admin/applications"))).status).toBe(401);
    expect(
      (
        await getAppRoute(new NextRequest(`http://localhost/api/admin/applications/${APP_ID}`), {
          params: Promise.resolve({ id: APP_ID }),
        })
      ).status,
    ).toBe(401);
    expect(
      (
        await getAppPhotosRoute(new NextRequest(`http://localhost/api/admin/applications/${APP_ID}/photos`), {
          params: Promise.resolve({ id: APP_ID }),
        })
      ).status,
    ).toBe(401);
    expect(
      (
        await acceptAppRoute(
          new NextRequest(`http://localhost/api/admin/applications/${APP_ID}/accept`, { method: "POST" }),
          { params: Promise.resolve({ id: APP_ID }) },
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await rejectAppRoute(
          new NextRequest(`http://localhost/api/admin/applications/${APP_ID}/reject`, { method: "POST" }),
          { params: Promise.resolve({ id: APP_ID }) },
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await getPhotoRoute(new NextRequest(`http://localhost/api/admin/photos/${PHOTO_ID}`), {
          params: Promise.resolve({ photoId: PHOTO_ID }),
        })
      ).status,
    ).toBe(401);
  });

  it("rejects invalidated sessionVersion (401) and non-ADMIN role (403)", async () => {
    const actualGuard = await vi.importActual<typeof import("@/server/auth/admin-guard")>(
      "@/server/auth/admin-guard",
    );
    mocks.requireAdmin.mockImplementation(actualGuard.requireAdmin);

    const token = await signSession({
      sub: ADMIN_ID,
      email: "admin@salembouncers.com",
      name: "Admin",
      role: "ADMIN",
      sessionVersion: 1,
    });

    mocks.prismaUserFindUnique.mockResolvedValueOnce({
      id: ADMIN_ID,
      email: "admin@salembouncers.com",
      name: "Admin",
      role: "ADMIN",
      isActive: true,
      sessionVersion: 2,
    });
    const staleRes = await listAppsRoute(
      new NextRequest("http://localhost/api/admin/applications", {
        headers: { cookie: `sb_admin_session=${token}` },
      }),
    );
    expect(staleRes.status).toBe(401);

    const nonAdminToken = await signSession({
      sub: ADMIN_ID,
      email: "staff@salembouncers.com",
      name: "Staff",
      role: "USER",
      sessionVersion: 1,
    });
    mocks.prismaUserFindUnique.mockResolvedValueOnce({
      id: ADMIN_ID,
      email: "staff@salembouncers.com",
      name: "Staff",
      role: "ADMIN",
      isActive: true,
      sessionVersion: 1,
    });
    const forbiddenRes = await listAppsRoute(
      new NextRequest("http://localhost/api/admin/applications", {
        headers: { cookie: `sb_admin_session=${nonAdminToken}` },
      }),
    );
    expect(forbiddenRes.status).toBe(403);
  });

  it("enforces origin validation on accept, reject, and public application mutations", async () => {
    mocks.assertAllowedOrigin.mockImplementation(() => {
      throw forbidden();
    });

    const acceptRes = await acceptAppRoute(
      new NextRequest(`http://localhost/api/admin/applications/${APP_ID}/accept`, {
        method: "POST",
        headers: { origin: "https://evil.example" },
      }),
      { params: Promise.resolve({ id: APP_ID }) },
    );
    expect(acceptRes.status).toBe(403);

    const rejectRes = await rejectAppRoute(
      new NextRequest(`http://localhost/api/admin/applications/${APP_ID}/reject`, {
        method: "POST",
        headers: { origin: "https://evil.example" },
      }),
      { params: Promise.resolve({ id: APP_ID }) },
    );
    expect(rejectRes.status).toBe(403);

    const submitRes = await submitApplicationRoute(
      new NextRequest("http://localhost/api/applications", {
        method: "POST",
        headers: { origin: "https://evil.example" },
      }),
    );
    expect(submitRes.status).toBe(403);
  });

  it("accepts public application submission with PostgreSQL rate limiting and enforces 429", async () => {
    const form = new FormData();
    form.set("fullName", "Ravi Kumar");
    form.set("gender", "Male");
    form.set("mobile", "9876543210");
    form.set("email", "ravi@example.com");
    form.set("age", "26");
    form.set("address", "12 Fairlands, Salem");
    form.set("category", "Celebrity & VIP Bouncer");
    form.set("experience", "3–5 years");
    form.set("height", "182");
    form.set("weight", "80");

    const okRes = await submitApplicationRoute(
      new NextRequest("http://localhost/api/applications", {
        method: "POST",
        body: form,
      }),
    );
    expect(okRes.status).toBe(201);
    const okJson = (await okRes.json()) as { success: boolean; data: { application: { referenceNo: string } } };
    expect(okJson.success).toBe(true);
    expect(okJson.data.application.referenceNo).toBe("SB-APP-1001");
    expect(mocks.consumeRateLimit).toHaveBeenCalledTimes(1);

    mocks.consumeRateLimit.mockResolvedValueOnce({
      allowed: false,
      count: 11,
      limit: 10,
      retryAfterSeconds: 120,
    });
    const limitedRes = await submitApplicationRoute(
      new NextRequest("http://localhost/api/applications", {
        method: "POST",
        body: form,
      }),
    );
    expect(limitedRes.status).toBe(429);
  });

  it("handles accept, reject, and admin photo streaming with standard envelopes and headers", async () => {
    const acceptRes = await acceptAppRoute(
      new NextRequest(`http://localhost/api/admin/applications/${APP_ID}/accept`, { method: "POST" }),
      { params: Promise.resolve({ id: APP_ID }) },
    );
    expect(acceptRes.status).toBe(200);
    expect(mocks.acceptApplication).toHaveBeenCalledWith(APP_ID, ADMIN_ID);
    const acceptJson = (await acceptRes.json()) as { success: boolean; data: { message: string } };
    expect(acceptJson.success).toBe(true);
    expect(acceptJson.data.message).toBe("Accepted");

    const rejectRes = await rejectAppRoute(
      new NextRequest(`http://localhost/api/admin/applications/${APP_ID}/reject`, { method: "POST" }),
      { params: Promise.resolve({ id: APP_ID }) },
    );
    expect(rejectRes.status).toBe(200);
    expect(mocks.rejectApplication).toHaveBeenCalledWith(APP_ID, ADMIN_ID);

    mocks.prismaPhotoFindUnique.mockResolvedValueOnce({
      id: PHOTO_ID,
      storagePath: "applications/app-1/front-1.jpg",
      mimeType: "image/jpeg",
      viewType: "FRONT",
    });
    mocks.readPhoto.mockResolvedValueOnce(Buffer.from([0xff, 0xd8, 0xff, 0xe0]));

    const photoRes = await getPhotoRoute(
      new NextRequest(`http://localhost/api/admin/photos/${PHOTO_ID}`),
      { params: Promise.resolve({ photoId: PHOTO_ID }) },
    );
    expect(photoRes.status).toBe(200);
    expect(photoRes.headers.get("Cache-Control")).toBe("private, no-store");
    expect(photoRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("rejects non-image magic bytes in checkPhotoFile", async () => {
    const actualStorage = await vi.importActual<typeof import("@/server/storage/photoStorage")>(
      "@/server/storage/photoStorage",
    );
    const badFile = new File(["<svg></svg>".repeat(200)], "evil.svg", { type: "image/svg+xml" });
    await expect(actualStorage.checkPhotoFile(badFile, "Front View", "photoFront")).rejects.toMatchObject({
      status: 400,
    });
  });

  it("unwraps standard ApiSuccess envelopes and propagates fieldErrors in api() client", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, data: { applications: [] }, requestId: "req-1" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const data = await api<{ applications: unknown[] }>("/api/admin/applications");
    expect(data).toEqual({ applications: [] });

    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid", fieldErrors: { email: "Bad email" } },
          requestId: "req-2",
        }),
        { status: 422, headers: { "content-type": "application/json" } },
      ),
    );

    await expect(api("/api/applications")).rejects.toMatchObject({
      name: "Error",
      status: 422,
      code: "VALIDATION_ERROR",
      fields: { email: "Bad email" },
    });
    expect(ApiRequestError).toBeDefined();
    fetchSpy.mockRestore();
  });

  it("maps AdminStaffItem from /api/admin/staff items[] contract cleanly", () => {
    const mapped = adminStaffToUiStaff({
      id: "st-profile-1",
      code: "SB-01",
      displayName: "Arjun K.",
      photoUrl: null,
      serviceCategory: "Celebrity & VIP Bouncers",
      gender: "Male",
      heightCm: 185,
      weightKg: 88,
      experienceYears: 6,
      specialization: "Close Protection",
      languages: "Tamil, English",
      location: "Salem",
      description: null,
      consultancyPriceInr: 4500,
      isAvailableForConsultancy: true,
      isActive: true,
      internalSalaryInr: 25000,
      commissionPercentOverride: 10,
      services: [],
      bookingCount: 2,
      recentBookingReferences: [],
      createdAt: "2026-12-14T10:00:00.000Z",
      updatedAt: "2026-12-14T10:00:00.000Z",
    });
    expect(mapped).toMatchObject({
      id: "st-profile-1",
      name: "Arjun K.",
      service: "Celebrity & VIP Bouncers",
      gender: "Male",
      price: 4500,
      active: true,
    });
  });
});
