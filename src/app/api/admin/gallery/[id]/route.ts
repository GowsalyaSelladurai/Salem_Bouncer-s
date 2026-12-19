import { NextResponse, type NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/auth/admin-guard";
import { notFound, validationError } from "@/server/lib/errors";
import { readMultipartFormData, withApiHandler } from "@/server/lib/http";
import { assertAllowedOrigin } from "@/server/lib/request-guards";
import {
  ALLOWED_STAFF_PHOTO_MIMES,
  detectImageMimeFromBytes,
} from "@/server/modules/staff/staff.admin.schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_GALLERY_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_GALLERY_PATCH_MULTIPART_BYTES = MAX_GALLERY_IMAGE_BYTES + 128 * 1024;

type RouteContext = { params: Promise<{ id: string }> };

function galleryJson(data: unknown, requestId: string, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Request-Id": requestId,
    },
  });
}

// PATCH - Update an uploaded gallery photo with strict auth, origin check, and magic-byte validation.
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  return withApiHandler("admin.gallery.update", async (req, { requestId, log }) => {
    assertAllowedOrigin(req.headers);
    const admin = await requireAdmin(req);

    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      throw validationError({ id: "Only uploaded photos can be edited." });
    }

    const existingImage = await prisma.gallery.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existingImage) {
      throw notFound("Photo not found.");
    }

    const formData = await readMultipartFormData(req, MAX_GALLERY_PATCH_MULTIPART_BYTES);
    const title = String(formData.get("title") ?? "").trim().slice(0, 120) || "Gallery Image";
    const category = String(formData.get("category") ?? "").trim();
    if (!category) {
      throw validationError({ category: "Please select a category." });
    }

    const existingCategory = await prisma.adminGalleryCategory.findUnique({
      where: { name: category },
      select: { name: true },
    });
    if (!existingCategory) {
      throw validationError({ category: "Selected category does not exist." });
    }

    const file = formData.get("file");
    if (file !== null && !(file instanceof File)) {
      throw validationError({ file: "Invalid image file." });
    }

    const data: Prisma.GalleryUpdateInput = {
      title,
      category: existingCategory.name,
    };

    if (file instanceof File) {
      if (!ALLOWED_STAFF_PHOTO_MIMES.has(file.type)) {
        throw validationError({ file: "Only JPEG, PNG, and WebP images are allowed." });
      }
      if (file.size <= 0 || file.size > MAX_GALLERY_IMAGE_BYTES) {
        throw validationError({ file: "Image must be between 1 byte and 10 MB." });
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const detectedMime = detectImageMimeFromBytes(bytes);
      if (!detectedMime || detectedMime !== file.type) {
        throw validationError({
          file: "File contents do not match a valid JPEG, PNG, or WebP image.",
        });
      }
      data.imageData = Buffer.from(bytes);
      data.mimeType = detectedMime;
    }

    const updated = await prisma.gallery.update({
      where: { id },
      data,
      select: { id: true, title: true, category: true, createdAt: true },
    });

    log.info("admin gallery updated", { imageId: id, adminId: admin.adminId });

    return galleryJson(
      {
        ...updated,
        url: `/api/admin/gallery/${updated.id}/image`,
        date: updated.createdAt.toISOString(),
      },
      requestId,
    );
  })(request);
}

// DELETE - Delete selected static or uploaded gallery image.
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  return withApiHandler("admin.gallery.delete", async (req, { requestId, log }) => {
    assertAllowedOrigin(req.headers);
    const admin = await requireAdmin(req);

    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id === 0) {
      throw validationError({ id: "Invalid image ID." });
    }

    if (id < 0) {
      const staticImageId = Math.abs(id);
      await prisma.deletedStaticGallery.upsert({
        where: { imageId: staticImageId },
        update: {},
        create: { imageId: staticImageId },
      });
      log.info("admin gallery static deleted", { staticImageId, adminId: admin.adminId });
      return galleryJson(
        {
          success: true,
          message: "Static image permanently deleted",
          id: staticImageId,
          source: "static",
        },
        requestId,
      );
    }

    const existingImage = await prisma.gallery.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existingImage) {
      throw notFound("Image not found.");
    }

    await prisma.gallery.delete({ where: { id } });
    log.info("admin gallery deleted", { imageId: id, adminId: admin.adminId });

    return galleryJson(
      {
        success: true,
        message: "Uploaded image deleted successfully",
        id,
        source: "database",
      },
      requestId,
    );
  })(request);
}