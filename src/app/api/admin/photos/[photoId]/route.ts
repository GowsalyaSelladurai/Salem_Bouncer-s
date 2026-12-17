import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/server/auth/admin-guard";
import { prisma } from "@/server/db/prisma";
import { notFound } from "@/server/lib/errors";
import { withApiHandler } from "@/server/lib/http";
import { readPhoto } from "@/server/storage/photoStorage";
import { uuidSchema } from "@/server/validation/application";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ photoId: string }>;
}

/** GET /api/admin/photos/:photoId — streams one applicant photo. Admins only; never cached publicly. */
export async function GET(request: NextRequest, context: RouteContext) {
  return withApiHandler("admin.applications.photo.get", async (req, { requestId }) => {
    await requireAdmin(req);
    const { photoId } = await context.params;
    if (!uuidSchema.safeParse(photoId).success) {
      throw notFound("Photo not found.");
    }

    const p = await prisma.applicationPhoto.findUnique({
      where: { id: photoId },
    });
    if (!p) throw notFound("Photo not found.");

    let bytes: Buffer;
    try {
      bytes = await readPhoto(p.storagePath);
    } catch {
      throw notFound("The photo file is missing from storage.");
    }

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": p.mimeType,
        "Content-Length": String(bytes.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Request-Id": requestId,
        "Content-Disposition": `inline; filename="${p.viewType.toLowerCase()}.${p.mimeType === "image/png" ? "png" : "jpg"}"`,
      },
    });
  })(request);
}
