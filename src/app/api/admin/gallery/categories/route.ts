import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/auth/admin-guard";
import { conflict, notFound, validationError } from "@/server/lib/errors";
import { readJsonBody, withApiHandler } from "@/server/lib/http";
import { assertAllowedOrigin } from "@/server/lib/request-guards";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8192;

const isUniqueError = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: string }).code === "P2002";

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

// GET - admin: all categories | customer (?view=customer): only visible ones
export async function GET(request: NextRequest) {
  return withApiHandler("admin.gallery.categories.list", async (req, { requestId }) => {
    const view = req.nextUrl.searchParams.get("view");
    if (view !== "customer") {
      await requireAdmin(req);
    }

    const categories = await prisma.adminGalleryCategory.findMany({
      where: view === "customer" ? { isVisible: true } : undefined,
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, isVisible: true },
    });

    return galleryJson({ categories }, requestId);
  })(request);
}

// POST - admin creates a category
export async function POST(request: NextRequest) {
  return withApiHandler("admin.gallery.categories.create", async (req, { requestId, log }) => {
    assertAllowedOrigin(req.headers);
    const admin = await requireAdmin(req);

    const body = (await readJsonBody(req, MAX_BODY_BYTES)) as Record<string, unknown>;
    const name = String(body?.name ?? "").trim().slice(0, 100);
    if (!name) {
      throw validationError({ name: "Category name is required." });
    }

    try {
      const category = await prisma.adminGalleryCategory.create({
        data: { name, isVisible: body.isVisible !== false },
        select: { id: true, name: true, isVisible: true },
      });
      log.info("admin gallery category created", { categoryId: category.id, adminId: admin.adminId });
      return galleryJson(category, requestId, 201);
    } catch (error) {
      if (isUniqueError(error)) {
        throw conflict("This category already exists.");
      }
      throw error;
    }
  })(request);
}

// PATCH - rename and/or show/hide for customers
export async function PATCH(request: NextRequest) {
  return withApiHandler("admin.gallery.categories.update", async (req, { requestId, log }) => {
    assertAllowedOrigin(req.headers);
    const admin = await requireAdmin(req);

    const body = (await readJsonBody(req, MAX_BODY_BYTES)) as Record<string, unknown>;
    const id = Number(body?.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw validationError({ id: "Valid category ID is required." });
    }

    const data: { name?: string; isVisible?: boolean } = {};
    if (body.name !== undefined) {
      const name = String(body.name).trim().slice(0, 100);
      if (!name) {
        throw validationError({ name: "Category name cannot be empty." });
      }
      data.name = name;
    }

    if (body.isVisible !== undefined) {
      if (typeof body.isVisible !== "boolean") {
        throw validationError({ isVisible: "isVisible must be true or false." });
      }
      data.isVisible = body.isVisible;
    }

    if (Object.keys(data).length === 0) {
      throw validationError({ _: "Nothing to update." });
    }

    const existing = await prisma.adminGalleryCategory.findUnique({ where: { id } });
    if (!existing) {
      throw notFound("Category not found.");
    }

    const renaming = data.name !== undefined && data.name !== existing.name;

    try {
      const [, category] = await prisma.$transaction([
        prisma.gallery.updateMany({
          where: { category: existing.name },
          data: renaming ? { category: data.name! } : { category: existing.name },
        }),
        prisma.adminGalleryCategory.update({
          where: { id },
          data,
          select: { id: true, name: true, isVisible: true },
        }),
      ]);
      log.info("admin gallery category updated", { categoryId: id, adminId: admin.adminId });
      return galleryJson(category, requestId);
    } catch (error) {
      if (isUniqueError(error)) {
        throw conflict("This category name already exists.");
      }
      throw error;
    }
  })(request);
}

// DELETE - removes the category
export async function DELETE(request: NextRequest) {
  return withApiHandler("admin.gallery.categories.delete", async (req, { requestId, log }) => {
    assertAllowedOrigin(req.headers);
    const admin = await requireAdmin(req);

    const body = (await readJsonBody(req, MAX_BODY_BYTES)) as Record<string, unknown>;
    const id = Number(body?.id);
    const deleteImages = body?.deleteImages === true;

    if (!Number.isInteger(id) || id <= 0) {
      throw validationError({ id: "Valid category ID is required." });
    }

    const category = await prisma.adminGalleryCategory.findUnique({ where: { id } });
    if (!category) {
      throw notFound("Category not found.");
    }

    const imageCount = await prisma.gallery.count({ where: { category: category.name } });
    if (imageCount > 0 && !deleteImages) {
      return NextResponse.json(
        {
          error: `This category contains ${imageCount} image(s).`,
          imageCount,
          needsConfirm: true,
        },
        { status: 409 },
      );
    }

    await prisma.$transaction([
      prisma.gallery.deleteMany({ where: { category: category.name } }),
      prisma.adminGalleryCategory.delete({ where: { id } }),
    ]);

    log.info("admin gallery category deleted", { categoryId: id, adminId: admin.adminId });
    return galleryJson({ success: true, message: "Category deleted successfully" }, requestId);
  })(request);
}