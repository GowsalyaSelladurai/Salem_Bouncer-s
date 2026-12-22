import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/server/auth/admin-guard";
import { prisma } from "@/server/db/prisma";
import { badRequest, notFound, validationError } from "@/server/lib/errors";
import { readMultipartFormData, withApiHandler } from "@/server/lib/http";
import { assertAllowedOrigin } from "@/server/lib/request-guards";
import { detectImageMimeFromBytes } from "@/server/modules/staff/staff.admin.schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_GALLERY_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_GALLERY_FILE_BYTES = 10 * 1024 * 1024;
const MAX_GALLERY_PATCH_MULTIPART_BYTES = MAX_GALLERY_FILE_BYTES + 64 * 1024;

// Next.js 15+: route params are a Promise and must be awaited.
type RouteContext = { params: Promise<{ id: string }> };

// PATCH - Update an uploaded gallery photo.
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  return withApiHandler("admin.gallery.update", async (req, { requestId }) => {
    assertAllowedOrigin(req.headers);
    await requireAdmin(req);

    const { id: rawId } = await params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      throw badRequest("Only uploaded photos can be edited");
    }

    const existingImage = await prisma.gallery.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existingImage) {
      throw notFound("Photo not found");
    }

    const formData = await readMultipartFormData(req, MAX_GALLERY_PATCH_MULTIPART_BYTES);
    const title = String(formData.get("title") ?? "").trim();
    const category = String(formData.get("category") ?? "").trim();
    if (!category) {
      throw badRequest("Please select a category");
    }

    const existingCategory = await prisma.adminGalleryCategory.findUnique({
      where: { name: category },
      select: { name: true },
    });
    if (!existingCategory) {
      throw badRequest("Selected category does not exist");
    }

    const file = formData.get("file");
    if (file !== null && !(file instanceof File)) {
      throw badRequest("Invalid image file");
    }

    const data: Prisma.GalleryUpdateInput = {
      title,
      category: existingCategory.name,
    };

    if (file instanceof File) {
      if (!ALLOWED_GALLERY_MIMES.has(file.type)) {
        throw validationError({ file: "Only JPEG, PNG, and WebP images are allowed." });
      }
      if (file.size <= 0 || file.size > MAX_GALLERY_FILE_BYTES) {
        throw validationError({ file: "Image must be between 1 byte and 10 MB." });
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const detectedMime = detectImageMimeFromBytes(bytes);
      if (!detectedMime || detectedMime !== file.type) {
        throw validationError({ file: "File contents do not match a valid JPEG, PNG, or WebP image." });
      }
      data.imageData = Buffer.from(bytes);
      data.mimeType = detectedMime;
    }

    const updated = await prisma.gallery.update({
      where: { id },
      data,
      select: { id: true, title: true, category: true, createdAt: true },
    });

    return NextResponse.json(
      {
        ...updated,
        url: `/api/admin/gallery/${updated.id}/image`,
        date: updated.createdAt.toISOString(),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "X-Request-Id": requestId,
        },
      },
    );
  })(request);
}

// DELETE - Delete selected static or uploaded gallery image
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  return withApiHandler("admin.gallery.delete", async (req, { requestId }) => {
    assertAllowedOrigin(req.headers);
    await requireAdmin(req);

    const { id: rawId } = await params;
    const id = Number(rawId);

    if (!Number.isInteger(id) || id === 0) {
      throw badRequest("Invalid image ID");
    }

    // STATIC IMAGE DELETE
    if (id < 0) {
      const staticImageId = Math.abs(id);

      await prisma.deletedStaticGallery.upsert({
        where: { imageId: staticImageId },
        update: {},
        create: { imageId: staticImageId },
      });

      return NextResponse.json(
        {
          success: true,
          message: "Static image permanently deleted",
          id: staticImageId,
          source: "static",
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "X-Request-Id": requestId,
          },
        },
      );
    }

    // DATABASE UPLOADED IMAGE DELETE
    const existingImage = await prisma.gallery.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existingImage) {
      throw notFound("Image not found");
    }

    await prisma.gallery.delete({ where: { id } });

    return NextResponse.json(
      {
        success: true,
        message: "Uploaded image deleted successfully",
        id,
        source: "database",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "X-Request-Id": requestId,
        },
      },
    );
  })(request);
}