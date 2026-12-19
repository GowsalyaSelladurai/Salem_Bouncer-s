import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/auth/admin-guard";
import { validationError } from "@/server/lib/errors";
import { readMultipartFormData, withApiHandler } from "@/server/lib/http";
import { assertAllowedOrigin } from "@/server/lib/request-guards";
import {
  ALLOWED_STAFF_PHOTO_MIMES,
  detectImageMimeFromBytes,
} from "@/server/modules/staff/staff.admin.schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_GALLERY_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB per image
const MAX_GALLERY_POST_MULTIPART_BYTES = 25 * 1024 * 1024; // 25 MB total multipart cap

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

// GET: Admin sees all images. Customer view returns only visible categories/images.
export async function GET(request: NextRequest) {
  return withApiHandler("admin.gallery.list", async (req, { requestId }) => {
    const view = req.nextUrl.searchParams.get("view");
    if (view !== "customer") {
      await requireAdmin(req);
    }

    if (view === "customer") {
      const [categories, deletedStaticImages] = await Promise.all([
        prisma.adminGalleryCategory.findMany({
          where: { isVisible: true },
          orderBy: { createdAt: "asc" },
          select: { id: true, name: true },
        }),
        prisma.deletedStaticGallery.findMany({ select: { imageId: true } }),
      ]);

      const categoryNames = categories.map((category) => category.name);
      const images = categoryNames.length
        ? await prisma.gallery.findMany({
            where: { category: { in: categoryNames } },
            orderBy: { createdAt: "desc" },
            select: { id: true, title: true, category: true, createdAt: true },
          })
        : [];

      return galleryJson(
        {
          categories,
          images: images.map((image) => ({
            ...image,
            url: `/api/admin/gallery/${image.id}/image`,
            date: image.createdAt.toISOString(),
          })),
          deletedStaticIds: deletedStaticImages.map((image) => image.imageId),
        },
        requestId,
      );
    }

    const [images, deletedStaticImages] = await Promise.all([
      prisma.gallery.findMany({
        orderBy: { createdAt: "desc" },
        select: { id: true, title: true, category: true, createdAt: true },
      }),
      prisma.deletedStaticGallery.findMany({ select: { imageId: true } }),
    ]);

    return galleryJson(
      {
        images: images.map((image) => ({
          ...image,
          url: `/api/admin/gallery/${image.id}/image`,
          date: image.createdAt.toISOString(),
        })),
        deletedStaticIds: deletedStaticImages.map((image) => image.imageId),
      },
      requestId,
    );
  })(request);
}

// POST: Upload one or more verified JPEG/PNG/WebP images into an existing admin category.
export async function POST(request: NextRequest) {
  return withApiHandler("admin.gallery.upload", async (req, { requestId, log }) => {
    assertAllowedOrigin(req.headers);
    const admin = await requireAdmin(req);

    const formData = await readMultipartFormData(req, MAX_GALLERY_POST_MULTIPART_BYTES);
    const title = String(formData.get("title") || "Gallery Image").trim().slice(0, 120) || "Gallery Image";
    const category = String(formData.get("category") || "").trim();

    if (!category) {
      throw validationError({ category: "Please select a category." });
    }

    const existingCategory = await prisma.adminGalleryCategory.findUnique({
      where: { name: category },
      select: { id: true, name: true },
    });

    if (!existingCategory) {
      throw validationError({
        category: "Selected category does not exist. Refresh and try again.",
      });
    }

    const files = [
      ...formData.getAll("file"),
      ...formData.getAll("files"),
    ].filter((item): item is File => item instanceof File);

    if (files.length === 0) {
      throw validationError({ file: "Please select at least one image." });
    }

    const validatedFiles: { imageData: Buffer; mimeType: "image/jpeg" | "image/png" | "image/webp" }[] = [];
    for (const file of files) {
      if (!ALLOWED_STAFF_PHOTO_MIMES.has(file.type)) {
        throw validationError({ file: "Only JPEG, PNG, and WebP images are allowed." });
      }
      if (file.size <= 0 || file.size > MAX_GALLERY_IMAGE_BYTES) {
        throw validationError({ file: "Each image must be between 1 byte and 10 MB." });
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const detectedMime = detectImageMimeFromBytes(bytes);
      if (!detectedMime || detectedMime !== file.type) {
        throw validationError({
          file: "File contents do not match a valid JPEG, PNG, or WebP image.",
        });
      }
      validatedFiles.push({
        imageData: Buffer.from(bytes),
        mimeType: detectedMime,
      });
    }

    const uploaded = await Promise.all(
      validatedFiles.map((validated) =>
        prisma.gallery.create({
          data: {
            title,
            category: existingCategory.name,
            imageData: validated.imageData,
            mimeType: validated.mimeType,
          },
          select: { id: true, title: true, category: true, createdAt: true },
        }),
      ),
    );

    log.info("admin gallery uploaded", { count: uploaded.length, adminId: admin.adminId });

    return galleryJson(
      uploaded.map((image) => ({
        ...image,
        url: `/api/admin/gallery/${image.id}/image`,
        date: image.createdAt.toISOString(),
      })),
      requestId,
      201,
    );
  })(request);
}
