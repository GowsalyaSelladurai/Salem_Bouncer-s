import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { APPLICATION_CATEGORIES, EXPERIENCE_OPTIONS } from "@/data/mock";

const mocks = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  createApplication: vi.fn(),
  checkPhotoFile: vi.fn(),
  getEnv: vi.fn(),
  requireAdmin: vi.fn(),
  staffFindMany: vi.fn(),
  bookingFindMany: vi.fn(),
  unavailabilityFindMany: vi.fn(),
  assignmentFindMany: vi.fn(),
  staffFindFirst: vi.fn(),
  unavailabilityFindFirst: vi.fn(),
  assignmentFindFirst: vi.fn(),
  unavailabilityCreate: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/server/config/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/config/env")>();
  return { ...actual, getEnv: mocks.getEnv };
});

vi.mock("@/server/rate-limit/rate-limiter", () => ({
  consumeRateLimit: mocks.consumeRateLimit,
}));

vi.mock("@/server/storage/photoStorage", () => ({
  checkPhotoFile: mocks.checkPhotoFile,
}));

vi.mock("@/server/services/applicationService", () => ({
  createApplication: mocks.createApplication,
}));

vi.mock("@/server/auth/admin-guard", () => ({
  requireAdmin: mocks.requireAdmin,
}));

vi.mock("@/server/db/prisma", () => ({
  prisma: {
    staffProfile: {
      findMany: mocks.staffFindMany,
      findFirst: mocks.staffFindFirst,
    },
    booking: {
      findMany: mocks.bookingFindMany,
    },
    staffUnavailability: {
      findMany: mocks.unavailabilityFindMany,
      findFirst: mocks.unavailabilityFindFirst,
      create: mocks.unavailabilityCreate,
    },
    bookingAssignment: {
      findMany: mocks.assignmentFindMany,
      findFirst: mocks.assignmentFindFirst,
    },
  },
}));

import { POST as applyRoute } from "@/app/api/applications/route";
import { GET as availabilityGet, POST as availabilityPost } from "@/app/api/admin/availability/route";
import { GET as availabilityAssignmentsGet } from "@/app/api/admin/availability/assignments/route";

const VALID_PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(1200).fill(1)]);

function makeValidApplyForm(fullName = "Karthik R"): FormData {
  const fd = new FormData();
  fd.append("fullName", fullName);
  fd.append("gender", "Male");
  fd.append("mobile", "9876543210");
  fd.append("email", "karthik@example.com");
  fd.append("age", "26");
  fd.append("address", "Salem, Tamil Nadu");
  fd.append("category", APPLICATION_CATEGORIES.Male[0].name);
  fd.append("experience", EXPERIENCE_OPTIONS[0].label);
  fd.append("height", "180");
  fd.append("weight", "78");
  fd.append("details", "Experienced officer");
  fd.append("photoFront", new File([VALID_PNG], "front.png", { type: "image/png" }));
  fd.append("photoRight", new File([VALID_PNG], "right.png", { type: "image/png" }));
  fd.append("photoLeft", new File([VALID_PNG], "left.png", { type: "image/png" }));
  fd.append("photoBack", new File([VALID_PNG], "back.png", { type: "image/png" }));
  return fd;
}

describe("Batch 3: Application Idempotency & Availability API Envelopes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getEnv.mockReturnValue({
      NODE_ENV: "test",
      CLIENT_IP_HEADER: "x-forwarded-for",
      TRUSTED_PROXY_HOPS: 1,
      RATE_LIMIT_HASH_SECRET: "test-secret-key-at-least-32-chars-long",
      ALLOWED_ORIGINS: ["http://localhost"],
    });
    mocks.consumeRateLimit.mockResolvedValue({ allowed: true, count: 1, limit: 10, retryAfterSeconds: 60 });
    mocks.checkPhotoFile.mockResolvedValue({
      bytes: Buffer.from(VALID_PNG),
      mime: "image/png",
      ext: "png",
      size: VALID_PNG.length,
      originalName: "photo.png",
    });
    mocks.createApplication.mockResolvedValue({
      id: "550e8400-e29b-41d4-a716-446655440000",
      referenceNo: "SB-APP-1001",
    });
    mocks.requireAdmin.mockResolvedValue({
      adminId: "550e8400-e29b-41d4-a716-446655440001",
      email: "admin@salembouncers.com",
      name: "Admin",
      role: "ADMIN",
    });
    mocks.staffFindMany.mockResolvedValue([]);
    mocks.bookingFindMany.mockResolvedValue([]);
    mocks.unavailabilityFindMany.mockResolvedValue([]);
    mocks.assignmentFindMany.mockResolvedValue([]);
  });

  it("replays identical POST /api/applications retries without re-processing photos", async () => {
    const key = "app-idem-key-1234567890";
    const first = await applyRoute(
      new NextRequest("http://localhost/api/applications", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: makeValidApplyForm(),
      }),
    );
    expect(first.status).toBe(201);

    const second = await applyRoute(
      new NextRequest("http://localhost/api/applications", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: makeValidApplyForm(),
      }),
    );
    expect(second.status).toBe(200);
    expect(second.headers.get("Idempotent-Replayed")).toBe("true");
    const body = await second.json();
    expect(body.success).toBe(true);
    expect(body.data.application.referenceNo).toBe("SB-APP-1001");
    expect(mocks.createApplication).toHaveBeenCalledTimes(1);
    expect(mocks.checkPhotoFile).toHaveBeenCalledTimes(4);
  });

  it("deduplicates concurrent in-flight POST /api/applications requests with the same Idempotency-Key", async () => {
    const key = "app-inflight-key-1234567890";
    let resolveCreate!: (value: { id: string; referenceNo: string }) => void;
    let markStarted!: () => void;
    const createStarted = new Promise<void>((resolve) => {
      markStarted = resolve;
    });
    mocks.createApplication.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCreate = resolve;
          markStarted();
        }),
    );

    const p1 = applyRoute(
      new NextRequest("http://localhost/api/applications", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: makeValidApplyForm(),
      }),
    );

    await createStarted;

    const p2 = applyRoute(
      new NextRequest("http://localhost/api/applications", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: makeValidApplyForm(),
      }),
    );

    resolveCreate({ id: "550e8400-e29b-41d4-a716-446655440099", referenceNo: "SB-APP-1099" });

    const [res1, res2] = await Promise.all([p1, p2]);
    expect(res1.status).toBe(201);
    expect(res2.status).toBe(200);
    expect(res2.headers.get("Idempotent-Replayed")).toBe("true");
    expect(mocks.createApplication).toHaveBeenCalledTimes(1);
  });

  it("returns 409 IDEMPOTENCY_CONFLICT when the same Idempotency-Key is reused with different data", async () => {
    const key = "app-conflict-key-1234567890";
    const first = await applyRoute(
      new NextRequest("http://localhost/api/applications", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: makeValidApplyForm("Karthik R"),
      }),
    );
    expect(first.status).toBe(201);

    const second = await applyRoute(
      new NextRequest("http://localhost/api/applications", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: makeValidApplyForm("Different Person"),
      }),
    );
    expect(second.status).toBe(409);
    const body = await second.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("IDEMPOTENCY_CONFLICT");
  });

  it("rejects malformed Idempotency-Key on POST /api/applications with 400", async () => {
    const res = await applyRoute(
      new NextRequest("http://localhost/api/applications", {
        method: "POST",
        headers: { "Idempotency-Key": "bad" },
        body: makeValidApplyForm(),
      }),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe("IDEMPOTENCY_KEY_INVALID");
  });

  it("returns standard { success, data, requestId } envelopes for availability endpoints", async () => {
    const resAvail = await availabilityGet(new NextRequest("http://localhost/api/admin/availability"));
    expect(resAvail.status).toBe(200);
    const availBody = await resAvail.json();
    expect(availBody.success).toBe(true);
    expect(availBody.requestId).toBeTruthy();
    expect(availBody.data).toEqual({
      staff: [],
      bookings: [],
      availability: [],
      leaves: [],
      assignments: [],
    });

    const resAssign = await availabilityAssignmentsGet(
      new NextRequest("http://localhost/api/admin/availability/assignments"),
    );
    expect(resAssign.status).toBe(200);
    const assignBody = await resAssign.json();
    expect(assignBody.success).toBe(true);
    expect(assignBody.requestId).toBeTruthy();
    expect(assignBody.data).toEqual({ assignments: [] });

    const resBadPost = await availabilityPost(
      new NextRequest("http://localhost/api/admin/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffId: "not-a-uuid" }),
      }),
    );
    expect(resBadPost.status).toBe(400);
    const errBody = await resBadPost.json();
    expect(errBody.success).toBe(false);
    expect(errBody.error.code).toBe("BAD_REQUEST");
  });
});
