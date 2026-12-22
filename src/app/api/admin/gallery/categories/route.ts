import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/server/auth/admin-guard";
import { prisma } from "@/server/db/prisma";
import { badRequest, conflict, notFound } from "@/server/lib/errors";
import { readJsonBody, withApiHandler } from "@/server/lib/http";
import { assertAllowedOrigin } from "@/server/lib/request-guards";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CATEGORY_BODY_BYTES = 4096;

const isUniqueError = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && (error as { code?: string }).code === "P2002";

// GET - admin: all categories
export async function GET(request: NextRequest) {
  return withApiHandler("admin.gallery.categories.list", async (req, { requestId }) => {
    await requireAdmin(req);

    const categories = await prisma.adminGalleryCategory.findMany({
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, isVisible: true },
    });

    return NextResponse.json(
      { categories },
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

// POST - admin creates a category
export async function POST(request: NextRequest) {
  return withApiHandler("admin.gallery.categories.create", async (req, { requestId }) => {
    assertAllowedOrigin(req.headers);
    await requireAdmin(req);

    const body = (await readJsonBody(req, MAX_CATEGORY_BODY_BYTES)) as Record<string, unknown>;
    const name = String(body?.name || "").trim();

    if (!name) {
      throw badRequest("Category name is required");
    }

    try {
      const category = await prisma.adminGalleryCategory.create({
        data: { name, isVisible: body?.isVisible !== false },
        select: { id: true, name: true, isVisible: true },
      });

      return NextResponse.json(category, {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "X-Request-Id": requestId,
        },
      });
    } catch (error) {
      if (isUniqueError(error)) {
        throw conflict("This category already exists");
      }
      throw error;
    }
  })(request);
}

// PATCH - rename and/or show/hide for customers
export async function PATCH(request: NextRequest) {
  return withApiHandler("admin.gallery.categories.update", async (req, { requestId }) => {
    assertAllowedOrigin(req.headers);
    await requireAdmin(req);

    const body = (await readJsonBody(req, MAX_CATEGORY_BODY_BYTES)) as Record<string, unknown>;
    const id = Number(body?.id);

    if (!Number.isInteger(id) || id <= 0) {
      throw badRequest("Valid category ID is required");
    }

    const data: { name?: string; isVisible?: boolean } = {};

    if (body?.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) {
        throw badRequest("Category name cannot be empty");
      }
      data.name = name;
    }

    if (body?.isVisible !== undefined) {
      if (typeof body.isVisible !== "boolean") {
        throw badRequest("isVisible must be true or false");
      }
      data.isVisible = body.isVisible;
    }

    if (Object.keys(data).length === 0) {
      throw badRequest("Nothing to update");
    }

    const existing = await prisma.adminGalleryCategory.findUnique({ where: { id } });
    if (!existing) {
      throw notFound("Category not found");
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

      return NextResponse.json(category, {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "X-Request-Id": requestId,
        },
      });
    } catch (error) {
      if (isUniqueError(error)) {
        throw conflict("This category name already exists");
      }
      throw error;
    }
  })(request);
}

// DELETE - removes the category (and therefore it vanishes for customers).
export async function DELETE(request: NextRequest) {
  return withApiHandler("admin.gallery.categories.delete", async (req, { requestId }) => {
    assertAllowedOrigin(req.headers);
    await requireAdmin(req);

    const body = (await readJsonBody(req, MAX_CATEGORY_BODY_BYTES)) as Record<string, unknown>;
    const id = Number(body?.id);
    const deleteImages = body?.deleteImages === true;

    if (!Number.isInteger(id) || id <= 0) {
      throw badRequest("Valid category ID is required");
    }

    const category = await prisma.adminGalleryCategory.findUnique({ where: { id } });
    if (!category) {
      throw notFound("Category not found");
    }

    const imageCount = await prisma.gallery.count({ where: { category: category.name } });

    if (imageCount > 0 && !deleteImages) {
      return NextResponse.json(
        {
          error: `This category contains ${imageCount} image(s).`,
          imageCount,
          needsConfirm: true,
        },
        {
          status: 409,
          headers: {
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "X-Request-Id": requestId,
          },
        },
      );
    }

    await prisma.$transaction([
      prisma.gallery.deleteMany({ where: { category: category.name } }),
      prisma.adminGalleryCategory.delete({ where: { id } }),
    ]);

    return NextResponse.json(
      { success: true, message: "Category deleted successfully" },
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