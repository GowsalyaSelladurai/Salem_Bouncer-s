import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/server/auth/admin-guard";
import { prisma } from "@/server/db/prisma";
import { badRequest, validationError } from "@/server/lib/errors";
import { readMultipartFormData, withApiHandler } from "@/server/lib/http";
import { assertAllowedOrigin } from "@/server/lib/request-guards";
import { detectImageMimeFromBytes } from "@/server/modules/staff/staff.admin.schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_GALLERY_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_GALLERY_FILE_BYTES = 10 * 1024 * 1024;
const MAX_GALLERY_MULTIPART_BYTES = 25 * 1024 * 1024;

// GET: Admin sees all uploaded images and deleted static-image IDs.
export async function GET(request: NextRequest) {
  return withApiHandler("admin.gallery.list", async (req, { requestId }) => {
    await requireAdmin(req);

    const [images, deletedStaticImages] = await Promise.all([
      prisma.gallery.findMany({
        orderBy: { createdAt: "desc" },
        select: { id: true, title: true, category: true, createdAt: true },
      }),
      prisma.deletedStaticGallery.findMany({ select: { imageId: true } }),
    ]);

    return NextResponse.json(
      {
        images: images.map((image) => ({
          ...image,
          url: `/api/admin/gallery/${image.id}/image`,
          date: image.createdAt.toISOString(),
        })),
        deletedStaticIds: deletedStaticImages.map((image) => image.imageId),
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

// POST: Upload one or more verified JPEG/PNG/WebP images into an existing admin category.
export async function POST(request: NextRequest) {
  return withApiHandler("admin.gallery.upload", async (req, { requestId }) => {
    assertAllowedOrigin(req.headers);
    await requireAdmin(req);

    const formData = await readMultipartFormData(req, MAX_GALLERY_MULTIPART_BYTES);
    const title = String(formData.get("title") || "Gallery Image").trim();
    const category = String(formData.get("category") || "").trim();

    if (!category) {
      throw badRequest("Please select a category");
    }

    const existingCategory = await prisma.adminGalleryCategory.findUnique({
      where: { name: category },
      select: { id: true, name: true },
    });

    if (!existingCategory) {
      throw badRequest("Selected category does not exist. Refresh and try again.");
    }

    // Support both "file" (Admin old UI) and "files" (multiple upload UI)
    const files = [
      ...formData.getAll("file"),
      ...formData.getAll("files"),
    ].filter((item): item is File => item instanceof File);
    if (files.length === 0) {
      throw badRequest("Please select at least one image");
    }

    const validatedFiles: { data: Buffer; mimeType: "image/jpeg" | "image/png" | "image/webp" }[] = [];
    for (const file of files) {
      if (!ALLOWED_GALLERY_MIMES.has(file.type)) {
        throw validationError({ file: "Only JPEG, PNG, and WebP images are allowed." });
      }
      if (file.size <= 0 || file.size > MAX_GALLERY_FILE_BYTES) {
        throw validationError({ file: "Each image must be between 1 byte and 10 MB." });
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const detectedMime = detectImageMimeFromBytes(bytes);
      if (!detectedMime || detectedMime !== file.type) {
        throw validationError({ file: "File contents do not match a valid JPEG, PNG, or WebP image." });
      }
      validatedFiles.push({ data: Buffer.from(bytes), mimeType: detectedMime });
    }

    const uploaded = await Promise.all(
      validatedFiles.map((file) =>
        prisma.gallery.create({
          data: { title, category: existingCategory.name, imageData: file.data, mimeType: file.mimeType },
          select: { id: true, title: true, category: true, createdAt: true },
        }),
      ),
    );

    return NextResponse.json(
      uploaded.map((image) => ({
        ...image,
        url: `/api/admin/gallery/${image.id}/image`,
        date: image.createdAt.toISOString(),
      })),
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "X-Request-Id": requestId,
        },
      },
    );
  })(request);
}