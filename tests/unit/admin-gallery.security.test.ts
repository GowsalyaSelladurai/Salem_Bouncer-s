import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  verifySession: vi.fn(),
  userFindUnique: vi.fn(),
  categoryFindUnique: vi.fn(),
  categoryFindMany: vi.fn(),
  categoryUpdate: vi.fn(),
  categoryDelete: vi.fn(),
  galleryCreate: vi.fn(),
  galleryFindUnique: vi.fn(),
  galleryUpdate: vi.fn(),
  galleryUpdateMany: vi.fn(),
  galleryDelete: vi.fn(),
  galleryDeleteMany: vi.fn(),
  galleryCount: vi.fn(),
  getEnv: vi.fn(),
  prismaTransaction: vi.fn(),
}));

vi.mock("@/server/auth/session", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/auth/session")>();
  return {
    ...actual,
    verifySession: mocks.verifySession,
  };
});

vi.mock("@/server/config/env", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/config/env")>();
  return {
    ...actual,
    getEnv: mocks.getEnv,
  };
});

vi.mock("@/server/db/prisma", () => ({
  prisma: {
    $transaction: mocks.prismaTransaction,
    user: {
      findUnique: mocks.userFindUnique,
    },
    adminGalleryCategory: {
      findUnique: mocks.categoryFindUnique,
      findMany: mocks.categoryFindMany,
      create: vi.fn(),
      update: mocks.categoryUpdate,
      delete: mocks.categoryDelete,
    },
    gallery: {
      create: mocks.galleryCreate,
      findUnique: mocks.galleryFindUnique,
      update: mocks.galleryUpdate,
      updateMany: mocks.galleryUpdateMany,
      findMany: vi.fn(),
      delete: mocks.galleryDelete,
      deleteMany: mocks.galleryDeleteMany,
      count: mocks.galleryCount,
    },
    deletedStaticGallery: {
      findMany: vi.fn(),
    },
  },
}));

import { GET as galleryListRoute, POST as galleryUploadRoute } from "@/app/api/admin/gallery/route";
import { PATCH as galleryPatchRoute, DELETE as galleryDeleteRoute } from "@/app/api/admin/gallery/[id]/route";
import { GET as galleryImageRoute } from "@/app/api/admin/gallery/[id]/image/route";
import {
  GET as categoryListRoute,
  POST as categoryCreateRoute,
  PATCH as categoryPatchRoute,
  DELETE as categoryDeleteRoute,
} from "@/app/api/admin/gallery/categories/route";

const ADMIN_ID = "550e8400-e29b-41d4-a716-446655440000";
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x24, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
]);
const SVG_BYTES = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

function makeAdminRequest(url: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (!headers.has("cookie")) {
    headers.set("cookie", "sb_admin_session=valid-token");
  }
  return new NextRequest(url, { ...init, headers } as ConstructorParameters<typeof NextRequest>[1]);
}

describe("Phase 1: Admin Gallery Security", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getEnv.mockReturnValue({ ALLOWED_ORIGINS: ["https://admin.salembouncers.com"] });
    mocks.verifySession.mockResolvedValue({
      sub: ADMIN_ID,
      email: "admin@salembouncers.com",
      name: "Admin",
      role: "ADMIN",
      sessionVersion: 2,
    });
    mocks.userFindUnique.mockResolvedValue({
      id: ADMIN_ID,
      email: "admin@salembouncers.com",
      name: "Admin",
      role: "ADMIN",
      isActive: true,
      sessionVersion: 2,
    });
    mocks.categoryFindUnique.mockResolvedValue({ id: 1, name: "Events" });
    mocks.categoryFindMany.mockResolvedValue([{ id: 1, name: "Events", isVisible: true }]);
    mocks.categoryUpdate.mockResolvedValue({ id: 1, name: "VIP Events", isVisible: true });
    mocks.categoryDelete.mockResolvedValue({ id: 1 });
    mocks.galleryCount.mockResolvedValue(0);
    mocks.prismaTransaction.mockImplementation(async (ops: Promise<unknown>[]) => Promise.all(ops));
    mocks.galleryCreate.mockResolvedValue({
      id: 10,
      title: "Event",
      category: "Events",
      createdAt: new Date("2026-12-19T00:00:00.000Z"),
    });
    mocks.galleryFindUnique.mockResolvedValue({ id: 10 });
    mocks.galleryUpdate.mockResolvedValue({
      id: 10,
      title: "Updated",
      category: "Events",
      createdAt: new Date("2026-12-19T00:00:00.000Z"),
    });
  });

  it("rejects missing authentication, inactive admin, and revoked sessionVersion", async () => {
    const unauth = await galleryListRoute(new NextRequest("http://localhost/api/admin/gallery"));
    expect(unauth.status).toBe(401);

    mocks.userFindUnique.mockResolvedValueOnce({
      id: ADMIN_ID,
      email: "admin@salembouncers.com",
      name: "Admin",
      role: "ADMIN",
      isActive: false,
      sessionVersion: 2,
    });
    const inactiveRes = await galleryListRoute(makeAdminRequest("http://localhost/api/admin/gallery"));
    expect(inactiveRes.status).toBe(401);

    mocks.userFindUnique.mockResolvedValueOnce({
      id: ADMIN_ID,
      email: "admin@salembouncers.com",
      name: "Admin",
      role: "ADMIN",
      isActive: true,
      sessionVersion: 3, // token has sessionVersion 2
    });
    const revokedRes = await galleryListRoute(makeAdminRequest("http://localhost/api/admin/gallery"));
    expect(revokedRes.status).toBe(401);
  });

  it("rejects cross-origin gallery mutations with 403", async () => {
    const fd = new FormData();
    fd.append("category", "Events");
    fd.append("file", new File([PNG_BYTES], "ok.png", { type: "image/png" }));

    const crossOriginUpload = await galleryUploadRoute(
      makeAdminRequest("http://localhost/api/admin/gallery", {
        method: "POST",
        headers: { origin: "https://evil.example" },
        body: fd,
      }),
    );
    expect(crossOriginUpload.status).toBe(403);
    expect(mocks.galleryCreate).not.toHaveBeenCalled();

    const crossOriginCategory = await categoryCreateRoute(
      makeAdminRequest("http://localhost/api/admin/gallery/categories", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://evil.example",
        },
        body: JSON.stringify({ name: "VIP" }),
      }),
    );
    expect(crossOriginCategory.status).toBe(403);
  });

  it("rejects SVG uploads and spoofed MIME types on POST and PATCH", async () => {
    const svgFd = new FormData();
    svgFd.append("category", "Events");
    svgFd.append("file", new File([SVG_BYTES], "xss.svg", { type: "image/svg+xml" }));

    const svgRes = await galleryUploadRoute(
      makeAdminRequest("http://localhost/api/admin/gallery", { method: "POST", body: svgFd }),
    );
    expect(svgRes.status).toBe(422);
    expect(mocks.galleryCreate).not.toHaveBeenCalled();

    const spoofFd = new FormData();
    spoofFd.append("category", "Events");
    spoofFd.append("file", new File([SVG_BYTES], "fake.png", { type: "image/png" }));

    const spoofRes = await galleryPatchRoute(
      makeAdminRequest("http://localhost/api/admin/gallery/10", { method: "PATCH", body: spoofFd }),
      { params: Promise.resolve({ id: "10" }) },
    );
    expect(spoofRes.status).toBe(422);
    expect(mocks.galleryUpdate).not.toHaveBeenCalled();
  });

  it("accepts valid JPEG, PNG, and WebP uploads with verified MIME types", async () => {
    const fd = new FormData();
    fd.append("category", "Events");
    fd.append("files", new File([JPEG_BYTES], "a.jpg", { type: "image/jpeg" }));
    fd.append("files", new File([PNG_BYTES], "b.png", { type: "image/png" }));
    fd.append("files", new File([WEBP_BYTES], "c.webp", { type: "image/webp" }));

    const res = await galleryUploadRoute(
      makeAdminRequest("http://localhost/api/admin/gallery", { method: "POST", body: fd }),
    );
    expect(res.status).toBe(201);
    expect(mocks.galleryCreate).toHaveBeenCalledTimes(3);
  });

  it("rejects oversized multipart uploads before parsing with 413", async () => {
    const res = await galleryUploadRoute(
      makeAdminRequest("http://localhost/api/admin/gallery", {
        method: "POST",
        headers: {
          "content-type": "multipart/form-data; boundary=----test",
          "content-length": String(30 * 1024 * 1024),
        },
        body: "small",
      }),
    );
    expect(res.status).toBe(413);
  });

  it("serves verified gallery images with security headers and blocks stored SVG/unverified bytes", async () => {
    mocks.galleryFindUnique.mockResolvedValueOnce({
      imageData: Buffer.from(PNG_BYTES),
      mimeType: "image/png",
    });

    const okRes = await galleryImageRoute(
      makeAdminRequest("http://localhost/api/admin/gallery/10/image"),
      { params: Promise.resolve({ id: "10" }) },
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("Content-Type")).toBe("image/png");
    expect(okRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(okRes.headers.get("Content-Security-Policy")).toBe("default-src 'none'");

    mocks.galleryFindUnique.mockResolvedValueOnce({
      imageData: Buffer.from(SVG_BYTES),
      mimeType: "image/svg+xml",
    });
    const blockedSvg = await galleryImageRoute(
      makeAdminRequest("http://localhost/api/admin/gallery/10/image"),
      { params: Promise.resolve({ id: "10" }) },
    );
    expect(blockedSvg.status).toBe(415);
  });

  it("enforces auth, origin, and conflict checks on gallery categories GET/PATCH/DELETE and gallery DELETE", async () => {
    const unauthCats = await categoryListRoute(new NextRequest("http://localhost/api/admin/gallery/categories"));
    expect(unauthCats.status).toBe(401);

    const okCats = await categoryListRoute(makeAdminRequest("http://localhost/api/admin/gallery/categories"));
    expect(okCats.status).toBe(200);

    const crossPatch = await categoryPatchRoute(
      makeAdminRequest("http://localhost/api/admin/gallery/categories", {
        method: "PATCH",
        headers: { "content-type": "application/json", origin: "https://evil.example" },
        body: JSON.stringify({ id: 1, name: "VIP Events" }),
      }),
    );
    expect(crossPatch.status).toBe(403);

    const okPatch = await categoryPatchRoute(
      makeAdminRequest("http://localhost/api/admin/gallery/categories", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: 1, name: "VIP Events" }),
      }),
    );
    expect(okPatch.status).toBe(200);

    mocks.galleryCount.mockResolvedValueOnce(2);
    const conflictDel = await categoryDeleteRoute(
      makeAdminRequest("http://localhost/api/admin/gallery/categories", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: 1 }),
      }),
    );
    expect(conflictDel.status).toBe(409);

    mocks.galleryCount.mockResolvedValueOnce(2);
    const forcedDel = await categoryDeleteRoute(
      makeAdminRequest("http://localhost/api/admin/gallery/categories", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: 1, deleteImages: true }),
      }),
    );
    expect(forcedDel.status).toBe(200);

    const unauthImgDel = await galleryDeleteRoute(
      new NextRequest("http://localhost/api/admin/gallery/10", { method: "DELETE" }),
      { params: Promise.resolve({ id: "10" }) },
    );
    expect(unauthImgDel.status).toBe(401);

    const crossImgDel = await galleryDeleteRoute(
      makeAdminRequest("http://localhost/api/admin/gallery/10", {
        method: "DELETE",
        headers: { origin: "https://evil.example" },
      }),
      { params: Promise.resolve({ id: "10" }) },
    );
    expect(crossImgDel.status).toBe(403);

    const okImgDel = await galleryDeleteRoute(
      makeAdminRequest("http://localhost/api/admin/gallery/10", { method: "DELETE" }),
      { params: Promise.resolve({ id: "10" }) },
    );
    expect(okImgDel.status).toBe(200);
  });

  it("rejects missing Origin in production on gallery mutations and enforces streaming upload caps without Content-Length", async () => {
    mocks.getEnv.mockReturnValue({
      NODE_ENV: "production",
      ALLOWED_ORIGINS: ["https://admin.salembouncers.com"],
    });

    const fd = new FormData();
    fd.append("category", "Events");
    fd.append("file", new File([PNG_BYTES], "ok.png", { type: "image/png" }));

    const missingOriginUpload = await galleryUploadRoute(
      makeAdminRequest("http://localhost/api/admin/gallery", { method: "POST", body: fd }),
    );
    expect(missingOriginUpload.status).toBe(403);

    const missingOriginCat = await categoryCreateRoute(
      makeAdminRequest("http://localhost/api/admin/gallery/categories", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "VIP" }),
      }),
    );
    expect(missingOriginCat.status).toBe(403);

    // Streaming overflow without Content-Length
    const hugeBody = new Uint8Array(26 * 1024 * 1024);
    const streamOverflow = await galleryUploadRoute(
      makeAdminRequest("http://localhost/api/admin/gallery", {
        method: "POST",
        headers: {
          "content-type": "multipart/form-data; boundary=----test",
          origin: "https://admin.salembouncers.com",
        },
        body: hugeBody,
      }),
    );
    expect(streamOverflow.status).toBe(413);
  });
});
